
import requests
import json

OLLAMA_URL = "http://localhost:11434/api/generate"
MODEL_NAME = "llama3"


def analyze_meeting(transcript: str):
    """
    Analyze a meeting transcript using local Llama 3.
    Returns structured meeting insights.
    """

    if not transcript or not transcript.strip():
        raise ValueError("Meeting transcript is empty.")

    system_prompt = """
    You are MeetMind AI, an intelligent meeting analysis assistant.

    Your job is to convert meeting conversations into
    accurate and useful business insights.

    Follow these rules:
    1. Only use information explicitly mentioned in the transcript.
    2. Never invent names, decisions, tasks or deadlines.
    3. If an owner is not mentioned, use "Not specified".
    4. If a deadline is not mentioned, use null.
    5. Keep summaries concise and informative.
    6. Return valid JSON only.

    Your response must follow this structure:

    {
        "summary": "Short meeting summary",
        "key_points": [
            "Important discussion point"
        ],
        "decisions": [
            "Decision made"
        ],
        "action_items": [
            {
                "task": "Task description",
                "owner": "Person responsible or Not specified",
                "deadline": null
            }
        ]
    }
    """

    prompt = f"""
    Analyze the following meeting transcript.

    MEETING TRANSCRIPT:
    {transcript}

    Return the meeting analysis in the required JSON structure.
    """

    payload = {
        "model": MODEL_NAME,
        "system": system_prompt,
        "prompt": prompt,
        "stream": False,
        "format": "json",
        "options": {
            "temperature": 0.2
        }
    }

    try:
        response = requests.post(
            OLLAMA_URL,
            json=payload,
            timeout=300
        )

        response.raise_for_status()

        result = response.json()
        analysis = json.loads(result["response"])

        return analysis

    except requests.exceptions.ConnectionError:
        raise RuntimeError(
            "Could not connect to Ollama. "
            "Make sure the Ollama server is running."
        )

    except requests.exceptions.Timeout:
        raise RuntimeError("Ollama request timed out.")

    except requests.exceptions.RequestException as error:
        raise RuntimeError(f"Ollama API error: {error}")

    except (KeyError, json.JSONDecodeError):
        raise RuntimeError(
            "Ollama returned an invalid JSON response."
        )
