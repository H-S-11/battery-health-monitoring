import os
import json
import joblib
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import RandomForestRegressor, RandomForestClassifier
from sklearn.metrics import (mean_squared_error, mean_absolute_error, r2_score,
                             accuracy_score, precision_score, recall_score, f1_score)

# Paths
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA_PATH = os.path.join(BASE_DIR, "Battery_RUL_Dataset.csv")
MODELS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "models")
os.makedirs(MODELS_DIR, exist_ok=True)

# Configurations
RANDOM_STATE = 42
EOL_FRACTION = 0.70
ROLL_WINDOW = 5
NEAR_EOL_HORIZON = 20

def engineer_features(df):
    processed = []
    for battery, g in df.groupby("Battery"):
        g = g.sort_values("Cycle").copy()
        
        # Original EOL logic for training data
        rated_capacity = g["Capacity_Ah"].iloc[0]
        eol_threshold = EOL_FRACTION * rated_capacity
        below_thresh = g[g["Capacity_Ah"] <= eol_threshold]
        eol_cycle = below_thresh["Cycle"].iloc[0] if len(below_thresh) else g["Cycle"].max() + 1
        
        g["SOH"] = g["Capacity_Ah"] / rated_capacity
        g["RUL"] = (eol_cycle - g["Cycle"]).clip(lower=0)
        
        # Feature Engineering
        g["Cap_Fade_Slope"] = g["Capacity_Ah"].diff().rolling(ROLL_WINDOW, min_periods=1).mean().fillna(0)
        g["Voltage_Drop_Rate"] = g["Voltage_mean"].diff().rolling(ROLL_WINDOW, min_periods=1).mean().fillna(0)
        g["IR_Proxy"] = g["Voltage_std"] / (g["Current_mean"].abs() + 1e-6)
        g["Duration_Roll_Mean"] = g["Duration_s"].rolling(ROLL_WINDOW, min_periods=1).mean()
        g["SOH_Roll_Std"] = g["SOH"].rolling(ROLL_WINDOW, min_periods=1).std().fillna(0)
        g["Cycle_Frac"] = g["Cycle"] / g["Cycle"].max()
        g["Temp_Spread"] = g["Temp_max"] - g["Temp_mean"]
        
        processed.append(g)

    df_processed = pd.concat(processed).reset_index(drop=True)
    df_processed["Health_Status"] = np.where(df_processed["RUL"] <= NEAR_EOL_HORIZON, "Near-EOL", "Healthy")
    
    return df_processed

def main():
    print("Loading data...")
    df = pd.read_csv(DATA_PATH)
    
    print("Engineering features...")
    df = engineer_features(df)
    
    FEATURE_COLS = ["Cycle", "Voltage_mean", "Voltage_std", "Current_mean", "Current_std",
                    "Temp_mean", "Temp_max", "Temp_Spread",
                    "Duration_s", "SOH", "Cap_Fade_Slope", "Voltage_Drop_Rate",
                    "IR_Proxy", "Duration_Roll_Mean", "SOH_Roll_Std"]
    
    X = df[FEATURE_COLS]
    y_reg = df["RUL"]
    y_clf = (df["Health_Status"] == "Near-EOL").astype(int)
    
    X_train, X_test, y_train_reg, y_test_reg, y_train_clf, y_test_clf = train_test_split(
        X, y_reg, y_clf, test_size=0.20, random_state=RANDOM_STATE, stratify=y_clf
    )
    
    print("Scaling...")
    scaler = StandardScaler().fit(X_train)
    X_train_scaled = scaler.transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    
    print("Training Random Forest Regressor...")
    rf_reg = RandomForestRegressor(n_estimators=500, random_state=RANDOM_STATE, n_jobs=-1)
    rf_reg.fit(X_train, y_train_reg) # Using non-scaled for RF (as in original script)
    reg_pred = rf_reg.predict(X_test)
    
    reg_metrics = {
        "rmse": float(np.sqrt(mean_squared_error(y_test_reg, reg_pred))),
        "mae": float(mean_absolute_error(y_test_reg, reg_pred)),
        "r2": float(r2_score(y_test_reg, reg_pred))
    }
    
    print("Training Random Forest Classifier...")
    rf_clf = RandomForestClassifier(n_estimators=500, random_state=RANDOM_STATE, n_jobs=-1, class_weight="balanced")
    rf_clf.fit(X_train, y_train_clf) # Using non-scaled for RF
    clf_pred = rf_clf.predict(X_test)
    
    clf_metrics = {
        "accuracy": float(accuracy_score(y_test_clf, clf_pred)),
        "precision": float(precision_score(y_test_clf, clf_pred, zero_division=0)),
        "recall": float(recall_score(y_test_clf, clf_pred, zero_division=0)),
        "f1": float(f1_score(y_test_clf, clf_pred, zero_division=0))
    }
    
    metrics = {
        "regression": {
            "model": "Random Forest Regressor",
            "metrics": reg_metrics
        },
        "classification": {
            "model": "Random Forest Classifier",
            "metrics": clf_metrics
        }
    }
    
    print("Saving models and metrics...")
    joblib.dump(scaler, os.path.join(MODELS_DIR, "scaler.joblib"))
    joblib.dump(rf_reg, os.path.join(MODELS_DIR, "rf_regressor.joblib"))
    joblib.dump(rf_clf, os.path.join(MODELS_DIR, "rf_classifier.joblib"))
    
    with open(os.path.join(MODELS_DIR, "metrics.json"), "w") as f:
        json.dump(metrics, f, indent=2)
        
    print("Done! Models saved to", MODELS_DIR)

if __name__ == "__main__":
    main()
