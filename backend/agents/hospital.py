from .base import BaseAgent

class HospitalAgent(BaseAgent):
    def __init__(self):
        super().__init__(name="Hospital Coordination Agent", role="Emergency Medical Services Dispatch")

    async def run(self, context: dict) -> dict:
        selected_route = context.get("selected_route", "Route B: HSR Sector 4 Bypass")
        severity = context.get("severity", 0.6)
        
        # Determine number of ambulances based on crisis severity
        num_ambulances = int(5 + (severity * 15))
        
        response_text = (
            f"St. John's Hospital trauma center notified. "
            f"Established emergency triage staging at the intersection of {selected_route}. "
            f"Dispatched {num_ambulances} emergency medical vehicles and standby trauma units. "
            "Emergency medical corridors are secured. Directing incoming ambulances via optimized bypass."
        )

        return {
            "status": "success",
            "dispatched_units": num_ambulances,
            "target_facility": "St. John's Hospital",
            "response": response_text
        }

    def get_fallback_response(self, context: dict) -> str:
        return (
            "Medical dispatch fallback: 10 ambulances deployed to St. John's Hospital staging area. "
            "Local trauma units placed on high alert."
        )
