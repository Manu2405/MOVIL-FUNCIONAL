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

const { width } = Dimensions.get('window');

const CardPaymentScreen = ({ navigation }) => {
  const { cart, clearCart } = useCart();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [orderData, setOrderData] = useState(null);
  const [cartItems, setCartItems] = useState([]);
  const [cartTotal, setCartTotal] = useState(0);
  const [shippingData, setShippingData] = useState({
    direccion: '',
    ciudad: 'Cochabamba',
    notas: '',
  });
  const [isLoadingShipping, setIsLoadingShipping] = useState(true);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const [cardData, setCardData] = useState({
    cardNumber: '',
    cardName: '',
    expiryMonth: '',
    expiryYear: '',
    cvv: '',
  });

  useEffect(() => {
    const loadShippingData = async () => {
      setIsLoadingShipping(true);
      try {
        if (cart.items && cart.items.length > 0) {
          setCartItems(cart.items);
          setCartTotal(cart.total);
        }
        
        let direccionEncontrada = '';
        let notasEncontradas = '';
        
        const savedShipping = await AsyncStorage.getItem('checkoutShipping');
        console.log('[CardPayment] Datos guardados en checkoutShipping:', savedShipping);
        
        if (savedShipping) {
          const shipping = JSON.parse(savedShipping);
          direccionEncontrada = shipping.direccion || '';
          notasEncontradas = shipping.notas || shipping.referencia || '';
          console.log('[CardPayment] Dirección encontrada en checkoutShipping:', direccionEncontrada);
        }
        
        if (!direccionEncontrada && user?.direccion) {
          direccionEncontrada = user.direccion;
          console.log('[CardPayment] Usando dirección del usuario:', direccionEncontrada);
        }
        
        if (!direccionEncontrada) {
          const savedAddress = await AsyncStorage.getItem('shippingAddress');
          if (savedAddress) {
            const address = JSON.parse(savedAddress);
            direccionEncontrada = address.direccion || address.address || '';
            console.log('[CardPayment] Dirección encontrada en shippingAddress:', direccionEncontrada);
          }
        }
        
        setShippingData({
          direccion: direccionEncontrada,
          ciudad: 'Cochabamba',
          notas: notasEncontradas,
        });
        
        if (!direccionEncontrada) {
          console.log('[CardPayment] ⚠️ No se encontró ninguna dirección');
        }
      } catch (error) {
        console.error('[CardPayment] Error cargando dirección:', error);
      } finally {
        setIsLoadingShipping(false);
      }
    };
    
    loadShippingData();
  }, [cart, user]);

  const formatCardNumber = (value) => {
    const cleaned = value.replace(/\D/g, '').slice(0, 16);
    return cleaned.replace(/(.{4})/g, '$1 ').trim();
  };

  const validateCard = () => {
    if (cardData.cardNumber.replace(/\s/g, '').length < 16) {
      Alert.alert('Error', 'Número de tarjeta inválido');
      return false;
    }
    if (!cardData.cardName.trim()) {
      Alert.alert('Error', 'Ingresa el nombre del titular');
      return false;
    }
    if (!cardData.expiryMonth || !cardData.expiryYear) {
      Alert.alert('Error', 'Ingresa la fecha de vencimiento');
      return false;
    }
    if (cardData.cvv.length < 3) {
      Alert.alert('Error', 'CVV inválido');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateCard()) return;
    
    if (!shippingData.direccion || shippingData.direccion.trim() === '') {
      Alert.alert(
        'Error', 
        'No se encontró la dirección de envío.\n\nPor favor, completa tus datos de envío en el carrito antes de continuar.',
        [
          { text: 'Cancelar', style: 'cancel' }
        ]
      );
      return;
    }

    setLoading(true);

    try {
      const ventaData = {
        idMetodoPago: 1,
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
    await generateInvoicePDF(orderData, user, cartItems, cartTotal, 'Tarjeta de Crédito');
  };

  const handleCloseSuccess = () => {
    setShowSuccessModal(false);
    navigation.popToTop();
  };

  if (isLoadingShipping) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#e91e63" />
        <Text style={styles.loadingText}>Cargando datos de envío...</Text>
      </View>
    );
  }

  const getCardBrand = () => {
    const num = cardData.cardNumber.replace(/\s/g, '');
    if (num.startsWith('4')) return 'VISA';
    if (num.startsWith('5')) return 'MASTERCARD';
    if (num.startsWith('3')) return 'AMEX';
    return null;
  };

  const brand = getCardBrand();

  return (
    <ScrollView 
      style={styles.container} 
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
    >
      {/* Modal de éxito */}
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
            <Text style={styles.successText}>Tu pago con tarjeta fue procesado correctamente.</Text>

            <View style={styles.orderInfo}>
              <Text style={styles.orderInfoText}>
                N° Pedido: <Text style={styles.orderInfoValue}>#{orderData?.idVenta || 'PENDIENTE'}</Text>
              </Text>
              <Text style={styles.orderInfoText}>
                Total: <Text style={styles.orderInfoValue}>Bs {cartTotal.toFixed(2)}</Text>
              </Text>
              <Text style={styles.orderInfoText}>
                Tarjeta: ****{cardData.cardNumber.replace(/\s/g, '').slice(-4)}
              </Text>
              <Text style={styles.orderInfoText}>
                Entrega en: <Text style={styles.orderInfoValue}>{shippingData.direccion}</Text>
              </Text>
            </View>

            <TouchableOpacity style={styles.invoiceButtonFull} onPress={handleDownloadInvoice}>
              <Icon name="receipt" size={20} color="#e91e63" />
              <Text style={styles.invoiceButtonFullText}>Descargar Factura</Text>
            </TouchableOpacity>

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
        <Text style={styles.customHeaderTitle}>Pago con Tarjeta</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.cardPreview}>
        <View style={styles.cardChip} />
        <Text style={styles.cardNumber}>{cardData.cardNumber || '●●●● ●●●● ●●●● ●●●●'}</Text>
        <View style={styles.cardDetails}>
          <View>
            <Text style={styles.cardLabel}>Titular</Text>
            <Text style={styles.cardValue}>{cardData.cardName || 'NOMBRE APELLIDO'}</Text>
          </View>
          <View>
            <Text style={styles.cardLabel}>Vence</Text>
            <Text style={styles.cardValue}>{cardData.expiryMonth || 'MM'}/{cardData.expiryYear || 'AA'}</Text>
          </View>
        </View>
        <Text style={styles.cardBrand}>{brand || 'BANCO'}</Text>
      </View>

      <View style={styles.formContainer}>
        <Text style={styles.formTitle}>Datos de la Tarjeta</Text>

        <View style={styles.inputContainer}>
          <Icon name="credit-card" size={20} color="#999" style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            placeholder="Número de Tarjeta"
            placeholderTextColor="#999"
            value={cardData.cardNumber}
            onChangeText={(text) => setCardData({ ...cardData, cardNumber: formatCardNumber(text) })}
            keyboardType="numeric"
            maxLength={19}
          />
        </View>

        <View style={styles.inputContainer}>
          <Icon name="person" size={20} color="#999" style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            placeholder="Nombre del Titular"
            placeholderTextColor="#999"
            value={cardData.cardName}
            onChangeText={(text) => setCardData({ ...cardData, cardName: text.toUpperCase() })}
          />
        </View>

        <View style={styles.row}>
          <View style={[styles.inputContainer, styles.halfInput]}>
            <TextInput
              style={styles.input}
              placeholder="MM"
              placeholderTextColor="#999"
              value={cardData.expiryMonth}
              onChangeText={(text) => setCardData({ ...cardData, expiryMonth: text.replace(/\D/g, '').slice(0, 2) })}
              keyboardType="numeric"
              maxLength={2}
            />
          </View>
          <View style={[styles.inputContainer, styles.halfInput]}>
            <TextInput
              style={styles.input}
              placeholder="AA"
              placeholderTextColor="#999"
              value={cardData.expiryYear}
              onChangeText={(text) => setCardData({ ...cardData, expiryYear: text.replace(/\D/g, '').slice(0, 2) })}
              keyboardType="numeric"
              maxLength={2}
            />
          </View>
          <View style={[styles.inputContainer, styles.halfInput]}>
            <TextInput
              style={styles.input}
              placeholder="CVV"
              placeholderTextColor="#999"
              value={cardData.cvv}
              onChangeText={(text) => setCardData({ ...cardData, cvv: text.replace(/\D/g, '').slice(0, 4) })}
              keyboardType="numeric"
              secureTextEntry
              maxLength={4}
            />
          </View>
        </View>

        <View style={styles.totalContainer}>
          <View>
            <Text style={styles.totalLabel}>Total a pagar</Text>
            <Text style={styles.totalAmount}>Bs {cartTotal.toFixed(2)}</Text>
            <Text style={styles.totalItems}>{cartItems.length} producto(s) · Envío gratis</Text>
          </View>
          <View style={styles.shippingInfo}>
            <Text style={styles.shippingText}>Envío: {shippingData.ciudad || 'Cochabamba'}</Text>
            {shippingData.direccion ? (
              <Text style={styles.shippingText}>Dirección: {shippingData.direccion.substring(0, 25)}...</Text>
            ) : (
              <Text style={styles.shippingWarning}>⚠️ Sin dirección de envío</Text>
            )}
          </View>
        </View>

        <TouchableOpacity style={styles.payButton} onPress={handleSubmit} disabled={loading || !shippingData.direccion}>
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Icon name="lock" size={20} color="#fff" />
              <Text style={styles.payButtonText}>Pagar Bs {cartTotal.toFixed(2)}</Text>
            </>
          )}
        </TouchableOpacity>

        <Text style={styles.securityText}>
          <Icon name="shield" size={12} color="#999" /> Pago 100% seguro y encriptado SSL
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  scrollContent: { paddingBottom: Platform.OS === 'ios' ? 40 : 30, paddingHorizontal: 16, paddingTop: 16 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f5f5f5' },
  loadingText: { marginTop: 16, fontSize: 14, color: '#666' },
  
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
  orderInfo: {
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    padding: 16,
    width: '100%',
    marginBottom: 20,
    gap: 10,
  },
  orderInfoText: { fontSize: 14, marginBottom: 6, color: '#666' },
  orderInfoValue: { fontWeight: 'bold', color: '#e91e63' },
  invoiceButtonFull: { 
    flexDirection: 'row', 
    justifyContent: 'center', 
    alignItems: 'center', 
    gap: 8, 
    borderWidth: 1.5, 
    borderColor: '#e91e63', 
    paddingVertical: 14, 
    borderRadius: 12, 
    width: '100%',
    backgroundColor: '#fff',
    marginBottom: 12
  },
  invoiceButtonFullText: { color: '#e91e63', fontWeight: '600', fontSize: 16 },
  closeButtonFull: {
    backgroundColor: '#e91e63',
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
    backgroundColor: '#e91e63',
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
  
  cardPreview: { 
    backgroundColor: '#6c63ff', 
    borderRadius: 20, 
    padding: width > 400 ? 24 : 20, 
    marginBottom: 20, 
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 4 }, 
    shadowOpacity: 0.2, 
    shadowRadius: 8, 
    elevation: 5 
  },
  cardChip: { width: 40, height: 30, backgroundColor: '#ffc107', borderRadius: 6, marginBottom: 20 },
  cardNumber: { fontSize: width > 400 ? 20 : 16, letterSpacing: 2, color: '#fff', marginBottom: 20 },
  cardDetails: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap' },
  cardLabel: { fontSize: 10, color: 'rgba(255,255,255,0.7)', marginBottom: 4 },
  cardValue: { fontSize: width > 400 ? 14 : 12, color: '#fff', fontWeight: '500' },
  cardBrand: { fontSize: 12, color: 'rgba(255,255,255,0.5)', textAlign: 'right' },
  
  formContainer: { backgroundColor: '#fff', borderRadius: 20, padding: width > 400 ? 24 : 20 },
  formTitle: { fontSize: width > 400 ? 20 : 18, fontWeight: 'bold', marginBottom: 20, color: '#333' },
  
  inputContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    borderWidth: 1.5, 
    borderColor: '#e0e0e0', 
    borderRadius: 12, 
    marginBottom: 12, 
    paddingHorizontal: 14, 
    backgroundColor: '#fff',
    height: 52
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 16, color: '#333', paddingVertical: Platform.OS === 'ios' ? 12 : 8 },
  
  row: { flexDirection: 'row', gap: 12 },
  halfInput: { flex: 1 },
  
  totalContainer: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    backgroundColor: '#fce4ec', 
    borderRadius: 16, 
    padding: 16, 
    marginVertical: 20,
    flexWrap: 'wrap'
  },
  totalLabel: { fontSize: 12, color: '#999' },
  totalAmount: { fontSize: width > 400 ? 26 : 22, fontWeight: 'bold', color: '#e91e63' },
  totalItems: { fontSize: 11, color: '#999', marginTop: 4 },
  shippingInfo: { alignItems: 'flex-end', justifyContent: 'center' },
  shippingText: { fontSize: 11, color: '#999' },
  shippingWarning: { fontSize: 11, color: '#f44336', fontWeight: '500' },
  
  payButton: { 
    backgroundColor: '#e91e63', 
    flexDirection: 'row', 
    justifyContent: 'center', 
    alignItems: 'center', 
    gap: 10, 
    paddingVertical: 16, 
    borderRadius: 14, 
    shadowColor: '#e91e63', 
    shadowOffset: { width: 0, height: 4 }, 
    shadowOpacity: 0.3, 
    shadowRadius: 8, 
    elevation: 4 
  },
  payButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  securityText: { textAlign: 'center', fontSize: 11, color: '#999', marginTop: 16 },
});

export default CardPaymentScreen;