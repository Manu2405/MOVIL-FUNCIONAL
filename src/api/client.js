import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// ============================================
// LISTA DE POSIBLES URLs (se probarán en orden)
// ============================================
const possibleUrls = [
  'http://192.168.84.181:5000/api',  // Tu IP WiFi
  'http://192.168.56.1:5000/api',    // VirtualBox
  'http://10.0.2.2:5000/api',        // Android Emulator
  'http://localhost:5000/api',       // iOS Simulator
];

// Usar la URL de tu WiFi (o cambiar manualmente)
const API_URL = possibleUrls[0];

console.log('[API] === CONFIGURACIÓN ===');
console.log('[API] Plataforma:', Platform.OS);
console.log('[API] URL seleccionada:', API_URL);
console.log('[API] Todas las URLs posibles:', possibleUrls);

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Interceptor para AGREGAR TOKEN
api.interceptors.request.use(
  async (config) => {
    console.log(`[API] 📤 REQUEST: ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`);
    try {
      const token = await SecureStore.getItemAsync('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        console.log('[API] ✅ Token agregado a la petición');
      } else {
        console.log('[API] ⚠️ No hay token almacenado');
      }
    } catch (error) {
      console.error('[API] ❌ Error obteniendo token:', error);
    }
    return config;
  },
  (error) => {
    console.error('[API] ❌ Error en request interceptor:', error);
    return Promise.reject(error);
  }
);

// Interceptor para RESPUESTAS
api.interceptors.response.use(
  (response) => {
    console.log(`[API] 📥 RESPONSE: ${response.status} - ${response.config.url}`);
    return response;
  },
  (error) => {
    console.error('[API] ❌ RESPONSE ERROR:');
    if (error.code === 'ECONNABORTED') {
      console.error('[API]   → Timeout: El servidor no responde');
    } else if (error.message === 'Network Error') {
      console.error('[API]   → Network Error: No se puede conectar al servidor');
      console.error(`[API]   → Verifica que ${API_URL} sea accesible`);
      const testUrl = API_URL.replace('/api', '');
      console.error(`[API]   → Prueba en el navegador del teléfono: ${testUrl}/Productos`);
    } else if (error.response) {
      console.error(`[API]   → Status: ${error.response.status}`);
      console.error(`[API]   → Data:`, error.response.data);
    } else {
      console.error(`[API]   → Message: ${error.message}`);
    }
    return Promise.reject(error);
  }
);

// Función para probar la conexión (llamarla al inicio)
export const testConnection = async () => {
  console.log('[API] 🔍 Probando conexión a:', API_URL);
  try {
    const response = await api.get('/Productos', { timeout: 5000 });
    console.log('[API] ✅ Conexión exitosa!', response.data.length, 'productos encontrados');
    return true;
  } catch (error) {
    console.error('[API] ❌ Conexión fallida:', error.message);
    return false;
  }
};

export default api;