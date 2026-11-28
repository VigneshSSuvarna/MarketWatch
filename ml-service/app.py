from fastapi import FastAPI

app = FastAPI(title="MarketWatch ML Service")

@app.get("/health")
def health():
    return {"status": "ok", "service": "marketwatch-ml"}