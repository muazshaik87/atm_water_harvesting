from flask import Flask, jsonify
from flask_cors import CORS
import pandas as pd
from ml_utils import AWGModel

app = Flask(__name__)
CORS(app)

model = AWGModel()
URL = "https://docs.google.com/spreadsheets/d/13BOzm1LVNGvoJ2wspWgEztHdRzOS6QmOCoNKwiSwB4E/export?format=csv"

def initialize_app():
    print("Loading initial data from Google Sheets...")
    try:
        raw_df = pd.read_csv(URL)
        print("Preprocessing data...")
        data_df = model.preprocess_data(raw_df)
        print("Training models...")
        model.train(data_df)
        print("Initialization complete.")
    except Exception as e:
        print(f"Failed to initialize: {e}")

@app.route('/data', methods=['GET'])
def get_data():
    if not model.is_trained:
        return jsonify({"error": "Model not initialized"}), 500

    try:
        # Fetch the latest live data directly from Google Sheets
        df = pd.read_csv(URL)
        df = model.preprocess_data(df)
        
        # Take the last 20 rows natively
        latest = df.tail(20).reset_index(drop=True)
        
        # Predict Efficiency and Water Yield
        pred_eff, pred_yield = model.predict(latest)
        
        # Always use 0 to 19 for the X-axis to match Python code
        time_list = [str(i) for i in range(len(latest))]
            
        response = {
            'time': time_list,
            'temperature': latest['Temperature(°C)'].round(2).tolist(),
            'humidity': latest['Humidity(%)'].round(2).tolist(),
            'pressure': latest['Pressure(hPa)'].round(2).tolist(),
            'dew_point': latest['DewPoint(°C)'].round(2).tolist(),
            'dew_point_diff': latest['DewPointDiff'].round(2).tolist(),
            'sat_vp': latest['SatVP'].round(2).tolist(),
            'vapor_pressure': latest['VaporPressure'].round(2).tolist(),
            'absolute_humidity': latest['AbsoluteHumidity'].round(2).tolist(),
            'efficiency': pred_eff.round(2).tolist(),
            'water': pred_yield.round(2).tolist()
        }
        
        return jsonify(response)
    except Exception as e:
        print(f"Error fetching live data: {e}")
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    initialize_app()
    app.run(host='0.0.0.0', port=5000, debug=False)
