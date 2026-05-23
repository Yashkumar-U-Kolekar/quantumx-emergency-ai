<div align="center">
  <h1>⚡ QUANTUMX // EMERGENCY AI ⚡</h1>
  <p><strong>AI-Powered Urban Emergency Coordination Platform</strong></p>
  
  [![Hackathon](https://img.shields.io/badge/Hackathon-QX_HackQuantum_for_Social_Good-06b6d4?style=for-the-badge&logo=hackaday)](https://example.com)
  [![Tech](https://img.shields.io/badge/Optimization-QUBO_%2B_Simulated_Annealing-10b981?style=for-the-badge)](https://example.com)
  [![AI](https://img.shields.io/badge/AI_Engine-Gemini_Pro-f59e0b?style=for-the-badge)](https://example.com)
</div>

<br/>

## 🚨 1. Problem Statement: The Fragility of Urban Mobility
Bengaluru, as a rapidly expanding megacity, faces immense and highly unique logistical challenges during urban crises. 
* **Urban Flooding:** Critical choke points like the Central Silk Board Underpass experience severe waterlogging during cloudbursts, instantly severing arterial mobility.
* **Cascading Gridlock:** A localized hazard instantly ripples into massive, city-wide traffic congestion.
* **Fragmented Emergency Systems:** BBMP, Bengaluru Traffic Police (BTP), and hospital dispatch networks operate in disconnected silos, relying on reactive phone calls instead of predictive data.
* **Fatal Delays:** Manual coordination leads to contradictory routing, inadvertently trapping ambulances and civilians in hazard zones.

---

## 💡 2. Solution Overview
**QUANTUMX // EMERGENCY AI** is a scenario-agnostic, AI-powered disaster response orchestration engine. By bridging real-time **multi-agent intelligence** with a **Quantum-Inspired QUBO routing layer**, the platform dynamically resolves emergency mobility gridlocks in real-time.

Operating from a futuristic, mission-control tactical dashboard, the system functions as a centralized **Single Source of Truth (SSOT)**. It mathematically evaluates safe extraction corridors and autonomously synchronizes civilian evacuation, hospital dispatch, and multilingual public broadcasting.

---

## ✨ 3. Core Features
* 🧭 **Real-Time Route Optimization:** Continuously evaluates candidate routes and masks physically unusable paths.
* 🤖 **Multi-Agent Coordination Swarm:** 4 specialized Gemini-powered AI agents process data, generate manifests, and broadcast alerts without human latency.
* ⚛️ **Quantum-Inspired Optimization:** Solves complex multi-variable routing constraints instantly using Simulated Annealing.
* 🏥 **Hospital & Dispatch Coordination:** Generates live triage capacity updates and restricts ambulance routing to mathematically secured corridors.
* 🌍 **Multilingual Public Alerts:** Automatically drafts SMS warning broadcasts in English and Kannada.
* 💻 **Tactical Mission-Control Dashboard:** A highly immersive, high-performance visual command center built with React and Google Maps.

---

## ⚛️ 4. The Quantum Component: QUBO
Finding a safe evacuation route during a disaster isn't just about finding the shortest path. It involves simultaneously balancing **hazard intensity, traffic density, and capacity.** 

We modeled this as a **Quadratic Unconstrained Binary Optimization (QUBO)** problem.
*   **The Math:** `H(x) = Σ Jᵢⱼ xᵢ xⱼ + Σ hᵢ xᵢ`
*   **The Method:** We use a simulated annealing algorithm to solve the QUBO matrix. The engine applies massive mathematical penalties (`J_ij`) to conflicting routes, forcing the system to collapse into the lowest "energy state"—the absolute safest, optimal corridor.
*   **Why It Matters:** Classical algorithms struggle to dynamically weigh dozens of conflicting constraints instantly. Our quantum-inspired approach is infinitely scalable and mathematically prepared for deployment on native Quantum Processing Units (QPUs).

---

## 🛠️ 5. Tech Stack
*   **Frontend:** React, Vite, Google Maps API, CSS Glassmorphism
*   **Backend:** FastAPI (Python), WebSockets
*   **AI Engine:** Google Gemini API
*   **Optimization:** Numpy, Custom Simulated Annealing (QUBO)

---

## 🏗️ 6. System Architecture

```mermaid
graph TD
    subgraph 🌍 Urban Telemetry
        SENSORS[IoT Water/Hazard Sensors]
        TRAFFIC[Google Maps Traffic API]
    end

    subgraph ⚡ Backend Orchestration Layer
        ENGINE[FastAPI Scenario Engine]
        STATE[(Centralized Shared State)]
        QUBO[QUBO Optimization Solver]
        
        ENGINE <--> STATE
        STATE <--> QUBO
    end

    subgraph 🤖 AI Swarm Intelligence
        DET[Detection Agent]
        OPT[Optimization Agent]
        HOS[Hospital Agent]
        COM[Communication Agent]
        
        STATE --> DET
        QUBO --> OPT
        STATE --> HOS
        STATE --> COM
    end

    subgraph 💻 Tactical Mission Control
        UI[React / Vite Dashboard]
        MAP[Google Maps Overlay]
        SOCKETS((WebSocket Stream))
    end

    SENSORS --> ENGINE
    TRAFFIC --> ENGINE
    
    DET & OPT & HOS & COM --> SOCKETS
    STATE --> SOCKETS
    SOCKETS <--> UI
    UI --> MAP
```

---

## 🔄 7. Operational Workflow
1.  **Disruption Detected:** System registers an anomaly (e.g., severe flash flood).
2.  **Hazards Evaluated:** Detection Agent assesses severity; triggers intervention protocols.
3.  **Unusable Elimination:** Physically impassable routes are masked out dynamically.
4.  **QUBO Optimization:** Solver evaluates all viable routes based on live traffic and hazard data.
5.  **Best Route Selected:** The algorithm converges; Map UI visually locks the "Cyan" safe corridor.
6.  **Hospitals Coordinated:** Hospital Agent dispatches ambulances specifically down the secured route.
7.  **Public Alerts:** Communication Agent broadcasts warnings urging civilians to utilize the bypass.

---

## 📸 8. Screenshots
*(Add high-res screenshots of your dashboard here before submission)*
- `[Screenshot 1: The Main Tactical Map with Unusable Route highlighted]`
- `[Screenshot 2: The Swarm Agent Control Panel]`
- `[Screenshot 3: The QUBO Convergence Matrix]`

---

## 🚀 9. Installation & Local Setup

### Prerequisites
- Node.js (v18+)
- Python (v3.9+)

### Step 1: Clone the Repository
```bash
git clone https://github.com/your-username/quantumx-emergency-ai.git
cd quantumx-emergency-ai
```

### Step 2: Environment Setup
Copy the example environment files and replace the placeholders with your actual keys.
```bash
# Backend
cd backend
cp .env.example .env
# Edit backend/.env -> GEMINI_API_KEY=your_key

# Frontend
cd ../frontend
cp .env.example .env
# Edit frontend/.env -> VITE_GOOGLE_MAPS_API_KEY=your_key
```

### Step 3: Run the Backend (Terminal 1)
```bash
cd backend
pip install -r requirements.txt
python run.py
```

### Step 4: Run the Frontend (Terminal 2)
```bash
cd frontend
npm install
npm run dev
```
Navigate to `http://localhost:5173` in your browser.

---

## 🎯 10. Hackathon Alignment
**QX HackQuantum for Social Good**
**Official Problem Statement:** *Secure & Intelligent Emergency Response System*
This project directly addresses the core hackathon themes by merging frontier technologies (Quantum-inspired computing & AI LLMs) to solve critical civic and infrastructure challenges in major Indian metros.

## 🌍 11. SDG Alignment
*   **SDG 3 (Good Health and Well-Being):** Faster ambulance routing directly saves lives in critical "golden hour" windows.
*   **SDG 9 (Industry, Innovation, and Infrastructure):** Introduces quantum-inspired computing to civic infrastructure management.
*   **SDG 11 (Sustainable Cities and Communities):** Makes megacities highly resilient to climate-induced urban disasters.

---

## 🔮 12. Future Improvements
*   **Native Quantum Execution:** Migrate the classical Simulated Annealing solver to run directly on D-Wave or AWS Braket QPUs.
*   **Live API Hookups:** Replace simulated IoT state with live BBMP weather APIs and Google Maps Traffic endpoints.
*   **Edge Compute:** Containerize the AI agents to run on secure government Edge servers.

---

## 👥 13. Team
*   **[Your Name / Team Member 1]** - Role (e.g., Quantum Algorithm Design, AI Orchestration)
*   **[Team Member 2]** - Role (e.g., Full-Stack Development, Map UI)
*   **[Team Member 3]** - Role (e.g., Product Design, Pitch Strategy)

---
<div align="center">
  <p><i>Bringing Order to Chaos.</i></p>
</div>
