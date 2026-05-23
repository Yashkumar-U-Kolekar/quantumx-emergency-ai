# ⚡ QUICK START GUIDE

Welcome to **QUANTUMX // EMERGENCY AI**. This guide provides the fastest way to get the simulation running locally for hackathon judging.

## 🔑 1. Environment Keys
You need two API keys to run this project:
1. **Google Gemini API Key:** (Get from Google AI Studio)
2. **Google Maps API Key:** (With Geometry Library enabled)

---

## 🛠️ 2. Fast Setup Commands

Run these commands in your terminal:

```bash
# 1. Clone & Enter Project
git clone https://github.com/your-username/quantumx-emergency-ai.git
cd quantumx-emergency-ai

# 2. Setup Backend (Terminal 1)
cd backend
cp .env.example .env
# --> Add GEMINI_API_KEY to backend/.env
pip install -r requirements.txt
python run.py

# 3. Setup Frontend (Terminal 2)
cd ../frontend
cp .env.example .env
# --> Add VITE_GOOGLE_MAPS_API_KEY to frontend/.env
npm install
npm run dev
```

---

## 🖥️ 3. Start the Demo
1. Open your browser to `http://localhost:5173`.
2. Wait for the dark-mode tactical map to load.
3. Click the **[ RUN DEMO ]** button on the top right.
4. Watch the simulation progress across 50 ticks as the AI swarm detects hazards, recalculates QUBO routes, and dispatches hospitals.

*Refer to the `PROJECT_EXPLAINER.md` for a deep dive into the architecture and mathematics.*
