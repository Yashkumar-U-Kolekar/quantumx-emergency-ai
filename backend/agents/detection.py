from .base import BaseAgent

class DetectionAgent(BaseAgent):
    def __init__(self):
        super().__init__(name="Detection Agent", role="Flood & Environment Perception")

    async def run(self, context: dict) -> dict:
        water_level = context.get("water_level", 0.0)
        threshold = 1.0  # 1 meter threshold
        
        is_critical = water_level >= threshold
        
        # Simulating analysis (can plug in actual LLM logic later if desired)
        response_text = (
            f"Sensor alert! Water logging at Central Silk Board Junction has reached {water_level:.2f} meters. "
            f"This exceeds the safe threshold of {threshold}m. "
            "Traffic flow on the Silk Board Flyover underpass is completely obstructed. "
            "Action required: Initiate route optimization solver immediately."
        ) if is_critical else (
            f"Water logging at {water_level:.2f} meters is within nominal bounds."
        )

        return {
            "status": "success",
            "is_critical": is_critical,
            "severity": min(1.0, water_level / 2.0),
            "response": response_text
        }

    def get_fallback_response(self, context: dict) -> str:
        return (
            "System telemetry fallback: Critical flood alert generated for Central Silk Board. "
            f"Water logging estimated at {context.get('water_level', 1.2):.2f}m."
        )
