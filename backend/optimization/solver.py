import random
import numpy as np

class SimulatedAnnealingSolver:
    def __init__(self, Q: np.ndarray, steps: int = 150, T_start: float = 100.0, T_end: float = 0.01, unusable_indices: list = None):
        self.Q = Q  # 3x3 QUBO matrix
        self.steps = steps
        self.T_start = T_start
        self.T_end = T_end
        self.unusable_indices = unusable_indices or []

    def calculate_energy(self, state: np.ndarray) -> float:
        # Energy = x^T * Q * x
        return float(np.dot(state, np.dot(self.Q, state)))

    def solve(self):
        # We represent the decision as a 3-element binary vector: [x0, x1, x2]
        # x0: Route A (Silk Board Underpass - flooded)
        # x1: Route B (HSR Sector 4 Bypass - clean bypass)
        # x2: Route C (Madiwala Road - highly congested)
        
        # Get valid indices
        valid_indices = [i for i in range(3) if i not in self.unusable_indices]
        if not valid_indices:
            valid_indices = [1]  # Fallback to bypass

        # Start with a random valid state
        current_state = np.array([0, 0, 0])
        idx = random.choice(valid_indices)
        current_state[idx] = 1
        
        current_energy = self.calculate_energy(current_state)
        
        best_state = current_state.copy()
        best_energy = current_energy
        
        energy_history = [current_energy]
        
        temp = self.T_start
        # Geometric cooling schedule factor
        alpha = (self.T_end / self.T_start) ** (1.0 / self.steps) if self.steps > 0 else 1.0

        for _ in range(self.steps):
            neighbor = current_state.copy()
            
            # Neighborhood: 50% chance to flip a bit, 50% chance to swap active route
            if random.random() < 0.5 and sum(neighbor) == 1:
                # Swap active route to another valid route
                active_idx = np.argmax(neighbor)
                possible_swaps = [i for i in valid_indices if i != active_idx]
                if possible_swaps:
                    new_idx = random.choice(possible_swaps)
                    neighbor[active_idx] = 0
                    neighbor[new_idx] = 1
            else:
                # Standard bit flip
                flip_idx = random.choice(valid_indices)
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

        # Ensure we return a valid state
        if sum(best_state) == 0 or np.argmax(best_state) in self.unusable_indices:
            best_state = np.array([0, 0, 0])
            best_state[valid_indices[0]] = 1
            best_energy = self.calculate_energy(best_state)

        # Route names
        routes = ["Route A: Corridor Alpha (Main Underpass)", "Route B: Elevated Diversion", "Route C: Emergency Bypass"]
        selected_route_idx = int(np.argmax(best_state))
        selected_route = routes[selected_route_idx]

        return {
            "best_state": best_state.tolist(),
            "best_energy": best_energy,
            "selected_route_index": selected_route_idx,
            "selected_route": selected_route,
            "energy_history": energy_history
        }
