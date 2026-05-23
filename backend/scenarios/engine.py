import random
import math
from typing import List, Dict

class ScenarioEngine:
    def __init__(self):
        # Define key coordinates in Bengaluru (lat, lng)
        self.SILK_BOARD_UNDERPASS = (12.9176, 77.6244)
        self.HSR_DEPOT = (12.9100, 77.6350)
        self.HSR_BYPASS_CORRIDOR = (12.9120, 77.6380)
        self.ST_JOHNS_HOSPITAL = (12.9290, 77.6200)
        self.BTM_SPAWN = (12.9160, 77.6080)

        # Pre-generate 30 citizen profiles
        self.citizens = []
        for i in range(30):
            # Give citizens slightly randomized starting positions around BTM
            start_lat = self.BTM_SPAWN[0] + random.uniform(-0.001, 0.001)
            start_lng = self.BTM_SPAWN[1] + random.uniform(-0.001, 0.001)
            self.citizens.append({
                "id": f"citizen_{i}",
                "lat": start_lat,
                "lng": start_lng,
                "speed": random.uniform(0.00003, 0.00006),
                "status": "waiting"  # waiting, evacuating, rescued
            })

        # Pre-generate emergency shuttles (deployable later)
        self.shuttles = []
        for i in range(5):
            self.shuttles.append({
                "id": f"shuttle_{i}",
                "lat": self.HSR_DEPOT[0],
                "lng": self.HSR_DEPOT[1],
                "speed": 0.0001,
                "status": "depot",  # depot, moving_to_underpass, rescuing, returning
                "capacity": 8,
                "passengers": []
            })

    def step(self, tick: int, intervention_active: bool) -> dict:
        """
        Calculates simulation entity updates for a single tick (1 second intervals, 0-90).
        """
        # 1. Update Water Level
        # Rises continuously, but stabilizers turn on if intervention is active
        if intervention_active:
            # Drains water gradually after T=25
            water_level = max(0.1, 1.5 - (tick - 25) * 0.04)
        else:
            # Keeps rising in baseline
            water_level = min(2.0, tick * 0.02)

        # 2. Update Citizens
        active_evacuees = 0
        rescued_count = 0

        for citizen in self.citizens:
            # Determine target based on intervention
            if intervention_active:
                if citizen["status"] == "waiting":
                    citizen["status"] = "evacuating"
                
                # Citizens walk towards the HSR Bypass Corridor instead of the flooded underpass
                target_lat, target_lng = self.HSR_BYPASS_CORRIDOR
            else:
                # Citizens head straight to Silk Board Underpass and get stuck
                target_lat, target_lng = self.SILK_BOARD_UNDERPASS

            # If not yet rescued or arrived, walk towards destination
            if citizen["status"] in ["waiting", "evacuating"]:
                dist_lat = target_lat - citizen["lat"]
                dist_lng = target_lng - citizen["lng"]
                distance = math.sqrt(dist_lat**2 + dist_lng**2)

                if distance < 0.0002:  # Arrived
                    if intervention_active:
                        citizen["status"] = "rescued"
                    else:
                        citizen["status"] = "stuck"
                else:
                    # Move closer
                    move_fraction = citizen["speed"] / distance if distance > 0 else 0
                    citizen["lat"] += dist_lat * move_fraction
                    citizen["lng"] += dist_lng * move_fraction
            
            if citizen["status"] == "rescued" or citizen["status"] == "stuck":
                rescued_count += (1 if citizen["status"] == "rescued" else 0)
            else:
                active_evacuees += 1

        # 3. Update Shuttles (only if intervention active)
        active_shuttles = []
        if intervention_active:
            for idx, shuttle in enumerate(self.shuttles):
                # Deploy shuttle offset by ticks
                if shuttle["status"] == "depot" and tick >= 25 + idx * 3:
                    shuttle["status"] = "moving_to_underpass"
                
                if shuttle["status"] == "moving_to_underpass":
                    # Move towards underpass to pick up stuck/waiting people
                    t_lat, t_lng = self.SILK_BOARD_UNDERPASS
                    dist_lat = t_lat - shuttle["lat"]
                    dist_lng = t_lng - shuttle["lng"]
                    distance = math.sqrt(dist_lat**2 + dist_lng**2)
                    
                    if distance < 0.0003:
                        shuttle["status"] = "rescuing"
                    else:
                        move_fraction = shuttle["speed"] / distance if distance > 0 else 0
                        shuttle["lat"] += dist_lat * move_fraction
                        shuttle["lng"] += dist_lng * move_fraction

                elif shuttle["status"] == "rescuing":
                    # Load up to capacity from stuck/evacuating citizens
                    available_citizens = [c for c in self.citizens if c["status"] in ["waiting", "evacuating", "stuck"]]
                    pickups = available_citizens[:shuttle["capacity"]]
                    for p in pickups:
                        p["status"] = "rescued"
                        shuttle["passengers"].append(p["id"])
                    
                    shuttle["status"] = "returning"

                elif shuttle["status"] == "returning":
                    # Return passengers to safe bypass corridor
                    t_lat, t_lng = self.HSR_BYPASS_CORRIDOR
                    dist_lat = t_lat - shuttle["lat"]
                    dist_lng = t_lng - shuttle["lng"]
                    distance = math.sqrt(dist_lat**2 + dist_lng**2)
                    
                    if distance < 0.0003:
                        shuttle["passengers"] = []  # Drop off
                        shuttle["status"] = "moving_to_underpass"  # Loop back
                    else:
                        move_fraction = shuttle["speed"] / distance if distance > 0 else 0
                        shuttle["lat"] += dist_lat * move_fraction
                        shuttle["lng"] += dist_lng * move_fraction

                if shuttle["status"] != "depot":
                    active_shuttles.append({
                        "id": shuttle["id"],
                        "lat": shuttle["lat"],
                        "lng": shuttle["lng"],
                        "status": shuttle["status"],
                        "passengers_count": len(shuttle["passengers"])
                    })

        # Calculate metrics
        density = 0.3 + (water_level / 2.0) * 0.6 if not intervention_active else max(0.1, 0.9 - tick * 0.02)
        
        return {
            "tick": tick,
            "water_level": water_level,
            "metrics": {
                "active_evacuees": active_evacuees,
                "rescued_citizens": rescued_count if intervention_active else 0,
                "flood_severity": "CRITICAL" if water_level > 1.2 else "WARNING" if water_level > 0.6 else "NORMAL",
                "density": min(1.0, density)
            },
            "citizens": [
                {"id": c["id"], "lat": c["lat"], "lng": c["lng"], "status": c["status"]}
                for c in self.citizens
            ],
            "shuttles": active_shuttles
        }
