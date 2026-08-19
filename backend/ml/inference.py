"""
inference.py
============
Loads the serialized models and scaler, applies the *exact* same feature
engineering pipeline from battery_rul_analysis.py, and returns predictions.
"""

import os
import json
import numpy as np
import pandas as pd
import joblib

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(SCRIPT_DIR, "models")

# Lazy-loaded singletons
_regressor = None
_classifier = None
_scaler = None
_model_info = None


def _load_model_info():
    global _model_info
    if _model_info is None:
        with open(os.path.join(MODEL_DIR, "model_info.json")) as f:
            _model_info = json.load(f)
    return _model_info


def _load_models():
    global _regressor, _classifier, _scaler
    if _regressor is None:
        _regressor = joblib.load(os.path.join(MODEL_DIR, "best_regressor.joblib"))
        _classifier = joblib.load(os.path.join(MODEL_DIR, "best_classifier.joblib"))
        _scaler = joblib.load(os.path.join(MODEL_DIR, "scaler.joblib"))
    return _regressor, _classifier, _scaler


# ── Raw columns expected in the uploaded CSV ──────────────────────────────
RAW_REQUIRED_COLUMNS = [
    "Battery", "Cycle", "Capacity_Ah",
    "Voltage_mean", "Voltage_std",
    "Current_mean", "Current_std",
    "Temp_mean", "Temp_max",
    "Duration_s",
]


def validate_csv(df: pd.DataFrame) -> dict:
    """
    Check that the uploaded DataFrame has the required columns and reasonable
    data.  Returns a dict with validation results.
    """
    missing = [c for c in RAW_REQUIRED_COLUMNS if c not in df.columns]
    if missing:
        return {
            "valid": False,
            "error": f"Missing required columns: {', '.join(missing)}",
            "missing_columns": missing,
        }
    if df.empty:
        return {"valid": False, "error": "The uploaded file contains no rows."}

    batteries = sorted(df["Battery"].unique().tolist())
    return {
        "valid": True,
        "batteries": batteries,
        "total_batteries": len(batteries),
        "total_rows": len(df),
        "columns_detected": list(df.columns),
    }


# ── Feature engineering (mirrors battery_rul_analysis.py exactly) ─────────
EOL_FRACTION = 0.70
ROLL_WINDOW = 5
NEAR_EOL_HORIZON = 20
MAINTENANCE_WARNING = 30

FEATURE_COLS = [
    "Cycle", "Voltage_mean", "Voltage_std", "Current_mean", "Current_std",
    "Temp_mean", "Temp_max", "Temp_Spread",
    "Duration_s", "SOH", "Cap_Fade_Slope", "Voltage_Drop_Rate",
    "IR_Proxy", "Duration_Roll_Mean", "SOH_Roll_Std",
]


def _compute_eol_and_soh(df: pd.DataFrame) -> pd.DataFrame:
    processed = []
    for battery, g in df.groupby("Battery"):
        g = g.sort_values("Cycle").copy()
        rated_capacity = g["Capacity_Ah"].iloc[0]
        eol_threshold = EOL_FRACTION * rated_capacity

        below_thresh = g[g["Capacity_Ah"] <= eol_threshold]
        eol_cycle = (
            below_thresh["Cycle"].iloc[0]
            if len(below_thresh) else g["Cycle"].max() + 1
        )

        g["Rated_Capacity_Ah"] = rated_capacity
        g["SOH"] = g["Capacity_Ah"] / rated_capacity
        g["EOL_Cycle"] = eol_cycle
        g["RUL"] = (eol_cycle - g["Cycle"]).clip(lower=0)
        processed.append(g)
    return pd.concat(processed).reset_index(drop=True)


def _engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    feat_frames = []
    for battery, g in df.groupby("Battery"):
        g = g.sort_values("Cycle").copy()

        g["Cap_Fade_Slope"] = (
            g["Capacity_Ah"].diff()
            .rolling(ROLL_WINDOW, min_periods=1).mean().fillna(0)
        )
        g["Voltage_Drop_Rate"] = (
            g["Voltage_mean"].diff()
            .rolling(ROLL_WINDOW, min_periods=1).mean().fillna(0)
        )
        g["IR_Proxy"] = g["Voltage_std"] / (g["Current_mean"].abs() + 1e-6)
        g["Duration_Roll_Mean"] = (
            g["Duration_s"].rolling(ROLL_WINDOW, min_periods=1).mean()
        )
        g["SOH_Roll_Std"] = (
            g["SOH"].rolling(ROLL_WINDOW, min_periods=1).std().fillna(0)
        )
        g["Cycle_Frac"] = g["Cycle"] / g["Cycle"].max()
        g["Temp_Spread"] = g["Temp_max"] - g["Temp_mean"]

        feat_frames.append(g)
    return pd.concat(feat_frames).reset_index(drop=True)


def _classify_health(predicted_rul: float) -> tuple[str, str]:
    """Return (health_status, recommended_action) for a predicted RUL value."""
    if predicted_rul <= NEAR_EOL_HORIZON:
        return "Near-EOL", "Prioritize replacement"
    elif predicted_rul <= MAINTENANCE_WARNING:
        return "Watch", "Schedule maintenance"
    else:
        return "Healthy", "Continue monitoring"


def run_analysis(df: pd.DataFrame) -> dict:
    """
    Full inference pipeline: preprocess → feature engineer → predict.
    Returns a JSON-serializable dict with per-battery results.
    """
    regressor, classifier, scaler = _load_models()
    info = _load_model_info()

    # Preprocess
    df = df.sort_values(["Battery", "Cycle"]).reset_index(drop=True)
    df = _compute_eol_and_soh(df)
    df = _engineer_features(df)

    X = df[FEATURE_COLS]

    # Predict RUL
    if info.get("regressor_needs_scaling", False):
        X_scaled = scaler.transform(X)
        predicted_rul = regressor.predict(X_scaled)
    else:
        predicted_rul = regressor.predict(X)

    df["Predicted_RUL"] = predicted_rul

    # Predict Near-EOL classification
    if info.get("classifier_needs_scaling", False):
        X_scaled = scaler.transform(X) if "X_scaled" not in dir() else X_scaled
        predicted_class = classifier.predict(X_scaled)
    else:
        predicted_class = classifier.predict(X)

    df["Predicted_Near_EOL"] = predicted_class

    # ── Per-battery summary (latest cycle for each battery) ───────────
    batteries_result = []
    summary = {"total_batteries": 0, "healthy": 0, "watch": 0, "near_eol": 0}

    for battery_id, g in df.groupby("Battery"):
        g = g.sort_values("Cycle")
        latest = g.iloc[-1]

        pred_rul = float(latest["Predicted_RUL"])
        current_soh = float(latest["SOH"])
        health_status, action = _classify_health(pred_rul)

        # Cycle history for charts
        cycle_history = []
        for _, row in g.iterrows():
            cycle_history.append({
                "cycle": int(row["Cycle"]),
                "capacity_ah": round(float(row["Capacity_Ah"]), 4),
                "soh": round(float(row["SOH"]), 4),
                "predicted_rul": round(float(row["Predicted_RUL"]), 2),
                "voltage_mean": round(float(row["Voltage_mean"]), 4),
                "temp_mean": round(float(row["Temp_mean"]), 2),
            })

        # Degradation indicators
        degradation_indicators = {
            "cap_fade_slope": round(float(latest["Cap_Fade_Slope"]), 6),
            "voltage_drop_rate": round(float(latest["Voltage_Drop_Rate"]), 6),
            "ir_proxy": round(float(latest["IR_Proxy"]), 4),
            "temp_spread": round(float(latest["Temp_Spread"]), 2),
            "duration_roll_mean": round(float(latest["Duration_Roll_Mean"]), 2),
            "soh_roll_std": round(float(latest["SOH_Roll_Std"]), 6),
        }

        batteries_result.append({
            "battery_id": str(battery_id),
            "current_soh": round(current_soh, 4),
            "predicted_rul": round(pred_rul, 1),
            "health_status": health_status,
            "recommended_action": action,
            "total_cycles": int(g["Cycle"].max()),
            "rated_capacity_ah": round(float(latest["Rated_Capacity_Ah"]), 4),
            "current_capacity_ah": round(float(latest["Capacity_Ah"]), 4),
            "degradation_indicators": degradation_indicators,
            "cycle_history": cycle_history,
        })

        # Update summary
        if health_status == "Healthy":
            summary["healthy"] += 1
        elif health_status == "Watch":
            summary["watch"] += 1
        else:
            summary["near_eol"] += 1

    summary["total_batteries"] = len(batteries_result)

    # Sort by risk: Near-EOL first, Watch, Healthy
    status_order = {"Near-EOL": 0, "Watch": 1, "Healthy": 2}
    batteries_result.sort(key=lambda b: (status_order.get(b["health_status"], 3), b["predicted_rul"]))

    return {
        "summary": summary,
        "batteries": batteries_result,
    }
