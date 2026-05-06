import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  FlatList,
  Dimensions,
} from 'react-native';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import api from '../../api/client';

const { width } = Dimensions.get('window');

const HomeScreen = ({ navigation }) => {
  const [destacados, setDestacados] = useState([]);
  const [categorias, setCategorias] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [productosRes, categoriasRes] = await Promise.all([
        api.get('/Productos/destacados'),
        api.get('/Categorias')
      ]);
      setDestacados(productosRes.data);
      setCategorias(categoriasRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  const features = [
    { icon: 'local-shipping', title: 'Envío Rápido', color: '#2196f3' },
    { icon: 'verified', title: 'Productos Originales', color: '#4caf50' },
    { icon: 'credit-card', title: 'Pago Seguro', color: '#9c27b0' },
    { icon: 'attach-money', title: 'Mejor Precio', color: '#ff9800' },
  ];

  const renderProduct = ({ item }) => (
    <TouchableOpacity
      style={styles.productCard}
      onPress={() => navigation.navigate('ProductDetail', { productId: item.idProducto })}
    >
      <Image source={{ uri: item.imagenUrl || 'https://via.placeholder.com/200' }} style={styles.productImage} />
      <View style={styles.productInfo}>
        <Text style={styles.productName} numberOfLines={1}>{item.nombre}</Text>
        <Text style={styles.productPrice}>Bs {item.precio.toFixed(2)}</Text>
      </View>
    </TouchableOpacity>
  );

  const renderCategory = ({ item }) => (
    <TouchableOpacity
      style={styles.categoryCard}
      onPress={() => navigation.navigate('Products', { categoriaId: item.idCategoria })}
    >
      <View style={styles.categoryIconWrap}>
        <Text style={styles.categoryIcon}>
          {item.idCategoria === 1 && '💄'}
          {item.idCategoria === 2 && '🧴'}
          {item.idCategoria === 3 && '💇'}
          {item.idCategoria === 4 && '🌸'}
          {item.idCategoria === 5 && '🧼'}
          {item.idCategoria === 6 && '💅'}
        </Text>
      </View>
      <Text style={styles.categoryName}>{item.nombre}</Text>
    </TouchableOpacity>
  );

  return (
    <ScrollView showsVerticalScrollIndicator={false} style={styles.container}>
      {/* Hero Section - Sin LinearGradient */}
      <View style={styles.hero}>
        <View style={styles.heroBadge}>
          <Text style={styles.heroBadgeText}>Ecoment Belleza</Text>
        </View>
        <Text style={styles.heroTitle}>Belleza que Transforma</Text>
        <Text style={styles.heroSubtitle}>
          Descubre nuestra colección exclusiva de productos de belleza.
        </Text>
        <TouchableOpacity
          style={styles.heroButton}
          onPress={() => navigation.navigate('Products')}
        >
          <Text style={styles.heroButtonText}>Explorar Productos</Text>
          <Icon name="arrow-forward" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Features */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>¿Por qué Elegirnos?</Text>
        <View style={styles.featuresGrid}>
          {features.map((feature, index) => (
            <View key={index} style={styles.featureCard}>
              <View style={[styles.featureIcon, { backgroundColor: feature.color + '20' }]}>
                <Icon name={feature.icon} size={28} color={feature.color} />
              </View>
              <Text style={styles.featureTitle}>{feature.title}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Categorías */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Categorías</Text>
        <FlatList
          data={categorias}
          renderItem={renderCategory}
          keyExtractor={(item) => item.idCategoria.toString()}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesList}
        />
      </View>

      {/* Productos Destacados */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>✨ Productos Destacados</Text>
        <FlatList
          data={destacados}
          renderItem={renderProduct}
          keyExtractor={(item) => item.idProducto.toString()}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.productsList}
        />
        {destacados.length === 0 && (
          <Text style={styles.emptyText}>Cargando productos destacados...</Text>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  hero: {
    backgroundColor: '#e91e63',
    padding: 30,
    alignItems: 'center',
    marginBottom: 10,
  },
  heroBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 16,
  },
  heroBadgeText: { color: '#fff', fontWeight: '600', fontSize: 12 },
  heroTitle: { fontSize: 28, fontWeight: 'bold', color: '#fff', textAlign: 'center', marginBottom: 10 },
  heroSubtitle: { fontSize: 14, color: '#fff', opacity: 0.9, textAlign: 'center', marginBottom: 20 },
  heroButton: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    alignItems: 'center',
    gap: 8,
  },
  heroButtonText: { color: '#e91e63', fontSize: 16, fontWeight: '600' },
  section: { padding: 16 },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 16, color: '#333' },
  featuresGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  featureCard: { width: (width - 48) / 2, alignItems: 'center', marginBottom: 16 },
  featureIcon: { width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  featureTitle: { fontSize: 14, fontWeight: '500', textAlign: 'center' },
  categoriesList: { paddingRight: 16 },
  categoryCard: { alignItems: 'center', marginRight: 16, width: 80 },
  categoryIconWrap: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#f0f0f0', justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  categoryIcon: { fontSize: 30 },
  categoryName: { fontSize: 12, textAlign: 'center', color: '#666' },
  productsList: { paddingRight: 16 },
  productCard: { width: 160, backgroundColor: '#fff', borderRadius: 12, marginRight: 16, overflow: 'hidden', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
  productImage: { width: 160, height: 160, resizeMode: 'cover' },
  productInfo: { padding: 12 },
  productName: { fontSize: 14, fontWeight: '500', marginBottom: 4 },
  productPrice: { fontSize: 16, fontWeight: 'bold', color: '#e91e63' },
  emptyText: { marginTop: 20, textAlign: 'center', color: '#999' },
});

export default HomeScreen;