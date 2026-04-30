import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.preprocessing import MinMaxScaler
import warnings

warnings.filterwarnings('ignore')

class AWGModel:
    def __init__(self):
        self.eff_model = RandomForestRegressor(n_estimators=120, random_state=42)
        self.yield_model = RandomForestRegressor(n_estimators=120, random_state=42)
        self.scaler = MinMaxScaler()
        self.is_trained = False
        self.features = [
            "Temperature(°C)", "Humidity(%)", "Pressure(hPa)",
            "DewPoint(°C)", "DewPointDiff",
            "VaporPressure", "AbsoluteHumidity"
        ]
        
    def preprocess_data(self, df):
        df = df.drop_duplicates()
        df = df.ffill()
        df = df[(df["Humidity(%)"] >= 0) & (df["Humidity(%)"] <= 100)]

        T  = df["Temperature(°C)"]
        RH = df["Humidity(%)"]

        df["DewPointDiff"]     = T - df["DewPoint(°C)"]
        df["SatVP"]            = 6.112 * np.exp((17.67 * T) / (T + 243.5))
        df["VaporPressure"]    = df["SatVP"] * (RH / 100)
        df["AbsoluteHumidity"] = (216.7 * df["VaporPressure"]) / (T + 273.15)

        raw_eff = (
            df["Humidity(%)"] * 0.6 +
            df["DewPoint(°C)"] * 0.3 -
            df["DewPointDiff"] * 0.1
        )
        df["Efficiency"] = (
            ((raw_eff - raw_eff.min()) / (raw_eff.max() - raw_eff.min())) * 100
            if raw_eff.max() != raw_eff.min() else 50
        )

        raw_water = (
            df["AbsoluteHumidity"] * 0.7
            - df["DewPointDiff"]   * 0.2
            + df["Humidity(%)"]    * 0.1
        )
        df["WaterYield"] = (
            ((raw_water - raw_water.min()) / (raw_water.max() - raw_water.min())) * 500
            if raw_water.max() != raw_water.min() else 100
        )

        return df

    def train(self, df):
        if "Efficiency" not in df.columns or "WaterYield" not in df.columns:
            print("Targets not found in training data. Cannot train.")
            return False
            
        X = df[self.features]
        y_eff = df["Efficiency"]
        y_yield = df["WaterYield"]
        
        # Scale features
        X_scaled = self.scaler.fit_transform(X)
        
        # Train models
        print("Training Efficiency Model...")
        self.eff_model.fit(X_scaled, y_eff)
        
        print("Training Water Yield Model...")
        self.yield_model.fit(X_scaled, y_yield)
        
        self.is_trained = True
        return True

    def predict(self, df):
        if not self.is_trained:
            return None, None
            
        X = df[self.features]
        X_scaled = self.scaler.transform(X)
        
        pred_eff = self.eff_model.predict(X_scaled)
        pred_yield = self.yield_model.predict(X_scaled)
        
        return pred_eff, pred_yield
