import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LineChart } from "react-native-chart-kit";
import api from "../api/connect";
import { useRoute } from "@react-navigation/native";

const screenWidth = Dimensions.get("window").width - 24;

const formatDDMMYYYY = (d) => {
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
};

const formatTimeHHMM = (timestamp) => {
  const dt = new Date(timestamp);
  if (Number.isNaN(dt.getTime())) return "--:--";
  const hh = dt.getHours().toString().padStart(2, "0");
  const mm = dt.getMinutes().toString().padStart(2, "0");
  return `${hh}:${mm}`;
};

const formatForecastTime = (baseTime, offsetMinutes) => {
  const base = new Date(baseTime);
  if (Number.isNaN(base.getTime())) return `${offsetMinutes} phút`;
  const t = new Date(base.getTime() + offsetMinutes * 60000);
  const hh = t.getHours().toString().padStart(2, "0");
  const mm = t.getMinutes().toString().padStart(2, "0");
  return `${hh}:${mm}`;
};

const getWeatherIconByTempHum = (temp, hum) => {
  if (hum > 85) return "🌧";
  if (hum > 70) return "🌦";
  if (temp > 32) return "🔥";
  if (temp > 28) return "☀️";
  if (temp > 22) return "🌤";
  return "☁️";
};

const getWeatherIconByStatus = (status = "") => {
  const s = status.toLowerCase();
  if (s.includes("mưa")) return "🌧";
  if (s.includes("mây")) return "☁️";
  if (s.includes("nắng")) return "☀️";
  return "🌤";
};

const StationDetail = () => {
  const route = useRoute();
  const { station } = route.params;

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  const [weekAvg, setWeekAvg] = useState(null);
  const [loadingWeek, setLoadingWeek] = useState(true);

  const today = new Date();
  const dayString = today.toLocaleDateString("vi-VN").split("/").join("-"); // DD-MM-YYYY

  const fetchDetail = useCallback(async () => {
    try {
      const response = await api.get(
        `/station/${station.station_id}?day=${dayString}&interval=10`
      );
      setData(response.data);
    } catch (err) {
      console.log("Lỗi detail:", err);
    } finally {
      setLoading(false);
    }
  }, [station.station_id, dayString]);

  const fetchWeekAvg = useCallback(async () => {
    try {
      const endStr = formatDDMMYYYY(new Date());
      const startDate = new Date(
        new Date().getTime() - 6 * 24 * 60 * 60 * 1000
      );
      const startStr = formatDDMMYYYY(startDate);

      const res = await api.get(
        `/average_range/${station.station_id}?start=${startStr}&end=${endStr}`
      );
      setWeekAvg(res.data);
    } catch (err) {
      console.log("Lỗi average_range:", err);
    } finally {
      setLoadingWeek(false);
    }
  }, [station.station_id]);

  useEffect(() => {
    fetchDetail();
    fetchWeekAvg();

    const intervalId = setInterval(() => {
      fetchDetail();
      fetchWeekAvg();
    }, 3000);

    return () => clearInterval(intervalId);
  }, [fetchDetail, fetchWeekAvg]);

  if (loading || !data) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color="#1976d2" />
        <Text style={styles.loadingText}>Đang tải dữ liệu...</Text>
      </SafeAreaView>
    );
  }

  const history = data.history || [];
  const labels = history.map((item) => formatTimeHHMM(item.created_at));
  const temps = history.map((item) => item.temperature);
  const hums = history.map((item) => item.humidity);
  const pressures = history.map((item) => item.pressure);

  // Nhiệt độ hiện tại (ưu tiên từ current)
  const currentTemp =
    (data.current && data.current.temperature) || station.temperature || 0;

  // Max / Min trong ngày (C / T giống iOS)
  const maxTemp =
    temps.length > 0 ? Math.max(...temps) : currentTemp;
  const minTemp =
    temps.length > 0 ? Math.min(...temps) : currentTemp;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        {/* Hero giống iOS Weather */}
        <View style={styles.heroCard}>
          <Text style={styles.heroLocationLabel}>TRẠM</Text>
          <Text style={styles.heroCity}>{station.station}</Text>

          <Text style={styles.heroTemp}>{Math.round(currentTemp)}°</Text>

          <Text style={styles.heroStatus}>
            {data.current.predict.current_status}
          </Text>

          <Text style={styles.heroMinMax}>
            C:{Math.round(maxTemp)}°  T:{Math.round(minTemp)}°
          </Text>
        </View>

        {/* Box thông số tổng quan (temp / hum / pressure) */}
        <View style={styles.currentBox}>
          <View style={styles.row}>
            <View style={styles.item}>
              <Text style={styles.label}>Nhiệt độ</Text>
              <Text style={styles.value}>{currentTemp.toFixed(1)}°C</Text>
            </View>
            <View style={styles.item}>
              <Text style={styles.label}>Độ ẩm</Text>
              <Text style={styles.value}>{station.humidity}%</Text>
            </View>
            <View style={styles.item}>
              <Text style={styles.label}>Áp suất</Text>
              <Text style={styles.value}>{station.pressure} hPa</Text>
            </View>
          </View>
        </View>

        {/* Hourly Temperature Slide */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionTitle}>🌡️ Dự báo theo giờ</Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingVertical: 12 }}
          >
            {history.map((item, index) => (
              <View key={index} style={styles.hourCard}>
                <Text style={styles.hourText}>
                  {formatTimeHHMM(item.created_at)}
                </Text>

                <Text style={styles.tempText}>{item.temperature}°</Text>

                <Text style={styles.iconText}>
                  {getWeatherIconByTempHum(item.temperature, item.humidity)}
                </Text>
              </View>
            ))}
          </ScrollView>
        </View>

        {/* Forecast 3 giờ tiếp theo */}
        {data.current.predict.forecast && (
          <View style={styles.forecastContainer}>
            <Text style={styles.chartTitle}>🕒 Dự báo 3 giờ tiếp theo</Text>

            {data.current.predict.forecast.map((f, index) => {
              const label = formatForecastTime(
                data.current.created_at,
                f.time
              );
              const icon = getWeatherIconByStatus(f.status || "");

              const tempsInForecast = data.current.predict.forecast.map(
                (x) => x.temperature
              );
              const minT = Math.min(...tempsInForecast);
              const maxT = Math.max(...tempsInForecast);
              const percent =
                maxT === minT
                  ? 50
                  : ((f.temperature - minT) / (maxT - minT)) * 100;

              return (
                <View key={index} style={styles.forecastRow}>
                  <Text style={styles.forecastTime}>{label}</Text>

                  <View style={styles.forecastCenter}>
                    <Text style={styles.forecastIcon}>{icon}</Text>
                    <Text style={styles.forecastStatus}>{f.status}</Text>
                  </View>

                  <View style={styles.forecastRight}>
                    <View style={styles.forecastBarTrack}>
                      <View
                        style={[
                          styles.forecastBarFill,
                          { width: `${percent}%` },
                        ]}
                      />
                    </View>
                    <Text style={styles.forecastTemp}>
                      {f.temperature.toFixed(1)}°
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Chart - Weekly Average Temperature */}
        {!loadingWeek &&
          weekAvg &&
          weekAvg.data &&
          weekAvg.data.length > 0 && (
            <View style={styles.weekCard}>
              <Text style={styles.chartTitle}>
                📅 Nhiệt độ trung bình 7 ngày gần nhất
              </Text>

              <LineChart
                data={{
                  labels: weekAvg.data.map((d) => d.date.slice(0, 5)),
                  datasets: [
                    {
                      data: weekAvg.data.map((d) => d.avg_temperature),
                    },
                  ],
                }}
                width={screenWidth}
                height={220}
                chartConfig={chartConfig}
                style={styles.chart}
              />

              <View style={styles.weekInfoRow}>
                <Text style={styles.weekInfoText}>
                  Trạm:{" "}
                  <Text style={{ fontWeight: "700" }}>{weekAvg.station}</Text>
                </Text>
                <Text style={styles.weekInfoText}>
                  {weekAvg.start} → {weekAvg.end}
                </Text>
              </View>
            </View>
          )}
      </ScrollView>
    </SafeAreaView>
  );
};

const chartConfig = {
  backgroundGradientFrom: "#ffffff",
  backgroundGradientTo: "#ffffff",
  color: (opacity = 1) => `rgba(33, 150, 243, ${opacity})`,
  strokeWidth: 2,
  decimalPlaces: 1,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#e9f1fb",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#e9f1fb",
  },
  loadingText: {
    marginTop: 8,
    fontSize: 15,
    color: "#555",
  },

  /* HERO – giống iOS Weather */
  heroCard: {
    alignItems: "center",
    paddingVertical: 24,
    borderRadius: 24,
    marginBottom: 16,
    backgroundColor: "#3b82f6",
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 12,
    elevation: 5,
  },
  heroLocationLabel: {
    fontSize: 12,
    letterSpacing: 1,
    color: "#e5f0ff",
    marginBottom: 2,
  },
  heroCity: {
    fontSize: 24,
    fontWeight: "600",
    color: "#ffffff",
    marginBottom: 6,
  },
  heroTemp: {
    fontSize: 70,
    fontWeight: "200",
    color: "#ffffff",
    lineHeight: 78,
  },
  heroStatus: {
    marginTop: 4,
    fontSize: 18,
    color: "#e0edff",
  },
  heroMinMax: {
    marginTop: 4,
    fontSize: 14,
    color: "#c7dbff",
  },

  currentBox: {
    backgroundColor: "#ffffff",
    padding: 14,
    borderRadius: 18,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
    elevation: 3,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  item: {
    alignItems: "center",
    flex: 1,
  },
  label: {
    fontSize: 12,
    color: "#9ca3af",
  },
  value: {
    fontSize: 18,
    fontWeight: "700",
    color: "#f97316",
    marginTop: 4,
  },

  sectionBlock: {
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 8,
    color: "#111827",
  },

  hourCard: {
    width: 72,
    backgroundColor: "#ffffff",
    paddingVertical: 14,
    marginRight: 12,
    borderRadius: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
    elevation: 4,
  },
  hourText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#4b5563",
    marginBottom: 6,
  },
  tempText: {
    fontSize: 20,
    fontWeight: "700",
    color: "#f97316",
  },
  iconText: {
    fontSize: 22,
    marginTop: 6,
  },

  chartTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginTop: 20,
    marginBottom: 8,
    color: "#111827",
  },
  chart: {
    borderRadius: 16,
    marginBottom: 16,
  },

  forecastContainer: {
    backgroundColor: "#ffffff",
    borderRadius: 18,
    padding: 12,
    marginTop: 10,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 5,
    elevation: 3,
  },
  forecastRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
  },
  forecastTime: {
    width: 64,
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
  },
  forecastCenter: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  forecastIcon: {
    fontSize: 20,
    marginRight: 4,
  },
  forecastStatus: {
    fontSize: 14,
    color: "#4b5563",
  },
  forecastRight: {
    flexDirection: "row",
    alignItems: "center",
    width: 150,
  },
  forecastBarTrack: {
    flex: 1,
    height: 6,
    backgroundColor: "#e5edff",
    borderRadius: 4,
    marginRight: 6,
  },
  forecastBarFill: {
    height: 6,
    backgroundColor: "#facc15",
    borderRadius: 4,
  },
  forecastTemp: {
    width: 44,
    textAlign: "right",
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
  },

  weekCard: {
    backgroundColor: "#ffffff",
    borderRadius: 18,
    padding: 12,
    marginTop: 10,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 5,
    elevation: 3,
  },
  weekInfoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
    paddingHorizontal: 4,
  },
  weekInfoText: {
    fontSize: 13,
    color: "#4b5563",
  },
});

export default StationDetail;
