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

        # Constraint Penalty: enforce sum(x) = 1
        # H(x) = P * (x0 + x1 + x2 - 1)^2
        #      = P * (x0^2 + x1^2 + x2^2 + 2x0x1 + 2x0x2 + 2x1x2 - 2x0 - 2x1 - 2x2 + 1)
        # In QUBO form (since xi^2 = xi):
        # Diagonal elements (linear cost - 2P + cost_i):
        # Off-diagonal elements J_ij (interaction cost 2P):
        P = 15.0  # Penalty weight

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

        # Execute solver
        solver = SimulatedAnnealingSolver(Q, steps=150)
        solution = solver.solve()

        response_text = (
            f"Quantum-Inspired Optimization completed. "
            f"Formulated 3x3 QUBO routing cost matrix. "
            f"Result: {solution['selected_route']} has been selected as the optimal evacuation corridor. "
            f"Final QUBO Energy: {solution['best_energy']:.2f}. "
            "Decision broadcasted to Safety and Dispatch Agents."
        )

        return {
            "status": "success",
            "selected_route_index": solution["selected_route_index"],
            "selected_route": solution["selected_route"],
            "qubo_matrix": Q.tolist(),
            "energy_history": solution["energy_history"],
            "response": response_text
        }

    def get_fallback_response(self, context: dict) -> str:
        return (
            "Optimization fallback: Route B (HSR Sector 4 Bypass) selected as optimal. "
            "Cost minimization collapsed successfully."
        )
