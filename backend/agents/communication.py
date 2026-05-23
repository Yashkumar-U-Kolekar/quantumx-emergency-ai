from .base import BaseAgent

class CommunicationAgent(BaseAgent):
    def __init__(self):
        super().__init__(name="Communication Agent", role="Public Relations & Warning Systems")

    async def run(self, context: dict) -> dict:
        selected_route = context.get("selected_route", "Route B: HSR Sector 4 Bypass")
        routes_state = context.get("routes_state", {})
        
        # Build state summary for prompt
        closed_routes = [name for name, state in routes_state.items() if state.get("status") in ["FLOODED", "BLOCKED"]]
        
        incident_type = context.get("incident_type", "Urban Emergency")
        
        # Call Gemini to write public broadcast warnings in English and Kannada
        prompt = (
            f"Draft two brief emergency warning alert messages (one in English and one in Kannada, keep them separate and short) "
            f"for stranded civilians trapped by an ongoing emergency: {incident_type} due to severe urban mobility disruption. "
            f"You MUST use this exact operational phrase in the English alert: 'Main underpass access restricted. Emergency diversion corridor activated.' "
            f"Inform them that the designated emergency extraction corridor is: {selected_route}. "
            f"Emergency medical shuttle buses are operating from the safe zones."
        )
        system_instruction = "You are the Communication Agent, an AI public safety broadcaster drafting bilingual emergency warning alerts in English and Kannada."
        
        gemini_response = self.call_gemini(prompt, system_instruction)
        
        if gemini_response:
            response_text = gemini_response.strip()
            alert_en = response_text
            alert_kn = ""
        else:
            alert_en = (
                f"ALERT: Severe waterlogging at Central Silk Board Underpass. Road is CLOSED. "
                f"Use optimized evacuation route: {selected_route}. Shuttle buses at HSR Bus Depot."
            )
            alert_kn = (
                f"ಎಚ್ಚರಿಕೆ: ಸೆಂಟ್ರಲ್ ಸಿಲ್ಕ್ ಬೋರ್ಡ್ ಕೆಳಸೇತುವೆಯಲ್ಲಿ ತೀವ್ರ ಜಲಾವೃತವಾಗಿದೆ. ರಸ್ತೆಯನ್ನು ಮುಚ್ಚಲಾಗಿದೆ. "
                f"ಪರ್ಯಾಯ ಮಾರ್ಗ ಬಳಸಿ: {selected_route}."
            )
            response_text = f"ALERT (EN):\n{alert_en}\n\nಎಚ್ಚರಿಕೆ (KN):\n{alert_kn}"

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
            "Public broadcast fallback: Bilingual emergency evacuation alerts broadcasted. "
            "Outer Ring Road digital VMS signages modified with bypass routing rules."
        )
