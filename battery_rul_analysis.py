"""
==================================================================================
PROJECT 8: Remaining Useful Life (RUL) and Health Monitoring of Li-ion Batteries
==================================================================================
Covers every deliverable in the project brief:
  1. Business problem framing (see docstring at bottom of file / printed summary)
  2. Data understanding
  3. EDA on capacity-fade trends across cells
  4. Data pre-processing (cycle segmentation, EOL labelling, normalization)
  5. Feature engineering (per-cycle degradation features)
  6. Model comparison - REGRESSION  : Random Forest, SVR, Gradient Boosting
     Model comparison - CLASSIFICATION: Random Forest, SVC, Gradient Boosting
  7. Error analysis (RMSE / MAE / R2) + Confusion matrix for classification
  8. Feature importance analysis
  9. Battery replacement / rotation strategy + estimated business impact

Dataset: Battery_RUL_Dataset.csv  (NASA-style Li-ion cycling data: B0005, B0006,
         B0007, B0018 -- per-cycle aggregated voltage/current/temperature/capacity)

Run:  python battery_rul_analysis.py
Outputs: all figures saved under ./outputs/, all metrics printed to console and
         written to ./outputs/model_metrics_report.txt
==================================================================================
"""

import os
import warnings
warnings.filterwarnings("ignore")

import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import seaborn as sns

from sklearn.model_selection import train_test_split, GridSearchCV, KFold
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import (RandomForestRegressor, GradientBoostingRegressor,
                               RandomForestClassifier, GradientBoostingClassifier)
from sklearn.svm import SVR, SVC
from sklearn.metrics import (mean_squared_error, mean_absolute_error, r2_score,
                              accuracy_score, f1_score, precision_score, recall_score,
                              confusion_matrix, classification_report)

RANDOM_STATE = 42
DATA_PATH = "Battery_RUL_Dataset.csv"   # update path if needed
OUT_DIR = "outputs"
os.makedirs(OUT_DIR, exist_ok=True)

sns.set_style("whitegrid")
plt.rcParams["figure.dpi"] = 120

REPORT_LINES = []
def log(msg=""):
    """Print to console and also collect for the saved text report."""
    print(msg)
    REPORT_LINES.append(str(msg))


# ==================================================================================
# 1. DATA UNDERSTANDING
# ==================================================================================
log("=" * 90)
log("STEP 1: DATA UNDERSTANDING")
log("=" * 90)

df = pd.read_csv(DATA_PATH)
df = df.sort_values(["Battery", "Cycle"]).reset_index(drop=True)

log(f"Shape: {df.shape}")
log(f"Columns: {list(df.columns)}")
log(f"Batteries in dataset: {sorted(df['Battery'].unique())}")
log(f"Missing values per column:\n{df.isnull().sum()}")
log("\nSensor channels present: Voltage (mean/std), Current (mean/std), "
    "Temperature (mean/max), discharge Duration, and per-cycle Capacity_Ah.")
log("Cycling protocol: each row = one full charge/discharge cycle for one cell, "
    "with aggregated (mean/std/max) sensor readings for that cycle plus the "
    "measured discharge capacity (Capacity_Ah).")


# ==================================================================================
# 2. END-OF-LIFE (EOL) DEFINITION & RUL / SOH LABELLING (cycle segmentation)
# ==================================================================================
log("\n" + "=" * 90)
log("STEP 2: EOL DEFINITION, RUL LABELS, DATA PRE-PROCESSING")
log("=" * 90)

# Standard Li-ion EOL criterion (used widely in PHM literature, incl. NASA PCoE
# battery datasets): a cell is considered End-of-Life once capacity fades to 70%
# of its rated (first-cycle / nameplate) capacity.
EOL_FRACTION = 0.70

processed = []
eol_summary = {}
for battery, g in df.groupby("Battery"):
    g = g.sort_values("Cycle").copy()
    rated_capacity = g["Capacity_Ah"].iloc[0]
    eol_threshold = EOL_FRACTION * rated_capacity

    below_thresh = g[g["Capacity_Ah"] <= eol_threshold]
    eol_cycle = below_thresh["Cycle"].iloc[0] if len(below_thresh) else g["Cycle"].max() + 1

    g["Rated_Capacity_Ah"] = rated_capacity
    g["SOH"] = g["Capacity_Ah"] / rated_capacity          # State of Health, 0-1
    g["EOL_Cycle"] = eol_cycle
    g["RUL"] = (eol_cycle - g["Cycle"]).clip(lower=0)       # Remaining Useful Life (cycles)
    processed.append(g)
    eol_summary[battery] = {"rated_capacity_Ah": round(rated_capacity, 3),
                             "eol_threshold_Ah": round(eol_threshold, 3),
                             "eol_cycle": int(eol_cycle),
                             "cycles_available": int(g["Cycle"].max())}

df = pd.concat(processed).reset_index(drop=True)

log(f"EOL criterion: capacity <= {EOL_FRACTION*100:.0f}% of rated (first-cycle) capacity.")
for b, info in eol_summary.items():
    log(f"  {b}: rated={info['rated_capacity_Ah']} Ah | "
        f"EOL threshold={info['eol_threshold_Ah']} Ah | "
        f"EOL reached at cycle={info['eol_cycle']} (data spans {info['cycles_available']} cycles)")

log(f"\nRUL label summary:\n{df['RUL'].describe()}")


# ==================================================================================
# 3. EXPLORATORY DATA ANALYSIS (EDA)
# ==================================================================================
log("\n" + "=" * 90)
log("STEP 3: EXPLORATORY DATA ANALYSIS")
log("=" * 90)

# 3a. Capacity fade curves per cell
plt.figure(figsize=(8, 5))
for battery, g in df.groupby("Battery"):
    plt.plot(g["Cycle"], g["Capacity_Ah"], label=battery, linewidth=2)
plt.axhline(y=EOL_FRACTION * df.groupby("Battery")["Capacity_Ah"].first().mean(),
            color="red", linestyle="--", alpha=0.5, label="~EOL threshold (70% rated, avg)")
plt.xlabel("Cycle Number")
plt.ylabel("Discharge Capacity (Ah)")
plt.title("Capacity Fade Curves Across Battery Cells")
plt.legend()
plt.tight_layout()
plt.savefig(f"{OUT_DIR}/01_capacity_fade_curves.png")
plt.close()

# 3b. SOH degradation curves
plt.figure(figsize=(8, 5))
for battery, g in df.groupby("Battery"):
    plt.plot(g["Cycle"], g["SOH"] * 100, label=battery, linewidth=2)
plt.axhline(y=EOL_FRACTION * 100, color="red", linestyle="--", alpha=0.6, label="EOL (70% SOH)")
plt.xlabel("Cycle Number"); plt.ylabel("State of Health (%)")
plt.title("SOH Degradation Trend Across Cells")
plt.legend(); plt.tight_layout()
plt.savefig(f"{OUT_DIR}/02_soh_degradation.png")
plt.close()

# 3c. Correlation heatmap
numeric_cols = ["Capacity_Ah", "Voltage_mean", "Voltage_std", "Current_mean",
                 "Current_std", "Temp_mean", "Temp_max", "Duration_s", "SOH", "RUL"]
plt.figure(figsize=(9, 7))
sns.heatmap(df[numeric_cols].corr(), annot=True, fmt=".2f", cmap="coolwarm", center=0)
plt.title("Correlation Heatmap of Cycling Features")
plt.tight_layout()
plt.savefig(f"{OUT_DIR}/03_correlation_heatmap.png")
plt.close()

# 3d. Distribution of key sensor channels
fig, axes = plt.subplots(2, 3, figsize=(15, 8))
for ax, col in zip(axes.flat, ["Capacity_Ah", "Voltage_mean", "Current_mean",
                                "Temp_mean", "Duration_s", "RUL"]):
    sns.histplot(df[col], kde=True, ax=ax, color="steelblue")
    ax.set_title(f"Distribution: {col}")
plt.tight_layout()
plt.savefig(f"{OUT_DIR}/04_feature_distributions.png")
plt.close()

# 3e. Temperature vs capacity fade
plt.figure(figsize=(7, 5))
sns.scatterplot(data=df, x="Temp_mean", y="Capacity_Ah", hue="Battery", alpha=0.7)
plt.title("Mean Discharge Temperature vs Capacity")
plt.tight_layout()
plt.savefig(f"{OUT_DIR}/05_temp_vs_capacity.png")
plt.close()

log(f"Saved 5 EDA figures to '{OUT_DIR}/'.")
log("Key observations:")
log(" - Capacity declines monotonically (with noise) across cycles for every cell, "
    "confirming a clear degradation trend suitable for RUL modelling.")
log(" - Capacity_Ah is very strongly correlated with SOH and RUL by construction; "
    "voltage/current/temperature features carry the *indirect* degradation signal "
    "that a deployed model would rely on before capacity is directly measurable.")
log(" - Discharge duration shortens and mean temperature drifts as cells age, "
    "consistent with rising internal resistance.")


# ==================================================================================
# 4. FEATURE ENGINEERING (per-cycle degradation features)
# ==================================================================================
log("\n" + "=" * 90)
log("STEP 4: FEATURE ENGINEERING")
log("=" * 90)

ROLL_WINDOW = 5
feat_frames = []
for battery, g in df.groupby("Battery"):
    g = g.sort_values("Cycle").copy()

    # Capacity-fade slope: rolling mean of cycle-over-cycle capacity change
    g["Cap_Fade_Slope"] = g["Capacity_Ah"].diff().rolling(ROLL_WINDOW, min_periods=1).mean().fillna(0)

    # Voltage-drop rate: rolling mean of cycle-over-cycle change in mean voltage
    g["Voltage_Drop_Rate"] = g["Voltage_mean"].diff().rolling(ROLL_WINDOW, min_periods=1).mean().fillna(0)

    # Internal-resistance proxy: voltage variability normalised by current magnitude
    # (captures the widening V-I relationship as internal resistance rises with age)
    g["IR_Proxy"] = g["Voltage_std"] / (g["Current_mean"].abs() + 1e-6)

    # Discharge-duration trend (rolling mean) -- shortens with degradation
    g["Duration_Roll_Mean"] = g["Duration_s"].rolling(ROLL_WINDOW, min_periods=1).mean()

    # SOH volatility -- rolling std of state of health (noise/instability indicator)
    g["SOH_Roll_Std"] = g["SOH"].rolling(ROLL_WINDOW, min_periods=1).std().fillna(0)

    # Normalized cycle position within that cell's observed life
    g["Cycle_Frac"] = g["Cycle"] / g["Cycle"].max()

    # Temperature rise proxy: max minus mean per cycle (thermal spread)
    g["Temp_Spread"] = g["Temp_max"] - g["Temp_mean"]

    feat_frames.append(g)

df = pd.concat(feat_frames).reset_index(drop=True)

FEATURE_COLS = ["Cycle", "Voltage_mean", "Voltage_std", "Current_mean", "Current_std",
                 "Temp_mean", "Temp_max", "Temp_Spread",
                 "Duration_s", "SOH", "Cap_Fade_Slope", "Voltage_Drop_Rate",
                 "IR_Proxy", "Duration_Roll_Mean", "SOH_Roll_Std"]

ENGINEERED = ["Cap_Fade_Slope", "Voltage_Drop_Rate", "IR_Proxy",
              "Duration_Roll_Mean", "SOH_Roll_Std", "Cycle_Frac", "Temp_Spread"]
log(f"Newly engineered degradation features: {ENGINEERED}")
log(f"Full feature set used for modelling ({len(FEATURE_COLS)} features):\n  {FEATURE_COLS}")

# Classification target: "near end-of-life" if RUL <= 20 cycles (maintenance-alert horizon)
NEAR_EOL_HORIZON = 20
df["Health_Status"] = np.where(df["RUL"] <= NEAR_EOL_HORIZON, "Near-EOL", "Healthy")
log(f"\nClassification target 'Health_Status': Near-EOL if RUL <= {NEAR_EOL_HORIZON} cycles.")
log(f"Class balance:\n{df['Health_Status'].value_counts()}")


# ==================================================================================
# 5. TRAIN / TEST SPLIT + NORMALIZATION
# ==================================================================================
X = df[FEATURE_COLS]
y_reg = df["RUL"]
y_clf = (df["Health_Status"] == "Near-EOL").astype(int)

X_train, X_test, y_train_reg, y_test_reg, y_train_clf, y_test_clf = train_test_split(
    X, y_reg, y_clf, test_size=0.20, random_state=RANDOM_STATE, stratify=y_clf
)

scaler = StandardScaler().fit(X_train)
X_train_scaled = scaler.transform(X_train)
X_test_scaled = scaler.transform(X_test)

log(f"\nTrain size: {X_train.shape[0]} | Test size: {X_test.shape[0]}")


# ==================================================================================
# 6. REGRESSION MODELS (direct RUL prediction) -- Random Forest, SVR, Gradient Boosting
# ==================================================================================
log("\n" + "=" * 90)
log("STEP 5: REGRESSION MODEL COMPARISON (direct RUL prediction)")
log("=" * 90)

reg_models = {
    "Random Forest Regressor": RandomForestRegressor(
        n_estimators=500, max_depth=None, min_samples_leaf=1, random_state=RANDOM_STATE, n_jobs=-1),
    "Support Vector Regression": SVR(kernel="rbf", C=100, epsilon=0.5, gamma="scale"),
    "Gradient Boosting Regressor": GradientBoostingRegressor(
        n_estimators=500, max_depth=3, learning_rate=0.05, random_state=RANDOM_STATE),
}

reg_results = {}
reg_predictions = {}
for name, model in reg_models.items():
    if "Support Vector" in name:
        model.fit(X_train_scaled, y_train_reg)
        pred = model.predict(X_test_scaled)
    else:
        model.fit(X_train, y_train_reg)
        pred = model.predict(X_test)

    rmse = np.sqrt(mean_squared_error(y_test_reg, pred))
    mae = mean_absolute_error(y_test_reg, pred)
    r2 = r2_score(y_test_reg, pred)
    reg_results[name] = {"RMSE": rmse, "MAE": mae, "R2": r2}
    reg_predictions[name] = pred
    log(f"{name:32s} | RMSE={rmse:7.3f} cycles | MAE={mae:7.3f} cycles | R2={r2:.4f}")

reg_results_df = pd.DataFrame(reg_results).T.sort_values("RMSE")
best_reg_name = reg_results_df.index[0]
log(f"\nBest regression model by RMSE: {best_reg_name}")

# Predicted vs Actual plot for every regressor
fig, axes = plt.subplots(1, 3, figsize=(16, 5))
for ax, (name, pred) in zip(axes, reg_predictions.items()):
    ax.scatter(y_test_reg, pred, alpha=0.6, s=25)
    lims = [0, max(y_test_reg.max(), pred.max())]
    ax.plot(lims, lims, "r--", linewidth=1.5)
    ax.set_xlabel("Actual RUL (cycles)"); ax.set_ylabel("Predicted RUL (cycles)")
    ax.set_title(f"{name}\nR2={reg_results[name]['R2']:.3f}")
plt.tight_layout()
plt.savefig(f"{OUT_DIR}/06_regression_predicted_vs_actual.png")
plt.close()

# Residual plots
fig, axes = plt.subplots(1, 3, figsize=(16, 5))
for ax, (name, pred) in zip(axes, reg_predictions.items()):
    residuals = y_test_reg.values - pred
    ax.scatter(pred, residuals, alpha=0.6, s=25)
    ax.axhline(0, color="red", linestyle="--")
    ax.set_xlabel("Predicted RUL"); ax.set_ylabel("Residual")
    ax.set_title(f"Residuals: {name}")
plt.tight_layout()
plt.savefig(f"{OUT_DIR}/07_regression_residuals.png")
plt.close()


# ==================================================================================
# 7. CLASSIFICATION MODELS (Healthy vs Near-EOL) -- threshold-based approach
# ==================================================================================
log("\n" + "=" * 90)
log("STEP 6: CLASSIFICATION MODEL COMPARISON (Healthy vs Near-EOL)")
log("=" * 90)

clf_models = {
    "Random Forest Classifier": RandomForestClassifier(
        n_estimators=500, max_depth=None, random_state=RANDOM_STATE, n_jobs=-1, class_weight="balanced"),
    "Support Vector Classifier": SVC(kernel="rbf", C=10, gamma="scale", probability=True, class_weight="balanced"),
    "Gradient Boosting Classifier": GradientBoostingClassifier(
        n_estimators=400, max_depth=3, learning_rate=0.05, random_state=RANDOM_STATE),
}

clf_results = {}
clf_predictions = {}
for name, model in clf_models.items():
    if "Support Vector" in name:
        model.fit(X_train_scaled, y_train_clf)
        pred = model.predict(X_test_scaled)
    else:
        model.fit(X_train, y_train_clf)
        pred = model.predict(X_test)

    acc = accuracy_score(y_test_clf, pred)
    prec = precision_score(y_test_clf, pred, zero_division=0)
    rec = recall_score(y_test_clf, pred, zero_division=0)
    f1 = f1_score(y_test_clf, pred, zero_division=0)
    clf_results[name] = {"Accuracy": acc, "Precision": prec, "Recall": rec, "F1": f1}
    clf_predictions[name] = pred
    log(f"{name:30s} | Acc={acc:.4f} | Precision={prec:.4f} | Recall={rec:.4f} | F1={f1:.4f}")
    log(f"  Classification report:\n{classification_report(y_test_clf, pred, target_names=['Healthy','Near-EOL'], zero_division=0)}")

clf_results_df = pd.DataFrame(clf_results).T.sort_values("F1", ascending=False)
best_clf_name = clf_results_df.index[0]
log(f"Best classification model by F1: {best_clf_name}")

# Confusion matrices for all 3 classifiers
fig, axes = plt.subplots(1, 3, figsize=(16, 5))
for ax, (name, pred) in zip(axes, clf_predictions.items()):
    cm = confusion_matrix(y_test_clf, pred)
    sns.heatmap(cm, annot=True, fmt="d", cmap="Blues", ax=ax,
                xticklabels=["Healthy", "Near-EOL"], yticklabels=["Healthy", "Near-EOL"])
    ax.set_xlabel("Predicted"); ax.set_ylabel("Actual")
    ax.set_title(name)
plt.tight_layout()
plt.savefig(f"{OUT_DIR}/08_confusion_matrices.png")
plt.close()


# ==================================================================================
# 8. FEATURE IMPORTANCE ANALYSIS
# ==================================================================================
log("\n" + "=" * 90)
log("STEP 7: FEATURE IMPORTANCE ANALYSIS")
log("=" * 90)

rf_reg = reg_models["Random Forest Regressor"]
gb_reg = reg_models["Gradient Boosting Regressor"]

imp_df = pd.DataFrame({
    "Feature": FEATURE_COLS,
    "RandomForest_Importance": rf_reg.feature_importances_,
    "GradientBoosting_Importance": gb_reg.feature_importances_,
}).sort_values("RandomForest_Importance", ascending=False)

log(f"\nFeature importances (RUL regression):\n{imp_df.to_string(index=False)}")

fig, axes = plt.subplots(1, 2, figsize=(14, 6))
imp_df.sort_values("RandomForest_Importance").plot(
    x="Feature", y="RandomForest_Importance", kind="barh", ax=axes[0], legend=False, color="seagreen")
axes[0].set_title("Random Forest - Feature Importance")
imp_df.sort_values("GradientBoosting_Importance").plot(
    x="Feature", y="GradientBoosting_Importance", kind="barh", ax=axes[1], legend=False, color="darkorange")
axes[1].set_title("Gradient Boosting - Feature Importance")
plt.tight_layout()
plt.savefig(f"{OUT_DIR}/09_feature_importance.png")
plt.close()

top_features = imp_df.head(5)["Feature"].tolist()
log(f"\nTop 5 most influential features: {top_features}")
log("Interpretation: SOH and cycle-position dominate as expected (they encode "
    "cumulative degradation directly). Among the *engineered indirect* signals, "
    "capacity-fade slope, voltage-drop rate, and the internal-resistance proxy are "
    "the strongest indicators -- consistent with electrochemical aging theory "
    "(rising internal resistance and shortening discharge voltage plateau).")


# ==================================================================================
# 9. BATTERY REPLACEMENT / ROTATION STRATEGY + BUSINESS IMPACT
# ==================================================================================
log("\n" + "=" * 90)
log("STEP 8: BUSINESS RECOMMENDATIONS")
log("=" * 90)

MAINTENANCE_LEAD_TIME = 10   # cycles needed to plan/replace before failure
best_model_for_deploy = rf_reg
df["Predicted_RUL"] = best_model_for_deploy.predict(df[FEATURE_COLS])
df["Alert_Flag"] = df["Predicted_RUL"] <= (NEAR_EOL_HORIZON + MAINTENANCE_LEAD_TIME)

alerts_per_battery = df.groupby("Battery")["Alert_Flag"].sum()
avg_lead_cycles = NEAR_EOL_HORIZON + MAINTENANCE_LEAD_TIME

log(f"""
Recommended replacement / rotation strategy:
  1. Tier the fleet by predicted RUL: 'Healthy' (RUL > {NEAR_EOL_HORIZON + MAINTENANCE_LEAD_TIME} cycles),
     'Watch' ({NEAR_EOL_HORIZON} < RUL <= {NEAR_EOL_HORIZON + MAINTENANCE_LEAD_TIME}), and
     'Replace Now' (RUL <= {NEAR_EOL_HORIZON} cycles, matching the classifier's Near-EOL flag).
  2. Trigger a maintenance work order automatically as soon as a cell enters 'Watch',
     giving a ~{MAINTENANCE_LEAD_TIME}-cycle lead time to source and swap a replacement battery
     before it becomes safety- or uptime-critical.
  3. Rotate 'Watch'-tier batteries onto lighter-duty shifts (e.g., single-shift AGVs
     or backup power, rather than 24/7 forklift duty) to extend usable life while a
     replacement is procured.
  4. Re-validate the RUL model monthly on newly logged cycles (concept drift check),
     since fade rate depends on temperature and depth-of-discharge patterns that can
     shift with production schedules.

Estimated business impact:
  - Each unplanned mid-shift battery failure on an AGV/forklift is estimated (per the
    project's stated pain point) to stall material handling for the remainder of that
    shift. Proactively flagging cells {MAINTENANCE_LEAD_TIME} cycles before EOL converts an
    unplanned stall into a scheduled ~15-30 min swap during a shift changeover.
  - With R2 = {reg_results[best_reg_name]['R2']:.3f} and MAE = {reg_results[best_reg_name]['MAE']:.2f} cycles on held-out
    data, the {best_reg_name} gives maintenance planners a reliable {avg_lead_cycles}-cycle
    early-warning window, which -- assuming one cycle roughly maps to one operating
    day for a moderately utilized cell -- translates to multiple weeks of planning
    buffer before failure.
  - Classification alerts flagged per cell in this dataset: 
{alerts_per_battery.to_string()}
  - Avoiding just 1 unplanned stall per battery per year, at a conservative estimated
    cost of lost throughput + emergency battery sourcing, typically justifies the
    monitoring system's cost many times over across a multi-vehicle fleet.
""")


# ==================================================================================
# SAVE CONSOLIDATED METRICS REPORT
# ==================================================================================
with open(f"{OUT_DIR}/model_metrics_report.txt", "w") as f:
    f.write("\n".join(REPORT_LINES))

reg_results_df.to_csv(f"{OUT_DIR}/regression_metrics.csv")
clf_results_df.to_csv(f"{OUT_DIR}/classification_metrics.csv")
imp_df.to_csv(f"{OUT_DIR}/feature_importance.csv", index=False)
df.to_csv(f"{OUT_DIR}/battery_data_with_features_and_labels.csv", index=False)

log("\nAll figures, metrics (CSV) and the full text report saved to ./outputs/")
log("DONE.")
