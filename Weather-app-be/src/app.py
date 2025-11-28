from flask import Flask, request, jsonify
import sqlite3
from datetime import datetime, timedelta
import random
from flask_cors import CORS
from weather_service import WeatherService
app = Flask(__name__)
CORS(app=app)
service = WeatherService()
DB_FILE = "sensor.db"
station_map = {
    1: "Hà Đông",
    2: "Nam Từ Liêm"
}
def init_db():
    conn = sqlite3.connect(DB_FILE)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS SensorData (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            station INTEGER,
            pressure REAL,
            altitude REAL,
            lux INTEGER,
            temperature REAL,
            humidity REAL,
            created_at TEXT
        )
    """)
    conn.commit()
    conn.close()

init_db()
@app.get("/api/current")
def get_current():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()
    cur.execute("""
        SELECT *
        FROM SensorData
        WHERE (station, created_at) IN (
            SELECT station, MAX(created_at)
            FROM SensorData
            GROUP BY station
        );
    """)
    rows = cur.fetchall()
    data = []
    for row in rows:
        r = dict(row)
        r["station_id"] = r["station"]
        r["station"] = station_map.get(r["station"],'Không rõ')
        p,t,h,l = r["pressure"],r["temperature"],r["humidity"],r["lux"]
        del r["altitude"]
        predict = service.predict(p,t,h,l)
        r["predict"] = predict;
        data.append(r)
    return data
from datetime import datetime, timedelta

@app.get("/api/station/<int:id>")
def get_station_day(id):
    # --- Ngày ---
    day_param = request.args.get("day")  # DD-MM-YYYY
    if not day_param:
        return {"error": "Thiếu tham số 'day' (DD-MM-YYYY)"}, 400
    try:
        day_start = datetime.strptime(day_param, "%d-%m-%Y")
    except ValueError:
        return {"error": "Định dạng ngày phải là DD-MM-YYYY"}, 400
    day_end = day_start + timedelta(days=1)

    # --- Interval (số phút) ---
    try:
        interval_minutes = int(request.args.get("interval", 5))  # default 5 phút
        if interval_minutes <= 0:
            raise ValueError()
    except ValueError:
        return {"error": "Interval phải là số nguyên dương (số phút)"}, 400

    interval = timedelta(minutes=interval_minutes)

    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()

    # --- current ---
    cur.execute("""
        SELECT *
        FROM SensorData
        WHERE station = ?
          AND created_at >= ? AND created_at < ?
        ORDER BY created_at DESC
        LIMIT 1;
    """, (id, day_start.isoformat(), day_end.isoformat()))
    latest = cur.fetchone()

    current = None
    if latest:
        current = dict(latest)
        del current["altitude"]

        p, t, h, l = current["pressure"], current["temperature"], current["humidity"], current["lux"]
        current["predict"] = service.predict(p, t, h, l)

    # --- history theo interval ---
    history = []
    t1 = day_start
    while t1 < day_end:
        t2 = t1 + interval
        cur.execute("""
            SELECT *
            FROM SensorData
            WHERE station = ?
              AND created_at > ? AND created_at <= ?
            ORDER BY created_at DESC
            LIMIT 1;
        """, (id, t1.isoformat(), t2.isoformat()))
        row = cur.fetchone()
        if row:
            r = dict(row)
            del r["altitude"]
            del r["lux"]
            history.append(r)
        t1 = t2

    return {
        "date": day_param,
        "interval": interval_minutes,  # trả về số phút
        "current": current,
        "history": history,
        "count": len(history)
    }

@app.post("/api/create")
def create_sensor_data():
    data = request.get_json()
    conn = sqlite3.connect(DB_FILE)
    conn.execute("""
        INSERT INTO SensorData (station,pressure, altitude, lux, temperature, humidity, created_at)
        VALUES (?,?, ?, ?, ?, ?, ?)
    """, (
        data.get("station"),
        data.get("pressure"),
        data.get("altitude"),
        data.get("lux"),
        data.get("temperature"),
        data.get("humidity"),
        datetime.now().isoformat()
    ))
    conn.commit()
    conn.close()
    return jsonify({"status": "ok"})
@app.get("/api/average_range/<int:id>")
def get_average_range(id):
    """
    API lấy trung bình temperature, humidity theo từng ngày trong khoảng start-end
    ?start=DD-MM-YYYY
    ?end=DD-MM-YYYY
    """
    start_param = request.args.get("start")
    end_param = request.args.get("end")

    if not start_param or not end_param:
        return {"error": "Thiếu tham số 'start' hoặc 'end' (DD-MM-YYYY)"}, 400

    try:
        start_date = datetime.strptime(start_param, "%d-%m-%Y")
        end_date = datetime.strptime(end_param, "%d-%m-%Y") + timedelta(days=1)  # bao gồm cả ngày end
    except ValueError:
        return {"error": "Định dạng ngày phải là DD-MM-YYYY"}, 400

    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()

    results = []
    current_day = start_date
    while current_day < end_date:
        next_day = current_day + timedelta(days=1)
        cur.execute("""
            SELECT AVG(temperature) AS avg_temp, AVG(humidity) AS avg_hum
            FROM SensorData
            WHERE station = ?
              AND created_at >= ? AND created_at < ?
        """, (id, current_day.isoformat(), next_day.isoformat()))
        row = cur.fetchone()
        avg_temp = row["avg_temp"] if row["avg_temp"] is not None else 0
        avg_hum = row["avg_hum"] if row["avg_hum"] is not None else 0
        results.append({
            "date": current_day.strftime("%d-%m-%Y"),
            "avg_temperature": round(avg_temp, 2),
            "avg_humidity": round(avg_hum, 2)
        })
        current_day = next_day

    conn.close()

    return {
        "station": station_map.get(id, "Không rõ"),
        "start": start_param,
        "end": end_param,
        "data": results
    }


@app.get("/api/list")
def list_sensor_data():
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.execute("SELECT * FROM SensorData ORDER BY created_at DESC LIMIT 100")
    rows = [dict(zip([column[0] for column in cursor.description], row)) for row in cursor.fetchall()]
    conn.close()
    return jsonify(rows)

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=4567)