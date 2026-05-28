from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional, Any
from datetime import datetime

class UserProfile(BaseModel):
    name: Optional[str] = ""
    field: Optional[str] = "computer science"
    education_level: Optional[str] = "Bachelors"
    major: Optional[str] = "Computer Science"
    skills: List[str] = Field(default_factory=list)
    experience_level: Optional[str] = "Beginner"
    interests: List[str] = Field(default_factory=list)
    programming_languages: List[str] = Field(default_factory=list)
    projects: List[str] = Field(default_factory=list)
    certifications: List[str] = Field(default_factory=list)

class UserProfileUpdate(BaseModel):
    name: Optional[str] = None
    field: Optional[str] = None
    education_level: Optional[str] = None
    major: Optional[str] = None
    skills: Optional[List[str]] = None
    experience_level: Optional[str] = None
    interests: Optional[List[str]] = None
    programming_languages: Optional[List[str]] = None
    projects: Optional[List[str]] = None
    certifications: Optional[List[str]] = None

class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=6)
    name: str = Field(..., min_length=2)

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: EmailStr
    name: str
    user_profile: UserProfile
    created_at: datetime
    updated_at: datetime

    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None
