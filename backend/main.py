
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Create FastAPI application
app = FastAPI(
    title="MeetMind AI",
    description="Intelligent Meeting-to-Execution Platform",
    version="1.0.0"
)

# Allow React frontend to communicate with backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Home route
@app.get("/")
def home():
    return {
        "message": "Welcome to MeetMind AI!",
        "status": "Backend is running"
    }

# Health check API
@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "MeetMind AI"
    }
