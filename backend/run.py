import os
import uvicorn

if __name__ == "__main__":
    # Check for local .env file in the backend directory
    env_path = os.path.join(os.path.dirname(__file__), ".env")
    if os.path.exists(env_path):
        with open(env_path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    key, val = line.split("=", 1)
                    os.environ[key.strip()] = val.strip()

    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
