import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';

import HomeScreen from '../screens/home/HomeScreen';
import ProductsScreen from '../screens/products/ProductsScreen';
import CartScreen from '../screens/cart/CartScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import SellerPanelScreen from '../screens/seller/SellerPanelScreen';

const Tab = createBottomTabNavigator();

const MainTabNavigator = () => {
  const { isVendedor } = useAuth();
  const { getCartCount } = useCart();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;
          if (route.name === 'Home') iconName = 'home';
          else if (route.name === 'Products') iconName = 'store';
          else if (route.name === 'Cart') iconName = 'shopping-cart';
          else if (route.name === 'Profile') iconName = 'person';
          else if (route.name === 'SellerPanel') iconName = 'assessment';

          return <Icon name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#e91e63',
        tabBarInactiveTintColor: '#999',
        headerStyle: { backgroundColor: '#e91e63' },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: 'bold' },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: 'Inicio' }} />
      <Tab.Screen name="Products" component={ProductsScreen} options={{ title: 'Productos' }} />
      <Tab.Screen 
        name="Cart" 
        component={CartScreen} 
        options={{ 
          title: 'Carrito',
          tabBarBadge: getCartCount() > 0 ? getCartCount() : null,
        }} 
      />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Mi Perfil' }} />
      {isVendedor && (
        <Tab.Screen name="SellerPanel" component={SellerPanelScreen} options={{ title: 'Panel Vendedor' }} />
      )}
    </Tab.Navigator>
  );
};

export default MainTabNavigator; 