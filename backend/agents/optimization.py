import numpy as np
from .base import BaseAgent
from optimization.solver import SimulatedAnnealingSolver

class OptimizationAgent(BaseAgent):
    def __init__(self):
        super().__init__(name="Optimization Agent", role="Quantum-Inspired Route Solver")

    async def run(self, context: dict) -> dict:
        # Get environmental stats from context
        water_level_A = context.get("water_level", 1.2)  # Route A: Silk Board Underpass
        water_level_B = 0.05  # Route B: HSR Bypass (dry)
        water_level_C = 0.20  # Route C: Madiwala Road (partial logging)

        traffic_density_A = context.get("traffic_density_A", 0.9)
        traffic_density_B = context.get("traffic_density_B", 0.3)
        traffic_density_C = context.get("traffic_density_C", 0.95)  # highly congested

        # Formulate individual route costs
        cost_A = 10.0 * water_level_A + 3.0 * traffic_density_A
        cost_B = 1.0 * water_level_B + 2.0 * traffic_density_B
        cost_C = 4.0 * water_level_C + 8.0 * traffic_density_C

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
        solver = SimulatedAnnealingSolver(Q, steps=150)
        solution = solver.solve()

        # Call Gemini to write an optimization reasoning summary
        prompt = (
            f"Bengaluru Emergency Optimization Solver completed. "
            f"Formulated a 3x3 QUBO cost matrix for three alternative routes:\n"
            f"- Route A (Silk Board Underpass): Water Depth = {water_level_A:.2f}m, Traffic = {traffic_density_A:.1f}, Cost = {cost_A:.1f}\n"
            f"- Route B (HSR Bypass): Water Depth = {water_level_B:.2f}m, Traffic = {traffic_density_B:.1f}, Cost = {cost_B:.1f}\n"
            f"- Route C (Madiwala Road): Water Depth = {water_level_C:.2f}m, Traffic = {traffic_density_C:.1f}, Cost = {cost_C:.1f}\n\n"
            f"The solver selected {solution['selected_route']} (selected index = {solution['selected_route_index']}) as the optimal route with a final QUBO Energy of {solution['best_energy']:.2f}.\n"
            f"Briefly explain the optimization rationale (under 3 sentences) focusing on why this bypass is mathematically and physically superior."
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
        route_name = solution["selected_route"] if solution else "Route B: HSR Sector 4 Bypass"
        energy = solution["best_energy"] if solution else -15.2
        return (
            f"Quantum-Inspired Optimization completed. Formulated 3x3 QUBO routing matrix. "
            f"Result: {route_name} has been selected as the optimal evacuation corridor. "
            f"Final QUBO Energy: {energy:.2f}. "
            "Decision broadcasted to Safety and Dispatch Agents."
        )
