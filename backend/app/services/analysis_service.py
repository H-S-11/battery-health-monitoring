import os
import uuid
import pandas as pd
import joblib
import json
import glob
from io import StringIO
from fastapi import UploadFile, File, HTTPException

# Paths
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MODELS_DIR = os.path.join(BASE_DIR, "ml", "models")
DATA_DIR = os.path.join(BASE_DIR, "data")
os.makedirs(DATA_DIR, exist_ok=True)

# Load Models
try:
    scaler = joblib.load(os.path.join(MODELS_DIR, "scaler.joblib"))
    rf_reg = joblib.load(os.path.join(MODELS_DIR, "rf_regressor.joblib"))
    rf_clf = joblib.load(os.path.join(MODELS_DIR, "rf_classifier.joblib"))
except Exception as e:
    print(f"Warning: Could not load models. Did you run train_models.py? Error: {e}")

from ml.feature_engineering import generate_features, FEATURE_COLS

def analyze_csv_data(df: pd.DataFrame) -> dict:
    analysis_id = str(uuid.uuid4())[:8]
    
    # 1. Feature Engineering
    df_features = generate_features(df)
    
    X = df_features[FEATURE_COLS]
    
    # 2. Predictions
    # Note: RF was trained without scaling in our script, but we saved the scaler.
    # We'll use the exact format from training script.
    reg_preds = rf_reg.predict(X)
    clf_preds = rf_clf.predict(X)
    
    df_features["Predicted_RUL"] = reg_preds
    df_features["Predicted_Health"] = clf_preds
    
    # 3. Aggregate results per battery
    results = []
    summary = {"total_batteries": 0, "healthy": 0, "watch": 0, "near_eol": 0}
    
    for battery, group in df_features.groupby("Battery"):
        summary["total_batteries"] += 1
        
        # Get the latest state (last cycle)
        latest = group.iloc[-1]
        
        current_soh = latest["SOH"]
        predicted_rul = int(latest["Predicted_RUL"])
        
        if predicted_rul <= 20:
            health_status = "Near-EOL"
            recommended_action = "Prioritize replacement"
            summary["near_eol"] += 1
        elif predicted_rul <= 30:
            health_status = "Watch"
            recommended_action = "Schedule maintenance"
            summary["watch"] += 1
        else:
            health_status = "Healthy"
            recommended_action = "Continue monitoring"
            summary["healthy"] += 1
            
        battery_data = {
            "battery_id": battery,
            "current_soh": round(current_soh, 4),
            "predicted_rul": predicted_rul,
            "health_status": health_status,
            "recommended_action": recommended_action,
            "metrics": {
                "capacity_fade_slope": round(latest["Cap_Fade_Slope"], 5),
                "voltage_drop_rate": round(latest["Voltage_Drop_Rate"], 5),
                "temp_spread": round(latest["Temp_Spread"], 3),
                "ir_proxy": round(latest["IR_Proxy"], 5),
            },
            # Send trend data for charts (last 50 cycles or all)
            "history": group[["Cycle", "Capacity_Ah", "SOH"]].to_dict(orient="records")
        }
        results.append(battery_data)
        
    report = {
        "analysis_id": analysis_id,
        "summary": summary,
        "batteries": results
    }
    
    # Save report to a local json file as a simple DB
    with open(os.path.join(DATA_DIR, f"{analysis_id}.json"), "w") as f:
        json.dump(report, f)
        
    return report

def get_report(analysis_id: str):
    file_path = os.path.join(DATA_DIR, f"{analysis_id}.json")
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Analysis report not found.")
    
    with open(file_path, "r") as f:
        return json.load(f)

def get_metrics():
    metrics_path = os.path.join(MODELS_DIR, "metrics.json")
    if not os.path.exists(metrics_path):
        raise HTTPException(status_code=404, detail="Model metrics not found.")
    
    with open(metrics_path, "r") as f:
        return json.load(f)

def get_dashboard_metrics():
    battery_status = {}
    
    report_files = glob.glob(os.path.join(DATA_DIR, "*.json"))
    if not report_files:
        return {"analyzed": 0, "healthy": 0, "watch": 0, "nearEol": 0}
        
    report_files.sort(key=os.path.getmtime)
    
    for file_path in report_files:
        try:
            with open(file_path, "r") as f:
                report = json.load(f)
                if "batteries" in report:
                    for b in report["batteries"]:
                        battery_status[b["battery_id"]] = b["health_status"]
        except Exception:
            continue
            
    metrics = {
        "analyzed": len(battery_status),
        "healthy": sum(1 for status in battery_status.values() if status == "Healthy"),
        "watch": sum(1 for status in battery_status.values() if status == "Watch"),
        "nearEol": sum(1 for status in battery_status.values() if status == "Near-EOL"),
    }
    
    return metrics
