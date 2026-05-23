# OlympusOS Deep Architecture Analysis

This document provides a deep architectural analysis of OlympusOS. It breaks down the current system components, analyzes communication and orchestration workflows, identifies design patterns, highlights overengineered elements, and provides a concrete, simplified architecture recommendation suitable for a 10-hour hackathon.

---

## 1. Overall System Design

OlympusOS is structured as a multi-tier autonomous urban operations simulator designed to coordinate real-time responses to crisis events (e.g., monsoon flooding, transit failures). It comprises three primary layers:

1.  **Simulation & Synthesis Layer**: Generates physical entity paths (pedestrians, emergency shuttles, safety vehicles) representing baseline conditions (crisis unfolding) and intervention conditions (mitigation active). This is built via static python generator scripts mimicking SUMO (Simulation of Urban MObility) logs.
2.  **Orchestration & Decision Layer**: Executes the agent logic.
    *   *Real-time (Production)*: Relies on Redis lists to exchange messages asynchronously between daemonized agent processes.
    *   *Demo-time (WS Orchestrated)*: Runs a central asynchronous event loop in FastAPI, triggering mock or actual LLM reasoning tasks at hardcoded intervals.
    *   *Quantum Optimization*: An independent Simulated Quantum Annealing (SQA) solver that resolves route cost matrices (QUBO) for routing.
3.  **Visualization & Control Layer**: A web dashboard built on vanilla HTML5/JS and CesiumJS. It renders the geospatial coordinates of the simulation frames and overlays interactive HTML-based agent status cards.

---

## 2. Frontend / Backend Communication

Communication behaves differently depending on the chosen dashboard entrypoint:

### A. WebSocket Mode (`index_new.html` <-> `backend/main.py`)
This is a reactive, push-based architecture:
*   **Initial Connection**: The frontend opens a persistent connection via `new WebSocket('ws://localhost:8000/ws')`.
*   **Triggering the Run**: When the user clicks "Run Demo", the frontend sends an HTTP `POST` to `/run_demo`.
*   **State Streaming**: The backend's `_demo_sequence()` loop wakes up. Every `0.1 seconds` (10 Hz), it reads the current frame from `sumo/output/baseline.json` (or `intervention.json`) and broadcasts it as a JSON payload to the `/ws` channel.
*   **Asynchronous Agent Updates**: In parallel, backend coroutines run the LLMs (or fallback mocks) and broadcast `agent_thinking` and `agent_event` payloads. The frontend updates agent overlay bubbles instantly when these events are received.
*   **Quantum Trigger**: During the timeline loop, the backend runs the QUBO SQA solver and broadcasts a `quantum_optimization` event containing the energy history and final collapsed route choice, prompting the UI to run the Canvas converging graph animation.

### B. Mock-Local Mode (`index.html`)
This is a zero-latency, local-only architecture:
*   The frontend fetches a static `scenario.json` file.
*   A client-side timeline engine (`setInterval` ticking at 100ms) steps through the JSON file, directly dispatching scenario events (camera flights, mock messages, metrics updates, color changes) locally inside the browser.

---

## 3. How Multi-Agent Orchestration Works

There are three completely distinct multi-agent orchestrator implementations in the codebase:

```
                  ┌──────────────────────────────────────────────┐
                  │          Three Orchestration Models          │
                  └──────────────────────────────────────────────┘
                                          │
         ┌────────────────────────────────┼──────────────────────────────┐
         ▼                                ▼                              ▼
┌──────────────────┐             ┌──────────────────┐          ┌──────────────────┐
│   Redis-Queue    │             │   Demo Timeline  │          │   CrewAI Chain   │
│  (agents/*.py)   │             │(backend/main.py) │          │ (agents/crew.py) │
└──────────────────┘             └──────────────────┘          └──────────────────┘
- Real-time loops                - Linear scheduler            - Sequential pipeline
- Async pull/push                - Concurrently fires          - Strict task contexts
- Redis 'commands' queue           coroutine agents            - High latency/cost
- Redis 'events' queue           - WebSockets push
```

### A. Redis-Queue Orchestration
*   **Role**: Decentralized asynchronous messaging.
*   **Loop**: The `OrchestratorAgent` checks the Redis `events` queue. When a crisis event is pushed:
    1.  The Orchestrator queries LLMs (DeepSeek-V3.1) to generate a delegation JSON.
    2.  It pushes individual task commands onto the shared `commands` queue.
    3.  Specialist agents (e.g., `perception`, `safety`) poll the `commands` queue, pull tasks matching their `name`, execute analysis via LLMs (Mistral-Nemo, Qwen-2.5), write status updates to Redis keys, and push reports to `agent_reports`.
    4.  If a specialist detects a severity above `0.7`, it escalates a new event to the `events` queue, restarting the loop.

### B. Demo-Timeline Orchestration
*   **Role**: Sequential simulation.
*   **Loop**: `backend/main.py` schedules agent activations via a static list of timestamps (`TIMELINE`).
*   An orchestrator coroutine runs in the background. When `elapsed_time` hits the pre-defined offset (e.g., `T+10` for detection, `T+20` for optimization), it spawns an async LLM or fallback task, updates the UI log, and displays the response card.

### C. CrewAI Sequential Chain
*   **Role**: Off-line task-chaining.
*   **Loop**: A sequential pipeline where each agent (e.g. `Perception Analyst`, `Transit Coordinator`) executes a specific sub-task in sequence, feeding its results as context to the next task. The final task is executed by the `Orchestrator Agent` to synthesize the emergency plan.

---

## 4. How Event Simulations Are Structured

The traffic simulation relies on **pre-computed frames**, completely decoupling heavy physics calculations from the runtime application:

*   **Simulation Script**: `sumo/generate_sim_data.py` uses procedural algorithms to generate 60 seconds (600 frames at 10 Hz) of coordinate data.
*   **Entities Tracked**:
    *   `pedestrians`: A list of coordinate objects `{"id": "p0", "lng": x, "lat": y, "gate": "gate4"}`.
    *   `buses`: Emergency transit coordinates moving from the depot to Silk Board.
    *   `signals`: Boolean states of local traffic lights.
    *   `metro_m5`: Operational status ("ok" vs "failed").
*   **Scenario Paths**:
    *   `baseline.json`: Density at Gate 4 climbs continuously from `0.40` to `0.95`. Pedestrian coordinates drift together towards Gate 4 to simulate a crowd crush.
    *   `intervention.json`: The intervention activates at `t=25`. Emergency shuttle buses are populated, the evacuation corridor is flagged as active, and the crowd coordinates disperse randomly.

---

## 5. How the CesiumJS Map is Integrated

CesiumJS handles the rendering viewport, but utilizes a hybrid 3D-to-2D overlay architecture for interactive UI cards:

1.  **3D Geometry Layer**:
    *   Metro lines and evacuation pathways are rendered using dynamic `polyline` entities. Their widths and colors are bound to reactive callback functions (`Cesium.CallbackProperty`) checking local JS status variables.
    *   Hospitals are static Point entities with associated Text Billboard labels.
    *   Flood zones are represented as semi-transparent `ellipse` shapes on the ground.
2.  **High-Performance Point Collection**:
    Instead of adding slow, full-scale 3D models for all 60+ pedestrians and emergency vehicles, OlympusOS uses `Cesium.PointPrimitiveCollection`. This allows the client to remove and redraw hundreds of dots on the canvas at 10-20 FPS with minimal memory overhead.
3.  **3D-to-2D Screen Overlay**:
    *   Interactive agent status cards (e.g., `#ai-detection` and `#ab-detection` speech bubbles) are standard HTML divs placed on top of the Cesium container.
    *   On every frame, the application hooks into the viewer's `postRender` lifecycle hook:
        ```javascript
        const windowCoordinates = Cesium.SceneTransforms.wgs84ToWindowCoordinates(
            viewer.scene, 
            agentGeographicCartesian3
        );
        ```
    *   If the target point is in the viewport, the script updates the HTML div's `style.left` and `style.top` in pixels, sticking the UI cards to their physical 3D geographic coordinates seamlessly.

---

## 6. How the Live Dashboard Updates Work

1.  **Event Subscription Loop**: The client registers a callback on the WebSocket `onmessage`.
2.  **Message Dispatcher**: Incoming JSON objects are sorted via a switch case based on `msg.type`:
    *   `sim_state`: Ingests the new array of pedestrians and buses into the Cesium Point Collections.
    *   `agent_thinking`: Highlights the agent's 3D-pinned HTML icon and triggers an audio ping (via Web Audio API).
    *   `agent_event`: populates the agent's overlay speech bubble with typewriter text animation.
    *   `quantum_optimization`: Triggers the canvas SQA annealing graph overlay.
    *   `metro_failure` / `corridor_open` / `crisis_contained`: Transition UI indicators, update HUD metric text counters, and toggle colors.

---

## 7. How Emergency Workflows Are Sequenced

```
[ Crisis Detection ] (T+0s)
  ├── Metro fails
  ├── Water level triggers severity thresholds
  └── Detection Agent analyzes waterlogging (T+10s)
         │
         ▼
[ Routing & Mitigation ] (T+20s)
  ├── Optimization Agent requests quantum routing solver
  ├── Quantum QUBO collapses to optimal dry corridor path
  └── Safety Agent activates evacuation corridor (T+28s)
         │
         ▼
[ Resource Dispatch ] (T+30s)
  ├── Transit Agent deploys 30 emergency buses from HSR Depot
  └── Hospital Agent dispatches ambulances
         │
         ▼
[ Communication & Recovery ] (T+45s)
  ├── Comms Agent broadcasts multilingual Kannada/English alerts
  ├── Simulated water pumps drain streets (T+48s)
  └── Crisis contained, state resets to resolved (T+55s)
```

---

## 8. Reusable Patterns

*   **HTML Overlay Billboard Projection**: Translating ECEF geographic positions to window pixel coordinates on rendering ticks. This lets you build rich CSS/HTML dashboards overlaying a 3D canvas without writing custom WebGL shaders.
*   **Static Sim Pre-calculation**: Generating simulation frames offline to JSON files. This ensures your dashboard runs at 60 FPS without requiring live physics or SUMO engines in the backend.
*   **Fallback Agent Mocking**: Designing a backend helper (`_fallback(name)`) that bypasses live LLM APIs if credentials fail, returning formatted responses locally.
*   **Web Audio API Synth**: Generating feedback beeps in the browser (`beep(freq, duration)`) dynamically using oscillators, avoiding loading heavy audio assets.

---

## 9. What is Overengineered (Anti-patterns for a Hackathon)

1.  **Multiple Concurrent Agent Backends**: Having a Redis-based loop (`agents/`), a CrewAI framework, *and* a FastAPI websocket pipeline (`backend/main.py`) causes immense cognitive load and code duplication.
2.  **Redis-based State Management**: Polling Redis queue lists is complex to set up, debug, and monitor. It is completely unnecessary for a hackathon demo.
3.  **Speechmatics Real-time Audio Streaming**: Real-time audio streaming is highly unstable over standard internet connections and is prone to authentication and timeout errors.
4.  **Google Photorealistic 3D Tiles**: Heavy tiles slow down development, introduce API key security leaks, and cause render lag during screen sharing.

---

## 10. Simplified Rebuild Recommendations

To rebuild or adapt this architecture in a 10-hour hackathon, follow this streamlined architecture:

### A. Minimal Architecture Diagram

```
┌────────────────────────────────────────────────────────┐
│                        FRONTEND                        │
│  - CesiumJS (Standard Viewport)                        │
│  - HTML Overlays (Projected via postRender coordinates)│
│  - WebSockets Client (Listens for state updates)       │
└───────────────────────────▲────────────────────────────┘
                            │ WebSocket Connection
┌───────────────────────────┴────────────────────────────┐
│                        BACKEND                         │
│  - FastAPI WebSockets Endpoint (/ws)                   │
│  - Central Timer Thread (Sleeps 100ms between frames)  │
│  - Static Simulation Parser (Loads simulation JSON)    │
│  - Async Mock/Live LLM Task Invoker                    │
└────────────────────────────────────────────────────────┘
```

### B. Implementation Plan
1.  **Single Backend File**: Use a single FastAPI app (`backend/main.py`) that serves both a WebSocket endpoint `/ws` and static files.
2.  **Decoupled JSON Timeline**: Store your entire simulation sequence (the timeline, mock logs, coordinates, and agent responses) in a single JSON file.
3.  **State Thread**: Use `asyncio.sleep` to tick through your timeline, broadcasting frames directly to the frontend.
4.  **Frontend Layout**: Keep the hybrid projection layout—it is highly visual and easy to configure via HTML/CSS. Use standard OpenStreetMap textures for Cesium.
