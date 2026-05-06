import React, { createContext, useState, useContext, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import api from '../api/client';
import { useAuth } from './AuthContext';
import Toast from 'react-native-toast-message';

const CartContext = createContext({});

export const useCart = () => useContext(CartContext);

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(false);
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      fetchCart();
    } else {
      loadLocalCart();
    }
  }, [isAuthenticated]);

  const loadLocalCart = async () => {
    try {
      const localCart = await SecureStore.getItemAsync('localCart');
      if (localCart) {
        setCart(JSON.parse(localCart));
      }
    } catch (error) {
      console.error('Error loading local cart:', error);
    }
  };

  const saveLocalCart = async (cartData) => {
    try {
      await SecureStore.setItemAsync('localCart', JSON.stringify(cartData));
    } catch (error) {
      console.error('Error saving local cart:', error);
    }
  };

  const fetchCart = async () => {
    setLoading(true);
    try {
      const response = await api.get('/Carrito');
      setCart(response.data);
      await saveLocalCart(response.data);
    } catch (error) {
      console.error('Error fetching cart:', error);
    } finally {
      setLoading(false);
    }
  };

  const addToCart = async (productId, quantity = 1) => {
    if (!isAuthenticated) {
      Toast.show({
        type: 'error',
        text1: 'Inicia sesión',
        text2: 'Debes iniciar sesión para agregar productos',
      });
      return false;
    }

    try {
      await api.post('/Carrito/add', { idProducto: productId, cantidad: quantity });
      await fetchCart();
      Toast.show({
        type: 'success',
        text1: '¡Agregado!',
        text2: 'Producto agregado al carrito',
        visibilityTime: 1500,
      });
      return true;
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.response?.data?.message || 'Error al agregar',
      });
      return false;
    }
  };

  const updateQuantity = async (itemId, quantity) => {
    try {
      await api.put('/Carrito/update', { idDetalle: itemId, cantidad: quantity });
      await fetchCart();
    } catch (error) {
      console.error('Error updating quantity:', error);
    }
  };

  const removeItem = async (itemId) => {
    try {
      await api.delete(`/Carrito/remove/${itemId}`);
      await fetchCart();
      Toast.show({
        type: 'success',
        text1: 'Eliminado',
        text2: 'Producto eliminado del carrito',
      });
    } catch (error) {
      console.error('Error removing item:', error);
    }
  };

  const clearCart = async () => {
    try {
      await api.delete('/Carrito/clear');
      setCart({ items: [], total: 0 });
      await saveLocalCart({ items: [], total: 0 });
    } catch (error) {
      console.error('Error clearing cart:', error);
    }
  };

  const getCartCount = () => {
    return cart.items?.reduce((sum, item) => sum + item.cantidad, 0) || 0;
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        fetchCart,
        getCartCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};