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
        # Event 1: T+2 - Heavy Rain Detected
        if tick == 2:
            await broadcast_callback({
                "type": "SYS_ALERT",
                "title": "Severe Weather Warning",
                "severity": "WARNING",
                "description": "Meteorological radar detects heavy cloudburst over South Bengaluru. Precipitation >50mm/hr."
            })

        # Event 2: T+5 - Detection Agent & Flooding near Silk Board
        elif tick == 5:
            await self._execute_agent(self.detection_agent, context, broadcast_callback)
            det_out = self.agent_outputs.get("Detection Agent", {})
            if det_out.get("is_critical"):
                context["severity"] = det_out.get("severity", 0.6)
                await broadcast_callback({
                    "type": "SYS_ALERT",
                    "title": "CSB Underpass Flooded",
                    "severity": "CRITICAL",
                    "description": f"Water logging depth exceeded 1.0m (current: {context['water_level']:.2f}m). Main road blocked."
                })

        # Event 3: T+10 - Metro Disruption Occurs
        elif tick == 10:
            await broadcast_callback({
                "type": "SYS_ALERT",
                "title": "Metro Line Disrupted",
                "severity": "CRITICAL",
                "description": "CSB Station tracks flooded. Yellow Line traction power grid isolated. Subway transit suspended."
            })

        # Event 4: T+15 - Crowd Density Spike Predicted & Route Optimization
        elif tick == 15:
            # Inject sensor traffic metrics for QUBO formulation
            context["traffic_density_A"] = 0.95
            context["traffic_density_B"] = 0.25
            context["traffic_density_C"] = 0.85
            
            await broadcast_callback({
                "type": "SYS_ALERT",
                "title": "Traffic Gridlock Warning",
                "severity": "WARNING",
                "description": "BTM-Silk Board lanes fully congested. Critical crowd density spike predicted at underpass."
            })
            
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
                    "description": f"QUBO optimization complete. Optimal redirection bypass: {self.selected_route}."
                })

        # Event 5 & 6: T+25 - Ambulances Rerouted & Hospitals Alerted
        elif tick == 25:
            await self._execute_agent(self.hospital_agent, context, broadcast_callback)
            await broadcast_callback({
                "type": "SYS_ALERT",
                "title": "Ambulance Routes Diverted",
                "severity": "SUCCESS",
                "description": f"St. John's Hospital units dispatched. Traffic lights overridden to prioritize {self.selected_route}."
            })

        # T+35: Communication Agent Warning Systems
        elif tick == 35:
            await self._execute_agent(self.communication_agent, context, broadcast_callback)
            await broadcast_callback({
                "type": "SYS_ALERT",
                "title": "Public Broadcast Active",
                "severity": "NORMAL",
                "description": "Bilingual SMS cell broadcasts issued. ORR and Sarjapur VMS warning boards updated."
            })

        # Event 7: T+50 - Emergency Stabilized
        elif tick == 50:
            await broadcast_callback({
                "type": "SYS_ALERT",
                "title": "Crisis Stabilizing",
                "severity": "SUCCESS",
                "description": "Water levels receding under pump drainage. Citizen evacuation index reaches 100% safety."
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
