import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Modal,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import api from '../../api/client';
import ProductCard from './ProductCard';

const ProductsScreen = ({ navigation, route }) => {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoria, setSelectedCategoria] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [priceRange, setPriceRange] = useState({ min: 0, max: 1000 });

  useEffect(() => {
    const categoriaId = route.params?.categoriaId;
    if (categoriaId) {
      setSelectedCategoria(categoriaId);
    }
    fetchData();
  }, [route.params]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [productosRes, categoriasRes] = await Promise.all([
        api.get('/Productos'),
        api.get('/Categorias')
      ]);
      setProductos(productosRes.data);
      setCategorias(categoriasRes.data);
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredProducts = productos.filter(producto => {
    const matchesSearch = producto.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (producto.marca && producto.marca.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategoria = !selectedCategoria || producto.idCategoria === selectedCategoria;
    const matchesPrice = producto.precio >= priceRange.min && producto.precio <= priceRange.max;
    return matchesSearch && matchesCategoria && matchesPrice;
  });

  const FilterModal = () => (
    <Modal visible={showFilters} animationType="slide" transparent>
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Filtros</Text>
            <TouchableOpacity onPress={() => setShowFilters(false)}>
              <Icon name="close" size={24} color="#333" />
            </TouchableOpacity>
          </View>

          <ScrollView>
            <Text style={styles.filterTitle}>Categorías</Text>
            <View style={styles.categoriesList}>
              <TouchableOpacity
                style={[styles.categoryChip, !selectedCategoria && styles.categoryChipActive]}
                onPress={() => setSelectedCategoria(null)}
              >
                <Text style={[styles.categoryChipText, !selectedCategoria && styles.categoryChipTextActive]}>Todas</Text>
              </TouchableOpacity>
              {categorias.map(cat => (
                <TouchableOpacity
                  key={cat.idCategoria}
                  style={[styles.categoryChip, selectedCategoria === cat.idCategoria && styles.categoryChipActive]}
                  onPress={() => setSelectedCategoria(cat.idCategoria)}
                >
                  <Text style={[styles.categoryChipText, selectedCategoria === cat.idCategoria && styles.categoryChipTextActive]}>
                    {cat.nombre}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.filterTitle}>Rango de Precio</Text>
            <View style={styles.priceRange}>
              <Text>Mínimo: Bs {priceRange.min}</Text>
              <Text>Máximo: Bs {priceRange.max}</Text>
            </View>
          </ScrollView>

          <TouchableOpacity style={styles.applyButton} onPress={() => setShowFilters(false)}>
            <Text style={styles.applyButtonText}>Aplicar Filtros</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#e91e63', '#9c27b0', '#2196f3']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <Text style={styles.headerTitle}>Productos</Text>
        <Text style={styles.headerSubtitle}>Encuentra todo para tu rutina de belleza</Text>
      </LinearGradient>

      <View style={styles.searchBar}>
        <Icon name="search" size={20} color="#999" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar productos..."
          value={searchTerm}
          onChangeText={setSearchTerm}
        />
        <TouchableOpacity onPress={() => setShowFilters(true)} style={styles.filterButton}>
          <Icon name="filter-list" size={24} color="#e91e63" />
        </TouchableOpacity>
      </View>

      <FilterModal />

      {loading ? (
        <ActivityIndicator size="large" color="#e91e63" style={styles.loader} />
      ) : (
        <>
          <Text style={styles.resultsText}>Mostrando {filteredProducts.length} productos</Text>
          <FlatList
            data={filteredProducts}
            renderItem={({ item }) => <ProductCard product={item} navigation={navigation} />}
            keyExtractor={(item) => item.idProducto.toString()}
            numColumns={2}
            columnWrapperStyle={styles.productRow}
            contentContainerStyle={styles.productList}
            showsVerticalScrollIndicator={false}
          />
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f5f7' },
  header: {
    paddingTop: 18,
    paddingBottom: 24,
    paddingHorizontal: 18,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
  },
  headerTitle: { fontSize: 24, fontWeight: '700', color: '#fff' },
  headerSubtitle: { marginTop: 4, fontSize: 13, color: '#fce4ec' },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', marginHorizontal: 16, marginTop: -14, marginBottom: 10, paddingHorizontal: 12, borderRadius: 14, elevation: 2 },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 16 },
  filterButton: { padding: 8 },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  resultsText: { marginHorizontal: 16, marginBottom: 8, color: '#666', fontSize: 12, fontWeight: '500' },
  productRow: { justifyContent: 'space-between', paddingHorizontal: 8 },
  productList: { paddingBottom: 20 },
  modalContainer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '80%', padding: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: 'bold' },
  filterTitle: { fontSize: 16, fontWeight: '600', marginTop: 16, marginBottom: 12 },
  categoriesList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  categoryChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#f0f0f0', marginRight: 8, marginBottom: 8 },
  categoryChipActive: { backgroundColor: '#e91e63' },
  categoryChipText: { color: '#666' },
  categoryChipTextActive: { color: '#fff' },
  priceRange: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  applyButton: { backgroundColor: '#e91e63', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 20 },
  applyButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});

export default ProductsScreen;