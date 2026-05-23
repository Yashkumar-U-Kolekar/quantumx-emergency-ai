import abc
import logging
import os

logger = logging.getLogger("agents")

class BaseAgent(abc.ABC):
    def __init__(self, name: str, role: str):
        self.name = name
        self.role = role
        self.status = "idle"  # idle, thinking, completed, failed

    async def execute(self, context: dict) -> dict:
        """
        Executes the agent logic. Wraps execution in status state updates and logging.
        """
        self.status = "thinking"
        logger.info(f"Agent {self.name} starts thinking...")
        
        try:
            result = await self.run(context)
            self.status = "completed"
            logger.info(f"Agent {self.name} completed successfully.")
            return result
        except Exception as e:
            self.status = "failed"
            logger.error(f"Agent {self.name} execution failed: {e}")
            return {
                "status": "error",
                "error": str(e),
                "fallback": True,
                "response": self.get_fallback_response(context)
            }

    @abc.abstractmethod
    async def run(self, context: dict) -> dict:
        """
        Subclasses implement their custom reasoning or API invocation logic here.
        """
        pass

    @abc.abstractmethod
    def get_fallback_response(self, context: dict) -> str:
        """
        Returns a rich fallback response in case of API failure or offline mode.
        """
        pass

    def call_gemini(self, prompt: str, system_instruction: str = None) -> str:
        """
        Utility function to call the Gemini API using the new google-genai library,
        falling back gracefully to None if the key is missing or calls fail.
        """
        api_key = os.environ.get("GEMINI_API_KEY")
        if not api_key:
            logger.warning(f"[{self.name}] GEMINI_API_KEY not found in environment. Using local mock fallback.")
            return None
            
        try:
            from google import genai
            from google.genai import types
            
            client = genai.Client(api_key=api_key)
            config = None
            if system_instruction:
                config = types.GenerateContentConfig(system_instruction=system_instruction)
                
            # Invoke standard flash model
            response = client.models.generate_content(
                model='gemini-2.5-flash',
                contents=prompt,
                config=config
            )
            return response.text
        except Exception as e:
            logger.error(f"[{self.name}] Error invoking Gemini API: {e}. Falling back to pre-defined templates.")
            return None
