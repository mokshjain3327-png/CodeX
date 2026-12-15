import json
from pathlib import Path

KNOWLEDGE_PATH = (
    Path(__file__).parent / "knowledge" / "application.json"
)

with KNOWLEDGE_PATH.open(encoding="utf-8") as file:
    KNOWLEDGE = json.load(file)


def retrieve_context(message: str) -> str:

    query = message.casefold()

    context = {
        "application": KNOWLEDGE["application"],
        "security": KNOWLEDGE["security"],
        "schemes": KNOWLEDGE["schemes"]
    }

    topics = {
        "verification": [
            "aadhaar", "aadhar", "document", "certificate",
            "verify", "verification", "ocr", "mismatch"
        ],
        "application_statuses": [
            "status", "pending", "returned", "approved",
            "completed", "track", "delayed"
        ],
        "return_reasons": [
            "reject", "return", "reason", "mismatch",
            "income", "bank", "land", "attendance"
        ]
    }

    matched = False

    for section, keywords in topics.items():
        if any(keyword in query for keyword in keywords):
            context[section] = KNOWLEDGE[section]
            matched = True

    if not matched or not query.isascii():
        return json.dumps(KNOWLEDGE, ensure_ascii=False)

    return json.dumps(context, ensure_ascii=False)
