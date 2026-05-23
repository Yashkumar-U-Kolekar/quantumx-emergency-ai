from .base import BaseAgent

class HospitalAgent(BaseAgent):
    def __init__(self):
        super().__init__(name="Hospital Agent", role="Emergency Medical Services Dispatch")

    async def run(self, context: dict) -> dict:
        selected_route = context.get("selected_route", "Route B: HSR Sector 4 Bypass")
        severity = context.get("severity", 0.6)
        
        # Determine number of ambulances based on crisis severity
        num_ambulances = int(5 + (severity * 15))
        
        # Call Gemini to write a medical dispatch manifest
        prompt = (
            f"Bengaluru Flood Emergency Response. "
            f"The routing team selected {selected_route} as the safe corridor. "
            f"Crisis severity is estimated at {severity * 100:.0f}%. "
            f"We have dispatched {num_ambulances} emergency ambulances heading towards St. John's Hospital. "
            f"Create a brief, structured triage manifest (under 3 sentences) outlining emergency vehicle status, "
            f"transit path, and hospital trauma ward readiness."
        )
        system_instruction = "You are the Hospital Coordination Agent, an AI medical dispatch and hospital triage staging coordinator."
        
        gemini_response = self.call_gemini(prompt, system_instruction)
        response_text = gemini_response.strip() if gemini_response else self.get_fallback_response(context, num_ambulances)

        return {
            "status": "success",
            "dispatched_units": num_ambulances,
            "target_facility": "St. John's Hospital",
            "response": response_text
        }

    def get_fallback_response(self, context: dict, num_ambulances: int = 10) -> str:
        selected_route = context.get("selected_route", "Route B: HSR Sector 4 Bypass")
        return (
            f"St. John's Hospital trauma center notified. "
            f"Established emergency triage staging at the intersection of {selected_route}. "
            f"Dispatched {num_ambulances} emergency medical vehicles and standby trauma units. "
            "Emergency medical corridors are secured. Directing incoming ambulances via optimized bypass."
        )
