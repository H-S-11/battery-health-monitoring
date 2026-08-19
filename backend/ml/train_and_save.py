"""
train_and_save.py
=================
Trains the best regression and classification models from the existing
battery_rul_analysis.py pipeline and serializes them (plus the scaler and
metrics) so the FastAPI backend can load them for inference.

Run once:
    python -m ml.train_and_save

Outputs saved to  backend/ml/models/:
    best_regressor.joblib
    best_classifier.joblib
    scaler.joblib
    regression_metrics.json
    classification_metrics.json
    all_regression_metrics.json
    all_classification_metrics.json
    feature_importance.json
"""

import os
import json
import warnings
warnings.filterwarnings("ignore")

import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import (RandomForestRegressor, GradientBoostingRegressor,
                               RandomForestClassifier, GradientBoostingClassifier)
from sklearn.svm import SVR, SVC
from sklearn.metrics import (mean_squared_error, mean_absolute_error, r2_score,
                              accuracy_score, f1_score, precision_score, recall_score)
import joblib

# ---------------------------------------------------------------------------
# Paths
# ---------------------------------------------------------------------------
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_PATH = os.path.join(SCRIPT_DIR, "..", "..", "Battery_RUL_Dataset.csv")
MODEL_DIR = os.path.join(SCRIPT_DIR, "models")
os.makedirs(MODEL_DIR, exist_ok=True)

RANDOM_STATE = 42
EOL_FRACTION = 0.70
NEAR_EOL_HORIZON = 20
ROLL_WINDOW = 5

FEATURE_COLS = [
    "Cycle", "Voltage_mean", "Voltage_std", "Current_mean", "Current_std",
    "Temp_mean", "Temp_max", "Temp_Spread",
    "Duration_s", "SOH", "Cap_Fade_Slope", "Voltage_Drop_Rate",
    "IR_Proxy", "Duration_Roll_Mean", "SOH_Roll_Std",
]


def compute_eol_and_soh(df: pd.DataFrame) -> pd.DataFrame:
    """Add SOH, RUL, EOL_Cycle columns (identical to battery_rul_analysis.py)."""
    processed = []
    for battery, g in df.groupby("Battery"):
        g = g.sort_values("Cycle").copy()
        rated_capacity = g["Capacity_Ah"].iloc[0]
        eol_threshold = EOL_FRACTION * rated_capacity

        below_thresh = g[g["Capacity_Ah"] <= eol_threshold]
        eol_cycle = (below_thresh["Cycle"].iloc[0]
                     if len(below_thresh) else g["Cycle"].max() + 1)

        g["Rated_Capacity_Ah"] = rated_capacity
        g["SOH"] = g["Capacity_Ah"] / rated_capacity
        g["EOL_Cycle"] = eol_cycle
        g["RUL"] = (eol_cycle - g["Cycle"]).clip(lower=0)
        processed.append(g)
    return pd.concat(processed).reset_index(drop=True)


def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    """Exact feature engineering from battery_rul_analysis.py."""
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


def main():
    print("Loading dataset …")
    df = pd.read_csv(DATA_PATH)
    df = df.sort_values(["Battery", "Cycle"]).reset_index(drop=True)

    print("Computing EOL / SOH / RUL …")
    df = compute_eol_and_soh(df)

    print("Engineering features …")
    df = engineer_features(df)

    # Classification target
    df["Health_Status"] = np.where(
        df["RUL"] <= NEAR_EOL_HORIZON, "Near-EOL", "Healthy"
    )

    X = df[FEATURE_COLS]
    y_reg = df["RUL"]
    y_clf = (df["Health_Status"] == "Near-EOL").astype(int)

    X_train, X_test, y_train_reg, y_test_reg, y_train_clf, y_test_clf = (
        train_test_split(
            X, y_reg, y_clf,
            test_size=0.20, random_state=RANDOM_STATE, stratify=y_clf,
        )
    )

    scaler = StandardScaler().fit(X_train)
    X_train_scaled = scaler.transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    # ------------------------------------------------------------------
    # Regression models
    # ------------------------------------------------------------------
    print("Training regression models …")
    reg_models = {
        "Random Forest Regressor": RandomForestRegressor(
            n_estimators=500, max_depth=None, min_samples_leaf=1,
            random_state=RANDOM_STATE, n_jobs=-1,
        ),
        "Support Vector Regression": SVR(
            kernel="rbf", C=100, epsilon=0.5, gamma="scale",
        ),
        "Gradient Boosting Regressor": GradientBoostingRegressor(
            n_estimators=500, max_depth=3, learning_rate=0.05,
            random_state=RANDOM_STATE,
        ),
    }

    all_reg_metrics = {}
    for name, model in reg_models.items():
        if "Support Vector" in name:
            model.fit(X_train_scaled, y_train_reg)
            pred = model.predict(X_test_scaled)
        else:
            model.fit(X_train, y_train_reg)
            pred = model.predict(X_test)

        rmse = float(np.sqrt(mean_squared_error(y_test_reg, pred)))
        mae = float(mean_absolute_error(y_test_reg, pred))
        r2 = float(r2_score(y_test_reg, pred))
        all_reg_metrics[name] = {"RMSE": rmse, "MAE": mae, "R2": r2}
        print(f"  {name:35s} RMSE={rmse:.3f}  MAE={mae:.3f}  R2={r2:.4f}")

    best_reg_name = min(all_reg_metrics, key=lambda k: all_reg_metrics[k]["RMSE"])
    print(f"  -> Best regressor: {best_reg_name}")

    # ------------------------------------------------------------------
    # Classification models
    # ------------------------------------------------------------------
    print("Training classification models …")
    clf_models = {
        "Random Forest Classifier": RandomForestClassifier(
            n_estimators=500, max_depth=None,
            random_state=RANDOM_STATE, n_jobs=-1, class_weight="balanced",
        ),
        "Support Vector Classifier": SVC(
            kernel="rbf", C=10, gamma="scale",
            probability=True, class_weight="balanced",
        ),
        "Gradient Boosting Classifier": GradientBoostingClassifier(
            n_estimators=400, max_depth=3, learning_rate=0.05,
            random_state=RANDOM_STATE,
        ),
    }

    all_clf_metrics = {}
    for name, model in clf_models.items():
        if "Support Vector" in name:
            model.fit(X_train_scaled, y_train_clf)
            pred = model.predict(X_test_scaled)
        else:
            model.fit(X_train, y_train_clf)
            pred = model.predict(X_test)

        acc = float(accuracy_score(y_test_clf, pred))
        prec = float(precision_score(y_test_clf, pred, zero_division=0))
        rec = float(recall_score(y_test_clf, pred, zero_division=0))
        f1 = float(f1_score(y_test_clf, pred, zero_division=0))
        all_clf_metrics[name] = {
            "Accuracy": acc, "Precision": prec, "Recall": rec, "F1": f1,
        }
        print(f"  {name:35s} Acc={acc:.4f}  Prec={prec:.4f}  Rec={rec:.4f}  F1={f1:.4f}")

    best_clf_name = max(all_clf_metrics, key=lambda k: all_clf_metrics[k]["F1"])
    print(f"  -> Best classifier: {best_clf_name}")

    # ------------------------------------------------------------------
    # Feature importance (from RF regressor)
    # ------------------------------------------------------------------
    rf_reg = reg_models["Random Forest Regressor"]
    gb_reg = reg_models["Gradient Boosting Regressor"]
    importance_data = []
    for feat, rf_imp, gb_imp in zip(
        FEATURE_COLS,
        rf_reg.feature_importances_,
        gb_reg.feature_importances_,
    ):
        importance_data.append({
            "feature": feat,
            "random_forest": round(float(rf_imp), 6),
            "gradient_boosting": round(float(gb_imp), 6),
        })

    # ------------------------------------------------------------------
    # Save artifacts
    # ------------------------------------------------------------------
    print("Saving model artifacts …")
    joblib.dump(reg_models[best_reg_name],
                os.path.join(MODEL_DIR, "best_regressor.joblib"))
    joblib.dump(clf_models[best_clf_name],
                os.path.join(MODEL_DIR, "best_classifier.joblib"))
    joblib.dump(scaler,
                os.path.join(MODEL_DIR, "scaler.joblib"))

    with open(os.path.join(MODEL_DIR, "regression_metrics.json"), "w") as f:
        json.dump({"best_model": best_reg_name, **all_reg_metrics[best_reg_name]}, f, indent=2)

    with open(os.path.join(MODEL_DIR, "classification_metrics.json"), "w") as f:
        json.dump({"best_model": best_clf_name, **all_clf_metrics[best_clf_name]}, f, indent=2)

    with open(os.path.join(MODEL_DIR, "all_regression_metrics.json"), "w") as f:
        json.dump(all_reg_metrics, f, indent=2)

    with open(os.path.join(MODEL_DIR, "all_classification_metrics.json"), "w") as f:
        json.dump(all_clf_metrics, f, indent=2)

    with open(os.path.join(MODEL_DIR, "feature_importance.json"), "w") as f:
        json.dump(importance_data, f, indent=2)

    # Store metadata so inference knows which model type needs scaling
    with open(os.path.join(MODEL_DIR, "model_info.json"), "w") as f:
        json.dump({
            "best_regressor": best_reg_name,
            "best_classifier": best_clf_name,
            "regressor_needs_scaling": "Support Vector" in best_reg_name,
            "classifier_needs_scaling": "Support Vector" in best_clf_name,
            "feature_columns": FEATURE_COLS,
            "eol_fraction": EOL_FRACTION,
            "near_eol_horizon": NEAR_EOL_HORIZON,
            "roll_window": ROLL_WINDOW,
        }, f, indent=2)

    print(f"Done. Artifacts saved to {MODEL_DIR}/")


if __name__ == "__main__":
    main()
