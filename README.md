# AutoCare — Car Service Center (Mini Project)

A small **Car Service Center** app: a **Flask** backend with an **HTML / CSS / JavaScript** frontend. You register a vehicle, add services, spare parts, and wash options, then view an itemized bill—all from the browser.

## What’s in this project

- **Backend (`app.py`)** — Single-file Flask app with **in-memory** storage (no database). CORS is enabled.
- **REST-style API** — Register vehicle, list services, add service/part/wash, fetch bill by `vehicle_id`.
- **Frontend** — Single-page flow with registration, service selection, parts form, wash options, and a formatted bill (summary cards + table).
- **UI polish** — Modern layout, loading overlay, toasts, inline validation, and session state saved in `localStorage`.
- **One server** — Flask serves both the UI (`/`, `/styles.css`, `/app.js`) and the API on **port 5000**.

## Tech stack

- Python 3, Flask, flask-cors  
- HTML, CSS, vanilla JavaScript (`fetch`)

## Prerequisites

- **Python 3** installed  
- **pip** available

## How to run

1. **Open a terminal** in this project folder (the one that contains `app.py`).

2. **Install dependencies** (once):

   ```bash
   pip install flask flask-cors
   ```

3. **Start the server**:

   ```bash
   python app.py
   ```

4. **Open the app** in your browser:

   ```
   http://127.0.0.1:5000
   ```

   Use the UI to register a vehicle and walk through the steps. The bill is loaded from the API when you open the bill step.

5. **Stop the server** — Press `Ctrl+C` in the terminal.

## Project layout

| File         | Role                                      |
|-------------|---------------------------------------------|
| `app.py`    | Flask API + serves `index.html`, CSS, JS   |
| `index.html`| Main page                                     |
| `styles.css`| UI styles                                     |
| `app.js`    | Frontend logic + `fetch` to same origin    |

## API overview (short)

| Method | Path | Purpose |
|--------|------|---------|
| `POST` | `/register` | Body: `name`, `vehicle_number`, `brand` → returns `vehicle_id` |
| `GET`  | `/services` | List available services and prices |
| `POST` | `/add_service` | Body: `vehicle_id`, `service_name` |
| `POST` | `/add_part` | Body: `vehicle_id`, `part_name`, `price` |
| `POST` | `/add_wash` | Body: `vehicle_id`, `type` (`interior` / `exterior` / `engine`) |
| `GET`  | `/bill/<vehicle_id>` | Full bill JSON + `total_price` |

## Notes

- Data is **only in memory**. Restarting `python app.py` clears all vehicles and job cards.
- The frontend uses **relative URLs** (`API_URL = ""`) so it works when you open the site from Flask on `http://127.0.0.1:5000`.
