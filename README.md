# ⚡ Smart Grid Analytics & Forecasting System
### SDG 7 — Affordable and Clean Energy

A production-grade, full-stack energy analytics platform that predicts daily energy consumption, analyses grid health, computes SDG 7 metrics, and visualises everything in a modern real-time dashboard.

---

## 📁 Project Structure

```
smart-grid-system/
├── backend/
│   ├── app/
│   │   ├── main.py                    # FastAPI entry point
│   │   ├── api/
│   │   │   └── routes/
│   │   │       ├── health.py          # GET /health
│   │   │       ├── train.py           # POST /train, /train/upload, /train/status
│   │   │       ├── predict.py         # POST /predict, /predict/batch
│   │   │       ├── forecast.py        # GET|POST /forecast, /forecast/model-metrics
│   │   │       ├── grid.py            # GET /grid/health
│   │   │       └── sdg.py             # GET /sdg/score, /sdg/all
│   │   ├── services/
│   │   │   ├── prediction_service.py  # Multi-model inference
│   │   │   ├── forecast_service.py    # Multi-day city forecasting
│   │   │   ├── grid_service.py        # Grid health analytics
│   │   │   ├── sdg_service.py         # SDG 7 metrics computation
│   │   │   └── training_service.py    # Background training orchestrator
│   │   ├── models/
│   │   │   └── registry.py            # Model save/load/registry
│   │   ├── pipelines/
│   │   │   ├── feature_engineering.py # Feature derivation
│   │   │   ├── preprocessing.py       # Scale + split
│   │   │   └── training_pipeline.py   # All 6 models + hybrid
│   │   ├── schemas/
│   │   │   └── predict.py             # Pydantic request/response models
│   │   └── utils/
│   │       ├── response.py            # Standardised JSON responses
│   │       ├── validators.py          # Dataset validation
│   │       └── logger.py             # Loguru setup
│   ├── data/
│   │   └── raw/                       # ← Place your dataset here
│   ├── artifacts/
│   │   └── models/                    # Trained model .pkl files saved here
│   ├── logs/                          # Application logs
│   └── requirements.txt
│
└── frontend/
    ├── src/
    │   ├── main.jsx                   # React entry point
    │   ├── App.jsx                    # Router + sidebar layout
    │   ├── index.css                  # Tailwind + global styles
    │   ├── api/
    │   │   └── client.js              # Axios API client
    │   ├── pages/
    │   │   ├── Dashboard.jsx          # Grid Health Dashboard
    │   │   ├── ForecastPage.jsx       # Multi-day forecast
    │   │   ├── PredictPage.jsx        # Interactive prediction
    │   │   ├── MLMetrics.jsx          # Model performance comparison
    │   │   └── SDGImpact.jsx          # SDG 7 impact analysis
    │   └── components/
    │       ├── UI.jsx                 # KPI cards, gauges, selectors
    │       ├── Charts.jsx             # Recharts wrappers
    │       └── TrainingPanel.jsx      # Upload + train + status
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    └── package.json
```

---

## 🚀 Installation & Setup

### Prerequisites
- Python 3.10+
- Node.js 18+
- pip

---

### 1. Backend Setup

```bash
cd smart-grid-system/backend

# Create virtual environment (recommended)
python -m venv venv
source venv/bin/activate          # Linux/macOS
# venv\Scripts\activate           # Windows

# Install dependencies
pip install -r requirements.txt

# Start the API server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at: `http://localhost:8000`  
Interactive docs: `http://localhost:8000/docs`

---

### 2. Frontend Setup

```bash
cd smart-grid-system/frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

The dashboard will be available at: `http://localhost:5173`

---

## 📊 Dataset

### Format Requirements
Place your dataset in: `backend/data/raw/`

**Supported formats:** CSV (`.csv`) or Excel (`.xlsx`, `.xls`)

**Required columns:**

| Column | Description | Unit |
|--------|-------------|------|
| `energy_consumption` | **Target variable** — daily energy usage | kWh/day |
| `ALLSKY_SFC_SW_DWN` | All Sky Surface Shortwave Downward Irradiance | kW-hr/m²/day |
| `CLRSKY_SFC_SW_DWN` | Clear Sky Surface Shortwave Downward Irradiance | kW-hr/m²/day |
| `ALLSKY_SFC_SW_DIFF` | All Sky Surface Shortwave Diffuse Irradiance | kW-hr/m²/day |
| `T2M` | Temperature at 2 Meters | °C |
| `T2MDEW` | Dew/Frost Point at 2 Meters | °C |
| `WB2M` | Wet Bulb Temperature at 2 Meters | °C |
| `RH2M` | Relative Humidity at 2 Meters | % |
| `QV2M` | Specific Humidity at 2 Meters | g/kg |
| `PRECTOTCORR` | Precipitation | mm/day |
| `WS10M` | Wind Speed at 10 Meters | m/s |
| `WD10M` | Wind Direction at 10 Meters | Degrees |
| `WS50M` | Wind Speed at 50 Meters | m/s |
| `PS` | Surface Pressure | kPa |
| `ALLSKY_SFC_PAR_TOT` | All Sky Insolation | kW-hr/m²/day |
| `ALLSKY_KD` | Clearness Index | — |
| `SZA` | Integrated Solar Zenith Angle | Degrees |
| `ALLSKY_SFC_ALB` | All Sky Surface Albedo | — |
| `ALLSKY_SFC_UV_INDEX` | All Sky Surface UV Index | — |
| `ALLSKY_SFC_UVA` | All Sky Surface UVA Irradiance | W/m² |
| `ALLSKY_SFC_UVB` | All Sky Surface UVB Irradiance | W/m² |
| `ALLSKY_SFC_SW_DNI` | All Sky Surface Shortwave Direct Normal Irradiance | kW-hr/m²/day |

> **Tip:** NASA POWER API (https://power.larc.nasa.gov/) provides all solar/meteorological features in the correct format.

---

## 🧠 Training Models

### Option A: Via Dashboard (recommended)
1. Open `http://localhost:5173`
2. Go to **Dashboard** or **ML Metrics** page
3. Click **Upload & Train** — select your CSV/Excel file
4. Monitor progress in the training status panel
5. Training runs in the background; poll `/api/v1/train/status`

### Option B: Via API
```bash
# If dataset is already in backend/data/raw/
curl -X POST "http://localhost:8000/api/v1/train" \
  -F "epochs=10"

# Check status
curl "http://localhost:8000/api/v1/train/status"
```

### Option C: Upload via API
```bash
curl -X POST "http://localhost:8000/api/v1/train/upload" \
  -F "file=@your_dataset.csv" \
  -F "epochs=10"
```

### Models Trained
| Model | Type | Notes |
|-------|------|-------|
| Decision Tree | Tree | `max_depth=10` |
| Random Forest | Ensemble | `n_estimators=100` |
| XGBoost | Gradient Boosting | `n_estimators=200, lr=0.05` |
| LightGBM | Gradient Boosting | `n_estimators=200, lr=0.05` |
| LSTM | Deep Learning | `epochs=10, seq_len=7` |
| Hybrid | LSTM + LightGBM | LSTM features → LightGBM |

Trained models are saved to `backend/artifacts/models/` and loaded automatically on restart.

---

## 🔌 API Documentation

Base URL: `http://localhost:8000/api/v1`  
Full Swagger docs: `http://localhost:8000/docs`

### All Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | API + model status |
| POST | `/train` | Start training (dataset in data/raw/) |
| POST | `/train/upload` | Upload dataset + start training |
| GET | `/train/status` | Poll training progress |
| POST | `/predict` | Single prediction (all models) |
| POST | `/predict/batch` | Batch predictions |
| GET | `/predict/feature-importance` | Feature importance scores |
| GET | `/forecast?city=Pune&days=7` | Multi-day forecast |
| POST | `/forecast` | Forecast via POST body |
| GET | `/forecast/model-metrics` | Model RMSE, MAE, MAPE, R² |
| GET | `/grid/health?city=Pune&time_range=24h` | Grid health analytics |
| GET | `/sdg/score?city=Pune` | SDG 7 metrics for a city |
| GET | `/sdg/all` | SDG 7 metrics for all cities |

### Response Format (all endpoints)
```json
{
  "status": "success",
  "data": { ... },
  "message": null
}
```

### Example: Single Prediction
```bash
curl -X POST "http://localhost:8000/api/v1/predict" \
  -H "Content-Type: application/json" \
  -d '{
    "ALLSKY_SFC_SW_DWN": 5.2,
    "CLRSKY_SFC_SW_DWN": 6.1,
    "ALLSKY_SFC_SW_DIFF": 1.8,
    "T2M": 28.5, "T2MDEW": 20.1, "WB2M": 24.3,
    "RH2M": 65.0, "QV2M": 18.5, "PRECTOTCORR": 2.0,
    "WS10M": 3.5, "WD10M": 180.0, "WS50M": 5.2,
    "PS": 100.5, "ALLSKY_SFC_PAR_TOT": 2.8,
    "ALLSKY_KD": 0.85, "SZA": 25.0,
    "ALLSKY_SFC_ALB": 0.18, "ALLSKY_SFC_UV_INDEX": 8.0,
    "ALLSKY_SFC_UVA": 45.0, "ALLSKY_SFC_UVB": 1.2,
    "ALLSKY_SFC_SW_DNI": 4.5
  }'
```

Response:
```json
{
  "status": "success",
  "data": {
    "predictions": {
      "xgboost": 1234.5,
      "lightgbm": 1250.2,
      "rf": 1210.8,
      "dt": 1180.0,
      "lstm": 1260.4,
      "hybrid": 1242.1
    },
    "best_model": "xgboost",
    "confidence_score": 0.87,
    "unit": "kWh/day"
  },
  "message": null
}
```

---

## 📊 Dashboard Pages

| Page | Route | Description |
|------|-------|-------------|
| Dashboard | `/dashboard` | Real-time grid health, demand/supply charts, alerts |
| Forecast | `/forecast` | Multi-day demand forecast with hourly breakdown |
| Predict | `/predict` | Interactive slider-based prediction, all model outputs |
| ML Metrics | `/ml` | Model comparison table and charts, feature importance |
| SDG Impact | `/sdg` | SDG 7 radar chart, city comparison, optimisation tips |

---

## 🔧 Configuration

### Backend Environment (optional `.env`)
```
HOST=0.0.0.0
PORT=8000
LOG_LEVEL=INFO
```

### Frontend (`.env.local`)
```
VITE_API_BASE_URL=http://localhost:8000
```

---

## 🧪 Development Workflow

```bash
# Backend (auto-reload)
uvicorn app.main:app --reload

# Frontend (hot module replacement)
npm run dev

# Build frontend for production
npm run build
```

---

## 🌍 SDG 7 Metrics Explained

| Metric | Description |
|--------|-------------|
| **SDG Progress Score** | Composite score (0–100) for SDG 7 achievement |
| **Efficiency Score** | Energy delivery efficiency vs grid losses |
| **Renewable Utilisation** | Actual renewable % vs 40% NDC target |
| **Carbon Savings** | tCO₂ avoided compared to coal baseline |
| **Grid Status Score** | Overall grid health score |

---

## 📦 Production Deployment

```bash
# Backend
pip install gunicorn
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker -b 0.0.0.0:8000

# Frontend
npm run build
# Serve dist/ folder with nginx or any static file server
```

---

## 📝 License
MIT License — built for SDG 7 research and educational purposes.
