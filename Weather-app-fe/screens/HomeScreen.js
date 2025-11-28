import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { useState, useEffect, useCallback } from "react";
import api from "../api/connect";

const HomeScreen = () => {
  const navigation = useNavigation();

  const [loading, setLoading] = useState(true);
  const [stations, setStations] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const fetchStation = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    setError(null);

    try {
      const response = await api.get("/current");
      // Có thể sort theo tên cho đẹp
      const sorted = [...response.data].sort((a, b) =>
        (a.station || "").localeCompare(b.station || "")
      );
      setStations(sorted);
    } catch (err) {
      console.error("Lỗi khi lấy dữ liệu:", err);
      setError("Không thể tải dữ liệu. Vui lòng thử lại.");
    } finally {
      if (isRefresh) setRefreshing(false);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // gọi lần đầu
    fetchStation();

    // auto refresh 3s
    const intervalId = setInterval(() => {
      fetchStation(true);
    }, 3000);

    return () => clearInterval(intervalId);
  }, [fetchStation]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchStation(true);
  };

  const renderStation = ({ item }) => (
    <TouchableOpacity
      style={styles.stationCard}
      onPress={() => navigation.navigate("StationDetail", { station: item })}
      activeOpacity={0.8}
    >
      <View style={styles.cardHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.stationName}>📍 {item.station}</Text>
          <Text style={styles.stationSubtitle}>
            ID trạm: {item.station_id ?? item.id}
          </Text>
        </View>
        <Text style={styles.statusBadge}>{item.predict.current_status}</Text>
      </View>

      <View style={styles.weatherGrid}>
        <View style={styles.weatherItemSmall}>
          <Text style={styles.weatherLabel}>Nhiệt độ</Text>
          <Text style={styles.weatherValueSmall}>{item.temperature}°C</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.weatherItemSmall}>
          <Text style={styles.weatherLabel}>Độ ẩm</Text>
          <Text style={styles.weatherValueSmall}>{item.humidity}%</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.weatherItemSmall}>
          <Text style={styles.weatherLabel}>Áp suất</Text>
          <Text style={styles.weatherValueSmall}>{item.pressure} hPa</Text>
        </View>
      </View>

      <View style={styles.cardFooter}>
        <Text style={styles.viewDetailsText}>Xem chi tiết →</Text>
        {item.created_at && (
          <Text style={styles.updatedText}>
            Cập nhật:{" "}
            {new Date(item.created_at).toLocaleTimeString("vi-VN", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );

  if (loading && !stations.length) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color="#1976d2" />
        <Text style={styles.loadingText}>Đang tải dữ liệu...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#e9f1fb" />

      <View style={styles.headerWrapper}>
        <View style={styles.header}>
          <Text style={styles.title}>🌦️ Weather Monitor</Text>
          <Text style={styles.subtitle}>Theo dõi các trạm thời tiết IoT</Text>
        </View>
      </View>

      {error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <FlatList
        data={stations}
        renderItem={renderStation}
        keyExtractor={(item) => (item.id ?? item.station_id).toString()}
        scrollEventThrottle={16}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          !loading && (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>
                Chưa có dữ liệu trạm nào hiển thị.
              </Text>
            </View>
          )
        }
      />

      <TouchableOpacity
        style={styles.profileButton}
        onPress={() => navigation.navigate("Profile")}
        activeOpacity={0.9}
      >
        <Text style={styles.profileButtonText}>👤 Hồ sơ & Cài đặt</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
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

  headerWrapper: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 6,
  },
  header: {
    backgroundColor: "#ffffff",
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 14,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
    elevation: 4,
    borderWidth: 0.5,
    borderColor: "rgba(148, 163, 184, 0.35)",
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    color: "#0f172a",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: "#6b7280",
  },

  listContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 110,
  },

  stationCard: {
    marginBottom: 16,
    backgroundColor: "#ffffff",
    borderRadius: 18,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 0.5,
    borderColor: "rgba(148, 163, 184, 0.25)",
  },
  cardHeader: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  stationName: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  stationSubtitle: {
    fontSize: 12,
    color: "#9ca3af",
    marginTop: 2,
  },
  statusBadge: {
    fontSize: 12,
    fontWeight: "600",
    color: "#1d4ed8",
    backgroundColor: "#e3f2fd",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },

  weatherGrid: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: "center",
  },
  weatherItemSmall: {
    flex: 1,
    alignItems: "center",
  },
  weatherLabel: {
    fontSize: 12,
    color: "#9ca3af",
    marginBottom: 3,
  },
  weatherValueSmall: {
    fontSize: 16,
    fontWeight: "700",
    color: "#f97316",
  },
  divider: {
    width: 1,
    height: 32,
    backgroundColor: "#e5e7eb",
  },

  cardFooter: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 0.5,
    borderTopColor: "#e5e7eb",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  viewDetailsText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#2563eb",
  },
  updatedText: {
    fontSize: 11,
    color: "#9ca3af",
  },

  profileButton: {
    position: "absolute",
    bottom: 24,
    right: 20,
    left: 20,
    paddingVertical: 14,
    backgroundColor: "#22c55e",
    borderRadius: 14,
    alignItems: "center",
    shadowColor: "#22c55e",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  profileButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.4,
  },

  errorBox: {
    marginTop: 8,
    marginHorizontal: 20,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: "#fee2e2",
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  errorText: {
    fontSize: 13,
    color: "#b91c1c",
  },

  emptyBox: {
    paddingVertical: 40,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
    color: "#6b7280",
  },
});

export default HomeScreen;
