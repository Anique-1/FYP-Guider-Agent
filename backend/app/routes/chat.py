from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from app.models.chat import ChatRequest
from app.auth.utils import get_current_user
from app.database import get_db
from app.services.resume import parse_pdf_resume, parse_docx_resume
from app.services.agent import workflow, extract_user_profile, FYPGuidanceState
import uuid
import asyncio
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

router = APIRouter(tags=["chat"])

@router.post("/chat")
async def chat(request: ChatRequest, current_user: dict = Depends(get_current_user)):
    db = get_db()
    if db is None:
        raise HTTPException(status_code=500, detail="Database connection not ready")
        
    user_id = current_user["id"]
    session_id = request.session_id or str(uuid.uuid4())
    
    # Try to find existing session in DB
    session_data = await db.chat_sessions.find_one({"session_id": session_id, "user_id": user_id})
    
    if not session_data:
        session_data = {
            "session_id": session_id,
            "user_id": user_id,
            "user_profile": current_user.get("user_profile", {}),
            "messages": [],
            "project_ideas": [],
            "selected_project": None,
            "project_report": None,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        await db.chat_sessions.insert_one(session_data)
        
    # Append the user's message
    user_message = {
        "role": "user",
        "content": request.message,
        "timestamp": datetime.utcnow().isoformat()
    }
    
    await db.chat_sessions.update_one(
        {"session_id": session_id, "user_id": user_id},
        {
            "$push": {"messages": user_message},
            "$set": {"updated_at": datetime.utcnow()}
        }
    )
    
    # Retrieve complete up-to-date messages list
    updated_session = await db.chat_sessions.find_one({"session_id": session_id, "user_id": user_id})
    
    # Prep state for workflow
    state: FYPGuidanceState = {
        "messages": updated_session["messages"],
        "user_profile": updated_session["user_profile"],
        "project_ideas": updated_session.get("project_ideas", []),
        "current_context": "",
        "session_id": session_id,
        "search_results": [],
        "selected_project": updated_session.get("selected_project"),
        "project_report": updated_session.get("project_report")
    }
    
    # Run workflow (which is synchronous, so wrap in thread)
    result = await asyncio.create_task(asyncio.to_thread(workflow.invoke, state))
    
    # Extract assistant's response
    assistant_message = result["messages"][-1] if result["messages"] else {
        "role": "assistant",
        "content": "I'm here to help you with your FYP!",
        "timestamp": datetime.utcnow().isoformat()
    }
    
    if "timestamp" not in assistant_message:
        assistant_message["timestamp"] = datetime.utcnow().isoformat()
        
    # Update session in DB
    report_generated = bool(result.get("project_report")) and result["current_context"] == "project_report_generation"
    
    update_doc = {
        "messages": result["messages"],
        "project_ideas": result.get("project_ideas", []),
        "selected_project": result.get("selected_project"),
        "project_report": result.get("project_report"),
        "updated_at": datetime.utcnow()
    }
    
    await db.chat_sessions.update_one(
        {"session_id": session_id, "user_id": user_id},
        {"$set": update_doc}
    )
    
    response_data = {
        "session_id": session_id,
        "response": assistant_message["content"],
        "project_ideas": result.get("project_ideas", []),
        "context": result["current_context"],
        "has_project_report": bool(result.get("project_report")),
        "selected_project": result.get("selected_project", {}).get("title") if result.get("selected_project") else None,
        "report_generated": report_generated,
        "report_content": result.get("project_report", {}).get("content") if result.get("project_report") else None
    }
    
    if report_generated:
        response_data["report_status"] = "completed"
        
    return response_data

@router.post("/upload-resume")
async def upload_resume(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    if not file.filename.endswith(('.pdf', '.docx', '.doc')):
        raise HTTPException(status_code=400, detail="Only PDF and DOCX files are supported")
        
    db = get_db()
    if db is None:
        raise HTTPException(status_code=500, detail="Database connection not ready")
        
    user_id = current_user["id"]
    
    try:
        content = await file.read()
        
        if file.filename.endswith('.pdf'):
            resume_text = parse_pdf_resume(content)
        else:
            resume_text = parse_docx_resume(content)
            
        if not resume_text.strip():
            raise HTTPException(status_code=400, detail="Could not extract text from resume")
            
        user_profile = extract_user_profile(resume_text)
        
        # Save profile to User in DB
        from bson import ObjectId
        await db.users.update_one(
            {"_id": ObjectId(user_id)},
            {
                "$set": {
                    "user_profile": user_profile,
                    "updated_at": datetime.utcnow()
                }
            }
        )
        
        # Create a new session for this resume upload
        session_id = str(uuid.uuid4())
        session_data = {
            "session_id": session_id,
            "user_id": user_id,
            "user_profile": user_profile,
            "messages": [
                {
                    "role": "assistant",
                    "content": f"Resume uploaded and parsed successfully! Extracted profile: {user_profile.get('name', 'User')}.",
                    "timestamp": datetime.utcnow().isoformat()
                }
            ],
            "project_ideas": [],
            "selected_project": None,
            "project_report": None,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        await db.chat_sessions.insert_one(session_data)
        
        return {
            "session_id": session_id,
            "user_profile": user_profile,
            "message": "Resume processed successfully. Profile loaded."
        }
    except Exception as e:
        logger.error(f"Resume upload error: {e}")
        raise HTTPException(status_code=500, detail=f"Error processing resume: {str(e)}")

@router.get("/sessions")
async def get_sessions(current_user: dict = Depends(get_current_user)):
    db = get_db()
    if db is None:
        raise HTTPException(status_code=500, detail="Database connection not ready")
        
    user_id = current_user["id"]
    sessions_cursor = db.chat_sessions.find({"user_id": user_id}).sort("updated_at", -1)
    
    sessions_list = []
    async for s in sessions_cursor:
        sessions_list.append({
            "session_id": s["session_id"],
            "messages_count": len(s.get("messages", [])),
            "selected_project": s.get("selected_project", {}).get("title") if s.get("selected_project") else None,
            "has_project_report": bool(s.get("project_report")),
            "created_at": s.get("created_at").isoformat() if isinstance(s.get("created_at"), datetime) else s.get("created_at"),
            "updated_at": s.get("updated_at").isoformat() if isinstance(s.get("updated_at"), datetime) else s.get("updated_at")
        })
        
    return sessions_list

@router.get("/sessions/{session_id}")
async def get_session_info(session_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    if db is None:
        raise HTTPException(status_code=500, detail="Database connection not ready")
        
    user_id = current_user["id"]
    session_data = await db.chat_sessions.find_one({"session_id": session_id, "user_id": user_id})
    
    if not session_data:
        raise HTTPException(status_code=404, detail="Session not found")
        
    return {
        "session_id": session_id,
        "created_at": session_data.get("created_at").isoformat() if isinstance(session_data.get("created_at"), datetime) else session_data.get("created_at"),
        "updated_at": session_data.get("updated_at").isoformat() if isinstance(session_data.get("updated_at"), datetime) else session_data.get("updated_at"),
        "user_profile": session_data.get("user_profile", {}),
        "messages": session_data.get("messages", []),
        "project_ideas": session_data.get("project_ideas", []),
        "has_project_report": bool(session_data.get("project_report")),
        "selected_project": session_data.get("selected_project", {}).get("title") if session_data.get("selected_project") else None,
        "report_content": session_data.get("project_report", {}).get("content") if session_data.get("project_report") else None
    }

@router.get("/sessions/{session_id}/report")
async def get_session_report(session_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    if db is None:
        raise HTTPException(status_code=500, detail="Database connection not ready")
        
    user_id = current_user["id"]
    session_data = await db.chat_sessions.find_one({"session_id": session_id, "user_id": user_id})
    
    if not session_data:
        raise HTTPException(status_code=404, detail="Session not found")
        
    project_report = session_data.get("project_report")
    if not project_report:
        raise HTTPException(status_code=404, detail="No report found for this session")
        
    return {
        "session_id": session_id,
        "project_title": project_report.get("project_title"),
        "generated_date": project_report.get("generated_date"),
        "report_content": project_report.get("content"),
        "selected_project": session_data.get("selected_project")
    }
