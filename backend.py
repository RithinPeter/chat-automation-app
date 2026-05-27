"""
Windows Chat + Automation Backend
Connects to local Ollama models and handles Windows automation tasks
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import subprocess
import os
import psutil
import requests
import json
from datetime import datetime
import re
import webbrowser
import pyautogui
import time

app = FastAPI()

# Enable CORS for Electron frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ==================== Models ====================
class ChatMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str

class ChatRequest(BaseModel):
    message: str
    chat_history: List[ChatMessage] = []
    model: str = "mistral"  # Default model

class AutomationTask(BaseModel):
    task_type: str  # "open_app", "open_folder", "open_url", "get_weather", etc.
    params: dict

# ==================== Configuration ====================
OLLAMA_URL = "http://localhost:11434"
WEATHER_API = "https://api.open-meteo.com/v1/forecast"

# ==================== Ollama Integration ====================

def chat_with_ollama(message: str, chat_history: List[ChatMessage], model: str = "mistral") -> str:
    """
    Send message to Ollama and get response
    """
    try:
        # Build context from chat history
        context = ""
        for msg in chat_history[-5:]:  # Last 5 messages for context
            role = "User" if msg.role == "user" else "Assistant"
            context += f"{role}: {msg.content}\n"
        
        full_prompt = f"""{context}User: {message}
Assistant:"""
        
        response = requests.post(
            f"{OLLAMA_URL}/api/generate",
            json={
                "model": model,
                "prompt": full_prompt,
                "stream": False,
                "temperature": 0.7,
            },
            timeout=30
        )
        
        if response.status_code == 200:
            result = response.json()
            return result.get("response", "No response received")
        else:
            raise Exception(f"Ollama error: {response.status_code}")
    
    except requests.exceptions.ConnectionError:
        return "Error: Cannot connect to Ollama. Make sure it's running on http://localhost:11434"
    except Exception as e:
        return f"Error: {str(e)}"

@app.post("/api/chat")
async def chat(request: ChatRequest):
    """
    Main chat endpoint - processes user input and determines if it's a query or automation task
    """
    user_message = request.message
    
    # Check if message contains automation commands
    automation_result = detect_and_execute_automation(user_message)
    
    if automation_result:
        # Add automation response
        return {
            "response": automation_result,
            "type": "automation"
        }
    
    # Otherwise, use Ollama for chat
    response = chat_with_ollama(user_message, request.chat_history, request.model)
    
    return {
        "response": response,
        "type": "chat"
    }

# ==================== Automation Detection & Execution ====================

def detect_and_execute_automation(message: str) -> Optional[str]:
    """
    Detect automation requests in user message and execute them
    Returns response if automation was performed, None otherwise
    """
    message_lower = message.lower()
    
    # Open folder/file patterns
    if any(pattern in message_lower for pattern in ["open", "show", "access"]) and \
       ("folder" in message_lower or "directory" in message_lower or "drive" in message_lower):
        path = extract_path(message)
        if path:
            return open_folder(path)
    
    # Open URL / YouTube patterns
    if "youtube" in message_lower or "play" in message_lower or "video" in message_lower:
        return handle_youtube_request(message)
    
    # Open application patterns
    if "open" in message_lower and "app" in message_lower:
        app_name = extract_app_name(message)
        if app_name:
            return open_application(app_name)
    
    # Weather patterns
    if "weather" in message_lower or "temperature" in message_lower:
        return get_weather()
    
    # List installed apps
    if "what apps" in message_lower or "list apps" in message_lower:
        return list_installed_apps()
    
    return None

def open_folder(path: str) -> str:
    """Open a folder in Windows Explorer"""
    try:
        # Normalize path
        path = path.replace("/", "\\")
        
        if not os.path.exists(path):
            return f"Error: Path '{path}' does not exist"
        
        subprocess.Popen(f'explorer "{path}"')
        return f"✓ Opened folder: {path}"
    except Exception as e:
        return f"Error opening folder: {str(e)}"

def extract_path(message: str) -> Optional[str]:
    """Extract file path from message"""
    # Look for patterns like "D:\folder" or "C:\Users\..."
    import re
    
    # Common patterns
    patterns = [
        r'[A-Z]:\\[^\s]*',  # Windows absolute path
        r'[A-Z]:[\\/][^\s]*',  # Alternative Windows path
    ]
    
    for pattern in patterns:
        match = re.search(pattern, message)
        if match:
            return match.group(0)
    
    # Check for folder names in common locations
    if "documents" in message.lower():
        return os.path.expanduser("~\\Documents")
    if "downloads" in message.lower():
        return os.path.expanduser("~\\Downloads")
    if "desktop" in message.lower():
        return os.path.expanduser("~\\Desktop")
    
    return None

def open_application(app_name: str) -> str:
    """Open an application by name"""
    try:
        # Try to find and open the app
        common_apps = {
            "chrome": "chrome",
            "firefox": "firefox",
            "edge": "msedge",
            "notepad": "notepad",
            "calculator": "calc",
            "word": "winword",
            "excel": "excel",
            "powerpoint": "powerpnt",
            "vlc": "vlc",
            "discord": "discord",
            "spotify": "spotify",
            "steam": "steam",
        }
        
        # Check if it's a known app
        app_lower = app_name.lower()
        if app_lower in common_apps:
            subprocess.Popen(common_apps[app_lower])
            return f"✓ Opening {app_name}..."
        
        # Try to run it directly
        try:
            subprocess.Popen(app_name)
            return f"✓ Opening {app_name}..."
        except:
            return f"Error: Could not find or open '{app_name}'. Try being more specific."
    
    except Exception as e:
        return f"Error: {str(e)}"

def extract_app_name(message: str) -> Optional[str]:
    """Extract application name from message"""
    patterns = [
        r'open\s+(?:the\s+)?([a-zA-Z\s]+)',
        r'launch\s+(?:the\s+)?([a-zA-Z\s]+)',
        r'start\s+(?:the\s+)?([a-zA-Z\s]+)',
    ]
    
    for pattern in patterns:
        match = re.search(pattern, message, re.IGNORECASE)
        if match:
            return match.group(1).strip()
    
    return None

def handle_youtube_request(message: str) -> str:
    """Handle YouTube video requests"""
    try:
        # Extract video query
        if "play" in message.lower():
            parts = message.lower().split("play", 1)
            query = parts[1].strip() if len(parts) > 1 else ""
        else:
            query = message
        
        # Remove common words
        query = query.replace("on youtube", "").replace("youtube", "").strip()
        
        if query:
            # Open YouTube with search
            search_url = f"https://www.youtube.com/results?search_query={query.replace(' ', '+')}"
            webbrowser.open(search_url)
            return f"✓ Opening YouTube search for '{query}'"
        else:
            webbrowser.open("https://www.youtube.com")
            return "✓ Opening YouTube"
    
    except Exception as e:
        return f"Error: {str(e)}"

def get_weather() -> str:
    """Get current weather for user's location"""
    try:
        # Using Open-Meteo API (free, no key required)
        # Default to Toronto, Canada
        params = {
            "latitude": 43.6532,
            "longitude": -79.3832,
            "current": "temperature_2m,weather_code,wind_speed_10m",
            "timezone": "America/Toronto"
        }
        
        response = requests.get(WEATHER_API, params=params, timeout=5)
        data = response.json()
        
        current = data.get("current", {})
        temp = current.get("temperature_2m", "N/A")
        weather_code = current.get("weather_code", 0)
        wind = current.get("wind_speed_10m", "N/A")
        
        # Interpret weather code
        weather_desc = interpret_weather_code(weather_code)
        
        return f"🌤️  Current weather in Toronto:\n- Temperature: {temp}°C\n- Conditions: {weather_desc}\n- Wind: {wind} km/h"
    
    except Exception as e:
        return f"Error getting weather: {str(e)}"

def interpret_weather_code(code: int) -> str:
    """Interpret WMO weather codes"""
    codes = {
        0: "Clear sky",
        1: "Mainly clear",
        2: "Partly cloudy",
        3: "Overcast",
        45: "Foggy",
        48: "Foggy with frost",
        51: "Light drizzle",
        53: "Moderate drizzle",
        55: "Dense drizzle",
        61: "Slight rain",
        63: "Moderate rain",
        65: "Heavy rain",
        71: "Slight snow",
        73: "Moderate snow",
        75: "Heavy snow",
        80: "Slight rain showers",
        81: "Moderate rain showers",
        82: "Violent rain showers",
        85: "Slight snow showers",
        86: "Heavy snow showers",
        95: "Thunderstorm",
        96: "Thunderstorm with hail",
        99: "Thunderstorm with heavy hail",
    }
    return codes.get(code, "Unknown")

def list_installed_apps() -> str:
    """List some common installed applications"""
    try:
        apps = []
        
        # Check common locations
        program_files = [
            os.path.expanduser("~\\AppData\\Roaming\\Microsoft\\Windows\\Start Menu\\Programs"),
            "C:\\ProgramData\\Microsoft\\Windows\\Start Menu\\Programs",
        ]
        
        for folder in program_files:
            if os.path.exists(folder):
                for item in os.listdir(folder)[:10]:  # Limit to first 10
                    if not item.startswith('.'):
                        apps.append(item)
        
        if apps:
            return "📱 Some installed applications:\n" + "\n".join([f"• {app}" for app in apps[:15]])
        else:
            return "Could not detect installed apps. Try opening an app by name (Chrome, Firefox, etc.)"
    
    except Exception as e:
        return f"Error: {str(e)}"

# ==================== Available Models ====================

@app.get("/api/models")
async def get_available_models():
    """Get list of available Ollama models"""
    try:
        response = requests.get(f"{OLLAMA_URL}/api/tags", timeout=5)
        if response.status_code == 200:
            data = response.json()
            models = [model["name"] for model in data.get("models", [])]
            return {"models": models}
        else:
            return {"models": ["mistral"], "error": "Could not connect to Ollama"}
    except:
        return {"models": ["mistral"], "error": "Ollama not running"}

# ==================== System Info ====================

@app.get("/api/system-info")
async def get_system_info():
    """Get system information"""
    return {
        "cpu_percent": psutil.cpu_percent(interval=1),
        "memory_percent": psutil.virtual_memory().percent,
        "timestamp": datetime.now().isoformat()
    }

# ==================== Health Check ====================

@app.get("/api/health")
async def health_check():
    """Check if backend is running"""
    return {"status": "running"}

if __name__ == "__main__":
    import uvicorn
    print("=" * 50)
    print("Chat Automation Backend Starting...")
    print("=" * 50)
    print("Server: http://localhost:8000")
    print("Health Check: http://localhost:8000/api/health")
    print("=" * 50)
    
    uvicorn.run(app, host="0.0.0.0", port=8000)