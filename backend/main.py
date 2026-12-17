import os

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.config.database import supabase


app = FastAPI()

frontend_origins = [
    origin.strip().rstrip("/")
    for origin in os.getenv("FRONTEND_URL", "").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=frontend_origins,
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1):\d+|https://[a-z0-9-]+\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ExplainRequest(BaseModel):
    title: str
    description: str | None = None
    options: list[str]
    criteria: list[dict]
    scores: list[dict]
    results: list[dict]


def build_prompt(payload: ExplainRequest) -> str:
    lines = [
        "You are explaining the result of a weighted multi-criteria decision analysis.",
        "Use ONLY the numbers provided below. Do not invent scores or choose a different winner.",
        "The winner is the option with the highest weighted score.",
        "Write exactly three short paragraphs of plain text, separated by blank lines.",
        "No headings, no markdown formatting, no bullet points, no numbered lists.",
        "Paragraph 1: why the winner leads, referencing its strongest weighted contributions.",
        "Paragraph 2: where the runner-up is stronger.",
        "Paragraph 3: which single criterion weight change could most plausibly change the winner.",
        "",
        f"Decision: {payload.title}",
    ]

    if payload.description:
        lines.append(f"Description: {payload.description}")

    lines.append("")
    lines.append("Criteria and weights (percent):")
    for criterion in payload.criteria:
        lines.append(
            f"- {criterion['name']}: weight {criterion['weight']}%"
        )

    lines.append("")
    lines.append("Scores (0-10):")
    for row in payload.scores:
        lines.append(
            f"- {row['option']} on {row['criterion']}: {row['score']}"
        )

    lines.append("")
    lines.append("Weighted results (out of 10):")
    for result in payload.results:
        lines.append(f"- {result['option']}: {result['score']}")

    lines.append("")
    lines.append(
        f"Winner: {payload.results[0]['option']} "
        f"({payload.results[0]['score']} / 10)."
    )
    return "\n".join(lines)


@app.get("/")
def home():
    return {"message": "DecisionGraph API is running"}


@app.get("/test-db")
def test_database():
    response = supabase.table("decisions").select("*").execute()
    return {
        "message": "Database connection successful",
        "decisions": response.data,
    }


@app.post("/explain")
async def explain(payload: ExplainRequest):
    if not payload.options or not payload.criteria or not payload.results:
        raise HTTPException(status_code=400, detail="Decision data is incomplete.")

    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="GROQ_API_KEY is not configured on the server.",
        )

    model = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")

    body = {
        "model": model,
        "messages": [
            {
                "role": "system",
                "content": (
                    "You are a concise, factual decision-analysis assistant. "
                    "Reply with exactly three short plain-text paragraphs "
                    "separated by blank lines, with no markdown."
                ),
            },
            {"role": "user", "content": build_prompt(payload)},
        ],
        "temperature": 0.3,
        "max_completion_tokens": 1200,
    }

    # gpt-oss spends part of the completion budget on hidden reasoning tokens.
    # Low effort keeps that small so the full three-paragraph answer fits.
    if "gpt-oss" in model:
        body["reasoning_effort"] = "low"

    try:
        async with httpx.AsyncClient(timeout=60) as client:
            response = await client.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                },
                json=body,
            )
    except httpx.HTTPError:
        raise HTTPException(
            status_code=502, detail="Could not reach the AI provider."
        )

    if response.status_code != 200:
        try:
            error_body = response.json()
            provider_error = (error_body.get("error") or {}).get("message", "")
        except (ValueError, AttributeError):
            provider_error = ""
        raise HTTPException(
            status_code=502,
            detail=(
                f"AI provider returned an error ({response.status_code})"
                + (f": {provider_error}" if provider_error else ".")
            ),
        )

    try:
        explanation = response.json()["choices"][0]["message"]["content"].strip()
    except (KeyError, IndexError, ValueError):
        raise HTTPException(
            status_code=502, detail="Unexpected AI provider response."
        )

    return {"explanation": explanation}