from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
from datetime import datetime

class MessageSchema(BaseModel):
    role: str  # 'user' or 'assistant'
    content: str
    timestamp: str  # ISO timestamp string

class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = None
    # Option to override user profile for this chat message (fallback)
    user_profile: Optional[Dict[str, Any]] = None

class ChatSessionResponse(BaseModel):
    session_id: str
    user_id: str
    messages: List[MessageSchema]
    project_ideas: List[Dict[str, Any]] = []
    selected_project: Optional[Dict[str, Any]] = None
    project_report: Optional[Dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime
