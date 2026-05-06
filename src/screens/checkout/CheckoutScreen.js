import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import { useCart } from '../../contexts/CartContext';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../api/client';

const { width } = require('react-native').Dimensions.get('window');

const CheckoutScreen = ({ navigation }) => {
  const { cart } = useCart();
  const { user } = useAuth();
  const [metodosPago, setMetodosPago] = useState([]);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState('shipping');
  const [shippingData, setShippingData] = useState({
    direccion: user?.direccion || '',
    telefono: user?.telefono || '',
    notas: '',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    fetchPaymentMethods();
    loadSavedShippingData();
  }, []);

  useEffect(() => {
    if (cart.items && cart.items.length === 0) {
      Alert.alert('Carrito vacío', 'Tu carrito está vacío');
      // ✅ CORREGIDO: Ir al Main (donde está el tab Cart)
      navigation.navigate('Main');
    }
  }, [cart.items]);

  // Cargar datos guardados previamente
  const loadSavedShippingData = async () => {
    try {
      const savedShipping = await AsyncStorage.getItem('checkoutShipping');
      if (savedShipping) {
        const shipping = JSON.parse(savedShipping);
        setShippingData({
          direccion: shipping.direccion || user?.direccion || '',
          telefono: shipping.telefono || user?.telefono || '',
          notas: shipping.notas || '',
        });
        console.log('[Checkout] Datos cargados:', shipping);
      }
    } catch (error) {
      console.error('[Checkout] Error cargando datos:', error);
    }
  };

  // Guardar datos de envío
  const saveShippingData = async () => {
    const shippingInfo = {
      direccion: shippingData.direccion,
      ciudad: 'Cochabamba',
      telefono: shippingData.telefono,
      nombre: user?.nombre || '',
      notas: shippingData.notas,
      referencia: shippingData.notas,
    };
    
    await AsyncStorage.setItem('checkoutShipping', JSON.stringify(shippingInfo));
    console.log('[Checkout] Datos guardados:', shippingInfo);
  };

  const fetchPaymentMethods = async () => {
    try {
      const response = await api.get('/MetodosPago');
      const activeMethods = response.data.filter(m => m.isActive === true);
      setMetodosPago(activeMethods);
    } catch (error) {
      setMetodosPago([
        { idMetodoPago: 1, tipo: 'Tarjeta de Crédito', descripcion: 'Pago con tarjeta de crédito/débito', isActive: true, icon: 'credit-card' },
        { idMetodoPago: 4, tipo: 'Transferencia Bancaria', descripcion: 'Transferencia bancaria - Pago con QR', isActive: true, icon: 'qr-code' },
        { idMetodoPago: 5, tipo: 'Efectivo', descripcion: 'Pago en efectivo (contraentrega)', isActive: true, icon: 'attach-money' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const getPaymentColor = (tipo) => {
    const colors = {
      'Tarjeta de Crédito': '#9c27b0',
      'Transferencia Bancaria': '#3f51b5',
      'Efectivo': '#4caf50',
    };
    return colors[tipo] || '#e91e63';
  };

  const validateShipping = () => {
    const newErrors = {};
    if (!shippingData.direccion.trim()) newErrors.direccion = 'La dirección es requerida';
    if (!shippingData.telefono.trim()) newErrors.telefono = 'El teléfono es requerido';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleContinue = async () => {
    if (!validateShipping()) {
      Alert.alert('Error', 'Por favor completa los datos de envío');
      return;
    }
    
    if (!selectedPayment) {
      Alert.alert('Error', 'Selecciona un método de pago');
      return;
    }

    // Guardar datos de envío antes de navegar
    await saveShippingData();

    setActiveSection('payment');
    
    // Navegar según el método de pago seleccionado
    if (selectedPayment.tipo === 'Tarjeta de Crédito') {
      navigation.navigate('CardPayment');
    } else if (selectedPayment.tipo === 'Transferencia Bancaria') {
      navigation.navigate('QRPayment', { paymentMethod: selectedPayment });
    } else if (selectedPayment.tipo === 'Efectivo') {
      navigation.navigate('CashPayment');
    }
  };

  const formatPrice = (price) => `Bs ${price.toFixed(2)}`;

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#e91e63" />
      </View>
    );
  }

  if (!cart.items || cart.items.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Icon name="shopping-cart" size={80} color="#ccc" />
        <Text style={styles.emptyTitle}>Tu carrito está vacío</Text>
        <Text style={styles.emptyText}>¡Agrega algunos productos para comenzar!</Text>
        <TouchableOpacity style={styles.shopButton} onPress={() => navigation.navigate('Products')}>
          <Text style={styles.shopButtonText}>Explorar Productos</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
      style={styles.container}
    >
      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Progreso del Checkout */}
        <View style={styles.progressContainer}>
          <View style={[styles.progressStep, activeSection === 'shipping' && styles.progressStepActive]}>
            <View style={[styles.progressCircle, activeSection === 'shipping' && styles.progressCircleActive]}>
              <Text style={[styles.progressNumber, activeSection === 'shipping' && styles.progressNumberActive]}>1</Text>
            </View>
            <Text style={[styles.progressLabel, activeSection === 'shipping' && styles.progressLabelActive]}>Envío</Text>
          </View>
          <View style={styles.progressLine} />
          <View style={[styles.progressStep, activeSection === 'payment' && styles.progressStepActive]}>
            <View style={[styles.progressCircle, activeSection === 'payment' && styles.progressCircleActive]}>
              <Text style={[styles.progressNumber, activeSection === 'payment' && styles.progressNumberActive]}>2</Text>
            </View>
            <Text style={[styles.progressLabel, activeSection === 'payment' && styles.progressLabelActive]}>Pago</Text>
          </View>
        </View>

        {/* Datos de Envío */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Icon name="local-shipping" size={24} color="#e91e63" />
            <Text style={styles.sectionTitle}>Datos de Envío</Text>
          </View>
          
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              Dirección de Entrega <Text style={styles.required}>*</Text>
            </Text>
            <View style={[styles.inputContainer, errors.direccion && styles.inputContainerError]}>
              <Icon name="location-on" size={20} color="#999" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Calle, número, zona"
                placeholderTextColor="#999"
                value={shippingData.direccion}
                onChangeText={(text) => {
                  setShippingData({ ...shippingData, direccion: text });
                  if (errors.direccion) setErrors({ ...errors, direccion: '' });
                }}
              />
            </View>
            {errors.direccion && <Text style={styles.errorText}>{errors.direccion}</Text>}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              Teléfono de Contacto <Text style={styles.required}>*</Text>
            </Text>
            <View style={[styles.inputContainer, errors.telefono && styles.inputContainerError]}>
              <Icon name="phone" size={20} color="#999" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Ej: 76543210"
                placeholderTextColor="#999"
                value={shippingData.telefono}
                onChangeText={(text) => {
                  setShippingData({ ...shippingData, telefono: text });
                  if (errors.telefono) setErrors({ ...errors, telefono: '' });
                }}
                keyboardType="phone-pad"
              />
            </View>
            {errors.telefono && <Text style={styles.errorText}>{errors.telefono}</Text>}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Notas (opcional)</Text>
            <View style={styles.inputContainer}>
              <Icon name="note" size={20} color="#999" style={styles.inputIcon} />
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Instrucciones adicionales para la entrega"
                placeholderTextColor="#999"
                value={shippingData.notas}
                onChangeText={(text) => setShippingData({ ...shippingData, notas: text })}
                multiline
                numberOfLines={3}
              />
            </View>
          </View>
        </View>

        {/* Métodos de Pago */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Icon name="payment" size={24} color="#e91e63" />
            <Text style={styles.sectionTitle}>Método de Pago</Text>
          </View>
          
          {metodosPago.map((metodo) => {
            const isSelected = selectedPayment?.idMetodoPago === metodo.idMetodoPago;
            const color = getPaymentColor(metodo.tipo);
            return (
              <TouchableOpacity
                key={metodo.idMetodoPago}
                style={[styles.paymentCard, isSelected && { borderColor: color, backgroundColor: color + '10' }]}
                onPress={() => setSelectedPayment(metodo)}
                activeOpacity={0.8}
              >
                <View style={styles.paymentLeft}>
                  <View style={[styles.paymentIcon, { backgroundColor: color + '20' }]}>
                    <Icon name={metodo.icon || 'payment'} size={24} color={color} />
                  </View>
                  <View>
                    <Text style={styles.paymentTitle}>{metodo.tipo}</Text>
                    <Text style={styles.paymentDesc}>{metodo.descripcion}</Text>
                  </View>
                </View>
                {isSelected ? (
                  <Icon name="check-circle" size={24} color={color} />
                ) : (
                  <View style={[styles.radioCircle, { borderColor: '#ddd' }]} />
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Resumen del Pedido */}
        <View style={styles.summarySection}>
          <View style={styles.sectionHeader}>
            <Icon name="receipt" size={24} color="#e91e63" />
            <Text style={styles.sectionTitle}>Resumen del Pedido</Text>
          </View>
          
          <View style={styles.itemsList}>
            {cart.items.map((item) => (
              <View key={item.idDetalle} style={styles.itemRow}>
                <View style={styles.itemInfo}>
                  <Text style={styles.itemQuantity}>{item.cantidad}x</Text>
                  <Text style={styles.itemName} numberOfLines={1}>{item.nombreProducto}</Text>
                </View>
                <Text style={styles.itemPrice}>{formatPrice(item.subtotal)}</Text>
              </View>
            ))}
          </View>

          <View style={styles.divider} />

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryValue}>{formatPrice(cart.total)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Envío</Text>
            <Text style={styles.shippingFree}>Gratis</Text>
          </View>
          
          <View style={styles.divider} />
          
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>{formatPrice(cart.total)}</Text>
          </View>

          {selectedPayment && (
            <View style={[styles.selectedPaymentBadge, { backgroundColor: getPaymentColor(selectedPayment.tipo) + '20' }]}>
              <Icon name={selectedPayment.icon || 'payment'} size={16} color={getPaymentColor(selectedPayment.tipo)} />
              <Text style={[styles.selectedPaymentText, { color: getPaymentColor(selectedPayment.tipo) }]}>
                Pagar con {selectedPayment.tipo}
              </Text>
            </View>
          )}

          <TouchableOpacity style={styles.continueButton} onPress={handleContinue}>
            <Text style={styles.continueButtonText}>
              {selectedPayment ? 'Continuar al Pago' : 'Seleccionar Método de Pago'}
            </Text>
            <Icon name="chevron-right" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  scrollContent: { paddingBottom: 40 },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  emptyTitle: { fontSize: 24, fontWeight: 'bold', marginTop: 16, marginBottom: 8, color: '#333' },
  emptyText: { fontSize: 14, color: '#999', marginBottom: 24 },
  shopButton: { backgroundColor: '#e91e63', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 25 },
  shopButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  
  // Progreso
  progressContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40, marginVertical: 20 },
  progressStep: { alignItems: 'center' },
  progressStepActive: { opacity: 1 },
  progressCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#e0e0e0', justifyContent: 'center', alignItems: 'center', marginBottom: 4 },
  progressCircleActive: { backgroundColor: '#e91e63' },
  progressNumber: { fontSize: 14, color: '#999', fontWeight: '600' },
  progressNumberActive: { color: '#fff' },
  progressLabel: { fontSize: 12, color: '#999' },
  progressLabelActive: { color: '#e91e63', fontWeight: '500' },
  progressLine: { flex: 1, height: 2, backgroundColor: '#e0e0e0', marginHorizontal: 8 },
  
  // Secciones
  section: { backgroundColor: '#fff', borderRadius: 16, marginHorizontal: 16, marginBottom: 16, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, gap: 8 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  
  // Inputs
  inputGroup: { marginBottom: 16 },
  inputLabel: { fontSize: 14, fontWeight: '500', color: '#666', marginBottom: 6 },
  required: { color: '#f44336' },
  inputContainer: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 12, paddingHorizontal: 12, backgroundColor: '#fff', height: 48 },
  inputContainerError: { borderColor: '#f44336' },
  inputIcon: { marginRight: 8 },
  input: { flex: 1, fontSize: 14, color: '#333', paddingVertical: 12 },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  errorText: { color: '#f44336', fontSize: 11, marginTop: 4, marginLeft: 8 },
  
  // Métodos de pago
  paymentCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1.5, borderColor: '#e0e0e0', borderRadius: 12, padding: 12, marginBottom: 12 },
  paymentLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  paymentIcon: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
  paymentTitle: { fontSize: 15, fontWeight: '600', color: '#333' },
  paymentDesc: { fontSize: 11, color: '#999', marginTop: 2 },
  radioCircle: { width: 20, height: 20, borderRadius: 10, borderWidth: 2 },
  
  // Resumen
  summarySection: { backgroundColor: '#fff', borderRadius: 16, marginHorizontal: 16, marginBottom: 16, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  itemsList: { marginBottom: 12 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  itemInfo: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 8 },
  itemQuantity: { fontSize: 14, color: '#666', fontWeight: '500', minWidth: 35 },
  itemName: { fontSize: 14, color: '#333', flex: 1 },
  itemPrice: { fontSize: 14, fontWeight: '500', color: '#e91e63' },
  divider: { height: 1, backgroundColor: '#f0f0f0', marginVertical: 12 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  summaryLabel: { fontSize: 14, color: '#666' },
  summaryValue: { fontSize: 14, color: '#333' },
  shippingFree: { fontSize: 14, color: '#4caf50', fontWeight: '500' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  totalLabel: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  totalValue: { fontSize: 24, fontWeight: 'bold', color: '#e91e63' },
  selectedPaymentBadge: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 10, borderRadius: 12, marginTop: 16 },
  selectedPaymentText: { fontSize: 14, fontWeight: '600' },
  continueButton: { backgroundColor: '#e91e63', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, paddingVertical: 16, borderRadius: 14, marginTop: 16, shadowColor: '#e91e63', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  continueButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});

export default CheckoutScreen;