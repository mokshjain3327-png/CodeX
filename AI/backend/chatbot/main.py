from fastapi import FastAPI
from .router import router

app = FastAPI(
    title="Scheme Sahayak AI",
    description="Multilingual Welfare Scheme Assistant by Team CodeX",
    version="1.0.0"
)

app.include_router(router)


@app.get("/")
def home():
    return {
        "application": "Scheme Sahayak AI",
        "developer": "Team CodeX",
        "status": "running"
    }
