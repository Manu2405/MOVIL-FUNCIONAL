import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import { useCart } from '../../contexts/CartContext';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../api/client';

const ProductDetailScreen = ({ route, navigation }) => {
  const { productId } = route.params;
  const [producto, setProducto] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const { addToCart } = useCart();
  const { isAuthenticated, isVendedor } = useAuth();

  useEffect(() => {
    fetchProduct();
  }, [productId]);

  const fetchProduct = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/Productos/${productId}`);
      setProducto(response.data);
    } catch (error) {
      console.error('Error fetching product:', error);
      Alert.alert('Error', 'Producto no encontrado');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      Alert.alert('Inicia sesión', 'Debes iniciar sesión para agregar productos al carrito');
      navigation.navigate('Login');
      return;
    }
    if (!isVendedor) {
      await addToCart(producto.idProducto, quantity);
    } else {
      Alert.alert('Info', 'Los vendedores no pueden comprar productos');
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

  if (!producto) return null;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <Image source={{ uri: producto.imagenUrl || 'https://via.placeholder.com/400' }} style={styles.image} />
      
      <View style={styles.content}>
        <Text style={styles.brand}>{producto.marca || 'Sin marca'}</Text>
        <Text style={styles.name}>{producto.nombre}</Text>
        
        <View style={styles.ratingContainer}>
          <View style={styles.rating}>
            {[...Array(5)].map((_, i) => (
              <Icon key={i} name="star" size={18} color="#ffc107" />
            ))}
          </View>
          <Text style={styles.ratingText}>(150 reseñas)</Text>
        </View>

        <View style={styles.priceContainer}>
          <Text style={styles.price}>{formatPrice(producto.precio)}</Text>
          {producto.stock > 0 && (
            <Text style={styles.stock}>✓ En stock ({producto.stock} unidades)</Text>
          )}
        </View>

        <Text style={styles.description}>
          {producto.descripcion || 'Producto de alta calidad para el cuidado y belleza. Formulado con ingredientes premium para obtener los mejores resultados.'}
        </Text>

        {/* Quantity Selector */}
        {!isVendedor && (
          <View style={styles.quantityContainer}>
            <Text style={styles.quantityLabel}>Cantidad:</Text>
            <View style={styles.quantitySelector}>
              <TouchableOpacity
                style={styles.quantityButton}
                onPress={() => setQuantity(Math.max(1, quantity - 1))}
              >
                <Icon name="remove" size={20} color="#e91e63" />
              </TouchableOpacity>
              <Text style={styles.quantity}>{quantity}</Text>
              <TouchableOpacity
                style={styles.quantityButton}
                onPress={() => setQuantity(Math.min(producto.stock, quantity + 1))}
              >
                <Icon name="add" size={20} color="#e91e63" />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Action Buttons */}
        <View style={styles.actions}>
          {!isVendedor ? (
            <TouchableOpacity
              style={[styles.addToCartButton, producto.stock === 0 && styles.disabledButton]}
              onPress={handleAddToCart}
              disabled={producto.stock === 0}
            >
              <Icon name="shopping-cart" size={20} color="#fff" />
              <Text style={styles.addToCartText}>Agregar al Carrito</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.vendorMessage}>
              <Text style={styles.vendorMessageText}>Modo vendedor - No puedes comprar</Text>
            </View>
          )}
          <TouchableOpacity style={styles.favoriteButton}>
            <Icon name="favorite-border" size={24} color="#e91e63" />
          </TouchableOpacity>
        </View>

        {/* Features */}
        <View style={styles.features}>
          <View style={styles.feature}>
            <Icon name="local-shipping" size={20} color="#e91e63" />
            <Text style={styles.featureText}>Envío gratis a partir de Bs. 150</Text>
          </View>
          <View style={styles.feature}>
            <Icon name="verified" size={20} color="#e91e63" />
            <Text style={styles.featureText}>Producto 100% original</Text>
          </View>
          <View style={styles.feature}>
            <Icon name="replay" size={20} color="#e91e63" />
            <Text style={styles.featureText}>Devoluciones hasta 30 días</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  image: { width: '100%', height: 400, resizeMode: 'cover' },
  content: { padding: 20 },
  brand: { fontSize: 14, color: '#999', marginBottom: 4 },
  name: { fontSize: 24, fontWeight: 'bold', color: '#333', marginBottom: 8 },
  ratingContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  rating: { flexDirection: 'row', marginRight: 8 },
  ratingText: { fontSize: 14, color: '#999' },
  priceContainer: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 16 },
  price: { fontSize: 32, fontWeight: 'bold', color: '#e91e63' },
  stock: { fontSize: 14, color: '#4caf50' },
  description: { fontSize: 14, color: '#666', lineHeight: 20, marginBottom: 20 },
  quantityContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  quantityLabel: { fontSize: 16, fontWeight: '500', marginRight: 16 },
  quantitySelector: { flexDirection: 'row', alignItems: 'center' },
  quantityButton: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: '#e91e63', justifyContent: 'center', alignItems: 'center' },
  quantity: { fontSize: 18, fontWeight: '600', marginHorizontal: 16 },
  actions: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  addToCartButton: { flex: 1, backgroundColor: '#e91e63', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 14, borderRadius: 12, gap: 8 },
  addToCartText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  disabledButton: { backgroundColor: '#ccc' },
  favoriteButton: { width: 50, height: 50, borderRadius: 12, borderWidth: 1, borderColor: '#e91e63', justifyContent: 'center', alignItems: 'center' },
  vendorMessage: { flex: 1, backgroundColor: '#f0f0f0', paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  vendorMessageText: { color: '#999', fontSize: 14 },
  features: { borderTopWidth: 1, borderTopColor: '#eee', paddingTop: 20 },
  feature: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 12 },
  featureText: { fontSize: 14, color: '#666' },
});

export default ProductDetailScreen;