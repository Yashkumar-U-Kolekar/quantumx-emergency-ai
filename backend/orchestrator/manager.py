import logging
from typing import Dict, Any, Callable, Awaitable
from agents.detection import DetectionAgent
from agents.optimization import OptimizationAgent
from agents.hospital import HospitalAgent
from agents.communication import CommunicationAgent

logger = logging.getLogger("orchestrator")

class OrchestrationManager:
    def __init__(self):
        # Initialize the 4 modular agents
        self.detection_agent = DetectionAgent()
        self.optimization_agent = OptimizationAgent()
        self.hospital_agent = HospitalAgent()
        self.communication_agent = CommunicationAgent()
        
        # Keep track of agent outputs in this run
        self.agent_outputs: Dict[str, Any] = {}
        self.intervention_activated = False
        self.selected_route = None

    def reset(self):
        self.detection_agent.status = "idle"
        self.optimization_agent.status = "idle"
        self.hospital_agent.status = "idle"
        self.communication_agent.status = "idle"
        self.agent_outputs = {}
        self.intervention_activated = False
        self.selected_route = None
        logger.info("Orchestration Manager reset complete.")

    async def run_tick(self, tick: int, context: dict, broadcast_callback: Callable[[dict], Awaitable[None]]):
        """
        Invoked on every simulation tick. Inspects schedule and triggers agents.
        """
        # Trigger T+5: Detection Agent
        if tick == 5:
            await self._execute_agent(self.detection_agent, context, broadcast_callback)
            det_out = self.agent_outputs.get("Detection Agent", {})
            if det_out.get("is_critical"):
                context["severity"] = det_out.get("severity", 0.6)
                await broadcast_callback({
                    "type": "SYS_ALERT",
                    "title": "Flood Alert Triggered",
                    "severity": "WARNING",
                    "description": "Silk Board Underpass flooded. Initiating optimization."
                })

        # Trigger T+15: Optimization Agent (if flooding was detected)
        elif tick == 15:
            # Inject sensor traffic metrics for QUBO formulation
            context["traffic_density_A"] = 0.95
            context["traffic_density_B"] = 0.25
            context["traffic_density_C"] = 0.85
            
            await self._execute_agent(self.optimization_agent, context, broadcast_callback)
            opt_out = self.agent_outputs.get("Optimization Agent", {})
            if opt_out.get("status") == "success":
                self.selected_route = opt_out.get("selected_route")
                context["selected_route"] = self.selected_route
                
                # Send the QUBO solver convergence and matrix to the UI
                await broadcast_callback({
                    "type": "QUANTUM_SOLVE",
                    "qubo": opt_out.get("qubo_matrix"),
                    "energy_history": opt_out.get("energy_history"),
                    "selected_route": self.selected_route,
                    "selected_route_index": opt_out.get("selected_route_index")
                })
                
                # Enable the intervention state (coordinate redirection + shuttle dispatches)
                self.intervention_activated = True
                
                await broadcast_callback({
                    "type": "SYS_ALERT",
                    "title": "Evacuation Route Converged",
                    "severity": "SUCCESS",
                    "description": f"Optimal path: {self.selected_route}."
                })

        # Trigger T+25: Hospital Dispatch Agent
        elif tick == 25:
            await self._execute_agent(self.hospital_agent, context, broadcast_callback)
            await broadcast_callback({
                "type": "SYS_ALERT",
                "title": "Medical Assets Dispatched",
                "severity": "NORMAL",
                "description": "Ambulances en route to triage points."
            })

        # Trigger T+35: Communication Agent
        elif tick == 35:
            await self._execute_agent(self.communication_agent, context, broadcast_callback)
            await broadcast_callback({
                "type": "SYS_ALERT",
                "title": "Public Broadcast Dispatched",
                "severity": "NORMAL",
                "description": "Bilingual SMS cell broadcasts issued."
            })

    async def _execute_agent(self, agent, context: dict, broadcast_callback: Callable[[dict], Awaitable[None]]):
        # 1. Broadcast thinking status
        await broadcast_callback({
            "type": "AGENT_UPDATE",
            "agent": agent.name,
            "role": agent.role,
            "status": "thinking",
            "response": ""
        })
        
        # 2. Run agent execution
        output = await agent.execute(context)
        self.agent_outputs[agent.name] = output
        
        # 3. Broadcast completion
        await broadcast_callback({
            "type": "AGENT_UPDATE",
            "agent": agent.name,
            "role": agent.role,
            "status": agent.status,
            "response": output.get("response", "")
        })
