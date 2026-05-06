import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  Modal,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import { useCart } from '../../contexts/CartContext';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../api/client';
import { generateInvoicePDF } from '../../utils/pdfGenerator';

const { width } = Dimensions.get('window');

const CashPaymentScreen = ({ navigation }) => {
  const { cart, clearCart } = useCart();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [orderData, setOrderData] = useState(null);
  const [cartItems, setCartItems] = useState([]);
  const [cartTotal, setCartTotal] = useState(0);
  const [activeSection, setActiveSection] = useState('shipping');
  const [errors, setErrors] = useState({});
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const [formData, setFormData] = useState({
    nombre: user?.nombre || '',
    telefono: '',
    direccion: '',
    referencia: '',
    nit: '',
    razonSocial: user?.nombre || '',
    notas: '',
  });

  useEffect(() => {
    const loadShippingData = async () => {
      if (cart.items && cart.items.length > 0) {
        setCartItems(cart.items);
        setCartTotal(cart.total);
      }
      const savedShipping = await AsyncStorage.getItem('checkoutShipping');
      if (savedShipping) {
        const shipping = JSON.parse(savedShipping);
        setFormData(prev => ({
          ...prev,
          telefono: shipping.telefono || '',
          direccion: shipping.direccion || '',
          notas: shipping.notas || '',
        }));
      }
    };
    loadShippingData();
  }, [cart]);

  // Auto-descarga cuando se muestra el modal
  useEffect(() => {
    if (showSuccessModal && orderData && !isDownloading) {
      autoDownloadInvoice();
    }
  }, [showSuccessModal, orderData]);

  const autoDownloadInvoice = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      await generateInvoicePDF(orderData, user, cartItems, cartTotal, 'Efectivo (Contraentrega)');
    } catch (error) {
      console.error('Error auto-descargando factura:', error);
    } finally {
      setIsDownloading(false);
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.nombre.trim()) newErrors.nombre = 'El nombre es requerido';
    if (!formData.telefono.trim()) newErrors.telefono = 'El teléfono es requerido';
    if (!formData.direccion.trim()) newErrors.direccion = 'La dirección es requerida';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      Alert.alert('Error', 'Por favor completa todos los campos requeridos');
      return;
    }

    setLoading(true);
    try {
      const ventaData = {
        idMetodoPago: 5,
        tipoEntrega: 'Envio',
        envio: {
          direccion: formData.direccion,
          ciudad: 'Cochabamba',
          referencia: formData.referencia || formData.notas,
        },
      };

      const response = await api.post('/Ventas', ventaData);

      if (response.data) {
        setOrderData(response.data);
        await clearCart();
        await AsyncStorage.removeItem('checkoutShipping');
        setShowSuccessModal(true);
      }
    } catch (error) {
      Alert.alert('Error', error.response?.data?.message || 'Error al registrar el pedido');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadInvoice = async () => {
    await generateInvoicePDF(orderData, user, cartItems, cartTotal, 'Efectivo (Contraentrega)');
  };

  const handleCloseSuccess = () => {
    setShowSuccessModal(false);
    navigation.popToTop();
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
      style={styles.container}
    >
      {/* Modal de éxito con auto-descarga */}
      <Modal
        visible={showSuccessModal}
        animationType="fade"
        transparent={true}
        onRequestClose={handleCloseSuccess}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.successCard}>
            <View style={styles.successIcon}>
              <Icon name="check-circle" size={70} color="#fff" />
            </View>
            <Text style={styles.successTitle}>¡Pedido Registrado!</Text>
            <Text style={styles.successText}>Te contactaremos para coordinar la entrega.</Text>

            <View style={styles.warningBox}>
              <Icon name="info" size={20} color="#ff9800" />
              <Text style={styles.warningText}>
                Ten listo <Text style={styles.warningBold}>Bs {cartTotal.toFixed(2)}</Text> en efectivo al recibir tu pedido
              </Text>
            </View>

            <View style={styles.orderInfo}>
              <View style={styles.orderInfoRow}>
                <Icon name="receipt" size={18} color="#4caf50" />
                <Text style={styles.orderInfoText}>Pedido: <Text style={styles.orderInfoValue}>#{orderData?.idVenta || 'PENDIENTE'}</Text></Text>
              </View>
              <View style={styles.orderInfoRow}>
                <Icon name="attach-money" size={18} color="#4caf50" />
                <Text style={styles.orderInfoText}>Total: <Text style={styles.orderInfoValue}>Bs {cartTotal.toFixed(2)}</Text></Text>
              </View>
              <View style={styles.orderInfoRow}>
                <Icon name="location-on" size={18} color="#4caf50" />
                <Text style={styles.orderInfoText}>Entrega en: <Text style={styles.orderInfoValue}>{formData.direccion}</Text></Text>
              </View>
            </View>

            {isDownloading ? (
              <View style={styles.downloadingContainer}>
                <ActivityIndicator size="small" color="#4caf50" />
                <Text style={styles.downloadingText}>Descargando factura...</Text>
              </View>
            ) : (
              <>
                <TouchableOpacity style={styles.invoiceButton} onPress={handleDownloadInvoice}>
                  <Icon name="receipt" size={20} color="#4caf50" />
                  <Text style={styles.invoiceButtonText}>Descargar Factura (Manual)</Text>
                </TouchableOpacity>
                <Text style={styles.autoDownloadText}>
                  ✓ La factura se está descargando automáticamente
                </Text>
              </>
            )}

            <TouchableOpacity style={styles.closeButtonModal} onPress={handleCloseSuccess}>
              <Text style={styles.closeButtonText}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <ScrollView 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <Icon name="attach-money" size={36} color="#fff" />
          </View>
          <Text style={styles.headerTitle}>Pago Contraentrega</Text>
          <Text style={styles.headerSubtitle}>Paga en efectivo al recibir tu pedido</Text>
          <View style={styles.headerAmount}>
            <Text style={styles.headerAmountLabel}>Total a pagar</Text>
            <Text style={styles.headerAmountText}>Bs {cartTotal.toFixed(2)}</Text>
          </View>
        </View>

        <View style={styles.form}>
          <View style={styles.progressContainer}>
            <View style={[styles.progressStep, activeSection === 'shipping' && styles.progressStepActive]}>
              <View style={[styles.progressCircle, activeSection === 'shipping' && styles.progressCircleActive]}>
                <Text style={[styles.progressNumber, activeSection === 'shipping' && styles.progressNumberActive]}>1</Text>
              </View>
              <Text style={[styles.progressLabel, activeSection === 'shipping' && styles.progressLabelActive]}>Datos</Text>
            </View>
            <View style={styles.progressLine} />
            <View style={[styles.progressStep, activeSection === 'billing' && styles.progressStepActive]}>
              <View style={[styles.progressCircle, activeSection === 'billing' && styles.progressCircleActive]}>
                <Text style={[styles.progressNumber, activeSection === 'billing' && styles.progressNumberActive]}>2</Text>
              </View>
              <Text style={[styles.progressLabel, activeSection === 'billing' && styles.progressLabelActive]}>Factura</Text>
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Icon name="person" size={22} color="#4caf50" />
              <Text style={styles.sectionTitle}>Datos de Contacto</Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Nombre Completo <Text style={styles.required}>*</Text></Text>
              <View style={[styles.inputContainer, errors.nombre && styles.inputContainerError]}>
                <Icon name="person" size={20} color="#999" />
                <TextInput
                  style={styles.input}
                  placeholder="Ej: Juan Pérez"
                  placeholderTextColor="#999"
                  value={formData.nombre}
                  onChangeText={(text) => {
                    setFormData({ ...formData, nombre: text });
                    if (errors.nombre) setErrors({ ...errors, nombre: '' });
                  }}
                />
              </View>
              {errors.nombre && <Text style={styles.errorText}>{errors.nombre}</Text>}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Teléfono de Contacto <Text style={styles.required}>*</Text></Text>
              <View style={[styles.inputContainer, errors.telefono && styles.inputContainerError]}>
                <Icon name="phone" size={20} color="#999" />
                <TextInput
                  style={styles.input}
                  placeholder="Ej: 76543210"
                  placeholderTextColor="#999"
                  value={formData.telefono}
                  onChangeText={(text) => {
                    setFormData({ ...formData, telefono: text });
                    if (errors.telefono) setErrors({ ...errors, telefono: '' });
                  }}
                  keyboardType="phone-pad"
                />
              </View>
              {errors.telefono && <Text style={styles.errorText}>{errors.telefono}</Text>}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Dirección de Entrega <Text style={styles.required}>*</Text></Text>
              <View style={[styles.inputContainer, errors.direccion && styles.inputContainerError]}>
                <Icon name="location-on" size={20} color="#999" />
                <TextInput
                  style={styles.input}
                  placeholder="Calle, número, zona"
                  placeholderTextColor="#999"
                  value={formData.direccion}
                  onChangeText={(text) => {
                    setFormData({ ...formData, direccion: text });
                    if (errors.direccion) setErrors({ ...errors, direccion: '' });
                  }}
                />
              </View>
              {errors.direccion && <Text style={styles.errorText}>{errors.direccion}</Text>}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Referencia del lugar</Text>
              <View style={styles.inputContainer}>
                <Icon name="info" size={20} color="#999" />
                <TextInput
                  style={styles.input}
                  placeholder="Ej: Frente al parque, casa azul..."
                  placeholderTextColor="#999"
                  value={formData.referencia}
                  onChangeText={(text) => setFormData({ ...formData, referencia: text })}
                />
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <TouchableOpacity 
              style={styles.sectionHeader}
              onPress={() => setActiveSection(activeSection === 'billing' ? 'shipping' : 'billing')}
            >
              <Icon name="receipt" size={22} color="#4caf50" />
              <Text style={styles.sectionTitle}>Datos de Facturación</Text>
              <Icon name={activeSection === 'billing' ? 'expand-less' : 'expand-more'} size={20} color="#999" />
            </TouchableOpacity>

            {activeSection === 'billing' && (
              <>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>NIT / CI</Text>
                  <View style={styles.inputContainer}>
                    <Icon name="credit-card" size={20} color="#999" />
                    <TextInput
                      style={styles.input}
                      placeholder="Ej: 12345678 (dejar vacío para CF)"
                      placeholderTextColor="#999"
                      value={formData.nit}
                      onChangeText={(text) => setFormData({ ...formData, nit: text })}
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Razón Social</Text>
                  <View style={styles.inputContainer}>
                    <Icon name="business" size={20} color="#999" />
                    <TextInput
                      style={styles.input}
                      placeholder="Nombre o empresa para la factura"
                      placeholderTextColor="#999"
                      value={formData.razonSocial}
                      onChangeText={(text) => setFormData({ ...formData, razonSocial: text })}
                    />
                  </View>
                </View>
              </>
            )}
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Icon name="note" size={22} color="#4caf50" />
              <Text style={styles.sectionTitle}>Notas Adicionales</Text>
            </View>
            <View style={styles.inputContainer}>
              <Icon name="edit" size={20} color="#999" />
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Instrucciones especiales para la entrega"
                placeholderTextColor="#999"
                value={formData.notas}
                onChangeText={(text) => setFormData({ ...formData, notas: text })}
                multiline
                numberOfLines={3}
              />
            </View>
          </View>

          <View style={styles.totalBox}>
            <Text style={styles.totalBoxTitle}>Resumen del Pedido</Text>
            
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>{cartItems.length} {cartItems.length === 1 ? 'producto' : 'productos'}</Text>
              <Text style={styles.summaryValue}>Bs {cartTotal.toFixed(2)}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Envío</Text>
              <Text style={styles.shippingFree}>Gratis</Text>
            </View>
            
            <View style={styles.divider} />
            
            <View style={styles.totalItem}>
              <Text style={styles.totalLabel}>Total a pagar en efectivo</Text>
              <Text style={styles.totalValue}>Bs {cartTotal.toFixed(2)}</Text>
            </View>
          </View>

          <TouchableOpacity style={styles.confirmButton} onPress={handleSubmit} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : (
              <>
                <Icon name="check-circle" size={22} color="#fff" />
                <Text style={styles.confirmButtonText}>Confirmar Pedido</Text>
              </>
            )}
          </TouchableOpacity>

          <View style={styles.noteContainer}>
            <Icon name="info" size={16} color="#999" />
            <Text style={styles.note}>
              Ten el dinero en efectivo listo al momento de recibir tu pedido
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  scrollContent: { flexGrow: 1, paddingBottom: Platform.OS === 'ios' ? 40 : 30 },
  
  // Modal de éxito
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  successCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    width: '85%',
    maxWidth: 340,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 5,
  },
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#4caf50',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  successTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333',
    textAlign: 'center',
  },
  successText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  warningBox: {
    flexDirection: 'row',
    backgroundColor: '#fff3e0',
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
    alignItems: 'center',
    gap: 8,
    width: '100%',
  },
  warningText: {
    fontSize: 12,
    color: '#ff9800',
    flex: 1,
    textAlign: 'center',
  },
  warningBold: { fontWeight: 'bold' },
  orderInfo: {
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    padding: 16,
    width: '100%',
    marginBottom: 20,
    gap: 10,
  },
  orderInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  orderInfoText: { fontSize: 14, color: '#666' },
  orderInfoValue: { fontWeight: 'bold', color: '#4caf50' },
  downloadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 12,
    width: '100%',
    backgroundColor: '#e8f5e9',
    borderRadius: 12,
    marginBottom: 8,
  },
  downloadingText: {
    fontSize: 14,
    color: '#4caf50',
  },
  invoiceButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderColor: '#4caf50',
    paddingVertical: 12,
    borderRadius: 12,
    width: '100%',
    backgroundColor: '#fff',
    marginBottom: 8,
  },
  invoiceButtonText: { color: '#4caf50', fontWeight: '600', fontSize: 14 },
  autoDownloadText: {
    fontSize: 12,
    color: '#4caf50',
    marginBottom: 12,
    textAlign: 'center',
  },
  closeButtonModal: {
    backgroundColor: '#4caf50',
    paddingVertical: 12,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
  },
  closeButtonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  
  header: { 
    backgroundColor: '#4caf50', 
    paddingTop: Platform.OS === 'ios' ? 50 : 40, 
    paddingBottom: 30, 
    alignItems: 'center', 
    borderBottomLeftRadius: 30, 
    borderBottomRightRadius: 30 
  },
  headerIcon: { 
    width: width * 0.18, 
    height: width * 0.18, 
    borderRadius: width * 0.09, 
    backgroundColor: 'rgba(255,255,255,0.2)', 
    justifyContent: 'center', 
    alignItems: 'center', 
    marginBottom: 16 
  },
  headerTitle: { fontSize: width > 400 ? 24 : 20, fontWeight: 'bold', color: '#fff', marginBottom: 6 },
  headerSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.9)', marginBottom: 16, textAlign: 'center', paddingHorizontal: 20 },
  headerAmount: { 
    backgroundColor: 'rgba(255,255,255,0.2)', 
    borderRadius: 16, 
    paddingHorizontal: width * 0.06, 
    paddingVertical: 10, 
    alignItems: 'center' 
  },
  headerAmountLabel: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginBottom: 4 },
  headerAmountText: { fontSize: width > 400 ? 24 : 20, fontWeight: 'bold', color: '#fff' },
  
  form: { 
    backgroundColor: '#fff', 
    borderRadius: 24, 
    margin: 16, 
    padding: width > 400 ? 20 : 16, 
    marginTop: -20, 
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 2 }, 
    shadowOpacity: 0.05, 
    shadowRadius: 10, 
    elevation: 3 
  },
  
  progressContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    marginBottom: 24, 
    paddingHorizontal: width > 400 ? 40 : 20 
  },
  progressStep: { alignItems: 'center', flex: 1 },
  progressCircle: { 
    width: width * 0.1, 
    height: width * 0.1, 
    borderRadius: width * 0.05, 
    backgroundColor: '#e0e0e0', 
    justifyContent: 'center', 
    alignItems: 'center', 
    marginBottom: 4 
  },
  progressCircleActive: { backgroundColor: '#4caf50' },
  progressNumber: { fontSize: width > 400 ? 16 : 14, color: '#999', fontWeight: '600' },
  progressNumberActive: { color: '#fff' },
  progressLabel: { fontSize: width > 400 ? 12 : 10, color: '#999', fontWeight: '500' },
  progressLabelActive: { color: '#4caf50' },
  progressLine: { flex: 2, height: 2, backgroundColor: '#e0e0e0', marginHorizontal: 8 },
  
  section: { marginBottom: 24 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  sectionTitle: { fontSize: width > 400 ? 18 : 16, fontWeight: 'bold', color: '#333', flex: 1 },
  
  inputGroup: { marginBottom: 16 },
  inputLabel: { fontSize: 14, fontWeight: '500', color: '#666', marginBottom: 6 },
  required: { color: '#f44336' },
  inputContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    borderWidth: 1.5, 
    borderColor: '#e0e0e0', 
    borderRadius: 12, 
    paddingHorizontal: 14, 
    backgroundColor: '#fff', 
    height: 50 
  },
  inputContainerError: { borderColor: '#f44336' },
  input: { flex: 1, fontSize: 15, color: '#333', marginLeft: 12, paddingVertical: 12 },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  errorText: { color: '#f44336', fontSize: 11, marginTop: 4, marginLeft: 12 },
  
  totalBox: { 
    backgroundColor: '#f8f9fa', 
    borderRadius: 16, 
    padding: width > 400 ? 16 : 12, 
    marginVertical: 16, 
    borderWidth: 1, 
    borderColor: '#e8f5e9' 
  },
  totalBoxTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 12 },
  summaryItem: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  summaryLabel: { fontSize: 14, color: '#666' },
  summaryValue: { fontSize: 14, color: '#333' },
  shippingFree: { fontSize: 14, color: '#4caf50', fontWeight: '500' },
  divider: { height: 1, backgroundColor: '#e0e0e0', marginVertical: 12 },
  totalItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  totalLabel: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  totalValue: { fontSize: width > 400 ? 22 : 18, fontWeight: 'bold', color: '#4caf50' },
  
  confirmButton: { 
    backgroundColor: '#4caf50', 
    flexDirection: 'row', 
    justifyContent: 'center', 
    alignItems: 'center', 
    gap: 10, 
    paddingVertical: 16, 
    borderRadius: 14, 
    marginTop: 8, 
    shadowColor: '#4caf50', 
    shadowOffset: { width: 0, height: 4 }, 
    shadowOpacity: 0.3, 
    shadowRadius: 8, 
    elevation: 4 
  },
  confirmButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  noteContainer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 16, marginBottom: 8 },
  note: { fontSize: 12, color: '#999', textAlign: 'center', flex: 1, flexWrap: 'wrap' },
});

export default CashPaymentScreen;