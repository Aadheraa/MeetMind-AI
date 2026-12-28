from logging import info
import subprocess
from fastapi import FastAPI, UploadFile, File, HTTPException
from pathlib import Path
from uuid import uuid4
from fastapi.middleware.cors import CORSMiddleware
from faster_whisper import WhisperModel
from fastapi import Path as APIPath
from datetime import datetime, timezone
from ollama_service import analyze_meeting
from pydantic import BaseModel
from typing import Optional

class ActionItemCreate(BaseModel):
    task: str
    owner: Optional[str] = None
    deadline: Optional[str] = None


class ActionItemStatusUpdate(BaseModel):
    status: str

from database import (
    delete_action_item,
    init_db,
    create_meeting,
    update_meeting_transcript,
    get_meeting,
    get_all_meetings,
    save_meeting_analysis,
    get_meeting_analysis,
    create_action_item,
    get_action_items,
    get_all_action_items,
    update_action_item_status,
    update_action_item,
    delete_meeting
)

import subprocess
import json

def get_media_duration(file_path):
    try:
        result = subprocess.run(
            [
                "ffprobe",
                "-v", "error",
                "-show_entries", "format=duration",
                "-of", "json",
                file_path
            ],
            capture_output=True,
            text=True,
            check=True
        )

        data = json.loads(result.stdout)
        return float(data["format"]["duration"])

    except Exception as e:
        print(f"Could not extract media duration: {e}")
        return 0.0

# Create FastAPI application
app = FastAPI(
    title="MeetMind AI",
    description="Intelligent Meeting-to-Execution Platform",
    version="1.0.0"
)

# Initialize database when backend starts
init_db()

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

# Audio upload configuration

UPLOAD_DIR = Path(__file__).resolve().parent / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_EXTENSIONS = {
    ".mp3", ".wav", ".m4a", ".webm",
    ".mp4", ".mov", ".mkv"
}

AUDIO_EXTENSIONS = {
    ".mp3", ".wav", ".m4a", ".webm"
}

VIDEO_EXTENSIONS = {
    ".mp4", ".mov", ".mkv"
}

MAX_FILE_SIZE = 100 * 1024 * 1024  # 100 MB


@app.post("/api/meetings/upload")
async def upload_meeting(file: UploadFile = File(...)):

    original_filename = file.filename or "meeting"
    extension = Path(original_filename).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported audio or video format."
        )

    # Generate unique IDs and filenames
    meeting_id = uuid4().hex
    stored_filename = f"{uuid4().hex}{extension}"
    file_path = UPLOAD_DIR / stored_filename

    total_size = 0

    try:
        with file_path.open("wb") as buffer:
            while True:
                chunk = await file.read(1024 * 1024)

                if not chunk:
                    break

                total_size += len(chunk)

                if total_size > MAX_FILE_SIZE:
                    raise HTTPException(
                        status_code=413,
                        detail="File size exceeds 100 MB."
                    )

                buffer.write(chunk)

        if total_size == 0:
            raise HTTPException(
                status_code=400,
                detail="Uploaded file is empty."
            )

        # Determine audio or video
        media_type = (
            "video" if extension in VIDEO_EXTENSIONS
            else "audio"
        )

        # Extract actual media duration
        duration_seconds = get_media_duration(str(file_path))

        # Save meeting details in SQLite
        create_meeting(
            meeting_id=meeting_id,
            filename=original_filename,
            stored_filename=stored_filename,
            media_type=media_type,
            file_size=total_size,
            duration_seconds=duration_seconds,
            created_at=datetime.now(timezone.utc).isoformat()
        )

        return {
            "message": "Meeting uploaded successfully!",
            "meeting_id": meeting_id,
            "filename": original_filename,
            "stored_filename": stored_filename,
            "media_type": media_type,
            "file_size": total_size,
            "duration_seconds": duration_seconds,
            "status": "uploaded"
        }

    except HTTPException:
        if file_path.exists():
            file_path.unlink()
        raise

    except Exception as error:
        print("UPLOAD ERROR:", repr(error))

        if file_path.exists():
            file_path.unlink()

        raise HTTPException(
            status_code=500,
            detail=f"Could not save meeting: {str(error)}"
        )

    finally:
        await file.close()

def extract_audio_from_video(video_path: Path) -> Path:

    audio_path = UPLOAD_DIR / f"{uuid4().hex}.wav"

    command = [
        "ffmpeg",
        "-nostdin",
        "-y",
        "-i", str(video_path),
        "-map", "0:a:0",
        "-vn",
        "-ac", "1",
        "-ar", "16000",
        "-c:a", "pcm_s16le",
        "-t", "3600",
        str(audio_path)
    ]

    try:
        result = subprocess.run(
            command,
            capture_output=True,
            text=True,
            timeout=3600
        )

        if result.returncode != 0:
            raise RuntimeError("Could not extract audio from video.")

        if not audio_path.exists() or audio_path.stat().st_size == 0:
            raise RuntimeError("No audio stream found in video.")

        return audio_path

    except Exception:
        if audio_path.exists():
            audio_path.unlink()
        raise

# Whisper model configuration
whisper_model = None


def get_whisper_model():
    global whisper_model

    if whisper_model is None:
        whisper_model = WhisperModel(
            "base",
            device="cpu",
            compute_type="int8"
        )

    return whisper_model


@app.post("/api/meetings/transcribe/{meeting_id}")
def transcribe_meeting(meeting_id: str):

    # Retrieve meeting from database
    meeting = get_meeting(meeting_id)

    if not meeting:
        raise HTTPException(
            status_code=404,
            detail="Meeting not found."
        )

    filename = meeting["stored_filename"]
    extension = Path(filename).suffix.lower()
    file_path = UPLOAD_DIR / filename

    if not file_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Meeting file not found."
        )

    extracted_audio = None

    try:
        # Extract audio if the recording is a video
        if extension in VIDEO_EXTENSIONS:
            extracted_audio = extract_audio_from_video(file_path)
            audio_path = extracted_audio
        else:
            audio_path = file_path

        # Load Whisper model
        model = get_whisper_model()

        segments, info = model.transcribe(
            str(audio_path),
            beam_size=5,
            vad_filter=False
        )

        segments = list(segments)

        transcript = " ".join(
            segment.text.strip()
            for segment in segments
        )

        if not transcript:
            raise HTTPException(
                status_code=422,
                detail="No speech detected in the recording."
            )

        # Update transcript in SQLite
        update_meeting_transcript(
            meeting_id=meeting_id,
            transcript=transcript,
            language=info.language
        )

        return {
            "message": "Transcription completed successfully!",
            "meeting_id": meeting_id,
            "filename": meeting["filename"],
            "media_type": meeting["media_type"],
            "language": info.language,
            "language_probability": round(
                info.language_probability, 3
            ),
            "transcript": transcript,
            "status": "transcribed"
        }

    except HTTPException:
        raise

    except subprocess.TimeoutExpired:
        raise HTTPException(
            status_code=408,
            detail="Video processing timed out."
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Transcription failed: {str(error)}"
        )

    finally:
        if extracted_audio and extracted_audio.exists():
            extracted_audio.unlink()


# Get all saved meetings
@app.get("/api/meetings")
def list_meetings():

    meetings = get_all_meetings()

    return {
        "total_meetings": len(meetings),
        "meetings": meetings
    }


# Get one meeting using its ID
@app.get("/api/meetings/{meeting_id}")
def get_meeting_details(meeting_id: str):

    meeting = get_meeting(meeting_id)

    if not meeting:
        raise HTTPException(
            status_code=404,
            detail="Meeting not found."
        )

    return meeting


@app.post("/api/meetings/analyze/{meeting_id}")
def analyze_meeting_endpoint(meeting_id: str):

    # 1. Retrieve meeting from database
    meeting = get_meeting(meeting_id)

    if not meeting:
        raise HTTPException(
            status_code=404,
            detail="Meeting not found."
        )

    # 2. Check whether transcript exists
    transcript = meeting.get("transcript", "")

    if not transcript or not transcript.strip():
        raise HTTPException(
            status_code=409,
            detail="Meeting has not been transcribed yet."
        )

    try:
        # 3. Send transcript to Ollama
        analysis = analyze_meeting(transcript)

        # 4. Validate the response structure
        required_keys = {
            "summary",
            "key_points",
            "decisions",
            "action_items"
        }

        if not isinstance(analysis, dict) or not required_keys.issubset(analysis):
            raise HTTPException(
                status_code=502,
                detail="AI returned an incomplete analysis."
            )

        # 5. Generate timestamp
        generated_at = datetime.now(timezone.utc).isoformat()

        # 6. Save analysis in SQLite
        save_meeting_analysis(
            meeting_id=meeting_id,
            analysis=analysis,
            generated_at=generated_at
        )

        # Save AI-generated action items into the action_items table
        for item in analysis["action_items"]:

            create_action_item(
                meeting_id=meeting_id,
                task=item["task"],
                owner=item.get("owner", "Not specified"),
                deadline=item.get("deadline")
            )

        # 7. Return results
        return {
            "message": "Meeting analyzed successfully!",
            "meeting_id": meeting_id,
            "analysis": analysis,
            "generated_at": generated_at
        }

    except HTTPException:
        raise

    except RuntimeError as error:
        raise HTTPException(
            status_code=503,
            detail=str(error)
        )

@app.get("/api/meetings/{meeting_id}/analysis")
def get_meeting_analysis_endpoint(meeting_id: str):

    meeting = get_meeting(meeting_id)

    if not meeting:
        raise HTTPException(
            status_code=404,
            detail="Meeting not found."
        )

    analysis = get_meeting_analysis(meeting_id)

    if not analysis:
        raise HTTPException(
            status_code=404,
            detail="Meeting analysis not found."
        )

    return {
        "meeting_id": meeting_id,
        "analysis": analysis
    }

@app.post("/api/meetings/{meeting_id}/action-items")
def create_action_item_endpoint(
    meeting_id: str,
    item: ActionItemCreate
):
    meeting = get_meeting(meeting_id)

    if not meeting:
        raise HTTPException(
            status_code=404,
            detail="Meeting not found."
        )

    if not item.task.strip():
        raise HTTPException(
            status_code=400,
            detail="Task cannot be empty."
        )

    task_id = create_action_item(
        meeting_id=meeting_id,
        task=item.task.strip(),
        owner=item.owner,
        deadline=item.deadline
    )

    return {
        "message": "Action item created successfully!",
        "task_id": task_id
    }

class ActionItemUpdate(BaseModel):
    task: str
    owner: Optional[str] = None
    deadline: Optional[str] = None


@app.put("/api/action-items/{task_id}")
def edit_action_item(task_id: str, item: ActionItemUpdate):

    if not item.task.strip():
        raise HTTPException(
            status_code=400,
            detail="Task description cannot be empty."
        )

    updated = update_action_item(
        task_id=task_id,
        task=item.task,
        owner=item.owner,
        deadline=item.deadline
    )

    if not updated:
        raise HTTPException(
            status_code=404,
            detail="Action item not found."
        )

    return {
        "message": "Action item updated successfully",
        "task_id": task_id
    }

@app.delete("/api/action-items/{task_id}")
def delete_action_item_endpoint(task_id: str):

    deleted = delete_action_item(task_id)

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Action item not found."
        )

    return {
        "message": "Action item deleted successfully!",
        "task_id": task_id
    }

@app.get("/api/meetings/{meeting_id}/action-items")
def get_action_items_endpoint(meeting_id: str):

    meeting = get_meeting(meeting_id)

    if not meeting:
        raise HTTPException(
            status_code=404,
            detail="Meeting not found."
        )

    items = get_action_items(meeting_id)

    return {
        "meeting_id": meeting_id,
        "total_items": len(items),
        "action_items": items
    }

@app.patch("/api/action-items/{task_id}/status")
def update_action_item_status_endpoint(
    task_id: str,
    update: ActionItemStatusUpdate
):

    allowed_statuses = [
        "Pending",
        "In Progress",
        "Completed"
    ]

    if update.status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail="Invalid status."
        )

    updated = update_action_item_status(
        task_id,
        update.status
    )

    if not updated:
        raise HTTPException(
            status_code=404,
            detail="Action item not found."
        )

    return {
        "message": "Action item status updated successfully!",
        "task_id": task_id,
        "status": update.status
    }

@app.get("/api/action-items")
def get_all_action_items_endpoint():

    items = get_all_action_items()

    return {
        "total_items": len(items),
        "action_items": items
    }


import os

@app.delete("/api/meetings/{meeting_id}")
def delete_meeting_endpoint(meeting_id: str):
    # Check whether the meeting exists
    meeting = get_meeting(meeting_id)

    if not meeting:
        raise HTTPException(
            status_code=404,
            detail="Meeting not found"
        )

    # Get the uploaded file path
    file_path = os.path.join(
        "uploads",
        meeting["stored_filename"]
    )

    # Delete database records
    deleted = delete_meeting(meeting_id)

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Meeting not found"
        )

    # Delete uploaded file if it exists
    if os.path.exists(file_path):
        os.remove(file_path)

    return {
        "message": "Meeting deleted successfully",
        "meeting_id": meeting_id
    }