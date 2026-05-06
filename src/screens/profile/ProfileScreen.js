import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  TextInput,
  Modal,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import * as ImagePicker from 'expo-image-picker';

const ProfileScreen = ({ navigation }) => {
  const { user, logout, updateProfile, updateProfilePhoto, isVendedor } = useAuth();
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [showEditPhoto, setShowEditPhoto] = useState(false);
  const [loading, setLoading] = useState(false);
  const [editData, setEditData] = useState({
    telefono: user?.telefono || '',
    direccion: user?.direccion || '',
  });
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [selectedImage, setSelectedImage] = useState(null);

  const handleEditProfile = async () => {
    if (!editData.telefono && !editData.direccion) {
      Alert.alert('Info', 'No hay cambios para guardar');
      return;
    }
    
    setLoading(true);
    const success = await updateProfile(editData);
    setLoading(false);
    if (success) {
      setShowEditProfile(false);
    }
  };

  const handleChangePassword = async () => {
    if (!passwordData.currentPassword) {
      Alert.alert('Error', 'Ingresa tu contraseña actual');
      return;
    }
    if (passwordData.newPassword !== passwordData.confirmNewPassword) {
      Alert.alert('Error', 'Las contraseñas no coinciden');
      return;
    }
    if (passwordData.newPassword.length < 6) {
      Alert.alert('Error', 'La nueva contraseña debe tener al menos 6 caracteres');
      return;
    }
    
    setLoading(true);
    // Aquí implementarías el cambio de contraseña con tu API
    setLoading(false);
    setShowChangePassword(false);
    setPasswordData({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
    Alert.alert('Éxito', 'Contraseña cambiada correctamente');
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
      setSelectedImage(result.assets[0]);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso denegado', 'Necesitamos permisos para acceder a la cámara');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setSelectedImage(result.assets[0]);
    }
  };

  const handleUpdatePhoto = async () => {
    if (!selectedImage) {
      Alert.alert('Error', 'Selecciona una imagen primero');
      return;
    }
    
    setLoading(true);
    const success = await updateProfilePhoto(selectedImage);
    setLoading(false);
    if (success) {
      setShowEditPhoto(false);
      setSelectedImage(null);
    }
  };

  const menuItems = [
    { icon: 'person', title: 'Editar Perfil', onPress: () => setShowEditProfile(true) },
    { icon: 'lock', title: 'Cambiar Contraseña', onPress: () => setShowChangePassword(true) },
    { icon: 'photo-camera', title: 'Cambiar Foto', onPress: () => setShowEditPhoto(true) },
    ...(isVendedor ? [{ icon: 'store', title: 'Panel Vendedor', onPress: () => navigation.navigate('SellerPanel') }] : []),
    { icon: 'logout', title: 'Cerrar Sesión', onPress: logout, color: '#f44336' },
  ];

  return (
    <ScrollView style={styles.container}>
      <LinearGradient
        colors={['#e91e63', '#9c27b0', '#2196f3']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        {user?.fotoUrl ? (
          <Image source={{ uri: user.fotoUrl }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarText}>{user?.nombre?.charAt(0) || 'U'}</Text>
          </View>
        )}
        <Text style={styles.name}>{user?.nombre}</Text>
        <Text style={styles.email}>{user?.email}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>
            {isVendedor ? '🛍️ Vendedor' : '👤 Cliente'}
          </Text>
        </View>
      </LinearGradient>

      <View style={styles.menu}>
        {menuItems.map((item, index) => (
          <TouchableOpacity key={index} style={styles.menuItem} onPress={item.onPress}>
            <Icon name={item.icon} size={24} color={item.color || '#e91e63'} />
            <Text style={[styles.menuText, item.color && { color: item.color }]}>{item.title}</Text>
            <Icon name="chevron-right" size={20} color="#ccc" />
          </TouchableOpacity>
        ))}
      </View>

      {/* Modal Editar Perfil */}
      <Modal visible={showEditProfile} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Editar Perfil</Text>
            <TextInput
              style={styles.input}
              placeholder="Teléfono"
              placeholderTextColor="#999"
              value={editData.telefono}
              onChangeText={(text) => setEditData({ ...editData, telefono: text })}
            />
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Dirección"
              placeholderTextColor="#999"
              value={editData.direccion}
              onChangeText={(text) => setEditData({ ...editData, direccion: text })}
              multiline
              numberOfLines={3}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelButton} onPress={() => setShowEditProfile(false)}>
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={handleEditProfile} disabled={loading}>
                {loading ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.saveButtonText}>Guardar</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Cambiar Contraseña */}
      <Modal visible={showChangePassword} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Cambiar Contraseña</Text>
            <TextInput
              style={styles.input}
              placeholder="Contraseña actual"
              placeholderTextColor="#999"
              secureTextEntry
              value={passwordData.currentPassword}
              onChangeText={(text) => setPasswordData({ ...passwordData, currentPassword: text })}
            />
            <TextInput
              style={styles.input}
              placeholder="Nueva contraseña"
              placeholderTextColor="#999"
              secureTextEntry
              value={passwordData.newPassword}
              onChangeText={(text) => setPasswordData({ ...passwordData, newPassword: text })}
            />
            <TextInput
              style={styles.input}
              placeholder="Confirmar nueva contraseña"
              placeholderTextColor="#999"
              secureTextEntry
              value={passwordData.confirmNewPassword}
              onChangeText={(text) => setPasswordData({ ...passwordData, confirmNewPassword: text })}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelButton} onPress={() => setShowChangePassword(false)}>
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={handleChangePassword} disabled={loading}>
                {loading ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.saveButtonText}>Cambiar</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Cambiar Foto - Rediseñado como en RegisterScreen */}
      <Modal visible={showEditPhoto} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Cambiar Foto de Perfil</Text>
            
            {/* Vista previa de la imagen */}
            <View style={styles.photoSection}>
              <TouchableOpacity onPress={pickImage} style={styles.photoWrapper}>
                {selectedImage ? (
                  <Image source={{ uri: selectedImage.uri }} style={styles.photo} />
                ) : user?.fotoUrl ? (
                  <Image source={{ uri: user.fotoUrl }} style={styles.photo} />
                ) : (
                  <View style={styles.photoPlaceholder}>
                    <Icon name="camera-alt" size={30} color="#e91e63" />
                    <Text style={styles.photoText}>Subir foto</Text>
                  </View>
                )}
              </TouchableOpacity>
              
              {/* Botones para seleccionar imagen - MISMO QUE REGISTERSCREEN */}
              <View style={styles.photoButtons}>
                <TouchableOpacity onPress={pickImage} style={styles.photoBtn}>
                  <Icon name="photo-library" size={18} color="#fff" />
                  <Text style={styles.photoBtnText}>Galería</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={takePhoto} style={styles.photoBtn}>
                  <Icon name="camera-alt" size={18} color="#fff" />
                  <Text style={styles.photoBtnText}>Cámara</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelButton} onPress={() => {
                setShowEditPhoto(false);
                setSelectedImage(null);
              }}>
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.saveButton, (!selectedImage || loading) && styles.disabledButton]} 
                onPress={handleUpdatePhoto} 
                disabled={loading || !selectedImage}
              >
                {loading ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.saveButtonText}>Actualizar Foto</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f5f7' },
  header: {
    alignItems: 'center',
    paddingTop: 50,
    paddingBottom: 28,
    marginBottom: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  avatar: { width: 100, height: 100, borderRadius: 50, marginBottom: 16, borderWidth: 3, borderColor: '#fff' },
  avatarPlaceholder: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#f8bbd0', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  avatarText: { fontSize: 40, fontWeight: 'bold', color: '#fff' },
  name: { fontSize: 22, fontWeight: 'bold', color: '#fff', marginBottom: 4 },
  email: { fontSize: 14, color: '#fce4ec', marginBottom: 8 },
  roleBadge: { backgroundColor: 'rgba(255,255,255,0.25)', paddingHorizontal: 16, paddingVertical: 4, borderRadius: 20 },
  roleText: { fontSize: 12, color: '#fff' },
  menu: { backgroundColor: '#fff', marginHorizontal: 14, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 4, marginBottom: 20 },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  menuText: { flex: 1, fontSize: 16, marginLeft: 12, color: '#333' },
  modalContainer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#fff', borderRadius: 20, padding: 20, maxHeight: '80%' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 20, textAlign: 'center', color: '#333' },
  input: { borderWidth: 1.5, borderColor: '#ddd', borderRadius: 12, padding: 12, marginBottom: 16, fontSize: 16, backgroundColor: '#fff' },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 12 },
  cancelButton: { flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 1.5, borderColor: '#ddd', alignItems: 'center', backgroundColor: '#fff' },
  cancelButtonText: { color: '#666', fontSize: 16 },
  saveButton: { flex: 1, backgroundColor: '#e91e63', paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  saveButtonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  disabledButton: { opacity: 0.6 },
  
  // Estilos para la sección de foto (igual que RegisterScreen)
  photoSection: { alignItems: 'center', marginBottom: 24 },
  photoWrapper: { marginBottom: 12 },
  photo: { width: 120, height: 120, borderRadius: 60, borderWidth: 3, borderColor: '#e91e63' },
  photoPlaceholder: { width: 120, height: 120, borderRadius: 60, backgroundColor: '#fce4ec', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#e91e63', borderStyle: 'dashed' },
  photoText: { fontSize: 11, color: '#e91e63', marginTop: 5 },
  photoButtons: { flexDirection: 'row', gap: 12 },
  photoBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#e91e63', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, gap: 6 },
  photoBtnText: { color: '#fff', fontSize: 12, fontWeight: '500' },
});

export default ProfileScreen;