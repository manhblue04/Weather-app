import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal } from 'react-native';

const AlertModal = ({ visible, onClose, station }) => {
  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <Text style={styles.alertText}>🌧️ Cảnh báo: {station.name} có thể mưa trong 10 phút tới.</Text>
          <Text>Nhiệt độ: {station.temp} – Độ ẩm: {station.humidity} – Áp suất: {station.pressure}.</Text>
          <TouchableOpacity style={styles.button} onPress={onClose}>
            <Text style={styles.buttonText}>Xem chi tiết</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
  modal: { backgroundColor: '#fff', padding: 20, borderRadius: 10, width: '80%' },
  alertText: { fontSize: 18, marginBottom: 10 },
  button: { backgroundColor: '#007bff', padding: 10, borderRadius: 5, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#fff' },
});

export default AlertModal;