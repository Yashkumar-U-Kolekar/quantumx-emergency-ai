from .base import BaseAgent

class CommunicationAgent(BaseAgent):
    def __init__(self):
        super().__init__(name="Communication Agent", role="Public Relations & Warning Systems")

    async def run(self, context: dict) -> dict:
        selected_route = context.get("selected_route", "Route B: HSR Sector 4 Bypass")
        
        # Public alerts in English & Kannada
        alert_en = (
            f"ALERT: Severe waterlogging at Central Silk Board Underpass. "
            f"Road is CLOSED. Use optimized evacuation route: {selected_route}. "
            "Emergency shuttle buses are operating from HSR Bus Depot."
        )
        alert_kn = (
            f"ಎಚ್ಚರಿಕೆ: ಸೆಂಟ್ರಲ್ ಸಿಲ್ಕ್ ಬೋರ್ಡ್ ಕೆಳಸೇತುವೆಯಲ್ಲಿ ತೀವ್ರ ಜಲಾವೃತವಾಗಿದೆ. "
            f"ರಸ್ತೆಯನ್ನು ಮುಚ್ಚಲಾಗಿದೆ. ಪರ್ಯಾಯ ಮಾರ್ಗವನ್ನು ಬಳಸಿ: {selected_route}. "
            "ಎಚ್‌ಎಸ್‌ಆರ್ ಬಸ್ ಡಿಪೋದಿಂದ ತುರ್ತು ಶಟಲ್ ಬಸ್‌ಗಳು ಚಲಿಸುತ್ತಿವೆ."
        )

        response_text = (
            "Public alert templates compiled in Kannada and English. "
            "Dynamic Message Signs (VMS) on Outer Ring Road, Hosur Road, and Sarjapur Road updated. "
            "Broadcasting mass warning notifications to local cellular towers."
        )

        return {
            "status": "success",
            "broadcast_channels": ["VMS Signs", "SMS Cell Broadcast", "Public Radio"],
            "messages": {
                "english": alert_en,
                "kannada": alert_kn
            },
            "response": response_text
        }

    def get_fallback_response(self, context: dict) -> str:
        return (
            "Public broadcast fallback: Evacuation advisory distributed. "
            "VMS boards active with bypass instructions."
        )
