# MarketWatch

Mandi commodity price tracking, price alerts, watchlists, and ML price forecasting across three services:
- **ML Service (`ml-service`)**: FastAPI on `http://localhost:8000`
- **Backend (`backend`)**: Node.js / Express / MongoDB on `http://localhost:5000`
- **Frontend (`frontend`)**: React + Vite on `http://localhost:5173`

## 1. ML Service (Port 8000)
```powershell
cd ml-service
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app:app --reload --port 8000