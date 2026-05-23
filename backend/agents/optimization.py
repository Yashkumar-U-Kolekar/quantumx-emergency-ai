import numpy as np
from .base import BaseAgent
from optimization.solver import SimulatedAnnealingSolver

class OptimizationAgent(BaseAgent):
    def __init__(self):
        super().__init__(name="Optimization Agent", role="Quantum-Inspired Route Solver")

    async def run(self, context: dict) -> dict:
        # Get centralized scenario state
        routes_state = context.get("routes_state", {})
        state_A = context.get("routes_state", {}).get("Route A: Corridor Alpha (Main Underpass)", {})
        state_B = context.get("routes_state", {}).get("Route B: Elevated Diversion", {})
        state_C = context.get("routes_state", {}).get("Route C: Emergency Bypass", {})

        water_level_A = state_A.get("water_depth", 1.2)
        water_level_B = state_B.get("water_depth", 0.05)
        water_level_C = state_C.get("water_depth", 0.20)

        traffic_density_A = state_A.get("congestion", 0.9)
        traffic_density_B = state_B.get("congestion", 0.3)
        traffic_density_C = state_C.get("congestion", 0.95)

        # Explicit Operational Constraints
        # UNUSABLE routes are physically hard-blocked and excluded from evaluation.
        is_A_unusable = state_A.get("status") in ["FLOODED", "BLOCKED"] or water_level_A > 0.8
        is_B_unusable = state_B.get("status") in ["FLOODED", "BLOCKED"] or water_level_B > 0.8
        is_C_unusable = state_C.get("status") in ["FLOODED", "BLOCKED"] or water_level_C > 0.8

        # Formulate individual route costs with physical hard blocks
        cost_A = 10000.0 if is_A_unusable else 10.0 * water_level_A + 3.0 * traffic_density_A
        cost_B = 10000.0 if is_B_unusable else 1.0 * water_level_B + 2.0 * traffic_density_B
        cost_C = 10000.0 if is_C_unusable else 4.0 * water_level_C + 8.0 * traffic_density_C

        # Constraint Penalty weight
        P = 15.0  

        Q = np.zeros((3, 3))
        # Diagonal (linear terms + constraints)
        Q[0, 0] = cost_A - 2.0 * P
        Q[1, 1] = cost_B - 2.0 * P
        Q[2, 2] = cost_C - 2.0 * P

        # Off-diagonal (constraint interactions)
        Q[0, 1] = 2.0 * P
        Q[0, 2] = 2.0 * P
        Q[1, 0] = 2.0 * P
        Q[1, 2] = 2.0 * P
        Q[2, 0] = 2.0 * P
        Q[2, 1] = 2.0 * P

        # Execute Simulated Annealing solver
        unusable_indices = []
        if is_A_unusable: unusable_indices.append(0)
        if is_B_unusable: unusable_indices.append(1)
        if is_C_unusable: unusable_indices.append(2)
        solver = SimulatedAnnealingSolver(Q, steps=150, unusable_indices=unusable_indices)
        solution = solver.solve()

        # Formulate list of unusable routes for prompt storytelling
        unusable_names = []
        if is_A_unusable: unusable_names.append("Route A: Corridor Alpha (Main Underpass)")
        if is_B_unusable: unusable_names.append("Route B: Elevated Diversion")
        if is_C_unusable: unusable_names.append("Route C: Emergency Bypass")

        incident_type = context.get("incident_type", "Urban Flash Flood & Civilian Entrapment")
        zones = context.get("affected_zones", ["BTM Layout"])
        zone_str = ", ".join(zones)

        # Call Gemini to write an optimization reasoning summary
        prompt = (
            f"Bengaluru Emergency Optimization Solver completed for an emergency: {incident_type}. "
            f"Step 1: The following routes were marked UNUSABLE and strictly excluded from evaluation: {', '.join(unusable_names) if unusable_names else 'None'}. "
            f"Step 2: Evaluated remaining alternative evacuation corridors for extracting stranded civilians from {zone_str}:\n"
            f"- Route A (Corridor Alpha - Main Underpass): Hazard Intensity = {water_level_A:.2f}, Stranded Civilians = {traffic_density_A:.1f}\n"
            f"- Route B (Elevated Diversion): Hazard Intensity = {water_level_B:.2f}, Stranded Civilians = {traffic_density_B:.1f}\n"
            f"- Route C (Emergency Bypass): Hazard Intensity = {water_level_C:.2f}, Stranded Civilians = {traffic_density_C:.1f}\n\n"
            f"Step 3: The solver algorithm locked onto {solution['selected_route']} as the optimal emergency evacuation corridor.\n"
            f"Write a brief, operational intelligence report (under 3 sentences) explaining to the rescue teams WHY this route was selected over the alternatives. "
            f"Focus entirely on human-readable operational reasoning: mention avoiding high hazard zones (UNUSABLE routes), bypassing traffic gridlocks, and ensuring rapid, safe accessibility to medical transit hubs. "
            f"Do not mention QUBO, math matrices, or energy values. Speak like a Tactical Operations Commander."
        )
        system_instruction = "You are the Optimization Agent, a quantum-inspired route solver coordination AI."
        
        gemini_response = self.call_gemini(prompt, system_instruction)
        response_text = gemini_response.strip() if gemini_response else self.get_fallback_response(context, solution)

        return {
            "status": "success",
            "selected_route_index": solution["selected_route_index"],
            "selected_route": solution["selected_route"],
            "qubo_matrix": Q.tolist(),
            "energy_history": solution["energy_history"],
            "response": response_text
        }

    def get_fallback_response(self, context: dict, solution: dict = None) -> str:
        route_name = solution["selected_route"] if solution else "Route B: Elevated Diversion"
        return (
            f"Operational Analysis complete. {route_name} has been secured as the primary civilian extraction corridor. "
            f"This route successfully bypasses critical hazard zones and traffic gridlocks, ensuring safe, rapid access to medical emergency intake. "
            "Dispatching commands to all rescue units immediately."
        )
