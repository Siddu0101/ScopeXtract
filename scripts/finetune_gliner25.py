import json
import re
from pathlib import Path
from gliner import GLiNER
import torch

ROOT = Path(__file__).resolve().parent.parent
TRAIN_PATH = ROOT / "eval" / "train-set.json"
OUT_DIR = Path.home() / "gliner-ft"
MODEL_NAME = "urchade/gliner_small-v2.1"


def tokenize_with_offsets(text: str):
    tokens, starts, ends = [], [], []
    for m in re.finditer(r"\S+", text):
        tokens.append(m.group(0))
        starts.append(m.start())
        ends.append(m.end())
    return tokens, starts, ends


def char_span_to_token_span(starts, ends, c_start, c_end):
    t_start = t_end = None
    for i, (s, e) in enumerate(zip(starts, ends)):
        if s <= c_start < e or (c_start <= s < c_end):
            if t_start is None:
                t_start = i
            t_end = i
    return t_start, t_end


def convert_to_gliner_format(records):
    data = []
    for r in records:
        text = r["request"]
        tokens, starts, ends = tokenize_with_offsets(text)
        ner = []
        for sp in r.get("spans", []):
            ts, te = char_span_to_token_span(starts, ends, sp["start"], sp["end"])
            if ts is not None and te is not None:
                ner.append([ts, te, sp["label"]])
        if ner:
            data.append({"tokenized_text": tokens, "ner": ner})
    return data


def main():
    raw = json.loads(TRAIN_PATH.read_text(encoding="utf-8"))
    dataset = convert_to_gliner_format(raw)
    print(f"Prepared {len(dataset)} tokenized training examples from {TRAIN_PATH.name}")

    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"Loading {MODEL_NAME} on {device}...")
    model = GLiNER.from_pretrained(MODEL_NAME).to(device)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    model.train_model(
        train_dataset=dataset,
        eval_dataset=dataset[:16],
        output_dir=str(OUT_DIR),
        num_train_epochs=3,
        max_steps=90,
        per_device_train_batch_size=1,
        gradient_accumulation_steps=4,
        optim="adafactor",
        learning_rate=5e-5,
        save_strategy="no",
        logging_steps=20,
        report_to="none",
        dataloader_pin_memory=False,
    )
    model.save_pretrained(str(OUT_DIR))
    print(f"Fine-tuned model saved to {OUT_DIR}")


if __name__ == "__main__":
    main()