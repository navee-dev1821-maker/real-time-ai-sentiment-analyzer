# Testing & Production Deployment Guide (`CS-B-G11`)

## 1. Running Backend Tests (`pytest`)
```bash
cd backend
pytest -v
```
This runs:
- `tests/test_ai_engine.py`: Sentiment classification, confidence scoring, language detection, URL/mention preprocessing.
- `tests/test_api.py`: Health & settings endpoints, JWT registration/login, text analysis, analytics summary, history filtering, ReportLab PDF generation (`%PDF` header check), CSV batch upload, Demo live stream labeling, and WebSocket `/ws/sentiment` ping/pong.

## 2. Running Frontend Checks
```bash
cd frontend
npm run typecheck
npm run build
```

## 3. Production Deployment

### Frontend → Vercel
1. Import the `frontend/` directory in Vercel.
2. Set environment variables in Vercel:
   - `NEXT_PUBLIC_API_URL=https://<your-backend-domain>/api`
   - `NEXT_PUBLIC_WS_URL=wss://<your-backend-domain>/ws/sentiment`
3. Deploy (uses `frontend/vercel.json`).

### Backend + PostgreSQL → Render or Railway
1. Connect the repository and use `render.yaml` at the repo root (or deploy `backend/Dockerfile` on Railway).
2. Set `CORS_ORIGINS` to your Vercel production URL (`https://your-app.vercel.app`).
3. Set `SECRET_KEY` to a strong 64-character random secret.
4. Set optional official API keys (`YOUTUBE_API_KEY`, `REDDIT_CLIENT_ID`, `REDDIT_CLIENT_SECRET`, `X_BEARER_TOKEN`) in the cloud environment variables.
