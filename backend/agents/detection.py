from .base import BaseAgent

class DetectionAgent(BaseAgent):
    def __init__(self):
        super().__init__(name="Detection Agent", role="Flood & Environment Perception")

    async def run(self, context: dict) -> dict:
        water_level = context.get("water_level", 0.0)
        threshold = 1.0  # 1 meter threshold
        
        is_critical = water_level >= threshold
        
        incident_type = context.get("incident_type", "Urban Flash Flood & Civilian Entrapment")
        zones = ", ".join(context.get("affected_zones", ["Central Silk Board Underpass"]))

        if is_critical:
            prompt = (
                f"We are experiencing an emergency: {incident_type} in South Bengaluru. "
                f"The hazard intensity at {zones} is measured at {water_level:.2f} meters, "
                f"which exceeds the critical safety threshold of {threshold}m, causing severe mobility disruption. "
                f"Provide a brief, authoritative analysis of the environmental perception telemetry (under 3 sentences) "
                f"and state that the route optimization solver must be triggered immediately for emergency corridor extraction."
            )
            system_instruction = "You are the Detection Agent, a crisis and urban disruption perception AI monitoring Bengaluru's emergency telemetry."
            
            gemini_response = self.call_gemini(prompt, system_instruction)
            response_text = gemini_response.strip() if gemini_response else self.get_fallback_response(context)
        else:
            response_text = f"Hazard levels at {water_level:.2f} meters are within nominal bounds for {incident_type}."

        return {
            "status": "success",
            "is_critical": is_critical,
            "severity": min(1.0, water_level / 2.0),
            "response": response_text
        }

    def get_fallback_response(self, context: dict) -> str:
        water_level = context.get('water_level', 1.2)
        incident_type = context.get('incident_type', 'Urban Emergency')
        return (
            f"Sensor alert! {incident_type} detected. Hazard intensity has reached {water_level:.2f} meters. "
            f"This exceeds the safe threshold of 1.0m. "
            "Traffic flow on the main underpass is completely obstructed. "
            "Action required: Initiate route optimization solver immediately."
        )
