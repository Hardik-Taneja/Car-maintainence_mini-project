from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import uuid

app = Flask(__name__)
CORS(app)

# ── In-memory storage ──────────────────────────────────────────────────────────
vehicles = {}

SERVICES = {
    "Basic Service":   2000,
    "Full Service":    5000,
    "Premium Service": 8000,
}

WASH_PRICES = {
    "interior": 500,
    "exterior": 300,
    "engine":   700,
}


# ── Serve frontend files ───────────────────────────────────────────────────────
# Flask will serve index.html, styles.css, and app.js directly from this folder.
# Open http://127.0.0.1:5000 in your browser to see the UI.

@app.route("/")
def home():
    return send_from_directory(".", "index.html")

@app.route("/styles.css")
def serve_css():
    return send_from_directory(".", "styles.css")

@app.route("/app.js")
def serve_js():
    return send_from_directory(".", "app.js")


# ── API routes ─────────────────────────────────────────────────────────────────

@app.route("/register", methods=["POST"])
def register():
    data           = request.get_json()
    name           = data.get("name")
    vehicle_number = data.get("vehicle_number")
    brand          = data.get("brand")

    if not all([name, vehicle_number, brand]):
        return jsonify({"error": "name, vehicle_number, and brand are required"}), 400

    vehicle_id = str(uuid.uuid4())[:8]

    vehicles[vehicle_id] = {
        "name":           name,
        "vehicle_number": vehicle_number,
        "brand":          brand,
        "services":       [],
        "parts":          [],
        "washes":         [],
    }

    return jsonify({"vehicle_id": vehicle_id}), 201


@app.route("/services", methods=["GET"])
def get_services():
    service_list = [{"name": k, "price": v} for k, v in SERVICES.items()]
    return jsonify({"services": service_list}), 200


@app.route("/add_service", methods=["POST"])
def add_service():
    data         = request.get_json()
    vehicle_id   = data.get("vehicle_id")
    service_name = data.get("service_name")

    if vehicle_id not in vehicles:
        return jsonify({"error": "Vehicle not found"}), 404

    if service_name not in SERVICES:
        return jsonify({"error": f"Invalid service. Choose from: {list(SERVICES.keys())}"}), 400

    vehicles[vehicle_id]["services"].append({
        "name":  service_name,
        "price": SERVICES[service_name],
    })

    return jsonify({"message": f"{service_name} added successfully"}), 200


@app.route("/add_part", methods=["POST"])
def add_part():
    data       = request.get_json()
    vehicle_id = data.get("vehicle_id")
    part_name  = data.get("part_name")
    price      = data.get("price")

    if vehicle_id not in vehicles:
        return jsonify({"error": "Vehicle not found"}), 404

    if not part_name or price is None:
        return jsonify({"error": "part_name and price are required"}), 400

    try:
        price = float(price)
    except (ValueError, TypeError):
        return jsonify({"error": "price must be a number"}), 400

    vehicles[vehicle_id]["parts"].append({
        "name":  part_name,
        "price": price,
    })

    return jsonify({"message": f"Part '{part_name}' added successfully"}), 200


@app.route("/add_wash", methods=["POST"])
def add_wash():
    data       = request.get_json()
    vehicle_id = data.get("vehicle_id")
    wash_type  = data.get("type", "").lower()

    if vehicle_id not in vehicles:
        return jsonify({"error": "Vehicle not found"}), 404

    if wash_type not in WASH_PRICES:
        return jsonify({"error": f"Invalid wash type. Choose from: {list(WASH_PRICES.keys())}"}), 400

    vehicles[vehicle_id]["washes"].append({
        "type":  wash_type,
        "price": WASH_PRICES[wash_type],
    })

    return jsonify({"message": f"{wash_type.capitalize()} wash added successfully"}), 200


@app.route("/bill/<vehicle_id>", methods=["GET"])
def get_bill(vehicle_id):
    if vehicle_id not in vehicles:
        return jsonify({"error": "Vehicle not found"}), 404

    vehicle  = vehicles[vehicle_id]
    services = vehicle["services"]
    parts    = vehicle["parts"]
    washes   = vehicle["washes"]

    total = (
        sum(item["price"] for item in services)
        + sum(item["price"] for item in parts)
        + sum(item["price"] for item in washes)
    )

    return jsonify({
        "vehicle_id":     vehicle_id,
        "customer_name":  vehicle["name"],
        "vehicle_number": vehicle["vehicle_number"],
        "brand":          vehicle["brand"],
        "services":       services,
        "parts":          parts,
        "washes":         washes,
        "total_price":    total,
    }), 200


if __name__ == "__main__":
    app.run(debug=True)
