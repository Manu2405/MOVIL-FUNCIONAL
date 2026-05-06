import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import api from '../api/client';

const SucursalModal = ({ visible, onClose, editingSucursal, onRefresh }) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    nombre: '',
    direccion: '',
    telefono: '',
    horario: '',
    latitud: '',
    longitud: '',
  });

  useEffect(() => {
    if (editingSucursal) {
      setFormData({
        nombre: editingSucursal.nombre || '',
        direccion: editingSucursal.direccion || '',
        telefono: editingSucursal.telefono || '',
        horario: editingSucursal.horario || '',
        latitud: editingSucursal.latitud?.toString() || '',
        longitud: editingSucursal.longitud?.toString() || '',
      });
    } else {
      resetForm();
    }
  }, [editingSucursal]);

  const resetForm = () => {
    setFormData({
      nombre: '',
      direccion: '',
      telefono: '',
      horario: '',
      latitud: '',
      longitud: '',
    });
  };

  const validateBolivianPhone = (phone) => {
    if (!phone) return true;
    const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
    const celularPattern = /^[67]\d{7}$/;
    const fijoPattern = /^[24]\d{3}$/;
    return celularPattern.test(cleanPhone) || fijoPattern.test(cleanPhone);
  };

  const handleSubmit = async () => {
    if (!formData.nombre.trim()) {
      Alert.alert('Error', 'El nombre es requerido');
      return;
    }
    if (!formData.direccion.trim()) {
      Alert.alert('Error', 'La dirección es requerida');
      return;
    }
    if (formData.telefono && !validateBolivianPhone(formData.telefono)) {
      Alert.alert('Error', 'Número de teléfono inválido para Bolivia');
      return;
    }

    setLoading(true);
    const dataToSend = new FormData();
    dataToSend.append('nombre', formData.nombre);
    dataToSend.append('direccion', formData.direccion);
    dataToSend.append('telefono', formData.telefono);
    dataToSend.append('horario', formData.horario);
    dataToSend.append('latitud', parseFloat(formData.latitud) || -17.3895);
    dataToSend.append('longitud', parseFloat(formData.longitud) || -66.1568);

    try {
      if (editingSucursal) {
        await api.put(`/Sucursales/${editingSucursal.idSucursal}`, dataToSend, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        Alert.alert('Éxito', 'Sucursal actualizada correctamente');
      } else {
        await api.post('/Sucursales', dataToSend, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        Alert.alert('Éxito', 'Sucursal creada correctamente');
      }
      onRefresh();
      onClose();
      resetForm();
    } catch (error) {
      Alert.alert('Error', error.response?.data?.message || 'Error al guardar la sucursal');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {editingSucursal ? '✏️ Editar Sucursal' : '📍 Nueva Sucursal'}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Icon name="close" size={24} color="#333" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.inputContainer}>
              <Icon name="store" size={20} color="#999" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Nombre de la sucursal *"
                value={formData.nombre}
                onChangeText={(text) => setFormData({ ...formData, nombre: text })}
              />
            </View>

            <View style={styles.inputContainer}>
              <Icon name="location-on" size={20} color="#999" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Dirección *"
                value={formData.direccion}
                onChangeText={(text) => setFormData({ ...formData, direccion: text })}
              />
            </View>

            <View style={styles.inputContainer}>
              <Icon name="phone" size={20} color="#999" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Teléfono"
                value={formData.telefono}
                onChangeText={(text) => setFormData({ ...formData, telefono: text })}
                keyboardType="phone-pad"
              />
            </View>

            <View style={styles.inputContainer}>
              <Icon name="schedule" size={20} color="#999" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Horario (Ej: Lun-Sab 9am-7pm)"
                value={formData.horario}
                onChangeText={(text) => setFormData({ ...formData, horario: text })}
              />
            </View>

            <View style={styles.row}>
              <View style={[styles.inputContainer, styles.halfInput]}>
                <Icon name="map" size={20} color="#999" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Latitud"
                  value={formData.latitud}
                  onChangeText={(text) => setFormData({ ...formData, latitud: text })}
                  keyboardType="numeric"
                />
              </View>
              <View style={[styles.inputContainer, styles.halfInput]}>
                <Icon name="map" size={20} color="#999" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Longitud"
                  value={formData.longitud}
                  onChangeText={(text) => setFormData({ ...formData, longitud: text })}
                  keyboardType="numeric"
                />
              </View>
            </View>

            <View style={styles.infoBox}>
              <Icon name="info" size={16} color="#e91e63" />
              <Text style={styles.infoText}>
                Las coordenadas son opcionales. Si no las ingresas, se usará la ubicación por defecto de Cochabamba.
              </Text>
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={handleSubmit} disabled={loading}>
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.saveButtonText}>{editingSucursal ? 'Actualizar' : 'Crear'}</Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#fff', borderRadius: 20, maxHeight: '90%', padding: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: 'bold' },
  inputContainer: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#ddd', borderRadius: 12, marginBottom: 16, paddingHorizontal: 12, backgroundColor: '#fff' },
  inputIcon: { marginRight: 8 },
  input: { flex: 1, paddingVertical: 12, fontSize: 16 },
  row: { flexDirection: 'row', gap: 12 },
  halfInput: { flex: 1 },
  infoBox: { flexDirection: 'row', backgroundColor: '#fce4ec', borderRadius: 12, padding: 12, marginBottom: 16, gap: 8 },
  infoText: { flex: 1, fontSize: 12, color: '#e91e63', lineHeight: 16 },
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 16 },
  cancelButton: { flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: '#ddd', alignItems: 'center' },
  cancelButtonText: { color: '#666' },
  saveButton: { flex: 1, backgroundColor: '#e91e63', paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  saveButtonText: { color: '#fff', fontWeight: '600' },
});

export default SucursalModal;