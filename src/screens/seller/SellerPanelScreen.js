import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
  Dimensions,
  Platform,
} from 'react-native';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../api/client';
import ProductModal from '../../components/ProductModal';

const { width, height } = Dimensions.get('window');

const SellerPanelScreen = () => {
  const { user } = useAuth();
  const [productos, setProductos] = useState([]);
  const [ventas, setVentas] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('products');
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'products') {
        const [productosRes, categoriasRes] = await Promise.all([
          api.get('/Productos'),
          api.get('/Categorias')
        ]);
        setProductos(productosRes.data);
        setCategorias(categoriasRes.data);
      } else if (activeTab === 'sales') {
        const ventasRes = await api.get('/Ventas');
        setVentas(ventasRes.data);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };


    // Reemplaza la función handleDeleteProduct con esta:
    const handleDeleteProduct = (id) => {
    Alert.alert(
        'Eliminar producto',
        '¿Estás seguro de eliminar este producto?',
        [
        { text: 'Cancelar', style: 'cancel' },
        {
            text: 'Eliminar',
            style: 'destructive',
            onPress: async () => {
            try {
                setLoading(true);
                await api.delete(`/Productos/${id}`);
                Alert.alert('Éxito', 'Producto eliminado correctamente');
                fetchData(); // Recargar la lista
            } catch (error) {
                console.error('Error al eliminar:', error.response?.data);
                Alert.alert('Error', error.response?.data?.message || 'No se pudo eliminar el producto');
            } finally {
                setLoading(false);
            }
            },
        },
        ]
    );
    };

  const handleUpdateStatus = async (id, newStatus) => {
    try {
      await api.patch(`/Ventas/${id}/estado?estado=${newStatus}`);
      fetchData();
    } catch (error) {
      Alert.alert('Error', 'No se pudo actualizar el estado');
    }
  };

  const formatPrice = (price) => `Bs ${parseFloat(price).toFixed(2)}`;

  const getStatusColor = (status) => {
    switch(status) {
      case 'Pendiente': return '#ff9800';
      case 'Enviado': return '#2196f3';
      case 'Entregado': return '#4caf50';
      default: return '#999';
    }
  };

  const stats = {
    totalProducts: productos.length,
    lowStock: productos.filter(p => p.stock < 10).length,
    totalSales: ventas.reduce((sum, v) => sum + v.total, 0),
    pendingOrders: ventas.filter(v => v.estado === 'Pendiente').length,
  };

  const tabs = [
    { id: 'products', name: 'Mis Productos', icon: 'store' },
    { id: 'sales', name: 'Mis Ventas', icon: 'receipt' },
    { id: 'stats', name: 'Estadísticas', icon: 'trending-up' },
  ];

  const renderProduct = ({ item }) => (
    <View style={styles.productCard}>
      <View style={styles.productInfo}>
        <Text style={styles.productName} numberOfLines={1}>{item.nombre}</Text>
        <Text style={styles.productPrice}>{formatPrice(item.precio)}</Text>
        <Text style={[styles.productStock, item.stock < 10 && styles.lowStockText]}>
          Stock: {item.stock}
        </Text>
      </View>
      <View style={styles.productActions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.editButton]}
          onPress={() => {
            setEditingProduct(item);
            setShowProductModal(true);
          }}
        >
          <Icon name="edit" size={width > 400 ? 20 : 18} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.deleteButton]}
          onPress={() => handleDeleteProduct(item.idProducto)}
        >
          <Icon name="delete" size={width > 400 ? 20 : 18} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderSale = ({ item }) => (
    <View style={styles.saleCard}>
      <View style={styles.saleHeader}>
        <Text style={styles.saleId}>Pedido #{item.idVenta}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.estado) + '20' }]}>
          <Text style={[styles.statusText, { color: getStatusColor(item.estado) }]}>{item.estado}</Text>
        </View>
      </View>
      <Text style={styles.saleDate}>{new Date(item.fecha).toLocaleDateString()}</Text>
      <Text style={styles.saleTotal}>Total: {formatPrice(item.total)}</Text>
      <View style={styles.saleActions}>
        {item.estado === 'Pendiente' && (
          <TouchableOpacity
            style={styles.saleButton}
            onPress={() => handleUpdateStatus(item.idVenta, 'Enviado')}
          >
            <Text style={styles.saleButtonText}>Marcar como Enviado</Text>
          </TouchableOpacity>
        )}
        {item.estado === 'Enviado' && (
          <TouchableOpacity
            style={styles.saleButton}
            onPress={() => handleUpdateStatus(item.idVenta, 'Entregado')}
          >
            <Text style={styles.saleButtonText}>Marcar como Entregado</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  const StatsCard = () => (
    <View style={styles.statsContainer}>
      <View style={styles.statCard}>
        <Icon name="store" size={width > 400 ? 32 : 28} color="#e91e63" />
        <Text style={styles.statValue}>{stats.totalProducts}</Text>
        <Text style={styles.statLabel}>Productos</Text>
      </View>
      <View style={styles.statCard}>
        <Icon name="warning" size={width > 400 ? 32 : 28} color="#ff9800" />
        <Text style={styles.statValue}>{stats.lowStock}</Text>
        <Text style={styles.statLabel}>Stock Bajo</Text>
      </View>
      <View style={styles.statCard}>
        <Icon name="attach-money" size={width > 400 ? 32 : 28} color="#4caf50" />
        <Text style={styles.statValue}>{formatPrice(stats.totalSales)}</Text>
        <Text style={styles.statLabel}>Ventas</Text>
      </View>
      <View style={styles.statCard}>
        <Icon name="pending" size={width > 400 ? 32 : 28} color="#2196f3" />
        <Text style={styles.statValue}>{stats.pendingOrders}</Text>
        <Text style={styles.statLabel}>Pendientes</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Panel del Vendedor</Text>
        <Text style={styles.subtitle}>Bienvenido, {user?.nombre}</Text>
      </View>

      <View style={styles.tabs}>
        {tabs.map((tab) => (
          <TouchableOpacity
            key={tab.id}
            style={[styles.tab, activeTab === tab.id && styles.activeTab]}
            onPress={() => setActiveTab(tab.id)}
          >
            <Icon name={tab.icon} size={width > 400 ? 20 : 18} color={activeTab === tab.id ? '#e91e63' : '#999'} />
            <Text style={[styles.tabText, activeTab === tab.id && styles.activeTabText]}>
              {tab.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#e91e63" style={styles.loader} />
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {activeTab === 'products' && (
            <View style={styles.content}>
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => {
                  setEditingProduct(null);
                  setShowProductModal(true);
                }}
              >
                <Icon name="add" size={width > 400 ? 20 : 18} color="#fff" />
                <Text style={styles.addButtonText}>Nuevo Producto</Text>
              </TouchableOpacity>
              <FlatList
                data={productos}
                renderItem={renderProduct}
                keyExtractor={(item) => item.idProducto.toString()}
                scrollEnabled={false}
              />
            </View>
          )}

          {activeTab === 'sales' && (
            <View style={styles.content}>
              <FlatList
                data={ventas}
                renderItem={renderSale}
                keyExtractor={(item) => item.idVenta.toString()}
                scrollEnabled={false}
              />
              {ventas.length === 0 && (
                <View style={styles.emptyContainer}>
                  <Icon name="receipt" size={48} color="#ccc" />
                  <Text style={styles.emptyText}>No hay ventas registradas</Text>
                </View>
              )}
            </View>
          )}

          {activeTab === 'stats' && (
            <View style={styles.content}>
              <StatsCard />
              <View style={styles.tipsContainer}>
                <Text style={styles.tipsTitle}>Consejos para vendedores</Text>
                <View style={styles.tipItem}>
                  <Icon name="check-circle" size={width > 400 ? 20 : 18} color="#4caf50" />
                  <Text style={styles.tipText}>Mantén tu inventario actualizado</Text>
                </View>
                <View style={styles.tipItem}>
                  <Icon name="check-circle" size={width > 400 ? 20 : 18} color="#4caf50" />
                  <Text style={styles.tipText}>Revisa los productos con stock bajo</Text>
                </View>
                <View style={styles.tipItem}>
                  <Icon name="check-circle" size={width > 400 ? 20 : 18} color="#4caf50" />
                  <Text style={styles.tipText}>Procesa los pedidos pendientes rápidamente</Text>
                </View>
                <View style={styles.tipItem}>
                  <Icon name="check-circle" size={width > 400 ? 20 : 18} color="#4caf50" />
                  <Text style={styles.tipText}>Agrega nuevos productos regularmente</Text>
                </View>
              </View>
            </View>
          )}
        </ScrollView>
      )}

      <ProductModal
        visible={showProductModal}
        onClose={() => {
          setShowProductModal(false);
          setEditingProduct(null);
        }}
        editingProduct={editingProduct}
        onRefresh={fetchData}
        categorias={categorias}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  scrollContent: { paddingBottom: Platform.OS === 'ios' ? 40 : 30 },
  
  header: { 
    backgroundColor: '#fff', 
    paddingTop: Platform.OS === 'ios' ? 50 : 40, 
    paddingHorizontal: width > 400 ? 24 : 20, 
    paddingBottom: 16, 
    borderBottomWidth: 1, 
    borderBottomColor: '#eee' 
  },
  title: { fontSize: width > 400 ? 24 : 20, fontWeight: 'bold', color: '#333' },
  subtitle: { fontSize: 14, color: '#999', marginTop: 4 },
  
  tabs: { 
    flexDirection: 'row', 
    backgroundColor: '#fff', 
    paddingHorizontal: width > 400 ? 20 : 16, 
    paddingVertical: 12, 
    gap: width > 400 ? 24 : 16 
  },
  tab: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 8, 
    paddingVertical: 10, 
    paddingHorizontal: 4 
  },
  activeTab: { borderBottomWidth: 2, borderBottomColor: '#e91e63' },
  tabText: { fontSize: width > 400 ? 14 : 12, color: '#999' },
  activeTabText: { color: '#e91e63', fontWeight: '500' },
  
  content: { padding: width > 400 ? 20 : 16 },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  
  addButton: { 
    flexDirection: 'row', 
    backgroundColor: '#e91e63', 
    padding: width > 400 ? 14 : 12, 
    borderRadius: 12, 
    justifyContent: 'center', 
    alignItems: 'center', 
    gap: 8, 
    marginBottom: 16,
    shadowColor: '#e91e63',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3
  },
  addButtonText: { color: '#fff', fontSize: width > 400 ? 16 : 14, fontWeight: '600' },
  
  productCard: { 
    flexDirection: 'row', 
    backgroundColor: '#fff', 
    borderRadius: 12, 
    padding: width > 400 ? 16 : 12, 
    marginBottom: 12, 
    justifyContent: 'space-between', 
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1
  },
  productInfo: { flex: 1, marginRight: 12 },
  productName: { fontSize: width > 400 ? 16 : 14, fontWeight: '500', marginBottom: 4 },
  productPrice: { fontSize: width > 400 ? 14 : 13, color: '#e91e63', marginBottom: 2 },
  productStock: { fontSize: 12, color: '#666' },
  lowStockText: { color: '#ff9800', fontWeight: '500' },
  productActions: { flexDirection: 'row', gap: 8 },
  actionButton: { 
    width: width > 400 ? 36 : 32, 
    height: width > 400 ? 36 : 32, 
    borderRadius: width > 400 ? 18 : 16, 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  editButton: { backgroundColor: '#4caf50' },
  deleteButton: { backgroundColor: '#f44336' },
  
  saleCard: { 
    backgroundColor: '#fff', 
    borderRadius: 12, 
    padding: width > 400 ? 16 : 12, 
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1
  },
  saleHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap' },
  saleId: { fontSize: width > 400 ? 14 : 13, fontWeight: '500' },
  statusBadge: { paddingHorizontal: width > 400 ? 10 : 8, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: width > 400 ? 12 : 11, fontWeight: '500' },
  saleDate: { fontSize: width > 400 ? 12 : 11, color: '#999', marginBottom: 8 },
  saleTotal: { fontSize: width > 400 ? 16 : 14, fontWeight: 'bold', color: '#e91e63', marginBottom: 8 },
  saleActions: { flexDirection: 'row', gap: 12, marginTop: 8, flexWrap: 'wrap' },
  saleButton: { 
    backgroundColor: '#e91e63', 
    paddingHorizontal: width > 400 ? 14 : 12, 
    paddingVertical: width > 400 ? 8 : 6, 
    borderRadius: 8 
  },
  saleButtonText: { color: '#fff', fontSize: width > 400 ? 12 : 11, fontWeight: '500' },
  
  statsContainer: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    gap: width > 400 ? 14 : 10, 
    marginBottom: 20 
  },
  statCard: { 
    flex: 1, 
    minWidth: width > 400 ? '45%' : '44%', 
    backgroundColor: '#fff', 
    borderRadius: 12, 
    padding: width > 400 ? 16 : 12, 
    alignItems: 'center', 
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1
  },
  statValue: { fontSize: width > 400 ? 24 : 20, fontWeight: 'bold', color: '#333' },
  statLabel: { fontSize: width > 400 ? 12 : 11, color: '#999' },
  
  emptyContainer: { alignItems: 'center', paddingVertical: 60 },
  emptyText: { fontSize: 16, color: '#ccc', marginTop: 12 },
  
  tipsContainer: { 
    backgroundColor: '#fff', 
    borderRadius: 12, 
    padding: width > 400 ? 20 : 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1
  },
  tipsTitle: { fontSize: width > 400 ? 18 : 16, fontWeight: 'bold', marginBottom: 16 },
  tipItem: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12, flexWrap: 'wrap' },
  tipText: { fontSize: width > 400 ? 14 : 13, color: '#666', flex: 1 },
});

export default SellerPanelScreen;