from fastapi import FastAPI
from pydantic import BaseModel
from gliner import GLiNER

app = FastAPI(title="BriefReady GLiNER Service")
model = GLiNER.from_pretrained("urchade/gliner_small-v2.1")


class ExtractRequest(BaseModel):
    text: str
    labels: list[str] = [
        "feature",
        "exclusion",
        "tentative_feature",
        "budget",
        "deadline",
        "platform",
    ]
    threshold: float = 0.4


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/extract")
def extract(req: ExtractRequest):
    entities = model.predict_entities(req.text, req.labels, threshold=req.threshold)
    return {"entities": entities}
