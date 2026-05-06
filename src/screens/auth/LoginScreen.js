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
  SafeAreaView,
  Dimensions,
} from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { MaterialIcons as Icon } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [focusedField, setFocusedField] = useState(null);
  
  const { login, forgotPassword } = useAuth();

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Por favor ingresa tu correo y contraseña');
      return;
    }
    setLoading(true);
    const success = await login(email, password);
    setLoading(false);
    
    if (success) {
      Alert.alert(
        '🎉 ¡Bienvenido de vuelta!',
        'Hemos preparado las mejores ofertas para ti.',
        [{ text: 'Continuar', style: 'default' }]
      );
    }
  };

  const handleForgotPassword = async () => {
    if (!resetEmail) {
      Alert.alert('Error', 'Ingresa tu correo electrónico');
      return;
    }
    setLoading(true);
    const success = await forgotPassword(resetEmail);
    setLoading(false);
    if (success) {
      Alert.alert(
        '📧 Correo enviado',
        'Revisa tu bandeja de entrada para restablecer tu contraseña',
        [{ text: 'OK', style: 'default' }]
      );
      setShowForgotPassword(false);
      setResetEmail('');
    }
  };

  if (showForgotPassword) {
    return (
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardContainer}>
          <ScrollView 
            contentContainerStyle={styles.scrollContainer} 
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.header}>
              <View style={styles.headerCircle}>
                <Icon name="lock-reset" size={40} color="#fff" />
              </View>
              <Text style={styles.headerTitle}>¿Olvidaste tu contraseña?</Text>
              <Text style={styles.headerSubtitle}>Ingresa tu correo para restablecerla</Text>
            </View>
            <View style={styles.formContainer}>
              <View style={[styles.inputWrapper, focusedField === 'resetEmail' && styles.inputWrapperFocused]}>
                <Icon name="email" size={20} color="#e91e63" />
                <TextInput
                  style={styles.input}
                  placeholder="Correo electrónico"
                  placeholderTextColor="#999"
                  value={resetEmail}
                  onChangeText={setResetEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  onFocus={() => setFocusedField('resetEmail')}
                  onBlur={() => setFocusedField(null)}
                />
              </View>
              <TouchableOpacity style={styles.button} onPress={handleForgotPassword} disabled={loading}>
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Enviar instrucciones</Text>}
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowForgotPassword(false)} style={styles.backLink}>
                <Icon name="arrow-back" size={16} color="#e91e63" />
                <Text style={styles.backLinkText}>Volver al inicio de sesión</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardContainer}>
        <ScrollView 
          contentContainerStyle={styles.scrollContainer} 
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <View style={styles.headerCircle}>
              <Icon name="person" size={40} color="#fff" />
            </View>
            <Text style={styles.welcomeText}>🎀 Ecoment Belleza</Text>
            <Text style={styles.headerTitle}>¡Bienvenido!</Text>
            <Text style={styles.headerSubtitle}>Inicia sesión para descubrir las mejores ofertas</Text>
          </View>

          <View style={styles.formContainer}>
            <View style={[styles.inputWrapper, focusedField === 'email' && styles.inputWrapperFocused]}>
              <Icon name="email" size={20} color="#e91e63" />
              <TextInput
                style={styles.input}
                placeholder="Correo electrónico"
                placeholderTextColor="#999"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
              />
            </View>

            <View style={[styles.inputWrapper, focusedField === 'password' && styles.inputWrapperFocused]}>
              <Icon name="lock" size={20} color="#e91e63" />
              <TextInput
                style={styles.input}
                placeholder="Contraseña"
                placeholderTextColor="#999"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCorrect={false}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Icon name={showPassword ? 'visibility' : 'visibility-off'} size={20} color="#999" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity onPress={() => setShowForgotPassword(true)} style={styles.forgotLink}>
              <Text style={styles.forgotLinkText}>¿Olvidaste tu contraseña?</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.loginButton} onPress={handleLogin} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.loginButtonText}>Iniciar Sesión</Text>}
            </TouchableOpacity>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>o</Text>
              <View style={styles.dividerLine} />
            </View>

            <View style={styles.motivationCard}>
              <Icon name="favorite" size={24} color="#e91e63" />
              <Text style={styles.motivationText}>
                ¡Bienvenido a tu tienda de belleza favorita! Descubre productos exclusivos y las mejores ofertas.
              </Text>
            </View>

            <View style={styles.registerRow}>
              <Text style={styles.registerText}>¿No tienes cuenta?</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                <Text style={styles.registerLink}> Regístrate aquí</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.versionText}>Versión 1.0.0</Text>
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
  header: { alignItems: 'center', paddingTop: 50, paddingBottom: 30, backgroundColor: '#e91e63', borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
  headerCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  welcomeText: { fontSize: 14, color: 'rgba(255,255,255,0.9)', marginBottom: 8, letterSpacing: 1 },
  headerTitle: { fontSize: 28, fontWeight: 'bold', color: '#fff', marginBottom: 8 },
  headerSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.9)', textAlign: 'center', paddingHorizontal: 40 },
  formContainer: { paddingHorizontal: 24, paddingTop: 32 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: '#e0e0e0', borderRadius: 12, paddingHorizontal: 16, marginBottom: 16, backgroundColor: '#fff', height: 52 },
  inputWrapperFocused: { borderColor: '#e91e63', borderWidth: 2 },
  input: { flex: 1, fontSize: 16, color: '#333', marginLeft: 12, paddingVertical: Platform.OS === 'ios' ? 12 : 8 },
  forgotLink: { alignSelf: 'flex-end', marginBottom: 24 },
  forgotLinkText: { color: '#e91e63', fontSize: 13, fontWeight: '500' },
  loginButton: { backgroundColor: '#e91e63', borderRadius: 12, paddingVertical: 16, alignItems: 'center', marginBottom: 20, shadowColor: '#e91e63', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 5 },
  loginButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 20 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#e0e0e0' },
  dividerText: { marginHorizontal: 16, color: '#999', fontSize: 14 },
  motivationCard: { flexDirection: 'row', backgroundColor: '#fce4ec', borderRadius: 12, padding: 16, marginBottom: 20, alignItems: 'center', gap: 12 },
  motivationText: { flex: 1, fontSize: 12, color: '#666', lineHeight: 18 },
  registerRow: { flexDirection: 'row', justifyContent: 'center', paddingBottom: 20 },
  registerText: { color: '#666', fontSize: 14 },
  registerLink: { color: '#e91e63', fontSize: 14, fontWeight: '600' },
  button: { backgroundColor: '#e91e63', borderRadius: 12, paddingVertical: 16, alignItems: 'center', marginBottom: 16 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  backLink: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  backLinkText: { color: '#e91e63', fontSize: 14 },
  versionText: { textAlign: 'center', color: '#ccc', fontSize: 12, marginTop: 10 },
});

export default LoginScreen;