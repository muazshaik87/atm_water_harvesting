import pandas as pd
import numpy as np

def generate_mock_data(filename='data.csv', num_rows=1000):
    np.random.seed(42)
    
    # Generate base variables
    time = pd.date_range(start='2024-01-01', periods=num_rows, freq='10min')
    
    # Temperature (15 to 40 C)
    temperature = 25 + 10 * np.sin(np.linspace(0, 10 * np.pi, num_rows)) + np.random.normal(0, 2, num_rows)
    temperature = np.clip(temperature, 10, 45)
    
    # Humidity (30 to 100 %)
    humidity = 60 + 20 * np.cos(np.linspace(0, 10 * np.pi, num_rows)) + np.random.normal(0, 5, num_rows)
    humidity = np.clip(humidity, 0, 100)
    
    # Pressure (1000 to 1025 hPa)
    pressure = 1013 + np.random.normal(0, 5, num_rows)
    
    # DewPoint calculation approximation
    a = 17.27
    b = 237.7
    alpha = ((a * temperature) / (b + temperature)) + np.log(humidity / 100.0)
    dew_point = (b * alpha) / (a - alpha)
    
    # Let's introduce some missing values and duplicates to test preprocessing
    # Generate Target Variables (based on some logic + noise)
    # Higher humidity and higher temp -> higher efficiency and yield
    efficiency = (humidity * 0.5) + (temperature * 0.8) + np.random.normal(0, 2, num_rows)
    efficiency = np.clip(efficiency, 0, 100)
    
    water_yield = (efficiency * 10) + np.random.normal(0, 10, num_rows)
    water_yield = np.clip(water_yield, 0, 2000)
    
    df = pd.DataFrame({
        'Timestamp': time,
        'Temperature(°C)': temperature,
        'Humidity(%)': humidity,
        'Pressure(hPa)': pressure,
        'DewPoint(°C)': dew_point,
        'Efficiency(%)': efficiency,
        'Water Yield(ml/hr)': water_yield
    })
    
    # Introduce 5% missing values randomly in features
    for col in ['Temperature(°C)', 'Humidity(%)', 'Pressure(hPa)', 'DewPoint(°C)']:
        mask = np.random.rand(num_rows) < 0.05
        df.loc[mask, col] = np.nan
        
    # Introduce duplicates (append 50 random rows)
    duplicates = df.sample(50)
    df = pd.concat([df, duplicates]).sample(frac=1).reset_index(drop=True)
    
    df.to_csv(filename, index=False)
    print(f"Generated {len(df)} rows of mock data and saved to {filename}")

if __name__ == "__main__":
    generate_mock_data()
