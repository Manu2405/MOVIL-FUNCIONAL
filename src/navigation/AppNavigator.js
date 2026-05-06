import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { useAuth } from '../contexts/AuthContext';
import { ActivityIndicator, View, TouchableOpacity, Text } from 'react-native';
import { MaterialIcons as Icon } from '@expo/vector-icons';

import AuthNavigator from './AuthNavigator';
import MainTabNavigator from './MainTabNavigator';
import ProductDetailScreen from '../screens/products/ProductDetailScreen';
import CheckoutScreen from '../screens/checkout/CheckoutScreen';
import CardPaymentScreen from '../screens/checkout/CardPaymentScreen';
import QRPaymentScreen from '../screens/checkout/QRPaymentScreen';
import CashPaymentScreen from '../screens/checkout/CashPaymentScreen';

const Stack = createStackNavigator();

// Componente de header personalizado para pantallas de pago
const PaymentHeader = ({ navigation, title }) => {
  return (
    <View style={{ 
      flexDirection: 'row', 
      alignItems: 'center', 
      height: 56, 
      backgroundColor: '#e91e63',
      paddingHorizontal: 16,
      elevation: 4,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.2,
    }}>
      <TouchableOpacity 
        onPress={() => navigation.popToTop()} // Va directo al Main
        style={{ padding: 8 }}
      >
        <Icon name="close" size={24} color="#fff" />
      </TouchableOpacity>
      <Text style={{ 
        flex: 1, 
        fontSize: 18, 
        fontWeight: 'bold', 
        color: '#fff', 
        textAlign: 'center',
        marginRight: 40
      }}>
        {title}
      </Text>
    </View>
  );
};

const AppNavigator = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#e91e63" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!isAuthenticated ? (
          <Stack.Screen name="Auth" component={AuthNavigator} />
        ) : (
          <>
            <Stack.Screen name="Main" component={MainTabNavigator} />
            <Stack.Screen 
              name="ProductDetail" 
              component={ProductDetailScreen} 
              options={{ 
                headerShown: true, 
                title: 'Detalle del Producto', 
                headerTintColor: '#e91e63',
                headerBackTitleVisible: false,
              }} 
            />
            <Stack.Screen 
              name="Checkout" 
              component={CheckoutScreen} 
              options={{ 
                headerShown: true, 
                title: 'Checkout', 
                headerTintColor: '#e91e63',
                headerBackTitleVisible: false,
              }} 
            />
            <Stack.Screen 
              name="CardPayment" 
              component={CardPaymentScreen} 
              options={{ 
                headerShown: false, // Deshabilitamos el header por defecto
              }} 
            />
            <Stack.Screen 
              name="QRPayment" 
              component={QRPaymentScreen} 
              options={{ 
                headerShown: false, // Deshabilitamos el header por defecto
              }} 
            />
            <Stack.Screen 
              name="CashPayment" 
              component={CashPaymentScreen} 
              options={{ 
                headerShown: false, // Deshabilitamos el header por defecto
              }} 
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;