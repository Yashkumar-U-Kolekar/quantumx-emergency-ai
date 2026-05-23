# Setup Instructions

Follow these steps to run the QUANTUMX // EMERGENCY AI platform securely on your local machine.

## Prerequisites
- Node.js (v18+)
- Python (v3.9+)

## 1. Clone the Repository
Clone this repository to your local machine.

## 2. Environment Variables Configuration
For security reasons, API keys are not committed to version control. You must set them up locally.

### Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```
3. Open `backend/.env` and add your Google Gemini API key:
   ```
   GEMINI_API_KEY=your_actual_gemini_api_key_here
   ```
4. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```

### Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```
3. Open `frontend/.env` and add your Google Maps API key:
   ```
   VITE_GOOGLE_MAPS_API_KEY=your_actual_google_maps_api_key_here
   ```
4. Install Node dependencies:
   ```bash
   npm install
   ```

## 3. Running the Application
You will need two terminals running simultaneously.

**Terminal 1 (Backend Server):**
```bash
cd backend
python run.py
```
*(Runs the FastAPI and WebSocket server on port 8000)*

**Terminal 2 (Frontend Client):**
```bash
cd frontend
npm run dev
```
*(Runs the Vite development server on port 5173)*

## 4. Accessing the Dashboard
Open your browser and navigate to the local server address provided by Vite (typically `http://localhost:5173`).
