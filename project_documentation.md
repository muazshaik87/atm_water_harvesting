# Atmospheric Water Generator (AWG) Monitoring System
**Full-Stack Project Documentation & Architecture Guide**

This document provides a comprehensive breakdown of every file, component, and technical detail within the AWG Monitoring System project. It is designed to help you understand the architecture, which is highly useful for writing your final-year engineering project report.

---

## 📂 1. Project Directory Structure

```text
capstone_w_H/
├── backend/
│   ├── app.py                  (Main Flask API Server)
│   ├── ml_utils.py             (Machine Learning & Math Logic)
│   ├── requirements.txt        (Python Dependencies list)
│   └── generate_mock_data.py   (Optional data generator script)
├── frontend/
│   ├── index.html              (Dashboard UI Layout)
│   ├── css/
│   │   └── style.css           (Styling and Dark Mode Aesthetics)
│   └── js/
│       └── main.js             (Graphing and API fetching logic)
└── project_documentation.md    (This file)
```

---

## ⚙️ 2. Backend Architecture (Python / Flask)
The backend is responsible for fetching the live data, performing complex mathematical preprocessing, running the Machine Learning algorithm, and sending the results to the web dashboard.

### `backend/ml_utils.py`
**Purpose:** This file contains the exact core logic, math formulas, and machine learning components provided in your original Python script. 
**Key Components:**
- **`AWGModel` Class:** An Object-Oriented wrapper around your ML logic.
- **`preprocess_data()`:** Uses your exact equations to calculate `DewPointDiff`, `SatVP`, `VaporPressure`, `AbsoluteHumidity`, `Efficiency`, and `WaterYield`. It also handles missing values (`ffill`) and drops duplicates.
- **`train()`:** Initializes and trains two `RandomForestRegressor` models (one for Efficiency, one for Water Yield) using `n_estimators=120` and `random_state=42`. It scales the 7 features using `MinMaxScaler`.
- **`predict()`:** Takes new incoming data, scales it using the fitted scaler, and outputs predicted Efficiency and Water Yield.

### `backend/app.py`
**Purpose:** This is the web server that acts as a bridge between your ML code and the browser. It runs on the Flask framework.
**Key Components:**
- **Initialization:** When you run this file, it calls `initialize_app()`, which downloads the full Google Sheet dataset and trains the Random Forest model immediately.
- **`/data` Endpoint:** This is an API route. Whenever the frontend asks for data, this function:
  1. Fetches the latest Google Sheet data (or moves a sliding window forward to simulate live data).
  2. Runs `df.tail(20)` to get the last 20 rows.
  3. Passes those 20 rows into your ML model to get predictions.
  4. Formats everything into a JSON package containing all features (Temp, Humidity, SatVP, etc.) and predictions.
  5. Sends the JSON to the frontend.

### `backend/requirements.txt`
**Purpose:** A simple text file that lists all the Python libraries required to run your backend. It includes `Flask`, `pandas`, `scikit-learn`, `numpy`, and `Flask-Cors`.

---

## 🎨 3. Frontend Architecture (HTML/CSS/JS)
The frontend visually represents the data returned by the backend. It mimics the `matplotlib` graphs from your original script but makes them interactive and suitable for a web dashboard.

### `frontend/index.html`
**Purpose:** The structural skeleton of the dashboard.
**Key Components:**
- **Header:** Contains the title and the "Live Data Connected" status indicator.
- **KPI Cards:** Four boxes at the top showing the latest single values for Efficiency, Water Yield, Temperature, and Humidity.
- **Canvas Containers:** HTML `<canvas>` elements which act as placeholders for the 8 graphs.

### `frontend/css/style.css`
**Purpose:** Controls the aesthetic design of the dashboard.
**Key Components:**
- **Industrial Dark Theme:** Uses deep blues/blacks (`#0B0F19`) and neon accent colors to look like a professional IoT monitoring interface.
- **Glassmorphism:** Adds a frosted-glass blur effect to the background of the charts and KPI cards (`backdrop-filter: blur`).
- **Responsive Grid:** Ensures the dashboard scales properly whether viewed on a large monitor or a smaller laptop screen.

### `frontend/js/main.js`
**Purpose:** The "brain" of the frontend. It replaces the `matplotlib` code in your original Python script.
**Key Components:**
- **`initCharts()`:** Sets up 8 separate `Chart.js` instances matching your original code exactly:
  1. Raw Sensor Readings (Line chart with 2 Y-axes)
  2. Engineered Features (Line chart with 2 Y-axes)
  3. Predicted Efficiency (Line chart)
  4. Predicted Water Yield (Line chart)
  5-8. Tradeoff Scatter Plots (ΔDP, SatVP, VP, AH vs Outputs)
- **`fetchData()`:** Runs automatically every 3 seconds (`setInterval`). It pings `http://localhost:5000/data` to grab the latest JSON predictions from Flask.
- **`updateDashboard()`:** Takes the JSON data and efficiently updates the lines and scatter dots on all 8 graphs in real-time, creating a smooth animation effect.

---

## 🚀 4. How the Two Halves Connect
1. The **Frontend (`main.js`)** wakes up every 3 seconds and shouts: *"Hey Backend, give me the latest data!"*
2. The **Backend (`app.py`)** receives the request, runs your Python `tail(20)` logic through the `RandomForestRegressor`, formats the numbers into a neat list, and replies with the data.
3. The **Frontend** receives the list of numbers and immediately redraws the `Chart.js` graphs so the lines move forward.

This separation of concerns (Backend handles math/ML, Frontend handles visuals) is standard industry practice for Full-Stack applications and IoT dashboards!

---

## 💻 5. How to Run the Project in VS Code

To run this full-stack application, you need to start **both** the backend server and the frontend dashboard at the same time using two separate terminals.

### Step 1: Start the Python Backend
1. Open the `capstone_w_H` folder in VS Code.
2. Open a new terminal (`Terminal -> New Terminal` or `Ctrl+~`).
3. Navigate to the backend folder:
   ```bash
   cd backend
   ```
4. Activate the virtual environment (which has `pandas`, `flask`, `scikit-learn` installed):
   ```bash
   .\venv\Scripts\Activate.ps1
   ```
   *(Note: If you get an execution policy error, you can just run your global Python by skipping the activate step, provided you have the libraries installed globally).*
5. Run the Flask server:
   ```bash
   python app.py
   ```
   **Wait until you see:** `* Running on http://127.0.0.1:5000`. Do not close this terminal!

### Step 2: Start the Web Frontend
1. Open a **second, separate terminal** in VS Code by clicking the `+` icon in the terminal panel.
2. Navigate to the frontend folder:
   ```bash
   cd frontend
   ```
3. Start a simple web server to host the HTML files:
   ```bash
   python -m http.server 8000
   ```
   *(Alternatively: If you have the "Live Server" extension installed in VS Code, you can skip this step and just right-click `frontend/index.html` and click **"Open with Live Server"**).*
4. Finally, open your web browser (Chrome, Edge, etc.) and go to **http://localhost:8000**. 

You should now see the "Live Data Connected" status, and the graphs will start moving!
