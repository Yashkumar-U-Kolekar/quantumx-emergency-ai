import asyncio
import json
import logging
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from sockets.manager import manager
from scenarios.engine import ScenarioEngine
from orchestrator.manager import OrchestrationManager

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("main")

app = FastAPI(title="QuantumX Emergency AI Backend", version="1.0.0")

# Configure CORS for local development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "quantumx-emergency-ai-backend"}

async def run_simulation(websocket: WebSocket):
    """
    A loop that runs the simulation from tick 0 to 90.
    Updates the environment, runs orchestrator logic, and broadcasts frames.
    """
    engine = ScenarioEngine()
    orchestrator = OrchestrationManager()
    
    tick = 0
    max_ticks = 90
    tick_delay = 1.0  # 1 second real-time per simulation tick (can be adjusted)
    
    context = {
        "incident_type": "Urban Flash Flood & Civilian Entrapment",
        "impact_severity": "CRITICAL",
        "affected_zones": ["BTM Layout", "Silk Board Junction", "HSR Sector 4"],
        "water_level": 0.0,
        "severity": 0.0,
        "traffic_density_A": 0.5,
        "traffic_density_B": 0.3,
        "traffic_density_C": 0.6,
        "routes_state": {
            "Route A: Corridor Alpha (Main Underpass)": {"status": "OPEN", "water_depth": 0.0, "congestion": 0.1},
            "Route B: Elevated Diversion": {"status": "OPEN", "water_depth": 0.05, "congestion": 0.3},
            "Route C: Emergency Bypass": {"status": "OPEN", "water_depth": 0.20, "congestion": 0.6}
        },
        "selectedRoute": None,
        "selectedRouteStatus": "EVALUATING",
        "selectedRouteReason": "Pending initial optimization scan.",
        "selected_route": None,
        "hospital_dispatch_targets": ["St. John's Hospital"],
        "evacuation_corridor_status": "PENDING"
    }

    logger.info("Simulation started.")
    
    try:
        while tick <= max_ticks:
            # 1. Let the orchestrator run for this tick (triggers agents at specific steps)
            # Pass a callback to send messages directly back to the client
            async def send_event(payload: dict):
                await manager.send_personal_message(payload, websocket)
            
            await orchestrator.run_tick(tick, context, send_event)
            
            # 2. Step the simulation engine
            sim_state = engine.step(tick, orchestrator.intervention_activated)
            
            # Update running context with current water levels
            context["water_level"] = sim_state["water_level"]
            context["routes_state"]["Route A: Corridor Alpha (Main Underpass)"]["water_depth"] = sim_state["water_level"]
            
            # Automatically mark Route A as FLOODED if depth > 0.8
            if sim_state["water_level"] > 0.8:
                context["routes_state"]["Route A: Corridor Alpha (Main Underpass)"]["status"] = "FLOODED"

            # Assemble current agent statuses
            agent_statuses = {
                "Detection Agent": {
                    "status": orchestrator.detection_agent.status,
                    "role": orchestrator.detection_agent.role
                },
                "Optimization Agent": {
                    "status": orchestrator.optimization_agent.status,
                    "role": orchestrator.optimization_agent.role
                },
                "Hospital Agent": {
                    "status": orchestrator.hospital_agent.status,
                    "role": orchestrator.hospital_agent.role
                },
                "Communication Agent": {
                    "status": orchestrator.communication_agent.status,
                    "role": orchestrator.communication_agent.role
                }
            }
            
            # 3. Combine simulation state, agent statuses, and route info into one packet
            frame = {
                "type": "SIM_STATE",
                "tick": tick,
                "water_level": sim_state["water_level"],
                "metrics": sim_state["metrics"],
                "citizens": sim_state["citizens"],
                "shuttles": sim_state["shuttles"],
                "agents": agent_statuses,
                "selected_route": context.get("selectedRoute"),
                "selectedRouteStatus": context.get("selectedRouteStatus", "EVALUATING"),
                "selectedRouteReason": context.get("selectedRouteReason", ""),
                "routes_state": context.get("routes_state", {}),
                "intervention_active": orchestrator.intervention_activated
            }
            
            # Send the frame to the client
            await manager.send_personal_message(frame, websocket)
            
            # Tick forward
            tick += 1
            await asyncio.sleep(tick_delay)
            
        # Send simulation complete alert
        await manager.send_personal_message({
            "type": "SYS_ALERT",
            "title": "Simulation Concluded",
            "severity": "SUCCESS",
            "description": "Evacuation completed. Area stabilized."
        }, websocket)
        
    except asyncio.CancelledError:
        logger.info("Simulation task was cancelled.")
    except Exception as e:
        logger.error(f"Error in simulation loop: {e}")
        await manager.send_personal_message({
            "type": "SYS_ALERT",
            "title": "Simulation Error",
            "severity": "CRITICAL",
            "description": f"An error occurred: {str(e)}"
        }, websocket)

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    sim_task = None
    
    try:
        while True:
            # Wait for client commands
            data = await websocket.receive_text()
            message = json.loads(data)
            action = message.get("action")
            
            if action == "start":
                # If a simulation is already running, cancel it
                if sim_task and not sim_task.done():
                    sim_task.cancel()
                
                # Start a new simulation task
                sim_task = asyncio.create_task(run_simulation(websocket))
                await manager.send_personal_message({
                    "type": "SYS_ALERT",
                    "title": "Simulation Initiated",
                    "severity": "NORMAL",
                    "description": "Scenario loaded: Bengaluru Monsoon Flood."
                }, websocket)
                
            elif action == "stop":
                if sim_task and not sim_task.done():
                    sim_task.cancel()
                    await manager.send_personal_message({
                        "type": "SYS_ALERT",
                        "title": "Simulation Stopped",
                        "severity": "WARNING",
                        "description": "Simulation stopped by user."
                    }, websocket)
                    
            elif action == "reset":
                if sim_task and not sim_task.done():
                    sim_task.cancel()
                # Broadcast empty state or reset notification
                await manager.send_personal_message({
                    "type": "SYS_ALERT",
                    "title": "Simulation Reset",
                    "severity": "NORMAL",
                    "description": "Ready to run demo."
                }, websocket)
                
    except WebSocketDisconnect:
        logger.info("WebSocket disconnected.")
        if sim_task and not sim_task.done():
            sim_task.cancel()
        manager.disconnect(websocket)
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        if sim_task and not sim_task.done():
            sim_task.cancel()
        manager.disconnect(websocket)
