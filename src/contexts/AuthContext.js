import React, { createContext, useState, useContext, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import api from '../api/client';
import Toast from 'react-native-toast-message';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';

const AuthContext = createContext({});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isVendedor, setIsVendedor] = useState(false);

  // Función para limpiar almacenamiento
  const clearStorage = async () => {
    try {
      await SecureStore.deleteItemAsync('token');
      await SecureStore.deleteItemAsync('user');
      console.log('[Auth] ✅ Storage limpiado');
    } catch (error) {
      console.error('[Auth] Error limpiando storage:', error);
    }
  };

  useEffect(() => {
    clearStorage();
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const token = await SecureStore.getItemAsync('token');
      const userDataRaw = await SecureStore.getItemAsync('user');
      
      if (token && userDataRaw) {
        try {
          const parsedUser = JSON.parse(userDataRaw);
          setUser(parsedUser);
          setIsAuthenticated(true);
          setIsVendedor(parsedUser.rol === 'Vendedor');
          console.log('[Auth] Usuario autenticado:', parsedUser.email);
        } catch (parseError) {
          console.error('[Auth] Error parsing:', parseError);
          await clearStorage();
        }
      }
    } catch (error) {
      console.error('[Auth] Error checking auth:', error);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    console.log('[Auth] ===== INICIANDO LOGIN =====');
    console.log('[Auth] Email:', email);
    
    try {
      const response = await api.post('/Auth/login', { email, password });
      
      console.log('[Auth] Respuesta:', response.status);
      console.log('[Auth] Datos recibidos:', response.data);
      
      const { token, ...userData } = response.data;
      
      console.log('[Auth] Token extraído:', token ? 'SI' : 'NO');
      console.log('[Auth] UserData extraído:', userData);
      
      if (!token) {
        console.error('[Auth] No se recibió token');
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: 'No se recibió token de autenticación',
        });
        return false;
      }
      
      if (!userData || !userData.idUsuario) {
        console.error('[Auth] No se recibieron datos del usuario');
        console.error('[Auth] userData:', userData);
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: 'No se recibieron datos del usuario',
        });
        return false;
      }
      
      console.log('[Auth] Guardando en SecureStore');
      await SecureStore.setItemAsync('token', String(token));
      await SecureStore.setItemAsync('user', JSON.stringify(userData));
      
      setUser(userData);
      setIsAuthenticated(true);
      setIsVendedor(userData.rol === 'Vendedor');
      
      console.log('[Auth] Login exitoso - Usuario:', userData.nombre);
      console.log('[Auth] Rol:', userData.rol);
      
      Toast.show({
        type: 'success',
        text1: '¡Bienvenido!',
        text2: `Hola ${userData.nombre}`,
        visibilityTime: 2000,
      });
      
      return true;
    } catch (error) {
      console.error('[Auth] ERROR EN LOGIN:', error.message);
      
      if (error.response) {
        console.error('[Auth] Status:', error.response.status);
        console.error('[Auth] Data:', error.response.data);
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: error.response.data?.message || 'Error al iniciar sesión',
        });
      } else if (error.request) {
        console.error('[Auth] No hay respuesta del servidor');
        Toast.show({
          type: 'error',
          text1: 'Error de conexión',
          text2: 'No se pudo conectar con el servidor',
        });
      } else {
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: error.message || 'Error desconocido',
        });
      }
      
      return false;
    }
  };

  const register = async (formData) => {
    try {
      console.log('[Auth] Intentando registrar');
      console.log('[Auth] Datos a enviar:', {
        nombre: formData.get('nombre'),
        email: formData.get('email'),
        telefono: formData.get('telefono'),
        direccion: formData.get('direccion'),
      });
      
      const response = await api.post('/Auth/register', formData, {
        headers: { 
          'Content-Type': 'multipart/form-data',
        },
        timeout: 30000,
      });
      
      console.log('[Auth] Registro exitoso:', response.data);
      
      Toast.show({
        type: 'success',
        text1: '¡Registro exitoso!',
        text2: 'Ahora puedes iniciar sesión',
      });
      
      return true;
    } catch (error) {
      console.error('[Auth] Error completo en registro:', error);
      
      if (error.response) {
        console.error('[Auth] Status:', error.response.status);
        console.error('[Auth] Data:', error.response.data);
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: error.response.data?.message || 'Error al registrar',
        });
      } else if (error.request) {
        console.error('[Auth] No hay respuesta del servidor');
        Toast.show({
          type: 'error',
          text1: 'Error de conexión',
          text2: 'No se pudo conectar con el servidor',
        });
      } else {
        console.error('[Auth] Error:', error.message);
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: error.message,
        });
      }
      
      return false;
    }
  };

  const logout = async () => {
    console.log('[Auth] Cerrando sesión');
    await clearStorage();
    setUser(null);
    setIsAuthenticated(false);
    setIsVendedor(false);
    Toast.show({
      type: 'info',
      text1: 'Sesión cerrada',
      text2: 'Has cerrado sesión correctamente',
    });
  };

  const changePassword = async (currentPassword, newPassword) => {
    try {
      await api.post('/Auth/change-password', { currentPassword, newPassword });
      Toast.show({
        type: 'success',
        text1: 'Contraseña cambiada',
        text2: 'Tu contraseña ha sido actualizada',
      });
      return true;
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.response?.data?.message || 'Error al cambiar contraseña',
      });
      return false;
    }
  };

  const forgotPassword = async (email) => {
    try {
      await api.post('/Auth/forgot-password', { email });
      Toast.show({
        type: 'success',
        text1: 'Correo enviado',
        text2: 'Revisa tu correo para restablecer tu contraseña',
      });
      return true;
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.response?.data?.message || 'Error al enviar correo',
      });
      return false;
    }
  };

  const resetPassword = async (resetToken, email, newPassword) => {
    try {
      await api.post('/Auth/reset-password', { token: resetToken, email, newPassword });
      Toast.show({
        type: 'success',
        text1: 'Contraseña restablecida',
        text2: 'Ahora puedes iniciar sesión',
      });
      return true;
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.response?.data?.message || 'Error al restablecer contraseña',
      });
      return false;
    }
  };

  const updateProfile = async (data) => {
    try {
      const response = await api.put('/Usuarios/perfil', data);
      const updatedUser = { ...user, ...response.data };
      await SecureStore.setItemAsync('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      Toast.show({
        type: 'success',
        text1: 'Perfil actualizado',
        text2: 'Tus datos han sido actualizados',
      });
      return true;
    } catch (error) {
      console.error('Error updateProfile:', error.response?.data);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.response?.data?.message || 'Error al actualizar perfil',
      });
      return false;
    }
  };

 const updateProfilePhoto = async (imageFile) => {
  try {
    console.log('[Auth] ===== ACTUALIZANDO FOTO =====');
    console.log('[Auth] Image URI:', imageFile.uri);
    
    // Obtener la extensión del archivo
    const fileType = imageFile.uri.split('.').pop();
    const mimeType = fileType === 'png' ? 'image/png' : 'image/jpeg';
    
    // Crear FormData (mismo formato que en RegisterScreen)
    const formDataToSend = new FormData();
    formDataToSend.append('foto', {
      uri: imageFile.uri,
      type: mimeType,
      name: `profile_${Date.now()}.${fileType}`,
    });
    
    console.log('[Auth] FormData creado');
    
    // Usar el mismo endpoint que el registro (pero para actualizar)
    const response = await api.put('/Usuarios/foto', formDataToSend, {
      headers: { 
        'Content-Type': 'multipart/form-data',
      },
      transformRequest: (data) => data,
    });
    
    console.log('[Auth] Respuesta:', response.data);
    
    // Actualizar el usuario con la nueva URL de la foto
    const fotoUrl = response.data.fotoUrl || response.data.url;
    
    if (fotoUrl) {
      const updatedUser = { ...user, fotoUrl: fotoUrl };
      await SecureStore.setItemAsync('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
    }
    
    Toast.show({
      type: 'success',
      text1: 'Foto actualizada',
      text2: 'Tu foto de perfil ha sido actualizada',
    });
    
    return true;
  } catch (error) {
    console.error('[Auth] Error en updateProfilePhoto:', error);
    console.error('[Auth] Error response:', error.response?.data);
    
    Toast.show({
      type: 'error',
      text1: 'Error',
      text2: error.response?.data?.message || 'Error al actualizar foto de perfil',
    });
    return false;
  }
};

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated,
        isVendedor,
        login,
        register,
        logout,
        changePassword,
        forgotPassword,
        resetPassword,
        updateProfile,
        updateProfilePhoto,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};