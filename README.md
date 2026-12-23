<div align="center">

# 🌾 MarketWatch

**Live mandi prices, price alerts, and ML-powered 7/14-day forecasts for Indian agricultural markets.....................**

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Node](https://img.shields.io/badge/Node.js-Express_5-339933?logo=nodedotjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_9-47A248?logo=mongodb&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688?logo=fastapi&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-RandomForest-F7931E?logo=scikitlearn&logoColor=white)

</div>

------------------------------------------------------------------------------------------------------------------------------

## Overview

MarketWatch helps farmers, traders and households track **mandi (wholesale market) prices** across commodities and markets, understand where prices are heading, and get notified when a price crosses a target.

It is a three-service full-stack app:

| Service | Folder | Stack | Default URL |
| --- | --- | --- | --- |
| **Frontend** | `frontend/` | React 19, Vite, Tailwind CSS v4, Recharts, React Router, Lucide | `http://localhost:5173` |
| **Backend API** | `backend/` | Node.js, Express 5, MongoDB (Mongoose), JWT, Multer, csv-parse | `http://localhost:5000` |
| **ML Service** | `ml-service/` | Python, FastAPI, pandas, NumPy, scikit-learn, joblib | `http://localhost:8000` |

## ✨ Features

- **Mandi price dashboard**: search by commodity or mandi, filter by category and market, sort, and switch between **Grid** and **Table** views. Summary cards show tracked commodities, average modal price, top gainer and biggest dip.
- **Commodity detail and analytics**: historical price chart with `1M / 3M / 6M / All` range controls, a **7-day or 14-day forecast overlay with a 90% confidence band**, top forecast drivers, sortable mandi price breakdown, and a cross-market min / current / max comparison chart.
- **ML price forecasting**: a RandomForest model per commodity-and-market pair, with holdout MAE / RMSE shown in the UI.
- **Anomaly detection**: flags unusual price spikes or drops using a z-score against a 14-day window.
- **Price alerts**: create `above` / `below` target-price alerts per commodity and mandi. Alerts are evaluated against live prices when fetched, then auto-deactivate with a `triggeredAt` timestamp. Pause, resume or delete them from `/alerts`.
- **Personal watchlist**: save commodities (and markets) to your profile.
- **Household Impact Estimator**: enter your monthly consumption (kg or quintal) to see how the forecast changes your spend in ₹.
- **Auth and roles**: JWT registration and login, session restore via `/api/auth/me`, and `user` / `admin` role-based access.
- **Admin bulk CSV import**: upload AGMARKNET-style CSVs with flexible column names, row-level validation warnings, daily de-duplication, and an optional one-click ML retrain.
- **Polished UI**: dark / light theme with system preference, responsive layout, skeleton loaders, toasts, empty and error states, and a shared UI kit in `frontend/src/components/ui`.

## 🏗️ Architecture

```mermaid
flowchart LR
    U[Browser<br/>React + Vite] -->|REST + JWT| B[Express API<br/>:5000]
    B -->|Mongoose| M[(MongoDB)]
    B -->|POST /predict · /train| ML[FastAPI ML Service<br/>:8000]
    ML -->|loads| A[(Model artifacts<br/>.pkl + registry.json)]
    ML -.->|trains from| D[(data/raw/*.csv)]
```

**Forecast request flow**

1. The frontend calls `GET /api/forecasts/:commodityId?market=…&horizon=7|14`.
2. The backend loads the last 30 history points for that market from MongoDB and sends them to the ML service `POST /predict`.
3. The ML service rolls the model forward day by day, adds a 90% prediction band, runs anomaly detection, and returns the forecast, metrics and key drivers.
4. If no trained model exists for a commodity-and-market pair but history is supplied, the service falls back to a moving-average and seasonal-lag blend, so the UI still shows a forecast.

## 📁 Project structure

```text
MarketWatch/
├── backend/
│   ├── config/db.js                 # MongoDB connection
│   ├── controllers/                 # admin, alert, auth, commodity, forecast
│   ├── middleware/                  # authMiddleware, adminMiddleware
│   ├── models/                      # User, Commodity, Alert
│   ├── routes/                      # /auth /commodities /forecasts /alerts /admin
│   ├── services/mlServiceClient.js  # Axios client for the ML service
│   ├── utils/parsePriceCsv.js       # CSV normalisation and validation
│   └── server.js
├── frontend/
│   └── src/
│       ├── components/              # Navbar, CommodityCard, PriceChart, MarketCompareChart,
│       │   └── ui/                  #   HouseholdImpactBox, WatchlistButton, StatCard, shared UI kit
│       ├── context/                 # AuthContext, ThemeContext
│       ├── layouts/AppLayout.jsx
│       ├── pages/                   # Dashboard, CommodityDetail, Alerts, Profile, Admin, Login, Register
│       ├── services/                # api, auth, commodity, forecast, alert clients
│       └── utils/formatters.js      # INR / percent / date formatting (en-IN)
├── ml-service/
│   ├── app.py                       # FastAPI app: /health /predict /train
│   ├── pipelines/                   # prepare_data.py, train_models.py, predict.py
│   ├── artifacts/model_store/       # trained .pkl models + registry.json
│   └── data/{raw,processed}/        # input CSVs and generated features.csv
└── README.md
```

## 🚀 Getting started

### Prerequisites

- **Node.js** 20 or newer and npm
- **Python** 3.11 or newer
- **MongoDB**: a local instance or a [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

### 1. Clone

```bash
git clone https://github.com/<your-username>/MarketWatch.git
cd MarketWatch
```

### 2. ML service (port 8000)

```bash
cd ml-service
python -m venv venv

# macOS / Linux
source venv/bin/activate
# Windows (PowerShell)
.\venv\Scripts\Activate.ps1

pip install -r requirements.txt
uvicorn app:app --reload --port 8000
```

Check it: <http://localhost:8000/health> should return `{"status": "ok", "service": "marketwatch-ml"}`.

> The repo ships with sample trained models for **Onion, Potato, Rice, Tomato and Wheat** across **Bengaluru, Chennai, Hyderabad and Mysuru**. To train on your own data, see [Training the models](#-training-the-models).

### 3. Backend API (port 5000)

```bash
cd backend
npm install
```

Create `backend/.env`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/marketwatch
JWT_SECRET=replace-with-a-long-random-string
ML_SERVICE_URL=http://localhost:8000
```

Then start it:

```bash
npm run dev     # if you add a nodemon script, see note below
# or
npm start
```

> `nodemon` is already a dev dependency, but `package.json` only defines `start`. To get auto-reload, add `"dev": "nodemon server.js"` to the backend `scripts`.

Check it: <http://localhost:5000/api/health>.

### 4. Frontend (port 5173)

```bash
cd frontend
npm install
```

Optionally create `frontend/.env` (the default already points to the local backend):

```env
VITE_API_URL=http://localhost:5000/api
```

```bash
npm run dev
```

Open <http://localhost:5173>, register an account, and you're in.

### 5. Load price data

The dashboard needs commodities in MongoDB. Bring in data through the admin importer:

1. Register a normal account in the app.
2. **Promote it to admin.** There is no admin signup, so set the role directly in MongoDB:

   ```js
   // mongosh
   use marketwatch
   db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })
   ```

3. Log out and back in, open **`/admin`**, and upload a CSV (see [CSV format](#-csv-import-format)).
4. Tick the retrain option if you want the ML models refreshed from the new data.

## 🔐 Environment variables

| Variable | Where | Default | Description |
| --- | --- | --- | --- |
| `MONGO_URI` | backend | none (required) | MongoDB connection string |
| `JWT_SECRET` | backend | none (required) | Secret used to sign JWTs (tokens expire in 7 days) |
| `PORT` | backend | `5000` | API port |
| `CLIENT_URL` | backend | `http://localhost:5173` | Allowed CORS origin & password reset base URL |
| `ML_SERVICE_URL` | backend | `http://localhost:8000` | Base URL of the FastAPI service |
| `SMTP_HOST` | backend | none (optional) | SMTP server host (if omitted, emails log to console) |
| `SMTP_PORT` | backend | `587` | SMTP server port |
| `SMTP_USER` | backend | none (optional) | SMTP username |
| `SMTP_PASS` | backend | none (optional) | SMTP password |
| `SMTP_FROM` | backend | `SMTP_USER` | Sender address for reset & alert emails |
| `VITE_API_URL` | frontend | `http://localhost:5000/api` | Base URL the frontend uses to reach the API |

Never commit `.env` files.

## 📥 CSV import format

The importer accepts flexible, case-insensitive column names (BOM, quotes and `₹` / commas in numbers are handled).

| Field | Required | Accepted column names |
| --- | :---: | --- |
| Date | ✅ | `date`, `arrival_date`, `price_date`, `reported_date`, `timestamp` |
| Commodity | ✅ | `commodity`, `commodity_name`, `crop`, `item` |
| Market | ✅ | `market`, `market_name`, `mandi`, `center`, `district` |
| Modal price | ✅ | `modal_price`, `modal price (rs./quintal)`, `price`, `modal`, `avg_price`, `close` |
| Min price | | `min_price`, `min`, `low_price` |
| Max price | | `max_price`, `max`, `high_price` |
| Category | | `category`, `group`, `commodity_group` (otherwise inferred, e.g. Tomato → Vegetables) |
| Unit | | `unit`, `price_unit` (default: Quintal) |

Dates accept `YYYY-MM-DD` and `DD-MM-YYYY` / `DD/MM/YYYY`. Uploads must be `.csv` and up to **15 MB**. Bad rows are skipped and reported, and they never crash the import.

Example:

```csv
date,commodity,market,modal_price,min_price,max_price
2026-11-01,Tomato,Bengaluru,2400,2000,2800
2026-11-01,Onion,Mysuru,1850,1600,2100
```

## 🤖 Training the models

Place one or more CSVs in `ml-service/data/raw/` (same columns as above), then either:

```bash
cd ml-service
python -m pipelines.train_models
```

or trigger it over HTTP: `POST http://localhost:8000/train` (the admin importer can also do this for you).

**How it works**

- `prepare_data.py` merges the raw CSVs and builds features: `lag_1`, `lag_7`, `lag_14`, `roll_mean_7`, `roll_std_7`, `day_of_week`, `month`.
- `train_models.py` trains one **RandomForestRegressor** (160 trees, depth 10) per commodity-and-market pair that has **at least 20 rows**. It evaluates on a time-ordered holdout against a moving-average baseline and saves `*.pkl` artifacts plus `registry.json`.
- `predict.py` forecasts recursively for **7 or 14 days**, with a 90% interval from holdout residuals that widens with the horizon.
- **Anomalies**: a latest price with `|z| ≥ 2` against the last 14 days is flagged as a spike or drop.

> Forecasts are statistical estimates from historical data. They are **not financial advice** and can be wrong, especially around weather events, policy changes or sparse data.

## 🔌 API reference

Base URL: `http://localhost:5000/api`. 🔒 means a `Bearer <token>` header is required. 🛡️ means an admin is required.

| Method | Endpoint | Auth | Description |
| --- | --- | :---: | --- |
| `GET` | `/health` | | Backend health check |
| `POST` | `/auth/register` | | Create an account |
| `POST` | `/auth/login` | | Log in and receive a JWT |
| `POST` | `/auth/forgot-password` | | Request a 30-min password reset link |
| `POST` | `/auth/reset-password` | | Reset password using single-use token |
| `GET` | `/auth/me` | 🔒 | Current user |
| `PATCH` | `/auth/profile` | 🔒 | Update profile fields & avatar |
| `PATCH` | `/auth/preferences` | 🔒 | Update market, horizon, unit & notification preferences |
| `POST` | `/auth/change-password` | 🔒 | Change password & revoke older tokens |
| `POST` | `/auth/logout-all` | 🔒 | Revoke all active JWT sessions |
| `DELETE` | `/auth/account` | 🔒 | Delete account, alerts & notifications |
| `GET` | `/auth/export` | 🔒 | Download account data as JSON |
| `GET` | `/auth/stats` | 🔒 | Account summary counts |
| `GET` | `/auth/watchlist` | 🔒 | Get the saved watchlist |
| `POST` | `/auth/watchlist` | 🔒 | Add or remove a watchlist item (toggle) |
| `GET` | `/notifications` | 🔒 | Paginated in-app notifications |
| `GET` | `/notifications/unread-count` | 🔒 | Unread notification count |
| `PATCH` | `/notifications/read-all` | 🔒 | Mark all notifications as read |
| `PATCH` | `/notifications/:id/read` | 🔒 | Mark a notification as read |
| `DELETE` | `/notifications/:id` | 🔒 | Delete a notification |
| `GET` | `/commodities` | | List commodities (search, category and market filters) |
| `GET` | `/commodities/:id` | | Commodity detail with markets and history |
| `GET` | `/forecasts/:commodityId?market=&horizon=7\|14` | | ML forecast, metrics, drivers and anomaly |
| `GET` | `/alerts` | 🔒 | List your alerts (live prices evaluated) |
| `POST` | `/alerts` | 🔒 | Create an alert (`condition`: `above` / `below`, `targetPrice`) |
| `PATCH` | `/alerts/:id` | 🔒 | Pause or resume an alert |
| `DELETE` | `/alerts/:id` | 🔒 | Delete an alert |
| `POST` | `/admin/import-csv` | 🔒🛡️ | Bulk import CSV (`multipart/form-data`, field `file`, optional `?retrain=true`) |

**ML service** (`:8000`): `GET /health`, `POST /predict`, `POST /train`.

<details>
<summary>Example forecast response (shape)</summary>

```json
{
  "commodityId": "…",
  "forecast": [
    { "date": "2026-12-01", "predictedPrice": 2450.5, "lowerBound": 2210.0, "upperBound": 2690.9 }
  ],
  "projectedDeltaPercent": 2.1,
  "metrics": { "rf_mae": 54.02, "rf_rmse": 74.07, "baseline_mae": 132.34 },
  "keyDrivers": [{ "feature": "lag_1", "label": "…", "importance": 45.0 }],
  "anomaly": { "is_anomaly": false, "z_score": 0.4, "reason": "…" }
}
```

</details>

## 🎨 Landing hero

The public landing page (`/`) renders a full-viewport 2D particle morph canvas ([`ParticleMorphCanvas.jsx`](frontend/src/components/hero/ParticleMorphCanvas.jsx)) that drifts as a glowing nebula and seamlessly morphs between crops and a rising price chart in a 12-second loop.

**How to add a new shape:**

1. Open `frontend/src/components/hero/shapes.js`.
2. Add a draw function `drawMyShape(ctx, size, mode, palettes)` that renders both the `'outline'` (stroke-only) and `'fill'` passes on an `800×800` canvas.
3. Append `{ id: 'my-shape', label: 'My Shape', draw: drawMyShape }` to the exported `SHAPES` array, and add its hold/morph window to `TIMELINE` in `ParticleMorphCanvas.jsx`.

## 🧪 Scripts

| Where | Command | Purpose |
| --- | --- | --- |
| `frontend` | `npm run dev` | Start the Vite dev server |
| `frontend` | `npm run build` / `npm run preview` | Production build / preview it |
| `frontend` | `npm run lint` | Run ESLint |
| `backend` | `npm start` | Start the API |
| `ml-service` | `uvicorn app:app --reload --port 8000` | Start the ML API |
| `ml-service` | `python -m pipelines.train_models` | Train all models |

## 🗺️ Roadmap

- [x] In-app notifications & optional SMTP email delivery for triggered alerts (plus 15-min background evaluator)
- [x] Account hub (`/profile` tabs, avatar upload, preferences, password reset, JSON export, account deletion)
- [ ] Scheduled data ingestion straight from AGMARKNET
- [ ] More commodities, markets and regional-language UI
- [ ] Automated tests (backend and frontend) and CI
- [ ] Docker Compose for one-command setup

## 🤝 Contributing

Contributions are welcome. Fork the repo, create a branch (`git checkout -b feature/your-feature`), commit your changes, and open a pull request. Run `npm run lint` in `frontend/` before submitting.

## 📄 License

Add a `LICENSE` file to state how others may use this project (MIT is a common choice for open-source projects).

## 🙏 Acknowledgements

Price data format is based on India's [AGMARKNET](https://agmarknet.gov.in/) mandi reports. Built with React, Express, FastAPI and scikit-learn.
