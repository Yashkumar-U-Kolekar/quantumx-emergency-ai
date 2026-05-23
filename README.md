# 🏛️ QuantumX: Multi-Agent Flood Response Coordination Platform

An emergency response simulator for monsoon flooding at the **Central Silk Board (CSB) Junction, Bengaluru**, featuring 3D geospatial overlays, timeline-based agent execution, and route optimization using a Simulated Quantum Annealing (QUBO) mathematical solver.

---

## 🏗️ Project Architecture

*   **Backend**: FastAPI WebSockets server running a procedural simulation engine (citizens and rescue vehicles moving in real-time) and driving 4 AI agents sequentially along a timeline (T+0 to T+90s).
*   **Optimization Layer**: A 3x3 QUBO matrix representing route costs solved via Simulated Annealing in pure Python.
*   **Frontend**: React (Vite) displaying a 3D CesiumJS map of Bengaluru, metrics cards, real-time agent status cards, dynamic scrolling logs, and the QUBO energy convergence chart.

---

## 🚀 How to Run the Platform

### 1. Start the FastAPI Backend
Ensure you have Python 3 installed.

```bash
# Navigate to the backend directory
cd backend

# Install dependencies (fastapi, uvicorn, numpy, pydantic)
pip install -r requirements.txt

# Start the uvicorn development server
python run.py
```

The backend starts on `http://127.0.0.1:8000` with the WebSocket endpoint at `ws://127.0.0.1:8000/ws`.

---

### 2. Start the React Frontend
Ensure you have Node.js and npm installed.

```bash
# Navigate to the frontend directory
cd frontend

# Install package dependencies
npm install

# Start the Vite development server
npm run dev
```

The frontend launches on `http://localhost:3000`.

---

## 🔄 Emergency Simulation Flow
1.  Open `http://localhost:3000` in your web browser.
2.  Verify the HUD status shows **LIVE ENGINE WEB-PORT** (connected).
3.  Click **▶ RUN DEMO** to trigger the simulation.
4.  **T+5s**: The **Perception Agent** detects critical water depth ($>1.0\text{m}$) at Silk Board, triggering the crisis protocol.
5.  **T+15s**: The **Optimization Agent** formulates the QUBO cost matrix, runs Simulated Annealing, and determines that **Route B (HSR Sector 4 Bypass)** is the optimal corridor. The convergence curve displays on the chart, and citizen coordinate paths on the map reroute to the bypass.
6.  **T+25s**: The **Hospital Agent** coordinates beds and dispatches emergency triage ambulances to St. John's Hospital.
7.  **T+35s**: The **Communication Agent** broadcasts Kannada and English cell SMS alerts to dynamic warning boards.
8.  **T+90s**: Simulation completes. Metrics report all citizens successfully evacuated and stabilized.
