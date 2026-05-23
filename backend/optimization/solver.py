import random
import numpy as np

class SimulatedAnnealingSolver:
    def __init__(self, Q: np.ndarray, steps: int = 100, T_start: float = 5.0, T_end: float = 0.05):
        self.Q = Q  # 3x3 QUBO matrix
        self.steps = steps
        self.T_start = T_start
        self.T_end = T_end

    def calculate_energy(self, state: np.ndarray) -> float:
        # Energy = x^T * Q * x
        return float(np.dot(state, np.dot(self.Q, state)))

    def solve(self):
        # We represent the decision as a 3-element binary vector: [x0, x1, x2]
        # x0: Route A (Silk Board Underpass - flooded)
        # x1: Route B (HSR Sector 4 Bypass - clean bypass)
        # x2: Route C (Madiwala Road - highly congested)
        
        # Start with a random state
        current_state = np.array([0, 0, 0])
        idx = random.randint(0, 2)
        current_state[idx] = 1
        
        current_energy = self.calculate_energy(current_state)
        
        best_state = current_state.copy()
        best_energy = current_energy
        
        energy_history = [current_energy]
        
        temp = self.T_start
        # Geometric cooling schedule factor
        alpha = (self.T_end / self.T_start) ** (1.0 / self.steps) if self.steps > 0 else 1.0

        for _ in range(self.steps):
            # Propose neighbor by flipping a bit or picking another route
            neighbor = current_state.copy()
            flip_idx = random.randint(0, 2)
            # Flip selected bit
            neighbor[flip_idx] = 1 - neighbor[flip_idx]
            
            # Since we want exactly one route selected, we can add penalty to the QUBO
            # but we can also search specifically within the active subspace.
            # Let's let the solver explore all states so we can show the energy convergence.
            
            neighbor_energy = self.calculate_energy(neighbor)
            dE = neighbor_energy - current_energy
            
            # Metropolis criterion
            if dE < 0 or (temp > 0 and random.random() < np.exp(-dE / temp)):
                current_state = neighbor
                current_energy = neighbor_energy
                if current_energy < best_energy:
                    best_state = current_state.copy()
                    best_energy = current_energy
            
            energy_history.append(current_energy)
            temp *= alpha

        # Ensure we return a valid state (if all 0, default to bypass Route B)
        if sum(best_state) == 0:
            best_state = np.array([0, 1, 0])
            best_energy = self.calculate_energy(best_state)

        # Route names
        routes = ["Route A: Silk Board Underpass", "Route B: HSR Sector 4 Bypass", "Route C: Madiwala Road"]
        selected_route_idx = int(np.argmax(best_state))
        selected_route = routes[selected_route_idx]

        return {
            "best_state": best_state.tolist(),
            "best_energy": best_energy,
            "selected_route_index": selected_route_idx,
            "selected_route": selected_route,
            "energy_history": energy_history
        }
