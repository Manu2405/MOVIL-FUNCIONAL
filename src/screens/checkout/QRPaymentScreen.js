import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  Share,
  Dimensions,
  Platform,
  Modal,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import { useCart } from '../../contexts/CartContext';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../api/client';
import { generateInvoicePDF } from '../../utils/pdfGenerator';
import QRCode from 'react-native-qrcode-svg';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

const { width } = Dimensions.get('window');

const QRPaymentScreen = ({ navigation, route }) => {
  const { cart, clearCart } = useCart();
  const { user } = useAuth();
  const [countdown, setCountdown] = useState(180);
  const [loading, setLoading] = useState(false);
  const [orderData, setOrderData] = useState(null);
  const [cartItems, setCartItems] = useState([]);
  const [cartTotal, setCartTotal] = useState(0);
  const [shippingData, setShippingData] = useState({
    direccion: '',
    ciudad: 'Cochabamba',
    notas: '',
  });
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const svgRef = useRef(null);

  const paymentMethod = route.params?.paymentMethod || {
    idMetodoPago: 4,
    tipo: 'Transferencia Bancaria',
    descripcion: 'Pago con Transferencia Bancaria',
  };

  useEffect(() => {
    const loadShippingData = async () => {
      if (cart.items && cart.items.length > 0) {
        setCartItems(cart.items);
        setCartTotal(cart.total);
      }
      const savedShipping = await AsyncStorage.getItem('checkoutShipping');
      if (savedShipping) {
        const shipping = JSON.parse(savedShipping);
        setShippingData({
          direccion: shipping.direccion || user?.direccion || '',
          ciudad: shipping.ciudad || 'Cochabamba',
          notas: shipping.notas || shipping.referencia || '',
        });
      } else if (user?.direccion) {
        setShippingData(prev => ({
          ...prev,
          direccion: user.direccion,
        }));
      }
    };
    loadShippingData();
  }, [cart, user]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          Alert.alert('Tiempo expirado', 'El código QR expiró. Regresa e intenta de nuevo.');
          navigation.goBack();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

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
      await generateInvoicePDF(orderData, user, cartItems, cartTotal, 'Transferencia Bancaria');
    } catch (error) {
      console.error('Error auto-descargando factura:', error);
    } finally {
      setIsDownloading(false);
    }
  };

  const getQRValue = () => {
    return JSON.stringify({
      beneficiario: 'Ecoment Belleza',
      banco: 'BCP - Banco de Crédito',
      cuenta: '191-1234567-89',
      monto: cartTotal.toFixed(2),
      moneda: 'BOB',
      referencia: `PED-${Date.now()}`,
      concepto: 'Pago de pedido Ecommerce',
    });
  };

  const copyToClipboard = (text) => {
    Alert.alert('Copiado', 'Texto copiado al portapapeles');
  };

  const downloadQR = async () => {
    if (!svgRef.current) {
      Alert.alert('Error', 'No se pudo generar el QR');
      return;
    }
    
    try {
      svgRef.current.toDataURL(async (dataURL) => {
        try {
          const filename = FileSystem.documentDirectory + `qr_pago_${Date.now()}.png`;
          const base64Code = dataURL.split('base64,')[1];
          await FileSystem.writeAsStringAsync(filename, base64Code, {
            encoding: FileSystem.EncodingType.Base64,
          });
          
          if (await Sharing.isAvailableAsync()) {
            await Sharing.shareAsync(filename, {
              dialogTitle: 'Guardar código QR',
              UTI: 'image/png',
            });
          } else {
            Alert.alert('QR generado', `Archivo guardado en: ${filename}`);
          }
        } catch (error) {
          console.error('Error saving QR:', error);
          Alert.alert('Error', 'No se pudo guardar el código QR');
        }
      });
    } catch (error) {
      console.error('Error generating QR:', error);
      Alert.alert('Error', 'No se pudo generar el código QR');
    }
  };

  const generarVenta = async () => {
    if (!shippingData.direccion || shippingData.direccion.trim() === '') {
      Alert.alert('Error', 'No se encontró la dirección de envío. Por favor, completa tus datos de envío en el carrito.');
      return;
    }

    setLoading(true);
    try {
      const ventaData = {
        idMetodoPago: paymentMethod.idMetodoPago || 4,
        tipoEntrega: 'Envio',
        envio: {
          direccion: shippingData.direccion.trim(),
          ciudad: shippingData.ciudad || 'Cochabamba',
          referencia: shippingData.notas || '',
        },
      };

      console.log('Enviando datos:', JSON.stringify(ventaData, null, 2));

      const response = await api.post('/Ventas', ventaData);

      if (response.data) {
        setOrderData(response.data);
        await clearCart();
        await AsyncStorage.removeItem('checkoutShipping');
        setShowSuccessModal(true);
      }
    } catch (error) {
      console.error('Error completo:', error.response?.data);
      const errorMessage = error.response?.data?.errors?.Envio?.Direccion?.[0] || 
                          error.response?.data?.message || 
                          'Error al procesar el pago';
      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadInvoice = async () => {
    await generateInvoicePDF(orderData, user, cartItems, cartTotal, 'Transferencia Bancaria');
  };

  const handleCloseSuccess = () => {
    setShowSuccessModal(false);
    navigation.popToTop();
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const isUrgent = countdown <= 30;

  return (
    <ScrollView 
      style={styles.container} 
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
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
            <Text style={styles.successTitle}>¡Pago Exitoso!</Text>
            <Text style={styles.successText}>Tu transferencia bancaria ha sido registrada.</Text>

            <View style={styles.orderInfo}>
              <Text style={styles.orderInfoText}>
                N° Pedido: <Text style={styles.orderInfoValue}>#{orderData?.idVenta || 'PENDIENTE'}</Text>
              </Text>
              <Text style={styles.orderInfoText}>
                Total: <Text style={styles.orderInfoValue}>Bs {cartTotal.toFixed(2)}</Text>
              </Text>
              <Text style={styles.orderInfoText}>Método: Transferencia Bancaria</Text>
              <Text style={styles.orderInfoText}>
                Entrega en: <Text style={styles.orderInfoValue}>{shippingData.direccion}</Text>
              </Text>
            </View>

            {isDownloading ? (
              <View style={styles.downloadingContainer}>
                <ActivityIndicator size="small" color="#3f51b5" />
                <Text style={styles.downloadingText}>Descargando factura...</Text>
              </View>
            ) : (
              <>
                <TouchableOpacity style={styles.invoiceButtonFull} onPress={handleDownloadInvoice}>
                  <Icon name="receipt" size={20} color="#3f51b5" />
                  <Text style={styles.invoiceButtonFullText}>Descargar Factura (Manual)</Text>
                </TouchableOpacity>
                <Text style={styles.autoDownloadText}>
                  ✓ La factura se está descargando automáticamente
                </Text>
              </>
            )}

            <TouchableOpacity style={styles.closeButtonFull} onPress={handleCloseSuccess}>
              <Text style={styles.closeButtonFullText}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Header personalizado */}
      <View style={styles.customHeader}>
        <TouchableOpacity onPress={() => navigation.popToTop()} style={styles.headerBackButton}>
          <Icon name="close" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.customHeaderTitle}>Transferencia Bancaria</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.content}>
        <View style={styles.countdownContainer}>
          <View style={styles.countdownCircle}>
            <Text style={[styles.countdownText, isUrgent && styles.countdownUrgent]}>
              {formatTime(countdown)}
            </Text>
          </View>
        </View>

        <View style={styles.qrContainer}>
          <QRCode
            value={getQRValue()}
            size={width > 400 ? 220 : 200}
            backgroundColor="#fff"
            getRef={(ref) => (svgRef.current = ref)}
          />
          <TouchableOpacity style={styles.downloadQRButton} onPress={downloadQR}>
            <Icon name="file-download" size={18} color="#3f51b5" />
            <Text style={styles.downloadQRText}>Descargar QR</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.bankInfo}>
          <View style={styles.bankRow}>
            <Text style={styles.bankLabel}>Banco:</Text>
            <Text style={styles.bankValue}>BCP - Banco de Crédito</Text>
          </View>
          <View style={styles.bankRow}>
            <Text style={styles.bankLabel}>N° Cuenta:</Text>
            <View style={styles.copyRow}>
              <Text style={styles.bankValue}>191-1234567-89</Text>
              <TouchableOpacity onPress={() => copyToClipboard('191-1234567-89')}>
                <Icon name="content-copy" size={16} color="#3f51b5" />
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.bankRow}>
            <Text style={styles.bankLabel}>CCI:</Text>
            <View style={styles.copyRow}>
              <Text style={styles.bankValueSmall}>002-191-123456789-12</Text>
              <TouchableOpacity onPress={() => copyToClipboard('002-191-123456789-12')}>
                <Icon name="content-copy" size={16} color="#3f51b5" />
              </TouchableOpacity>
            </View>
          </View>
          <View style={[styles.bankRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Monto a pagar:</Text>
            <Text style={styles.totalAmount}>Bs {cartTotal.toFixed(2)}</Text>
          </View>
        </View>

        <View style={styles.summary}>
          <Text style={styles.summaryTitle}>Resumen del pedido:</Text>
          {cartItems.slice(0, 3).map((item, idx) => (
            <View key={idx} style={styles.summaryRow}>
              <Text style={styles.summaryText}>{item.cantidad}x {item.nombreProducto}</Text>
              <Text style={styles.summaryText}>Bs {(item.cantidad * item.precioUnitario).toFixed(2)}</Text>
            </View>
          ))}
          {cartItems.length > 3 && (
            <Text style={styles.moreItems}>+ {cartItems.length - 3} productos más</Text>
          )}
        </View>

        <View style={styles.buttons}>
          <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()}>
            <Text style={styles.cancelButtonText}>Cancelar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.confirmButton} onPress={generarVenta} disabled={loading}>
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Icon name="check-circle" size={18} color="#fff" />
                <Text style={styles.confirmButtonText}>Ya Realicé el Pago</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <Text style={styles.note}>
          💡 Después de realizar la transferencia, presiona "Ya Realicé el Pago" para confirmar tu pedido y descargar automáticamente tu factura.
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  scrollContent: { paddingBottom: Platform.OS === 'ios' ? 40 : 30, paddingHorizontal: 16, paddingTop: 16 },
  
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
  orderInfo: {
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    padding: 16,
    width: '100%',
    marginBottom: 20,
    gap: 10,
  },
  orderInfoText: { fontSize: 14, marginBottom: 6, color: '#666' },
  orderInfoValue: { fontWeight: 'bold', color: '#3f51b5' },
  invoiceButtonFull: { 
    flexDirection: 'row', 
    justifyContent: 'center', 
    alignItems: 'center', 
    gap: 8, 
    borderWidth: 1.5, 
    borderColor: '#3f51b5', 
    paddingVertical: 12, 
    borderRadius: 12, 
    width: '100%',
    backgroundColor: '#fff',
    marginBottom: 8
  },
  invoiceButtonFullText: { color: '#3f51b5', fontWeight: '600', fontSize: 14 },
  downloadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 12,
    width: '100%',
    backgroundColor: '#e8eaf6',
    borderRadius: 12,
    marginBottom: 8,
  },
  downloadingText: {
    fontSize: 14,
    color: '#3f51b5',
  },
  autoDownloadText: {
    fontSize: 12,
    color: '#4caf50',
    marginBottom: 12,
    textAlign: 'center',
  },
  closeButtonFull: {
    backgroundColor: '#3f51b5',
    paddingVertical: 12,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
  },
  closeButtonFullText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  
  customHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#3f51b5',
    paddingTop: Platform.OS === 'ios' ? 50 : 40,
    paddingBottom: 12,
    paddingHorizontal: 16,
    marginHorizontal: -16,
    marginTop: -16,
    marginBottom: 16,
  },
  headerBackButton: {
    padding: 8,
  },
  customHeaderTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  
  content: { padding: width > 400 ? 20 : 16 },
  
  countdownContainer: { alignItems: 'center', marginBottom: 20 },
  countdownCircle: { 
    width: width * 0.2, 
    height: width * 0.2, 
    borderRadius: width * 0.1, 
    backgroundColor: '#fff', 
    justifyContent: 'center', 
    alignItems: 'center', 
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 2 }, 
    shadowOpacity: 0.1, 
    shadowRadius: 8, 
    elevation: 5 
  },
  countdownText: { fontSize: width > 400 ? 24 : 20, fontWeight: 'bold', color: '#3f51b5' },
  countdownUrgent: { color: '#f44336' },
  
  qrContainer: { 
    alignItems: 'center', 
    marginBottom: 20, 
    padding: width > 400 ? 20 : 16, 
    backgroundColor: '#fff', 
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2
  },
  downloadQRButton: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 8, 
    marginTop: 12, 
    paddingHorizontal: 16, 
    paddingVertical: 8, 
    borderRadius: 20, 
    backgroundColor: '#f0f0f0' 
  },
  downloadQRText: { fontSize: 14, color: '#3f51b5', fontWeight: '500' },
  
  bankInfo: { backgroundColor: '#fff', borderRadius: 20, padding: 16, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
  bankRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap' },
  bankLabel: { fontSize: 14, color: '#999' },
  bankValue: { fontSize: 14, fontWeight: '500', color: '#333' },
  bankValueSmall: { fontSize: 12, fontWeight: '500', color: '#333' },
  copyRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  totalRow: { borderTopWidth: 1, borderTopColor: '#eee', paddingTop: 12, marginTop: 4 },
  totalLabel: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  totalAmount: { fontSize: width > 400 ? 22 : 18, fontWeight: 'bold', color: '#3f51b5' },
  
  summary: { backgroundColor: '#f0f0f0', borderRadius: 16, padding: 12, marginBottom: 16 },
  summaryTitle: { fontSize: 14, fontWeight: 'bold', marginBottom: 8, color: '#333' },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  summaryText: { fontSize: 12, color: '#666' },
  moreItems: { fontSize: 10, color: '#999', marginTop: 4 },
  
  buttons: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  cancelButton: { 
    flex: 1, 
    paddingVertical: 12, 
    borderRadius: 12, 
    borderWidth: 1.5, 
    borderColor: '#ddd', 
    alignItems: 'center' 
  },
  cancelButtonText: { color: '#666', fontSize: 14 },
  confirmButton: { 
    flex: 2, 
    backgroundColor: '#3f51b5', 
    flexDirection: 'row', 
    justifyContent: 'center', 
    alignItems: 'center', 
    gap: 8, 
    paddingVertical: 12, 
    borderRadius: 12,
    shadowColor: '#3f51b5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4
  },
  confirmButtonText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  note: { textAlign: 'center', fontSize: 11, color: '#999', marginTop: 8 },
});

export default QRPaymentScreen;