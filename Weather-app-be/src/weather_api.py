from flask import Flask, request, jsonify
from weather_service import WeatherService
import numpy as np


# 1. Khởi tạo ứng dụng Flask (Web Server)
app = Flask(__name__)

# 2. Tải mô hình AI (Chỉ tải 1 lần khi khởi động Server)
# WeatherService lấy từ file weather_run.py mà ta đã viết
print(">> [Backend] Đang khởi động AI Engine...")
ai_service = WeatherService()

# 3. Định nghĩa API Endpoint
# App/Frontend sẽ gọi vào đường dẫn: http://IP_CUA_BAN:5000/api/predict
@app.route('/api/predict', methods=['POST'])
def predict_weather():
    try:
        # Nhận dữ liệu JSON từ App gửi lên
        # Dạng: {"pressure": 1012, "temperature": 32.5, "humidity": 70, "lux": 54000}
        data = request.get_json()
        
        if not data:
            return jsonify({"error": "No data provided"}), 400

        # Lấy các tham số
        p = data.get('pressure')
        t = data.get('temperature')
        rh = data.get('humidity')
        lux = data.get('lux')

        # Kiểm tra dữ liệu
        if None in [p, t, rh, lux]:
            return jsonify({"error": "Missing fields. Required: pressure, temperature, humidity, lux"}), 400

        # GỌI AI DỰ ĐOÁN
        result = ai_service.predict(p, t, rh, lux)

        # Trả kết quả JSON về cho App
        return jsonify({
            "status": "success",
            "data": result
        })

    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

# 4. Chạy Server
if __name__ == '__main__':
    # host='0.0.0.0' để các máy khác trong mạng LAN có thể gọi vào
    print(">> [Backend] Server đang chạy tại http://0.0.0.0:5000")
    app.run(host='0.0.0.0', port=5000, debug=False)