import pandas as pd
import numpy as np

# Constraints from the original model
EOL_FRACTION = 0.70
ROLL_WINDOW = 5
NEAR_EOL_HORIZON = 20

FEATURE_COLS = ["Cycle", "Voltage_mean", "Voltage_std", "Current_mean", "Current_std",
                "Temp_mean", "Temp_max", "Temp_Spread",
                "Duration_s", "SOH", "Cap_Fade_Slope", "Voltage_Drop_Rate",
                "IR_Proxy", "Duration_Roll_Mean", "SOH_Roll_Std"]

def generate_features(df):
    """
    Apply the exact rolling window logic on inference data.
    Input must be grouped by 'Battery' and sorted by 'Cycle'.
    """
    processed = []
    
    for battery, g in df.groupby("Battery"):
        g = g.sort_values("Cycle").copy()
        
        # SOH calculation requires the rated capacity, 
        # assume first cycle in the CSV is rated capacity
        rated_capacity = g["Capacity_Ah"].iloc[0]
        
        g["SOH"] = g["Capacity_Ah"] / rated_capacity
        
        # Features
        g["Cap_Fade_Slope"] = g["Capacity_Ah"].diff().rolling(ROLL_WINDOW, min_periods=1).mean().fillna(0)
        g["Voltage_Drop_Rate"] = g["Voltage_mean"].diff().rolling(ROLL_WINDOW, min_periods=1).mean().fillna(0)
        g["IR_Proxy"] = g["Voltage_std"] / (g["Current_mean"].abs() + 1e-6)
        g["Duration_Roll_Mean"] = g["Duration_s"].rolling(ROLL_WINDOW, min_periods=1).mean()
        g["SOH_Roll_Std"] = g["SOH"].rolling(ROLL_WINDOW, min_periods=1).std().fillna(0)
        g["Cycle_Frac"] = g["Cycle"] / g["Cycle"].max()
        g["Temp_Spread"] = g["Temp_max"] - g["Temp_mean"]
        
        processed.append(g)

    return pd.concat(processed).reset_index(drop=True)
