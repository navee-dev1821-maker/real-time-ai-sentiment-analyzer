<p align="center">
  <img src="logo.png" alt="Sweety Text Sentiment Analysis Logo" width="160" />
</p>

# Sweety Text Sentiment Analysis

**Live Demo (GitHub Pages):** https://navee-dev1821-maker.github.io/real-time-ai-sentiment-analyzer/  
**Repository:** https://github.com/navee-dev1821-maker/real-time-ai-sentiment-analyzer  
**Stack:** Next.js 15 • React 19 • TypeScript • Tailwind CSS • Three.js • Chart.js • Recharts • Python FastAPI • WebSockets • Hugging Face Transformers • PostgreSQL • SQLAlchemy

---

## 1. Project Folder Structure

```text
cs-b-g11-sentiment-analyzer/
├── docker-compose.yml
├── render.yaml
├── README.md
├── docs/
│   └── TESTING_AND_DEPLOYMENT.md
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── .env.example
│   ├── app/
│   │   ├── main.py
│   │   ├── api/
│   │   │   ├── auth.py          # JWT Register / Login / Me
│   │   │   ├── analyze.py       # Text, Bulk CSV & Live Source endpoints
│   │   │   ├── analytics.py     # Summary, History & PDF Report export
│   │   │   └── system.py        # Health & Settings status
│   │   ├── core/
│   │   │   ├── config.py        # Pydantic Settings
│   │   │   ├── database.py      # SQLAlchemy + PostgreSQL/SQLite
│   │   │   ├── security.py      # Bcrypt + JWT
│   │   │   └── rate_limiter.py  # Sliding-window rate limiter
│   │   ├── models/              # User & SentimentRecord ORM models
│   │   ├── schemas/             # Pydantic request/response schemas
│   │   └── services/
│   │       ├── ai_engine.py     # Hugging Face Transformer NLP + Emotion + LangDetect
│   │       ├── live_sources.py  # RSS, Hacker News, YouTube, Reddit, X APIs
│   │       ├── report_generator.py # ReportLab PDF export
│   │       └── websocket_manager.py # Real-Time WebSocket broadcaster
│   └── tests/
│       ├── conftest.py
│       ├── test_ai_engine.py
│       └── test_api.py
└── frontend/
    ├── package.json
    ├── vercel.json
    ├── .env.example
    └── src/
        ├── app/
        │   ├── page.tsx         # Home Page + 3D Neural Core + Quick Probe
        │   ├── auth/page.tsx    # Login & Registration
        │   ├── dashboard/page.tsx # 3D Futuristic AI Sentiment Dashboard
        │   ├── live/page.tsx    # Live Data Stream Collector
        │   ├── analyze/page.tsx # Multilingual Text Analysis
        │   ├── csv/page.tsx     # Bulk CSV Upload & Batch Analysis
        │   ├── analytics/page.tsx # Chart.js Analytics & PDF Download
        │   ├── history/page.tsx # Searchable PostgreSQL History
        │   └── settings/page.tsx # System, AI Model & API Status
        ├── components/
        │   ├── Navbar.tsx
        │   ├── SentimentBadge.tsx
        │   └── SentimentSphere3D.tsx
        ├── hooks/useSentimentWebSocket.ts
        ├── lib/api.ts
        └── types/sentiment.ts
```

---

## 2. Step-by-Step Installation & Local Run

### Prerequisites
- **Node.js 20+** and **npm**
- **Python 3.11+**
- **PostgreSQL 15+** (or Docker Desktop, or SQLite for quick local dev)

### A. Backend Setup (FastAPI + Hugging Face + PostgreSQL)

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
copy .env.example .env
```

Edit `backend/.env`:
- Set `DATABASE_URL` to your PostgreSQL connection string (e.g. `postgresql+psycopg2://postgres:postgres@localhost:5432/sentiment_db`) or `sqlite:///./sentiment_dev.db` for zero-setup testing.
- Optionally add `YOUTUBE_API_KEY`, `REDDIT_CLIENT_ID` + `REDDIT_CLIENT_SECRET`, and `X_BEARER_TOKEN` for live official social media feeds.

Start the FastAPI server:
```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
API docs will be available at `http://localhost:8000/docs`.

### B. Frontend Setup (Next.js + Three.js)

```bash
cd frontend
copy .env.example .env.local
npm install
npm run dev
```
Open `http://localhost:3000` in your browser.
