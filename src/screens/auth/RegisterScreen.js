import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
  Image,
  SafeAreaView,
} from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import * as ImagePicker from 'expo-image-picker';
import { MaterialIcons as Icon } from '@expo/vector-icons';

const RegisterScreen = ({ navigation }) => {
  const [formData, setFormData] = useState({
    nombre: '',
    email: '',
    password: '',
    confirmPassword: '',
    telefono: '',
    direccion: '',
  });
  const [foto, setFoto] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [focusedField, setFocusedField] = useState(null);
  const [passwordStrength, setPasswordStrength] = useState({
    hasMinLength: false,
    hasUpperCase: false,
    hasLowerCase: false,
    hasNumber: false,
    hasSpecialChar: false,
  });
  
  const { register } = useAuth();

  // Validaciones
  const validateEmail = (email) => {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@(gmail\.com|hotmail\.com|outlook\.com|yahoo\.com)$/i;
    return emailRegex.test(email);
  };

  const validateBolivianPhone = (phone) => {
    if (!phone) return true;
    const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
    const celularPattern = /^[67]\d{7}$/;
    const fijoPattern = /^[24]\d{3}$/;
    return celularPattern.test(cleanPhone) || fijoPattern.test(cleanPhone);
  };

  const validateNombre = (nombre) => {
    const nombreRegex = /^[a-zA-ZáéíóúñÁÉÍÓÚÑ\s]{3,50}$/;
    return nombreRegex.test(nombre);
  };

  const checkPasswordStrength = (password) => {
    setPasswordStrength({
      hasMinLength: password.length >= 8,
      hasUpperCase: /[A-Z]/.test(password),
      hasLowerCase: /[a-z]/.test(password),
      hasNumber: /[0-9]/.test(password),
      hasSpecialChar: /[!@#$%^&*(),.?":{}|<>]/.test(password),
    });
  };

  const getPasswordStrengthColor = () => {
    const score = Object.values(passwordStrength).filter(Boolean).length;
    if (score <= 2) return '#f44336';
    if (score <= 3) return '#ff9800';
    if (score <= 4) return '#2196f3';
    return '#4caf50';
  };

  const getPasswordStrengthText = () => {
    const score = Object.values(passwordStrength).filter(Boolean).length;
    if (score <= 2) return 'Débil';
    if (score <= 3) return 'Media';
    if (score <= 4) return 'Fuerte';
    return 'Muy fuerte';
  };

  const handlePasswordChange = (value) => {
    setFormData({ ...formData, password: value });
    checkPasswordStrength(value);
    if (errors.password) setErrors({ ...errors, password: '' });
  };

  const handleEmailChange = (text) => {
    setFormData({ ...formData, email: text });
    if (errors.email) setErrors({ ...errors, email: '' });
  };

  const handleNombreChange = (text) => {
    setFormData({ ...formData, nombre: text });
    if (errors.nombre) setErrors({ ...errors, nombre: '' });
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
    if (!result.canceled) setFoto(result.assets[0]);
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
    if (!result.canceled) setFoto(result.assets[0]);
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.nombre.trim()) newErrors.nombre = 'El nombre es requerido';
    else if (!validateNombre(formData.nombre)) newErrors.nombre = 'Mínimo 3 caracteres, solo letras';
    if (!formData.email.trim()) newErrors.email = 'El correo es requerido';
    else if (!validateEmail(formData.email)) newErrors.email = 'Usa Gmail, Hotmail, Outlook o Yahoo';
    if (!formData.password) newErrors.password = 'La contraseña es requerida';
    else if (!passwordStrength.hasMinLength || !passwordStrength.hasUpperCase || 
             !passwordStrength.hasLowerCase || !passwordStrength.hasNumber) {
      newErrors.password = '8+ caracteres, mayúscula, minúscula y número';
    }
    if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Las contraseñas no coinciden';
    if (formData.telefono && !validateBolivianPhone(formData.telefono)) {
      newErrors.telefono = 'Ej: 76543210 o 4221234';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      const firstError = Object.values(errors)[0];
      if (firstError) Alert.alert('Error de validación', firstError);
      return;
    }
    setLoading(true);
    const formDataToSend = new FormData();
    formDataToSend.append('nombre', formData.nombre.trim());
    formDataToSend.append('email', formData.email.trim().toLowerCase());
    formDataToSend.append('password', formData.password);
    formDataToSend.append('confirmPassword', formData.confirmPassword);
    formDataToSend.append('telefono', formData.telefono?.trim() || '');
    formDataToSend.append('direccion', formData.direccion?.trim() || '');
    if (foto) {
      const fileType = foto.uri.split('.').pop();
      const mimeType = fileType === 'png' ? 'image/png' : 'image/jpeg';
      formDataToSend.append('foto', {
        uri: foto.uri,
        type: mimeType,
        name: `profile_${Date.now()}.${fileType}`,
      });
    }
    const success = await register(formDataToSend);
    setLoading(false);
    if (success) navigation.navigate('Login');
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardContainer}>
        <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View style={styles.headerCircle}>
              <Icon name="person-add" size={40} color="#fff" />
            </View>
            <Text style={styles.headerTitle}>Crear Cuenta</Text>
            <Text style={styles.headerSubtitle}>Únete a nuestra comunidad</Text>
          </View>

          <View style={styles.formContainer}>
            {/* Foto de Perfil */}
            <View style={styles.photoSection}>
              <TouchableOpacity onPress={pickImage} style={styles.photoWrapper}>
                {foto ? (
                  <Image source={{ uri: foto.uri }} style={styles.photo} />
                ) : (
                  <View style={styles.photoPlaceholder}>
                    <Icon name="camera-alt" size={30} color="#e91e63" />
                    <Text style={styles.photoText}>Subir foto</Text>
                  </View>
                )}
              </TouchableOpacity>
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

            {/* Campos del formulario */}
            <View style={[styles.inputWrapper, focusedField === 'nombre' && styles.inputWrapperFocused, errors.nombre && styles.inputWrapperError]}>
              <Icon name="person" size={20} color={errors.nombre ? '#f44336' : '#e91e63'} />
              <TextInput
                style={styles.input}
                placeholder="Nombre completo"
                placeholderTextColor="#999"
                value={formData.nombre}
                onChangeText={handleNombreChange}
                onFocus={() => setFocusedField('nombre')}
                onBlur={() => setFocusedField(null)}
              />
            </View>
            {errors.nombre && <Text style={styles.errorText}>{errors.nombre}</Text>}

            <View style={[styles.inputWrapper, focusedField === 'email' && styles.inputWrapperFocused, errors.email && styles.inputWrapperError]}>
              <Icon name="email" size={20} color={errors.email ? '#f44336' : '#e91e63'} />
              <TextInput
                style={styles.input}
                placeholder="Correo electrónico"
                placeholderTextColor="#999"
                value={formData.email}
                onChangeText={handleEmailChange}
                keyboardType="email-address"
                autoCapitalize="none"
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
              />
            </View>
            {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}

            <View style={[styles.inputWrapper, focusedField === 'telefono' && styles.inputWrapperFocused, errors.telefono && styles.inputWrapperError]}>
              <Icon name="phone" size={20} color={errors.telefono ? '#f44336' : '#e91e63'} />
              <TextInput
                style={styles.input}
                placeholder="Teléfono (opcional)"
                placeholderTextColor="#999"
                value={formData.telefono}
                onChangeText={(text) => {
                  setFormData({ ...formData, telefono: text });
                  if (errors.telefono) setErrors({ ...errors, telefono: '' });
                }}
                keyboardType="phone-pad"
                onFocus={() => setFocusedField('telefono')}
                onBlur={() => setFocusedField(null)}
              />
            </View>
            {errors.telefono && <Text style={styles.errorText}>{errors.telefono}</Text>}

            <View style={[styles.inputWrapper, focusedField === 'direccion' && styles.inputWrapperFocused]}>
              <Icon name="location-on" size={20} color="#e91e63" />
              <TextInput
                style={styles.input}
                placeholder="Dirección (opcional)"
                placeholderTextColor="#999"
                value={formData.direccion}
                onChangeText={(text) => setFormData({ ...formData, direccion: text })}
                onFocus={() => setFocusedField('direccion')}
                onBlur={() => setFocusedField(null)}
              />
            </View>

            <View style={[styles.inputWrapper, focusedField === 'password' && styles.inputWrapperFocused, errors.password && styles.inputWrapperError]}>
              <Icon name="lock" size={20} color={errors.password ? '#f44336' : '#e91e63'} />
              <TextInput
                style={styles.input}
                placeholder="Contraseña"
                placeholderTextColor="#999"
                value={formData.password}
                onChangeText={handlePasswordChange}
                secureTextEntry={!showPassword}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <Icon name={showPassword ? 'visibility' : 'visibility-off'} size={20} color="#999" />
              </TouchableOpacity>
            </View>
            {formData.password && (
              <View style={styles.passwordStrengthContainer}>
                <View style={styles.passwordStrengthBar}>
                  <View style={[styles.passwordStrengthFill, { width: `${(Object.values(passwordStrength).filter(Boolean).length / 5) * 100}%`, backgroundColor: getPasswordStrengthColor() }]} />
                </View>
                <Text style={[styles.passwordStrengthText, { color: getPasswordStrengthColor() }]}>
                  Contraseña: {getPasswordStrengthText()}
                </Text>
                <View style={styles.passwordRequirements}>
                  <Icon name={passwordStrength.hasMinLength ? 'check-circle' : 'circle'} size={12} color={passwordStrength.hasMinLength ? '#4caf50' : '#999'} />
                  <Text style={styles.requirementText}>8+ caracteres</Text>
                  <Icon name={passwordStrength.hasUpperCase ? 'check-circle' : 'circle'} size={12} color={passwordStrength.hasUpperCase ? '#4caf50' : '#999'} />
                  <Text style={styles.requirementText}>Mayúscula</Text>
                  <Icon name={passwordStrength.hasLowerCase ? 'check-circle' : 'circle'} size={12} color={passwordStrength.hasLowerCase ? '#4caf50' : '#999'} />
                  <Text style={styles.requirementText}>Minúscula</Text>
                  <Icon name={passwordStrength.hasNumber ? 'check-circle' : 'circle'} size={12} color={passwordStrength.hasNumber ? '#4caf50' : '#999'} />
                  <Text style={styles.requirementText}>Número</Text>
                </View>
              </View>
            )}
            {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}

            <View style={[styles.inputWrapper, focusedField === 'confirmPassword' && styles.inputWrapperFocused, errors.confirmPassword && styles.inputWrapperError]}>
              <Icon name="lock-outline" size={20} color={errors.confirmPassword ? '#f44336' : '#e91e63'} />
              <TextInput
                style={styles.input}
                placeholder="Confirmar contraseña"
                placeholderTextColor="#999"
                value={formData.confirmPassword}
                onChangeText={(text) => {
                  setFormData({ ...formData, confirmPassword: text });
                  if (errors.confirmPassword) setErrors({ ...errors, confirmPassword: '' });
                }}
                secureTextEntry={!showConfirmPassword}
                onFocus={() => setFocusedField('confirmPassword')}
                onBlur={() => setFocusedField(null)}
              />
              <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
                <Icon name={showConfirmPassword ? 'visibility' : 'visibility-off'} size={20} color="#999" />
              </TouchableOpacity>
            </View>
            {errors.confirmPassword && <Text style={styles.errorText}>{errors.confirmPassword}</Text>}

            <TouchableOpacity style={styles.registerButton} onPress={handleSubmit} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.registerButtonText}>Registrarse</Text>}
            </TouchableOpacity>

            <View style={styles.loginRow}>
              <Text style={styles.loginText}>¿Ya tienes cuenta?</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={styles.loginLink}> Iniciar sesión</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  keyboardContainer: { flex: 1 },
  scrollContainer: { flexGrow: 1, paddingBottom: 40 },
  header: { alignItems: 'center', paddingTop: 40, paddingBottom: 20, backgroundColor: '#e91e63', borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
  headerCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  headerTitle: { fontSize: 28, fontWeight: 'bold', color: '#fff', marginBottom: 8 },
  headerSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.9)' },
  formContainer: { paddingHorizontal: 24, paddingTop: 24 },
  photoSection: { alignItems: 'center', marginBottom: 24 },
  photoWrapper: { marginBottom: 12 },
  photo: { width: 100, height: 100, borderRadius: 50, borderWidth: 3, borderColor: '#e91e63' },
  photoPlaceholder: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#fce4ec', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#e91e63', borderStyle: 'dashed' },
  photoText: { fontSize: 11, color: '#e91e63', marginTop: 5 },
  photoButtons: { flexDirection: 'row', gap: 12 },
  photoBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#e91e63', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, gap: 6 },
  photoBtnText: { color: '#fff', fontSize: 12, fontWeight: '500' },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: '#e0e0e0', borderRadius: 12, paddingHorizontal: 16, marginBottom: 8, backgroundColor: '#fff', height: 52 },
  inputWrapperFocused: { borderColor: '#e91e63', borderWidth: 2 },
  inputWrapperError: { borderColor: '#f44336' },
  input: { flex: 1, fontSize: 16, color: '#333', marginLeft: 12 },
  errorText: { color: '#f44336', fontSize: 11, marginBottom: 12, marginLeft: 12 },
  passwordStrengthContainer: { marginBottom: 16, marginTop: 4, paddingHorizontal: 8 },
  passwordStrengthBar: { height: 4, backgroundColor: '#e0e0e0', borderRadius: 2, overflow: 'hidden', marginBottom: 6 },
  passwordStrengthFill: { height: '100%', borderRadius: 2 },
  passwordStrengthText: { fontSize: 11, fontWeight: '500', marginBottom: 6 },
  passwordRequirements: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignItems: 'center' },
  requirementText: { fontSize: 10, color: '#666' },
  registerButton: { backgroundColor: '#e91e63', borderRadius: 12, paddingVertical: 16, alignItems: 'center', marginTop: 16, marginBottom: 20, shadowColor: '#e91e63', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 5 },
  registerButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  loginRow: { flexDirection: 'row', justifyContent: 'center', paddingBottom: 20 },
  loginText: { color: '#666', fontSize: 14 },
  loginLink: { color: '#e91e63', fontSize: 14, fontWeight: '600' },
});

export default RegisterScreen;