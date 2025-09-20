import os
import io
from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import PIL.Image
import google.generativeai as genai

# API Key placeholder
GEMINI_PRO_VISION_API_KEY = "AIzaSyBlZ3okygw2ex7MREkwvv8pmyc0FR8Rs9Q"

# Configure Gemini API
genai.configure(api_key=GEMINI_PRO_VISION_API_KEY)

# FastAPI app setup
app = FastAPI()
app.mount("/static", StaticFiles(directory="static"), name="static")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

# Fetch local audio files
def get_local_songs(emotion: str, language: str):
    base_dir = os.path.join("static", "audio", language, emotion.lower())
    if not os.path.exists(base_dir):
        return []

    songs = [f"/static/audio/{language}/{emotion.lower()}/{file}" for file in os.listdir(base_dir) if file.endswith(".mp3")]
    return songs

@app.get("/")
async def get_index():
    return FileResponse("templates/index.html")

@app.post("/detect_emotion/")
async def detect_emotion(image: UploadFile = File(...), language: str = Form(...)):
    try:
        contents = await image.read()
        image = PIL.Image.open(io.BytesIO(contents))

        model = genai.GenerativeModel("gemini-1.5-flash")
        response = model.generate_content([
            """Detect the emotion of the person in the image from this list: happy, sad, angry, disgust, surprise, neutral.
            If no human face is found, return 'Not a human image'.""",
            image
        ])

        detected_emotion = response.parts[0].text.strip()
        song_paths = get_local_songs(detected_emotion, language)

        return {"emotion": detected_emotion, "path": song_paths}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
