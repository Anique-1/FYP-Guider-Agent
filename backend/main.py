# Final Year Project Guidance System
# Updated version with comprehensive text-based reports (no PDF generation)

import os
import json
import asyncio
import logging
from datetime import datetime
from pathlib import Path
from typing import List, Dict, Any, Optional, TypedDict
import uuid

# FastAPI imports
from fastapi import FastAPI, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# LangGraph and LangChain imports
from langgraph.graph import StateGraph, END
from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage, AIMessage, SystemMessage
from langchain_core.tools import tool

# Document processing
import PyPDF2
import docx
from io import BytesIO

# Web scraping and API calls
import requests

from dotenv import load_dotenv
load_dotenv()

# Configuration
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Environment variables
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "your-openai-api-key")
SERP_API_KEY = os.getenv("SERP_API_KEY", "your-serp-api-key")

# Initialize OpenAI
llm = ChatOpenAI(api_key=OPENAI_API_KEY, model="gpt-4", temperature=0.7)

# Create directories
Path("backend/uploads").mkdir(exist_ok=True, parents=True)

# Pydantic models
class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = None
    user_profile: Optional[Dict[str, Any]] = None

# TypedDict for LangGraph state
class FYPGuidanceState(TypedDict):
    messages: List[Dict[str, str]]
    user_profile: Dict[str, Any]
    project_ideas: List[Dict[str, Any]]
    current_context: str
    session_id: str
    search_results: List[Dict[str, Any]]
    selected_project: Optional[Dict[str, Any]]
    project_report: Optional[Dict[str, Any]]

# Simplified web search tool
@tool
def web_search_tool(query: str) -> List[Dict[str, Any]]:
    """Search the web for current information"""
    try:
        # For demo purposes, return mock results
        return [
            {"title": f"Research on {query}", "snippet": f"Latest trends and developments in {query}"},
            {"title": f"{query} industry insights", "snippet": f"Current market analysis for {query}"}
        ]
    except Exception as e:
        logger.error(f"Web search error: {e}")
        return []

def generate_project_suggestions(user_profile: Dict[str, Any], field: str) -> List[Dict[str, Any]]:
    """Generate project suggestions based on user profile"""
    
    context = f"""
    User Profile:
    - Field: {user_profile.get('field', field)}
    - Skills: {', '.join(user_profile.get('skills', []))}
    - Experience Level: {user_profile.get('experience_level', 'beginner')}
    - Interests: {', '.join(user_profile.get('interests', []))}
    """
    
    prompt = f"""Generate 3 innovative Final Year Project ideas based on this profile.
    
    {context}
    
    Return as JSON array with format:
    [{{
        "title": "Project Title",
        "description": "Brief description",
        "technologies": ["tech1", "tech2"],
        "timeline": "6 months",
        "difficulty": "Intermediate",
        "real_world_impact": "Impact description"
    }}]"""
    
    try:
        response = llm.invoke([HumanMessage(content=prompt)])
        content = response.content.strip()
        if content.startswith("```json"):
            content = content[7:-3].strip()
        elif content.startswith("```"):
            content = content[3:-3].strip()
            
        project_data = json.loads(content)
        
        projects = []
        for project in project_data:
            project_dict = {
                "title": project.get("title", "Untitled Project"),
                "description": project.get("description", ""),
                "field": field,
                "difficulty": project.get("difficulty", "Intermediate"),
                "technologies": project.get("technologies", []),
                "timeline": project.get("timeline", "6 months"),
                "real_world_impact": project.get("real_world_impact", ""),
                "research_sources": []
            }
            projects.append(project_dict)
        
        return projects
    except Exception as e:
        logger.error(f"Project generation error: {e}")
        return [{
            "title": "Smart Campus Management System",
            "description": "A comprehensive system for managing campus resources and student activities.",
            "field": field,
            "difficulty": "Intermediate",
            "technologies": ["Python", "FastAPI", "React", "PostgreSQL"],
            "timeline": "6 months",
            "real_world_impact": "Improves campus efficiency and student experience",
            "research_sources": []
        }]

def generate_comprehensive_project_report(project: Dict[str, Any], user_profile: Dict[str, Any]) -> str:
    """Generate a comprehensive project report as formatted text"""
    
    prompt = f"""
    Generate a comprehensive Final Year Project report for:
    
    Project: {project['title']}
    Description: {project['description']}
    Technologies: {', '.join(project.get('technologies', []))}
    Field: {project.get('field', 'Computer Science')}
    Student Profile: {user_profile.get('field', 'Computer Science')} student with {user_profile.get('experience_level', 'intermediate')} experience
    
    Create a detailed, comprehensive report with proper formatting using markdown. Include ALL of these sections:
    
    1. Executive Summary
    2. Problem Statement
    3. Literature Review & Background Research
    4. Methodology & Approach
    5. System Architecture & Design
    6. Technical Specifications
    7. Implementation Plan (with detailed phases, timelines, deliverables, and milestones)
    8. Resource Requirements
    9. Risk Assessment & Mitigation
    10. Testing Strategy & Quality Assurance
    11. Deployment Plan
    12. Evaluation Metrics & Success Criteria
    13. Future Enhancements & Scalability
    14. References & Research Sources
    
    Make it comprehensive, technical, and professionally formatted with headers, bullet points, and detailed explanations for each section. Each section should be substantial and informative.
    """
    
    try:
        response = llm.invoke([HumanMessage(content=prompt)])
        return response.content
        
    except Exception as e:
        logger.error(f"Project report generation error: {e}")
        # Return a comprehensive fallback report
        return f"""# Comprehensive Final Year Project Report
## {project['title']}

### ✅ Executive Summary & Problem Statement
This project addresses critical challenges in {project.get('field', 'technology')} by developing {project['title']}. The solution aims to {project.get('description', 'provide innovative technology solutions')}.

**Problem Statement**: Current systems lack efficient solutions for the challenges addressed by this project. This FYP will develop a comprehensive system to bridge these gaps.

### ✅ Literature Review & Methodology
**Background Research**: Extensive review of current technologies and methodologies in {project.get('field', 'the domain')}.

**Methodology**: Agile development approach with iterative design, implementation, and testing phases.

### ✅ System Architecture & Technical Specifications
**Architecture**: Multi-tier architecture with:
- Frontend: Modern web interface
- Backend: RESTful API services
- Database: Relational database design
- Integration: Third-party service integration

**Technologies**: {', '.join(project.get('technologies', ['Python', 'React', 'PostgreSQL']))}

### ✅ Implementation Plan with Phases & Milestones

**Phase 1: Planning & Design (4 weeks)**
- Requirements analysis and specification
- System design and architecture
- UI/UX mockups and prototypes
- Technology stack finalization
- **Milestone**: Design approval and technical specification completion

**Phase 2: Core Development (8 weeks)**
- Database design and implementation
- Backend API development
- Core functionality implementation
- Integration with external services
- **Milestone**: Core system functionality complete

**Phase 3: Frontend Development (4 weeks)**
- User interface implementation
- Frontend-backend integration
- User experience optimization
- Responsive design implementation
- **Milestone**: Complete user interface ready

**Phase 4: Testing & Quality Assurance (3 weeks)**
- Unit testing and integration testing
- Performance testing and optimization
- Security testing and vulnerability assessment
- User acceptance testing
- **Milestone**: System fully tested and validated

**Phase 5: Deployment & Documentation (3 weeks)**
- Production environment setup
- System deployment and configuration
- Comprehensive documentation
- User manual and training materials
- **Milestone**: System deployed and documented

### ✅ Resource Requirements & Risk Assessment
**Resources Needed**:
- Development environment and tools
- Testing devices and platforms
- Cloud hosting and storage services
- Third-party API access

**Risk Assessment**:
- Technical risks: Complexity management, integration challenges
- Timeline risks: Scope creep, unexpected technical issues
- **Mitigation**: Regular progress reviews, backup implementation plans

### ✅ Testing Strategy & Deployment Plan
**Testing Strategy**:
- Unit testing for individual components
- Integration testing for system components
- Performance testing under load
- Security testing and vulnerability assessment
- User acceptance testing with stakeholders

**Deployment Plan**:
- Staging environment for pre-production testing
- Gradual rollout with monitoring
- Production deployment with backup procedures
- Post-deployment monitoring and support

### ✅ Evaluation Metrics & Future Enhancements
**Success Metrics**:
- System performance benchmarks
- User satisfaction scores
- Feature completeness assessment
- Security and reliability metrics

**Future Enhancements**:
- Advanced analytics and reporting
- Mobile application development
- AI/ML integration for enhanced features
- Scalability improvements for larger user base

---

**Project Timeline**: {project.get('timeline', '6 months')}
**Difficulty Level**: {project.get('difficulty', 'Intermediate')}
**Real-world Impact**: {project.get('real_world_impact', 'Significant positive impact on target domain')}

**Report Generated**: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}
"""

# Resume parsing functions
def parse_pdf_resume(file_content: bytes) -> str:
    """Extract text from PDF resume"""
    try:
        pdf_reader = PyPDF2.PdfReader(BytesIO(file_content))
        text = ""
        for page in pdf_reader.pages:
            text += page.extract_text() + "\n"
        return text
    except Exception as e:
        logger.error(f"PDF parsing error: {e}")
        return ""

def parse_docx_resume(file_content: bytes) -> str:
    """Extract text from DOCX resume"""
    try:
        doc = docx.Document(BytesIO(file_content))
        text = ""
        for paragraph in doc.paragraphs:
            text += paragraph.text + "\n"
        return text
    except Exception as e:
        logger.error(f"DOCX parsing error: {e}")
        return ""

def extract_user_profile(resume_text: str) -> Dict[str, Any]:
    """Extract user profile information from resume text using LLM"""
    prompt = f"""
    Analyze this resume and extract information in JSON format:
    {{
        "name": "Full name",
        "field": "Primary field of study/work",
        "education_level": "Bachelors/Masters/PhD",
        "major": "Academic major",
        "skills": ["technical skills"],
        "experience_level": "Beginner/Intermediate/Advanced",
        "interests": ["inferred interests"],
        "programming_languages": ["programming languages"],
        "projects": ["past projects"],
        "certifications": ["certifications"]
    }}
    
    Resume Text:
    {resume_text}
    
    Respond with valid JSON only.
    """
    
    try:
        response = llm.invoke([HumanMessage(content=prompt)])
        content = response.content.strip()
        if content.startswith("```json"):
            content = content[7:-3].strip()
        elif content.startswith("```"):
            content = content[3:-3].strip()
            
        profile = json.loads(content)
        return profile
    except Exception as e:
        logger.error(f"Profile extraction error: {e}")
        return {
            "name": "Unknown",
            "field": "computer science",
            "education_level": "Bachelors",
            "major": "Computer Science",
            "skills": [],
            "experience_level": "Beginner",
            "interests": [],
            "programming_languages": [],
            "projects": [],
            "certifications": []
        }

def is_report_generation_request(message: str) -> bool:
    """Determine if the user is requesting report generation"""
    message_lower = message.lower()
    report_keywords = [
        "generate report", "create report", "project report", 
        "detailed report", "comprehensive report", "report for",
        "make report", "build report", "develop report",
        "report on", "report about", "generate documentation",
        "complete report", "full report"
    ]
    return any(keyword in message_lower for keyword in report_keywords)

def extract_project_from_message(message: str, project_ideas: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Extract or create project information from user message"""
    message_lower = message.lower()
    
    # Look for existing project ideas first
    for project in project_ideas:
        if project["title"].lower() in message_lower:
            return project
    
    # Try to extract project name from message
    import re
    patterns = [
        r"generate (?:a )?(?:comprehensive |complete |full |detailed )?report (?:of|for|on|about)\s+(.+)",
        r"create (?:a )?(?:comprehensive |complete |full |detailed )?report (?:of|for|on|about)\s+(.+)",
        r"(?:detailed|comprehensive|complete|full) report (?:of|for|on|about)\s+(.+)",
        r"report (?:of|for|on|about)\s+(.+)"
    ]
    
    for pattern in patterns:
        match = re.search(pattern, message_lower)
        if match:
            project_title = match.group(1).strip().rstrip(".!?").title()
            return {
                "title": project_title,
                "description": f"A comprehensive project focusing on {project_title.lower()}",
                "field": "computer science",
                "technologies": ["Python", "FastAPI", "React", "Database"],
                "timeline": "6 months",
                "difficulty": "Intermediate",
                "real_world_impact": f"Addresses real-world challenges in {project_title.lower()}"
            }
    
    # Fallback: treat the whole message as project context
    return {
        "title": "Custom FYP Project",
        "description": f"Project based on user requirements: {message}",
        "field": "computer science", 
        "technologies": ["Python", "FastAPI", "React", "Database"],
        "timeline": "6 months",
        "difficulty": "Intermediate",
        "real_world_impact": "Addresses specific user requirements and real-world challenges"
    }

# LangGraph workflow
def create_fyp_workflow():
    """Create the FYP guidance workflow using LangGraph"""

    def analyze_query(state: FYPGuidanceState) -> FYPGuidanceState:
        """Analyze user query and determine next steps"""
        try:
            last_message = state["messages"][-1] if state["messages"] else {}
            user_message = last_message.get("content", "").lower()

            # Determine intent with improved detection
            if is_report_generation_request(user_message):
                state["current_context"] = "project_report_generation"
                logger.info(f"Detected report generation request: {user_message}")
            elif "project idea" in user_message or "suggest" in user_message:
                state["current_context"] = "project_generation"
            else:
                state["current_context"] = "general_chat"
                
        except Exception as e:
            logger.error(f"analyze_query error: {e}")
        return state

    def generate_response(state: FYPGuidanceState) -> FYPGuidanceState:
        """Generate appropriate response based on context"""
        try:
            last_message = state["messages"][-1] if state["messages"] else {}
            user_message = last_message.get("content", "")

            if state["current_context"] == "project_report_generation":
                # Extract project information
                selected_project = extract_project_from_message(user_message, state.get("project_ideas", []))
                state["selected_project"] = selected_project
                
                # Generate comprehensive project report as text
                project_report_text = generate_comprehensive_project_report(selected_project, state["user_profile"])
                
                # Store the report content
                state["project_report"] = {
                    "content": project_report_text,
                    "project_title": selected_project['title'],
                    "generated_date": datetime.now().isoformat()
                }
                
                logger.info(f"Comprehensive report generated for project: {selected_project['title']}")
                
                # Create response with success indicators and report sections
                response_content = f"""# 🎉 Comprehensive Project Report Generated Successfully!

**Project**: {selected_project['title']}

**Report Status**: ✅ **COMPLETE - Comprehensive Analysis Ready**

I've successfully generated a detailed, comprehensive project report that includes:

✅ **Executive Summary & Problem Statement**
✅ **Literature Review & Methodology** 
✅ **System Architecture & Technical Specifications**
✅ **Implementation Plan with Phases & Milestones**
✅ **Resource Requirements & Risk Assessment**
✅ **Testing Strategy & Deployment Plan**
✅ **Evaluation Metrics & Future Enhancements**
✅ **Complete Technical Documentation**

---

{project_report_text}

---

**📋 Report Summary**:
- **Project Title**: {selected_project['title']}
- **Timeline**: {selected_project.get('timeline', '6 months')}
- **Technologies**: {', '.join(selected_project.get('technologies', []))}
- **Difficulty**: {selected_project.get('difficulty', 'Intermediate')}
- **Generated On**: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}

**✅ Your comprehensive FYP report is complete!** This detailed analysis covers all aspects needed to successfully implement your Final Year Project.

Would you like me to explain any specific section in more detail or help you with implementation guidance?"""

            elif state["current_context"] == "project_generation":
                # Generate project ideas
                field = state["user_profile"].get("field", "computer science")
                projects = generate_project_suggestions(state["user_profile"], field)
                state["project_ideas"] = projects

                # Create response
                response_content = "Based on your profile and current industry trends, here are innovative FYP ideas:\n\n"
                for i, project in enumerate(projects, 1):
                    response_content += f"**{i}. {project['title']}**\n"
                    response_content += f"   {project['description']}\n"
                    response_content += f"   **Technologies**: {', '.join(project['technologies'])}\n"
                    response_content += f"   **Timeline**: {project['timeline']}\n"
                    response_content += f"   **Impact**: {project['real_world_impact']}\n\n"
                
                response_content += "💡 **Want a comprehensive project report?** Just say 'generate complete report for [project name]' and I'll create a detailed implementation guide!"

            else:
                # General question answering
                prompt = f"""
                You are an expert FYP guidance counselor. Answer the student's question helpfully.

                User Profile: {json.dumps(state["user_profile"])}
                Student Question: {user_message}

                Provide a comprehensive, helpful response with specific recommendations.
                """

                response = llm.invoke([HumanMessage(content=prompt)])
                response_content = response.content

            # Add response to messages
            state["messages"].append({
                "role": "assistant",
                "content": response_content,
                "timestamp": datetime.now().isoformat()
            })
            
        except Exception as e:
            logger.error(f"generate_response error: {e}")
            # Add fallback response
            state["messages"].append({
                "role": "assistant", 
                "content": "I'm here to help with your FYP guidance! I can suggest projects, generate comprehensive project reports, or answer questions.",
                "timestamp": datetime.now().isoformat()
            })
        return state
    
    # Create the workflow graph
    workflow = StateGraph(FYPGuidanceState)
    
    # Add nodes
    workflow.add_node("analyze_query", analyze_query)
    workflow.add_node("generate_response", generate_response)
    
    # Add edges
    workflow.add_edge("analyze_query", "generate_response")
    workflow.add_edge("generate_response", END)
    
    # Set entry point
    workflow.set_entry_point("analyze_query")
    
    return workflow.compile()

# FastAPI Application
app = FastAPI(title="FYP Guidance System", version="2.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global variables for session management
sessions = {}
workflow = create_fyp_workflow()

@app.get("/")
async def root():
    """Root endpoint with system information"""
    return {
        "message": "FYP Guidance System API",
        "version": "2.0.0",
        "status": "active",
        "features": [
            "Resume parsing and analysis",
            "AI-powered project suggestions", 
            "Comprehensive text-based project reports",
            "Interactive chat guidance",
            "Detailed implementation planning"
        ]
    }

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "services": {
            "openai": "connected" if OPENAI_API_KEY != "your-openai-api-key" else "not configured",
            "serp_api": "connected" if SERP_API_KEY != "your-serp-api-key" else "not configured"
        }
    }

@app.post("/upload-resume")
async def upload_resume(file: UploadFile = File(...)):
    """Upload and parse resume to extract user profile"""
    
    if not file.filename.endswith(('.pdf', '.docx', '.doc')):
        raise HTTPException(status_code=400, detail="Only PDF and DOCX files are supported")
    
    try:
        # Read file content
        content = await file.read()
        
        # Parse based on file type
        if file.filename.endswith('.pdf'):
            resume_text = parse_pdf_resume(content)
        else:
            resume_text = parse_docx_resume(content)
        
        if not resume_text.strip():
            raise HTTPException(status_code=400, detail="Could not extract text from resume")
        
        # Extract user profile
        user_profile = extract_user_profile(resume_text)
        
        # Create new session
        session_id = str(uuid.uuid4())
        sessions[session_id] = {
            "user_profile": user_profile,
            "messages": [],
            "project_ideas": [],
            "selected_project": None,
            "project_report": None,
            "created_at": datetime.now().isoformat()
        }
        
        return {
            "session_id": session_id,
            "user_profile": user_profile,
            "message": "Resume processed successfully. You can now ask for project suggestions, generate comprehensive project reports, or get guidance."
        }
        
    except Exception as e:
        logger.error(f"Resume upload error: {e}")
        raise HTTPException(status_code=500, detail=f"Error processing resume: {str(e)}")

@app.post("/chat")
async def chat(request: ChatRequest):
    """Chat endpoint for FYP guidance"""
    
    try:
        # Get or create session
        session_id = request.session_id or str(uuid.uuid4())
        
        if session_id not in sessions:
            sessions[session_id] = {
                "user_profile": request.user_profile or {},
                "messages": [],
                "project_ideas": [],
                "selected_project": None,
                "project_report": None,
                "created_at": datetime.now().isoformat()
            }
        
        session_data = sessions[session_id]
        
        # Add user message to session
        session_data["messages"].append({
            "role": "user",
            "content": request.message,
            "timestamp": datetime.now().isoformat()
        })
        
        # Create state for workflow
        state: FYPGuidanceState = {
            "messages": session_data["messages"],
            "user_profile": session_data["user_profile"],
            "project_ideas": session_data["project_ideas"],
            "current_context": "",
            "session_id": session_id,
            "search_results": [],
            "selected_project": session_data.get("selected_project"),
            "project_report": session_data.get("project_report")
        }
        
        # Run workflow
        result = await asyncio.create_task(asyncio.to_thread(workflow.invoke, state))
        
        # Update session data
        sessions[session_id] = {
            "user_profile": result["user_profile"],
            "messages": result["messages"],
            "project_ideas": result["project_ideas"],
            "selected_project": result.get("selected_project"),
            "project_report": result.get("project_report"),
            "search_results": result["search_results"],
            "created_at": session_data["created_at"],
            "updated_at": datetime.now().isoformat()
        }
        
        # Get the latest assistant message
        assistant_message = result["messages"][-1] if result["messages"] else {}

        # Check if a report was generated in this response
        report_generated = bool(result.get("project_report")) and result["current_context"] == "project_report_generation"
        
        # Prepare response
        response_data = {
            "session_id": session_id,
            "response": assistant_message.get("content", "I'm here to help with your FYP guidance!"),
            "project_ideas": result["project_ideas"],
            "context": result["current_context"],
            "has_project_report": bool(result.get("project_report")),
            "selected_project": result.get("selected_project", {}).get("title") if result.get("selected_project") else None,
            "report_generated": report_generated,
            "report_content": result.get("project_report", {}).get("content") if result.get("project_report") else None
        }

        # Add success flag for frontend to detect report completion
        if report_generated:
            response_data["report_status"] = "completed"
        
        return response_data

    except Exception as e:
        logger.error(f"Chat endpoint error: {e}")
        raise HTTPException(status_code=500, detail=f"Error processing chat request: {str(e)}")

@app.get("/sessions/{session_id}")
async def get_session_info(session_id: str):
    """Get information about a specific session"""
    
    if session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    
    session_data = sessions[session_id]
    
    return {
        "session_id": session_id,
        "created_at": session_data.get("created_at"),
        "updated_at": session_data.get("updated_at"),
        "user_profile": session_data.get("user_profile", {}),
        "project_ideas_count": len(session_data.get("project_ideas", [])),
        "has_project_report": bool(session_data.get("project_report")),
        "selected_project": session_data.get("selected_project", {}).get("title") if session_data.get("selected_project") else None,
        "message_count": len(session_data.get("messages", []))
    }

@app.get("/sessions/{session_id}/report")
async def get_session_report(session_id: str):
    """Get the generated report for a session"""
    
    if session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    
    session_data = sessions[session_id]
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

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)