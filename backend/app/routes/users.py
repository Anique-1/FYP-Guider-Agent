from fastapi import APIRouter, Depends, HTTPException
from app.models.user import UserResponse, UserProfileUpdate
from app.auth.utils import get_current_user
from app.database import get_db
from datetime import datetime

router = APIRouter(prefix="/users", tags=["users"])

@router.get("/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return current_user

@router.put("/me", response_model=UserResponse)
async def update_me(profile_data: UserProfileUpdate, current_user: dict = Depends(get_current_user)):
    db = get_db()
    if db is None:
        raise HTTPException(status_code=500, detail="Database connection not ready")
    
    # Construct update query
    update_fields = {}
    
    if profile_data.name is not None:
        update_fields["name"] = profile_data.name
        
    # Profile sub-fields
    for field, value in profile_data.dict(exclude_unset=True).items():
        if field == "name":
            continue
        update_fields[f"user_profile.{field}"] = value
        
    if not update_fields:
        return current_user
        
    update_fields["updated_at"] = datetime.utcnow()
    
    # Update in DB
    from bson import ObjectId
    await db.users.update_one(
        {"_id": ObjectId(current_user["id"])},
        {"$set": update_fields}
    )
    
    # Fetch updated user
    updated_user = await db.users.find_one({"_id": ObjectId(current_user["id"])})
    updated_user["id"] = str(updated_user["_id"])
    return updated_user

@router.get("/dashboard")
async def get_dashboard(current_user: dict = Depends(get_current_user)):
    db = get_db()
    if db is None:
        raise HTTPException(status_code=500, detail="Database connection not ready")
        
    user_id = current_user["id"]
    
    # Get total chat sessions count
    chat_sessions_count = await db.chat_sessions.count_documents({"user_id": user_id})
    
    # Get sessions list (recent 5)
    recent_sessions_cursor = db.chat_sessions.find({"user_id": user_id}).sort("updated_at", -1).limit(5)
    recent_sessions = []
    async for s in recent_sessions_cursor:
        recent_sessions.append({
            "session_id": s["session_id"],
            "messages_count": len(s.get("messages", [])),
            "selected_project": s.get("selected_project", {}).get("title") if s.get("selected_project") else None,
            "has_report": bool(s.get("project_report")),
            "updated_at": s.get("updated_at").isoformat() if isinstance(s.get("updated_at"), datetime) else s.get("updated_at")
        })
        
    # Check if resume uploaded (skills list is not empty)
    resume_uploaded = len(current_user.get("user_profile", {}).get("skills", [])) > 0
    
    # Get total reports generated count
    reports_count = await db.chat_sessions.count_documents({
        "user_id": user_id,
        "project_report": {"$ne": None}
    })
    
    return {
        "user_name": current_user["name"],
        "email": current_user["email"],
        "chat_sessions_count": chat_sessions_count,
        "reports_count": reports_count,
        "resume_uploaded": resume_uploaded,
        "recent_sessions": recent_sessions,
        "skills_count": len(current_user.get("user_profile", {}).get("skills", []))
    }
