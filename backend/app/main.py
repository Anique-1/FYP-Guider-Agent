from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from app.database import connect_to_mongo, close_mongo_connection
from app.routes.auth import router as auth_router
from app.routes.users import router as users_router
from app.routes.chat import router as chat_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Connect to MongoDB
    await connect_to_mongo()
    yield
    # Disconnect from MongoDB
    await close_mongo_connection()

app = FastAPI(
    title="FYP Guidance System",
    version="2.0.0",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth_router)
app.include_router(users_router)
app.include_router(chat_router)

@app.get("/")
async def root():
    return {
        "message": "FYP Guidance System API - Modular and Secure",
        "version": "2.0.0",
        "status": "active",
        "features": [
            "User registration and JWT login",
            "Persistent profile management",
            "AI-powered project suggestions and report generation",
            "MongoDB chat history preservation"
        ]
    }
