BatteryLife AI
Remaining Useful Life (RUL) and Health Monitoring platform for Li-ion Batteries. This project is an enterprise-grade engineering tool designed for fleet managers and battery engineers to predict when batteries will fail and prioritize maintenance.

Architecture
The system consists of three main parts:

Machine Learning Pipeline: Data preprocessing, feature engineering, and model training (saved as Joblib artifacts).
FastAPI Backend: Serves the trained models and replicates the feature engineering pipeline for incoming data.
React/Vite Frontend: A production-quality UI tailored for operational monitoring without the clutter of excessive generic dashboard widgets.
Tech Stack
Frontend: React 19, Vite, Tailwind CSS v4, Recharts, Lucide React, React Router.
Backend: Python 3.14+, FastAPI, Uvicorn, Pandas, Numpy, Scikit-Learn, Joblib.
Machine Learning Models
The backend leverages models originally trained on NASA-style Li-ion cycling data.

Preprocessing & Feature Engineering: The backend exactly mirrors the training pipeline, calculating metrics using a rolling window of 5 cycles:

Capacity Fade Slope: Rate of capacity decrease per cycle.
Voltage Drop Rate: Rate of mean voltage decrease per cycle.
Internal Resistance (IR) Proxy: Voltage variability normalized by current.
Duration Trend: Rolling average of discharge duration.
Thermal Spread: Difference between max and mean discharge temperature.
Predictions:

Regression: Support Vector Regression (SVR) is used to predict the numerical Remaining Useful Life (RUL) in cycles.
Classification: Random Forest Classifier predicts if the battery is "Near-EOL" (End of Life) based on a threshold (RUL ≤ 20).
Running Locally
1. Backend (FastAPI)
Requires Python (tested with 3.14+) and a virtual environment.

# Navigate to project root
cd d:\Projects\battery-health-monitoring

# Create and activate virtual environment
python -m venv .venv
.venv\Scripts\activate

# Install dependencies
pip install fastapi uvicorn python-multipart pandas numpy scikit-learn joblib

# Train the models (if not already trained)
# This will generate the .joblib files in backend/ml/models/
python -m ml.train_and_save

# Start the API server
cd backend
uvicorn app.main:app --reload --port 8000
The API will be available at http://localhost:8000.

2. Frontend (React/Vite)
# Navigate to frontend directory
cd d:\Projects\battery-health-monitoring\frontend

# Install dependencies
npm install

# Start the dev server
npm run dev
The application will be available at http://localhost:5173.

Usage
Open the frontend in your browser.
Navigate to Analyze Data.
Upload the Battery_RUL_Dataset.csv file.
The system will validate the file, send it to the backend, run the feature engineering pipeline, generate predictions, and show the analysis report.
