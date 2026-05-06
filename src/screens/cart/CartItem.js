import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import { useCart } from '../../contexts/CartContext';

const CartItem = ({ item }) => {
  const { updateQuantity, removeItem } = useCart();

  const formatPrice = (price) => `Bs ${price.toFixed(2)}`;

  return (
    <View style={styles.container}>
      <Image source={{ uri: item.imagenUrl || 'https://via.placeholder.com/80' }} style={styles.image} />
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>{item.nombreProducto}</Text>
        <Text style={styles.price}>{formatPrice(item.precioUnitario)}</Text>
        <View style={styles.quantityContainer}>
          <TouchableOpacity
            style={styles.quantityButton}
            onPress={() => updateQuantity(item.idDetalle, item.cantidad - 1)}
          >
            <Icon name="remove" size={16} color="#e91e63" />
          </TouchableOpacity>
          <Text style={styles.quantity}>{item.cantidad}</Text>
          <TouchableOpacity
            style={styles.quantityButton}
            onPress={() => updateQuantity(item.idDetalle, item.cantidad + 1)}
          >
            <Icon name="add" size={16} color="#e91e63" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.deleteButton} onPress={() => removeItem(item.idDetalle)}>
            <Icon name="delete-outline" size={20} color="#f44336" />
          </TouchableOpacity>
        </View>
      </View>
      <Text style={styles.subtotal}>{formatPrice(item.subtotal)}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 16, marginBottom: 12, padding: 14, elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6 },
  image: { width: 86, height: 86, borderRadius: 10, marginRight: 12 },
  info: { flex: 1 },
  name: { fontSize: 14, fontWeight: '500', marginBottom: 4 },
  price: { fontSize: 12, color: '#999', marginBottom: 8 },
  quantityContainer: { flexDirection: 'row', alignItems: 'center' },
  quantityButton: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: '#e91e63', justifyContent: 'center', alignItems: 'center' },
  quantity: { fontSize: 14, fontWeight: '500', marginHorizontal: 12 },
  deleteButton: { marginLeft: 12 },
  subtotal: { fontSize: 16, fontWeight: 'bold', color: '#e91e63', alignSelf: 'center' },
});

export default CartItem;