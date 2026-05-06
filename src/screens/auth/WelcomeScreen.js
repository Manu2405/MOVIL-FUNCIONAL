import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';
import { MaterialIcons as Icon } from '@expo/vector-icons';

const WelcomeScreen = ({ navigation }) => {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.backgroundTop} />
      <View style={styles.content}>
        <View style={styles.heroCard}>
          <View style={styles.logoBadge}>
            <Icon name="spa" size={34} color="#fff" />
          </View>
          <Text style={styles.logo}>Ecoment Belleza</Text>
          <Text style={styles.title}>Tu tienda favorita de cuidado personal</Text>
          <Text style={styles.subtitle}>
            Explora productos originales, carrito inteligente y compra segura en minutos.
          </Text>

          <View style={styles.featureList}>
            <View style={styles.featureItem}>
              <Icon name="local-shipping" size={18} color="#e91e63" />
              <Text style={styles.featureText}>Envio rapido</Text>
            </View>
            <View style={styles.featureItem}>
              <Icon name="verified-user" size={18} color="#e91e63" />
              <Text style={styles.featureText}>Compra segura</Text>
            </View>
            <View style={styles.featureItem}>
              <Icon name="support-agent" size={18} color="#e91e63" />
              <Text style={styles.featureText}>Soporte directo</Text>
            </View>
          </View>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity style={styles.primaryButton} onPress={() => navigation.navigate('Login')}>
            <Text style={styles.primaryButtonText}>Iniciar sesion</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.secondaryButton} onPress={() => navigation.navigate('Register')}>
            <Text style={styles.secondaryButtonText}>Crear cuenta</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.guestButton} onPress={() => navigation.navigate('Login')}>
            <Text style={styles.guestButtonText}>Continuar como invitado</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f4f5f7',
  },
  backgroundTop: {
    height: 190,
    backgroundColor: '#e91e63',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  content: {
    flex: 1,
    marginTop: -130,
    paddingHorizontal: 18,
    paddingBottom: 22,
    justifyContent: 'space-between',
  },
  heroCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 6,
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#e91e63',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  logo: {
    fontSize: 30,
    fontWeight: '700',
    color: '#e91e63',
  },
  title: {
    marginTop: 10,
    fontSize: 20,
    fontWeight: '700',
    color: '#1d1d1d',
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 12,
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  featureList: {
    marginTop: 18,
    width: '100%',
    gap: 10,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fdf0f6',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  featureText: {
    color: '#333',
    fontSize: 14,
    fontWeight: '500',
  },
  actions: {
    width: '100%',
    marginTop: 18,
    gap: 12,
  },
  primaryButton: {
    backgroundColor: '#e91e63',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: '#fff',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e91e63',
  },
  secondaryButtonText: {
    color: '#e91e63',
    fontSize: 16,
    fontWeight: '600',
  },
  guestButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  guestButtonText: {
    fontSize: 14,
    color: '#666',
    textDecorationLine: 'underline',
  },
});

export default WelcomeScreen;
