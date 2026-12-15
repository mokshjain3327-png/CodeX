# Scheme Sahayak AI Chatbot

Developed by Ganeshji Sahu - Team CodeX.

## Features

- Google Gemini 3.1 Flash-Lite integration
- FastAPI chatbot API
- Knowledge-based response generation (RAG)
- English, Hindi and Marathi support
- Conversation history
- React floating chatbot interface
- Basic sensitive-data screening
- Markdown response rendering

## Backend Setup

From the repository root:

    cd AI/backend
    python -m venv .venv
    .\.venv\Scripts\Activate.ps1
    pip install -r chatbot/requirements.txt
    Copy-Item chatbot/.env.example chatbot/.env

Configure chatbot/.env:

    GEMINI_API_KEY=your_api_key
    GEMINI_MODEL=gemini-3.1-flash-lite

Start the server:

    python -m uvicorn chatbot.main:app --host 127.0.0.1 --port 8001

## API Endpoints

- GET /api/chatbot/health
- POST /api/chatbot/chat

Example request:

    {
        "message": "What is PM-KISAN?",
        "history": []
    }

## Frontend Integration

1. Copy AI/frontend/chatbot into the React src/components folder.
2. Install react-markdown using npm.
3. Import Chatbot from the copied component folder.
4. Mount <Chatbot /> in the root application.
5. Configure /api/chatbot requests to reach the FastAPI backend.

## Backend Integration

Register the chatbot router in the existing FastAPI application:

    from chatbot.router import router as chatbot_router
    app.include_router(chatbot_router)

Ensure the chatbot package is on the Python import path.

## Security and Limitations

- Never commit API keys or .env files.
- Use synthetic data for demonstrations.
- Live database access is not integrated.
- Eligibility decisions remain with the official rule engine.
- Production authentication and rate limiting are pending.
