import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

# Tên file dữ liệu train (được tạo từ weather_setup.py)
DATA_FILE = 'vietnam_climate_lux.csv'

def check_data_quality():
    print(f"--- ĐANG KIỂM TRA FILE: {DATA_FILE} ---")
    
    try:
        df = pd.read_csv(DATA_FILE)
        # Chuyển cột date về dạng datetime để vẽ biểu đồ
        df['date'] = pd.to_datetime(df['date']) 
    except FileNotFoundError:
        print("LỖI: Không tìm thấy file. Hãy chạy 'weather_setup.py' trước!")
        return

    # 1. KIỂM TRA THỐNG KÊ CƠ BẢN
    print("\n1. THỐNG KÊ CƠ BẢN (Min/Max/Mean):")
    stats = df[['T', 'rh', 'p', 'lux']].describe().round(1)
    print(stats.loc[['min', 'max', 'mean']])

    # Đánh giá nhanh
    print("\n>> ĐÁNH GIÁ LOGIC:")
    
    # Nhiệt độ Việt Nam thường từ 10 - 45 độ
    t_ok = (10 <= df['T'].min()) and (df['T'].max() <= 45)
    print(f"- Nhiệt độ hợp lý (10-45°C)? \t{'[OK]' if t_ok else '[CẢNH BÁO]'}")

    # Độ ẩm từ 20% - 100%
    rh_ok = (20 <= df['rh'].min()) and (df['rh'].max() <= 100)
    print(f"- Độ ẩm hợp lý (20-100%)? \t{'[OK]' if rh_ok else '[CẢNH BÁO]'}")

    # Lux ban ngày phải cao, ban đêm = 0
    lux_max = df['lux'].max()
    print(f"- Ánh sáng Max ({lux_max:.0f} Lux)? \t{'[OK]' if lux_max > 50000 else '[QUÁ THẤP]'}")

    # 2. VẼ BIỂU ĐỒ TƯƠNG QUAN (3 Ngày đầu tiên)
    print("\n2. ĐANG VẼ BIỂU ĐỒ KIỂM TRA (Popup)...")
    
    # Lấy dữ liệu 3 ngày đầu (48 mẫu/ngày * 3 = 144 mẫu)
    sample = df.iloc[:144] 
    
    plt.figure(figsize=(15, 10))
    
    # Biểu đồ 1: Nhiệt độ & Độ ẩm (Quy luật: Ngược chiều nhau)
    plt.subplot(3, 1, 1)
    plt.plot(sample['date'], sample['T'], label='Nhiệt độ (°C)', color='red', marker='.')
    plt.plot(sample['date'], sample['rh'], label='Độ ẩm (%)', color='blue', alpha=0.5)
    plt.title('Logic 1: Nhiệt độ tăng thì Độ ẩm thường giảm')
    plt.legend()
    plt.grid(True)

    # Biểu đồ 2: Ánh sáng (Quy luật: Hình Sin, Đêm về 0)
    plt.subplot(3, 1, 2)
    plt.plot(sample['date'], sample['lux'], label='Lux (Ánh sáng)', color='orange', linewidth=2)
    plt.fill_between(sample['date'], sample['lux'], color='orange', alpha=0.2)
    plt.title('Logic 2: Ngày có Nắng (Lux cao), Đêm tối (Lux=0)')
    plt.legend()
    plt.grid(True)

    # Biểu đồ 3: Phân bố trạng thái
    plt.subplot(3, 1, 3)
    sns.countplot(x='tinh_trang', data=df)
    plt.title('Logic 3: Tỷ lệ Mây (0), Nắng (1), Mưa (2)')
    plt.xticks([0, 1, 2], ['Mây', 'Nắng', 'Mưa'])
    
    plt.tight_layout()
    plt.show()
    print(">> Kiểm tra hoàn tất. Hãy nhìn biểu đồ!")

if __name__ == "__main__":
    check_data_quality()