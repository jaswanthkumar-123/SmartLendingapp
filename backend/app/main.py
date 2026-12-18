from fastapi import FastAPI

app = FastAPI(title="FinChain Smart Lending")

@app.get("/api/health")
def health():
    return {"status": "ok"}