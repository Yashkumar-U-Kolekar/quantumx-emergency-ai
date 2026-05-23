import abc
import logging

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
