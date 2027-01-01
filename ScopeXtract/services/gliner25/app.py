from fastapi import FastAPI
from pydantic import BaseModel
from gliner2 import AutoExtractor

MODEL_ID = "fastino/gliner2.5-small-v1"  # or "fastino/gliner2.5-base-v1"
model = AutoExtractor.from_pretrained(MODEL_ID)

app = FastAPI()

class ExtractRequest(BaseModel):
    text: str
    labels: list[str]
    threshold: float = 0.4

@app.get("/health")
def health():
    return {
        "status": "ok",
        "model": MODEL_ID,
        "architecture": getattr(model.config, "architecture", None),
    }

@app.post("/extract")
def extract(req: ExtractRequest):
    schema = {label: label.replace("_", " ") for label in req.labels}
    result = model.extract_entities(req.text, schema, include_spans=True)
    entities = []
    for label, spans in result.get("entities", {}).items():
        for s in spans:
            if isinstance(s, dict):
                entities.append({
                    "text": s.get("text", ""),
                    "label": label,
                    "start": s.get("start", 0),
                    "end": s.get("end", 0),
                    "score": float(s.get("score", 1.0)),
                })
    return {"entities": entities, "model": MODEL_ID}