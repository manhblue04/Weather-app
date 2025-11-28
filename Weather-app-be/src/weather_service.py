import sqlite3
import pandas as pd
import numpy as np
import joblib
import os
from weather_setup import train_ai_models

DB_PATH = 'sensor.db'
MODEL_DIR = 'models_final'
FEATURE_COLS = ['p', 'T', 'rh', 'lux']
LABEL_MAP = {0: 'Nhiều mây', 1: 'Nắng', 2: 'Mưa'}

DB_MAP = {
    'pressure': 'p',
    'temperature': 'T',
    'humidity': 'rh',
    'lux': 'lux'
}

class WeatherService:
    def __init__(self):
        # Tự động train nếu chưa có model
        if not os.path.exists(f'{MODEL_DIR}/scaler.joblib'):
            print(">> [System] Chưa thấy mô hình. Đang tự động chạy Setup...")
            train_ai_models()

        print(">> [System] Đang tải mô hình AI...")
        self.scaler = joblib.load(f'{MODEL_DIR}/scaler.joblib')
        self.clf_curr = joblib.load(f'{MODEL_DIR}/clf_curr.joblib')
        self.reg_fut = joblib.load(f'{MODEL_DIR}/reg_fut.joblib')
        self.clf_fut = joblib.load(f'{MODEL_DIR}/clf_fut.joblib')
        print(">> [System] Sẵn sàng dự báo.")

    def predict(self, p, T, rh, lux):
        # Chuẩn hóa đầu vào
        X_in = self.scaler.transform(np.array([[p, T, rh, lux]]))

        # 1. Dự báo Hiện tại
        curr_st = self.clf_curr.predict(X_in)[0]

        # 2. Dự báo Tương lai (Giá trị & Trạng thái)
        fut_vals = self.reg_fut.predict(X_in)[0] # [T1, rh1, T2, rh2...]
        fut_sts = self.clf_fut.predict(X_in)[0]  # [st1, st2...]

        # Format kết quả
        forecast_list = []
        for i in range(6):
            t_idx = i * 2
            forecast_list.append({
                "time": (i+1)*30,
                "temperature": round(fut_vals[t_idx], 1),
                "humidity": round(fut_vals[t_idx+1], 1),
                "status": LABEL_MAP.get(int(fut_sts[i]), "Không rõ")
            })

        return {
            "current_status": LABEL_MAP.get(int(curr_st), "Không rõ"),
            "forecast": forecast_list
        }