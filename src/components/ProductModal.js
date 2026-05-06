import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Image,
  Alert,
} from 'react-native';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import api from '../api/client';

const ProductModal = ({ visible, onClose, editingProduct, onRefresh, categorias }) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    precio: '',
    stock: '',
    marca: '',
    idCategoria: '',
  });
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  useEffect(() => {
    if (editingProduct) {
      setFormData({
        nombre: editingProduct.nombre || '',
        descripcion: editingProduct.descripcion || '',
        precio: editingProduct.precio?.toString() || '',
        stock: editingProduct.stock?.toString() || '',
        marca: editingProduct.marca || '',
        idCategoria: editingProduct.idCategoria?.toString() || '',
      });
      setImagePreview(editingProduct.imagenUrl || null);
    } else {
      resetForm();
    }
  }, [editingProduct]);

  const resetForm = () => {
    setFormData({
      nombre: '',
      descripcion: '',
      precio: '',
      stock: '',
      marca: '',
      idCategoria: '',
    });
    setImage(null);
    setImagePreview(null);
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso denegado', 'Necesitamos permisos para acceder a tus fotos');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      const uri = result.assets[0].uri;
      const filename = uri.split('/').pop();
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : 'image/jpeg';
      
      setImage({
        uri: uri,
        type: type,
        name: filename || 'product.jpg',
      });
      setImagePreview(uri);
    }
  };

  const handleSubmit = async () => {
    // Validaciones
    if (!formData.nombre.trim()) {
      Alert.alert('Error', 'El nombre del producto es requerido');
      return;
    }
    if (!formData.precio || parseFloat(formData.precio) <= 0) {
      Alert.alert('Error', 'El precio debe ser mayor a 0');
      return;
    }
    if (!formData.stock || parseInt(formData.stock) < 0) {
      Alert.alert('Error', 'El stock debe ser un número válido');
      return;
    }
    if (!formData.idCategoria) {
      Alert.alert('Error', 'Selecciona una categoría');
      return;
    }

    setLoading(true);
    
    try {
      const dataToSend = {
        nombre: formData.nombre.trim(),
        descripcion: formData.descripcion.trim() || null,
        precio: parseFloat(formData.precio),
        stock: parseInt(formData.stock),
        marca: formData.marca.trim() || null,
        idCategoria: parseInt(formData.idCategoria),
      };

      let response;
      
      if (editingProduct) {
        // Actualizar producto existente
        response = await api.put(`/Productos/${editingProduct.idProducto}`, dataToSend);
        
        if (image) {
          // Si hay nueva imagen, subirla aparte
          const formDataImage = new FormData();
          formDataImage.append('imagen', image);
          
          await api.post(`/Productos/${editingProduct.idProducto}/imagen`, formDataImage, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
        }
        
        Alert.alert('Éxito', 'Producto actualizado correctamente');
      } else {
        // Crear nuevo producto con imagen
        const formDataImage = new FormData();
        formDataImage.append('nombre', dataToSend.nombre);
        formDataImage.append('descripcion', dataToSend.descripcion || '');
        formDataImage.append('precio', dataToSend.precio);
        formDataImage.append('stock', dataToSend.stock);
        formDataImage.append('marca', dataToSend.marca || '');
        formDataImage.append('idCategoria', dataToSend.idCategoria);
        
        if (image) {
          formDataImage.append('imagen', image);
        }
        
        response = await api.post('/Productos', formDataImage, {
          headers: { 'Content-Type': 'multipart/form-data' },
          transformRequest: (data) => data,
        });
        
        Alert.alert('Éxito', 'Producto creado correctamente');
      }
      
      onRefresh();
      onClose();
      resetForm();
    } catch (error) {
      console.error('Error al guardar producto:', error.response?.data);
      Alert.alert('Error', error.response?.data?.message || error.response?.data?.title || 'Error al guardar el producto');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {editingProduct ? '✏️ Editar Producto' : '✨ Nuevo Producto'}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Icon name="close" size={28} color="#333" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
              {imagePreview ? (
                <Image source={{ uri: imagePreview }} style={styles.imagePreview} />
              ) : (
                <View style={styles.imagePlaceholder}>
                  <Icon name="photo-camera" size={50} color="#ccc" />
                  <Text style={styles.imagePlaceholderText}>Toca para seleccionar imagen</Text>
                </View>
              )}
            </TouchableOpacity>

            <View style={styles.inputContainer}>
              <Icon name="store" size={20} color="#e91e63" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Nombre del producto *"
                placeholderTextColor="#999"
                value={formData.nombre}
                onChangeText={(text) => setFormData({ ...formData, nombre: text })}
              />
            </View>

            <View style={styles.inputContainer}>
              <Icon name="description" size={20} color="#e91e63" style={styles.inputIcon} />
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Descripción"
                placeholderTextColor="#999"
                value={formData.descripcion}
                onChangeText={(text) => setFormData({ ...formData, descripcion: text })}
                multiline
                numberOfLines={3}
              />
            </View>

            <View style={styles.inputContainer}>
              <Icon name="branding-watermark" size={20} color="#e91e63" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Marca"
                placeholderTextColor="#999"
                value={formData.marca}
                onChangeText={(text) => setFormData({ ...formData, marca: text })}
              />
            </View>

            <View style={styles.row}>
              <View style={[styles.inputContainer, styles.halfInput]}>
                <Icon name="attach-money" size={20} color="#e91e63" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Precio *"
                  placeholderTextColor="#999"
                  value={formData.precio}
                  onChangeText={(text) => setFormData({ ...formData, precio: text })}
                  keyboardType="numeric"
                />
              </View>
              <View style={[styles.inputContainer, styles.halfInput]}>
                <Icon name="inventory" size={20} color="#e91e63" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Stock *"
                  placeholderTextColor="#999"
                  value={formData.stock}
                  onChangeText={(text) => setFormData({ ...formData, stock: text })}
                  keyboardType="numeric"
                />
              </View>
            </View>

            <Text style={styles.sectionTitle}>Categoría *</Text>
            <View style={styles.pickerContainer}>
              {categorias && categorias.length > 0 ? (
                categorias.map((cat) => (
                  <TouchableOpacity
                    key={cat.idCategoria}
                    style={[
                      styles.categoryOption,
                      formData.idCategoria === cat.idCategoria.toString() && styles.categoryOptionActive,
                    ]}
                    onPress={() => setFormData({ ...formData, idCategoria: cat.idCategoria.toString() })}
                  >
                    <Text
                      style={[
                        styles.categoryOptionText,
                        formData.idCategoria === cat.idCategoria.toString() && styles.categoryOptionTextActive,
                      ]}
                    >
                      {cat.nombre}
                    </Text>
                  </TouchableOpacity>
                ))
              ) : (
                <Text style={styles.noCategories}>No hay categorías disponibles</Text>
              )}
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={handleSubmit} disabled={loading}>
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.saveButtonText}>{editingProduct ? 'Actualizar' : 'Crear'}</Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: { 
    flex: 1, 
    backgroundColor: '#f5f5f5',
  },
  modalContent: { 
    flex: 1,
    backgroundColor: '#fff', 
    borderRadius: 0,
    padding: 20,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  modalHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: { 
    fontSize: 22, 
    fontWeight: 'bold', 
    color: '#333' 
  },
  imagePicker: { 
    alignItems: 'center', 
    marginBottom: 20,
  },
  imagePreview: { 
    width: 150, 
    height: 150, 
    borderRadius: 12, 
    marginBottom: 8,
    backgroundColor: '#f0f0f0',
  },
  imagePlaceholder: { 
    width: 150, 
    height: 150, 
    borderRadius: 12, 
    backgroundColor: '#f0f0f0', 
    justifyContent: 'center', 
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderStyle: 'dashed',
  },
  imagePlaceholderText: { 
    fontSize: 12, 
    color: '#999', 
    marginTop: 8 
  },
  inputContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    borderWidth: 1.5, 
    borderColor: '#e0e0e0', 
    borderRadius: 12, 
    marginBottom: 16, 
    paddingHorizontal: 14, 
    backgroundColor: '#fff',
    height: 50,
  },
  inputIcon: { 
    marginRight: 10 
  },
  input: { 
    flex: 1, 
    fontSize: 16, 
    color: '#333',
    paddingVertical: 12,
  },
  textArea: { 
    textAlignVertical: 'top', 
    minHeight: 80,
    paddingTop: 12,
  },
  row: { 
    flexDirection: 'row', 
    gap: 12 
  },
  halfInput: { 
    flex: 1 
  },
  sectionTitle: { 
    fontSize: 15, 
    fontWeight: '600', 
    color: '#333', 
    marginBottom: 12,
    marginTop: 8,
  },
  pickerContainer: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    gap: 10, 
    marginBottom: 20 
  },
  categoryOption: { 
    paddingHorizontal: 18, 
    paddingVertical: 10, 
    borderRadius: 25, 
    backgroundColor: '#f0f0f0',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  categoryOptionActive: { 
    backgroundColor: '#e91e63',
    borderColor: '#e91e63',
  },
  categoryOptionText: { 
    fontSize: 14, 
    color: '#666' 
  },
  categoryOptionTextActive: { 
    color: '#fff',
    fontWeight: '500',
  },
  noCategories: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    paddingVertical: 20,
  },
  modalButtons: { 
    flexDirection: 'row', 
    gap: 12, 
    marginTop: 20,
    marginBottom: 20,
  },
  cancelButton: { 
    flex: 1, 
    paddingVertical: 14, 
    borderRadius: 12, 
    borderWidth: 1.5, 
    borderColor: '#ddd', 
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  cancelButtonText: { 
    color: '#666', 
    fontSize: 16,
    fontWeight: '500',
  },
  saveButton: { 
    flex: 1, 
    backgroundColor: '#e91e63', 
    paddingVertical: 14, 
    borderRadius: 12, 
    alignItems: 'center',
    shadowColor: '#e91e63',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  saveButtonText: { 
    color: '#fff', 
    fontWeight: '600', 
    fontSize: 16 
  },
});

export default ProductModal;