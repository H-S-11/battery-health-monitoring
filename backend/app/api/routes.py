from fastapi import APIRouter, UploadFile, File, HTTPException
import pandas as pd
from io import StringIO
from app.services.analysis_service import analyze_csv_data, get_report, get_metrics, get_dashboard_metrics

router = APIRouter()

@router.post("/analyze")
async def analyze_file(file: UploadFile = File(...)):
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are supported.")
        
    contents = await file.read()
    try:
        df = pd.read_csv(StringIO(contents.decode("utf-8")))
    except Exception as e:
        raise HTTPException(status_code=400, detail="Could not parse CSV file.")
        
    # Validation
    required_cols = ['Battery', 'Cycle', 'Voltage_mean', 'Voltage_std', 'Current_mean', 'Current_std', 'Temp_mean', 'Temp_max', 'Duration_s', 'Capacity_Ah']
    missing = [c for c in required_cols if c not in df.columns]
    
    if missing:
        raise HTTPException(status_code=400, detail=f"We couldn't analyze this dataset because the following required columns are missing: {', '.join(missing)}")
        
    report = analyze_csv_data(df)
    
    # Return minimal summary for the initial response, can fetch details on report page
    return {
        "analysis_id": report["analysis_id"],
        "summary": report["summary"]
    }

@router.get("/report/{analysis_id}")
async def fetch_report(analysis_id: str):
    return get_report(analysis_id)

@router.get("/model-metrics")
async def fetch_metrics():
    return get_metrics()

@router.get("/dashboard-metrics")
async def fetch_dashboard_metrics():
    return get_dashboard_metrics()
