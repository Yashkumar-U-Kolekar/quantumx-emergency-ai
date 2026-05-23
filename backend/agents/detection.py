from .base import BaseAgent

class DetectionAgent(BaseAgent):
    def __init__(self):
        super().__init__(name="Detection Agent", role="Flood & Environment Perception")

    async def run(self, context: dict) -> dict:
        water_level = context.get("water_level", 0.0)
        threshold = 1.0  # 1 meter threshold
        
        is_critical = water_level >= threshold
        
        if is_critical:
            prompt = (
                f"We are experiencing an emergency flood event in Bengaluru. "
                f"The water logging level at Central Silk Board Underpass is measured at {water_level:.2f} meters, "
                f"which exceeds the safety threshold of {threshold}m. "
                f"Provide a brief, authoritative analysis of the environmental perception telemetry (under 3 sentences) "
                f"and state that the route optimization solver must be triggered."
            )
            system_instruction = "You are the Detection Agent, a flood and environmental perception AI monitoring Bengaluru's emergency telemetry."
            
            gemini_response = self.call_gemini(prompt, system_instruction)
            response_text = gemini_response.strip() if gemini_response else self.get_fallback_response(context)
        else:
            response_text = f"Water logging at {water_level:.2f} meters is within nominal bounds."

        return {
            "status": "success",
            "is_critical": is_critical,
            "severity": min(1.0, water_level / 2.0),
            "response": response_text
        }

    def get_fallback_response(self, context: dict) -> str:
        water_level = context.get('water_level', 1.2)
        return (
            f"Sensor alert! Water logging at Central Silk Board Junction has reached {water_level:.2f} meters. "
            f"This exceeds the safe threshold of 1.0m. "
            "Traffic flow on the Silk Board Flyover underpass is completely obstructed. "
            "Action required: Initiate route optimization solver immediately."
        )
