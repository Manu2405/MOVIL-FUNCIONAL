import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialIcons as Icon } from '@expo/vector-icons';

const ProductCard = ({ product, navigation }) => {
  const formatPrice = (price) => `Bs ${price.toFixed(2)}`;

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('ProductDetail', { productId: product.idProducto })}
      activeOpacity={0.9}
    >
      <Image source={{ uri: product.imagenUrl || 'https://via.placeholder.com/200' }} style={styles.image} />
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>{product.nombre}</Text>
        <Text style={styles.brand}>{product.marca || 'Sin marca'}</Text>
        <View style={styles.rating}>
          {[...Array(5)].map((_, i) => (
            <Icon key={i} name="star" size={14} color="#ffc107" />
          ))}
          <Text style={styles.ratingText}>(4.5)</Text>
        </View>
        <Text style={styles.price}>{formatPrice(product.precio)}</Text>
        {product.stock < 10 && product.stock > 0 && (
          <Text style={styles.lowStock}>¡Últimas unidades!</Text>
        )}
        {product.stock === 0 && (
          <Text style={styles.outOfStock}>Agotado</Text>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 18,
    margin: 8,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
  },
  image: { width: '100%', height: 180, resizeMode: 'cover' },
  info: { padding: 12 },
  name: { fontSize: 16, fontWeight: '600', marginBottom: 4 },
  brand: { fontSize: 12, color: '#999', marginBottom: 4 },
  rating: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  ratingText: { fontSize: 12, color: '#999', marginLeft: 4 },
  price: { fontSize: 18, fontWeight: 'bold', color: '#e91e63', marginBottom: 4 },
  lowStock: { fontSize: 10, color: '#ff9800', marginTop: 4 },
  outOfStock: { fontSize: 10, color: '#f44336', marginTop: 4 },
});

export default ProductCard;