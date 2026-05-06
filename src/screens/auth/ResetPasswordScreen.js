import React, { useState, useEffect } from 'react';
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
  SafeAreaView,
} from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { MaterialIcons as Icon } from '@expo/vector-icons';

const ResetPasswordScreen = ({ navigation, route }) => {
  const { resetPassword } = useAuth();
  const [token, setToken] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState({
    hasMinLength: false,
    hasUpperCase: false,
    hasLowerCase: false,
    hasNumber: false,
  });

  useEffect(() => {
    const tokenParam = route.params?.token;
    const emailParam = route.params?.email;
    
    if (tokenParam && emailParam) {
      setToken(tokenParam);
      setEmail(emailParam);
    } else {
      Alert.alert('Error', 'Enlace inválido o expirado');
      navigation.navigate('Login');
    }
  }, [route.params]);

  const checkPasswordStrength = (password) => {
    setPasswordStrength({
      hasMinLength: password.length >= 8,
      hasUpperCase: /[A-Z]/.test(password),
      hasLowerCase: /[a-z]/.test(password),
      hasNumber: /[0-9]/.test(password),
    });
  };

  const handlePasswordChange = (value) => {
    setPassword(value);
    checkPasswordStrength(value);
  };

  const handleSubmit = async () => {
    if (password !== confirmPassword) {
      Alert.alert('Error', 'Las contraseñas no coinciden');
      return;
    }
    
    if (!passwordStrength.hasMinLength || !passwordStrength.hasUpperCase || 
        !passwordStrength.hasLowerCase || !passwordStrength.hasNumber) {
      Alert.alert('Error', 'La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número');
      return;
    }
    
    setLoading(true);
    const successResult = await resetPassword(token, email, password);
    setLoading(false);
    
    if (successResult) {
      setSuccess(true);
      setTimeout(() => {
        navigation.navigate('Login');
      }, 3000);
    }
  };

  if (success) {
    return (
      <View style={styles.successContainer}>
        <View style={styles.successCard}>
          <View style={styles.successIcon}>
            <Icon name="check-circle" size={60} color="#fff" />
          </View>
          <Text style={styles.successTitle}>¡Contraseña restablecida!</Text>
          <Text style={styles.successText}>Tu contraseña ha sido actualizada exitosamente.</Text>
          <Text style={styles.successRedirect}>Serás redirigido al inicio de sesión...</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.successButton}>
            <Text style={styles.successButtonText}>Ir al login ahora</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.backgroundTop} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardContainer}>
        <ScrollView contentContainerStyle={styles.scrollContainer}>
          <View style={styles.card}>
            <View style={styles.iconBadge}>
              <Icon name="vpn-key" size={28} color="#fff" />
            </View>
          <Text style={styles.title}>Restablecer Contraseña</Text>
          <Text style={styles.subtitle}>Ingresa tu nueva contraseña</Text>

          <View style={styles.inputContainer}>
            <Icon name="lock" size={20} color="#999" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Nueva contraseña"
              value={password}
              onChangeText={handlePasswordChange}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
              <Icon name={showPassword ? 'visibility' : 'visibility-off'} size={20} color="#999" />
            </TouchableOpacity>
          </View>

          {password && (
            <View style={styles.passwordStrength}>
              <View style={[styles.strengthBar, passwordStrength.hasMinLength && styles.strengthBarValid]} />
              <View style={[styles.strengthBar, passwordStrength.hasUpperCase && styles.strengthBarValid]} />
              <View style={[styles.strengthBar, passwordStrength.hasLowerCase && styles.strengthBarValid]} />
              <View style={[styles.strengthBar, passwordStrength.hasNumber && styles.strengthBarValid]} />
            </View>
          )}

          <View style={styles.inputContainer}>
            <Icon name="lock" size={20} color="#999" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Confirmar contraseña"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={!showConfirmPassword}
            />
            <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)} style={styles.eyeIcon}>
              <Icon name={showConfirmPassword ? 'visibility' : 'visibility-off'} size={20} color="#999" />
            </TouchableOpacity>
          </View>

          {confirmPassword && password !== confirmPassword && (
            <Text style={styles.errorText}>Las contraseñas no coinciden</Text>
          )}

          <TouchableOpacity style={styles.button} onPress={handleSubmit} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Restablecer Contraseña</Text>}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.backButton}>
            <Icon name="arrow-back" size={16} color="#e91e63" />
            <Text style={styles.backText}>Volver al inicio de sesión</Text>
          </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f5f7' },
  backgroundTop: { height: 190, backgroundColor: '#e91e63', borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  keyboardContainer: { flex: 1 },
  scrollContainer: { flexGrow: 1, justifyContent: 'center', padding: 20, marginTop: -120 },
  card: { backgroundColor: '#fff', borderRadius: 20, padding: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 5 },
  iconBadge: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#e91e63', justifyContent: 'center', alignItems: 'center', alignSelf: 'center', marginBottom: 14 },
  title: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', color: '#333', marginBottom: 8 },
  subtitle: { fontSize: 14, textAlign: 'center', color: '#666', marginBottom: 32 },
  inputContainer: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#ddd', borderRadius: 12, marginBottom: 16, paddingHorizontal: 12, backgroundColor: '#fff' },
  inputIcon: { marginRight: 8 },
  input: { flex: 1, paddingVertical: Platform.OS === 'ios' ? 14 : 10, fontSize: 16 },
  eyeIcon: { padding: 8 },
  passwordStrength: { flexDirection: 'row', gap: 4, marginBottom: 16, marginTop: -8 },
  strengthBar: { flex: 1, height: 3, backgroundColor: '#ddd', borderRadius: 2 },
  strengthBarValid: { backgroundColor: '#4caf50' },
  errorText: { color: '#f44336', fontSize: 12, marginBottom: 16, marginTop: -8 },
  button: { backgroundColor: '#e91e63', borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginBottom: 16 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  backButton: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  backText: { color: '#e91e63', fontSize: 14 },
  successContainer: { flex: 1, backgroundColor: '#f5f5f5', justifyContent: 'center', alignItems: 'center', padding: 20 },
  successCard: { backgroundColor: '#fff', borderRadius: 20, padding: 32, alignItems: 'center', width: '100%', maxWidth: 320 },
  successIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#4caf50', justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  successTitle: { fontSize: 24, fontWeight: 'bold', color: '#333', textAlign: 'center', marginBottom: 12 },
  successText: { fontSize: 14, color: '#666', textAlign: 'center', marginBottom: 16 },
  successRedirect: { fontSize: 12, color: '#999', marginBottom: 20 },
  successButton: { backgroundColor: '#e91e63', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 25 },
  successButtonText: { color: '#fff', fontSize: 14, fontWeight: '500' },
});

export default ResetPasswordScreen;