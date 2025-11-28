import pandas as pd
import numpy as np
import os
import shutil
import joblib
from sklearn.ensemble import RandomForestRegressor, RandomForestClassifier
from sklearn.multioutput import MultiOutputRegressor, MultiOutputClassifier
from sklearn.preprocessing import StandardScaler

# --- CẤU HÌNH ---
DATA_FILE = 'vietnam_climate_lux.csv'
MODEL_DIR = 'models_final'
DAYS = 365 * 2 # Train trên dữ liệu 2 năm

def generate_vietnam_data():
    """Bước 1: Tạo dữ liệu giả lập khí hậu Việt Nam chuẩn Lux"""
    print(f">> [Setup] Đang tạo dữ liệu khí hậu Việt Nam ({DAYS} ngày)...")
    date_rng = pd.date_range(start='2023-01-01', periods=DAYS*48, freq='30min')
    df = pd.DataFrame(date_rng, columns=['date'])
    n = len(df)

    # Chu kỳ Ngày/Đêm & Mùa
    day_cycle = np.sin(2 * np.pi * df.index / 48)
    year_cycle = np.sin(2 * np.pi * df.index / (48 * 365))

    # 1. Nhiệt độ (T): Hè nóng, Đông lạnh
    base_temp = 25 + (year_cycle * 5)
    df['T'] = base_temp + (day_cycle * 4) + np.random.normal(0, 1, n)

    # 2. Độ ẩm (rh): Nghịch biến với nhiệt độ
    base_hum = 80
    df['rh'] = base_hum - (day_cycle * 15) + np.random.normal(0, 3, n)
    df['rh'] = df['rh'].clip(40, 100)

    # 3. Áp suất (p)
    df['p'] = 1010 + np.random.normal(0, 2, n)

    # 4. Ánh sáng (Lux): Quan trọng nhất
    is_daytime = day_cycle > 0
    max_lux = 100000 + (year_cycle * 20000) # Hè nắng to hơn
    lux_potential = day_cycle * max_lux
    
    # Yếu tố mây (Cloud)
    cloud_factor = np.random.choice([1.0, 0.3, 0.05], size=n, p=[0.7, 0.2, 0.1])
    df['lux'] = np.where(is_daytime, lux_potential * cloud_factor, 0)
    df['lux'] += np.random.normal(0, 100, n)
    df['lux'] = df['lux'].clip(0, 130000)

    # 5. Mưa & Trạng thái
    # Logic: Ẩm cao + Tối = Mưa. Sáng = Nắng. Còn lại = Mây
    conditions = [
        (df['rh'] > 92) & (cloud_factor < 0.5),      # Mưa (2)
        (df['lux'] > 20000)                          # Nắng (1)
    ]
    choices = [2, 1]
    df['tinh_trang'] = np.select(conditions, choices, default=0) # Mây (0)

    df.to_csv(DATA_FILE, index=False)
    print(">> [Setup] Đã tạo dữ liệu xong.")
    return df

def train_ai_models():
    """Bước 2: Huấn luyện mô hình"""
    # Xóa model cũ nếu có
    if os.path.exists(MODEL_DIR): shutil.rmtree(MODEL_DIR)
    os.makedirs(MODEL_DIR)

    df = pd.read_csv(DATA_FILE)
    print(">> [Setup] Bắt đầu huấn luyện AI...")

    # Tạo Target Tương lai (Target Shifting)
    future_steps = 6 # 3 giờ (6 x 30p)
    cols_future_val = []
    cols_future_state = []

    for i in range(1, future_steps + 1):
        step = i # Vì dữ liệu cách nhau 30p, step=1 là 30p sau
        col_T = f'T_{i}'; col_rh = f'rh_{i}'; col_st = f'st_{i}'
        
        df[col_T] = df['T'].shift(-step)
        df[col_rh] = df['rh'].shift(-step)
        df[col_st] = df['tinh_trang'].shift(-step)
        
        cols_future_val.extend([col_T, col_rh])
        cols_future_state.append(col_st)

    df.dropna(inplace=True)

    # Input & Output
    X = df[['p', 'T', 'rh', 'lux']]
    y_curr = df['tinh_trang']
    y_fut_val = df[cols_future_val]
    y_fut_st = df[cols_future_state]

    # Scaling
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    # Train Models
    print("   1. Training Current State Classifier...")
    clf_curr = RandomForestClassifier(n_estimators=50, n_jobs=-1).fit(X_scaled, y_curr)

    print("   2. Training Future Values Regressor...")
    reg_fut = MultiOutputRegressor(RandomForestRegressor(n_estimators=50, n_jobs=-1)).fit(X_scaled, y_fut_val)

    print("   3. Training Future State Classifier...")
    clf_fut = MultiOutputClassifier(RandomForestClassifier(n_estimators=50, n_jobs=-1)).fit(X_scaled, y_fut_st)

    # Save
    joblib.dump(scaler, f'{MODEL_DIR}/scaler.joblib')
    joblib.dump(clf_curr, f'{MODEL_DIR}/clf_curr.joblib')
    joblib.dump(reg_fut, f'{MODEL_DIR}/reg_fut.joblib')
    joblib.dump(clf_fut, f'{MODEL_DIR}/clf_fut.joblib')
    print(f">> [Setup] HOÀN TẤT. Mô hình lưu tại '{MODEL_DIR}'")

if __name__ == "__main__":
    generate_vietnam_data()
    train_ai_models()