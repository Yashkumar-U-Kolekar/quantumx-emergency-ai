from .base import BaseAgent

class HospitalAgent(BaseAgent):
    def __init__(self):
        super().__init__(name="Hospital Agent", role="Emergency Medical Services Dispatch")

    async def run(self, context: dict) -> dict:
        selected_route = context.get("selected_route", "Route B: HSR Sector 4 Bypass")
        severity = context.get("severity", 0.6)
        routes_state = context.get("routes_state", {})
        
        # Determine number of ambulances based on crisis severity
        num_ambulances = int(5 + (severity * 15))
        
        # Build state summary for prompt
        closed_routes = [name for name, state in routes_state.items() if state.get("status") in ["FLOODED", "BLOCKED"]]
        
        incident_type = context.get("incident_type", "Urban Emergency")
        
        # Call Gemini to write a medical dispatch manifest
        prompt = (
            f"Bengaluru Emergency Alert: {incident_type}. "
            f"The following routes are strictly CLOSED/BLOCKED by hazards: {', '.join(closed_routes) if closed_routes else 'None'}. "
            f"The global optimization solver has mandated {selected_route} as the ONLY safe emergency medical corridor. "
            f"Crisis severity is estimated at {severity * 100:.0f}%. "
            f"We have dispatched {num_ambulances} ambulances to support stranded civilians, heading towards St. John's Hospital using {selected_route}. "
            f"Create a brief, structured emergency manifest (under 3 sentences) outlining the medical standby status, "
            f"evacuation intake readiness at the hospital, and ambulance coordination. You MUST explicitly state that the blocked routes are avoided."
        )
        system_instruction = "You are the Hospital Coordination Agent, an AI medical dispatch and emergency intake coordinator."
        
        gemini_response = self.call_gemini(prompt, system_instruction)
        response_text = gemini_response.strip() if gemini_response else self.get_fallback_response(context, num_ambulances)

        return {
            "status": "success",
            "dispatched_units": num_ambulances,
            "target_facility": "St. John's Hospital",
            "response": response_text
        }

    def get_fallback_response(self, context: dict, num_ambulances: int = 10) -> str:
        selected_route = context.get("selected_route", "Route B: Elevated Diversion")
        return (
            f"St. John's Hospital emergency intake hub notified. "
            f"Established medical standby staging at the intersection of {selected_route}. "
            f"Dispatched {num_ambulances} emergency medical vehicles and support teams. "
            "Emergency medical corridors are secured. Directing incoming ambulances via optimized bypass."
        )
