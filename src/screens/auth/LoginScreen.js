import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Alert,
  Image,
  Dimensions,
  StatusBar,
} from 'react-native';

import { useNavigation } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthContext } from '../../context/AuthContext';

const { width } = Dimensions.get('window');

const LoginScreen = () => {
  const navigation = useNavigation();
  const { login, loading } = useContext(AuthContext);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
    if (!username || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    
    // Await the login function to get the returned object
    const result = await login(username, password);
    
    // Check if the login failed and show the error message
    if (!result.success) {
      Alert.alert('Login Error', result.message);
    }
  };
  return (
    <SafeAreaProvider style={Styles.SafeAreaProvider}>
      <StatusBar barStyle="light-content" backgroundColor="#0066CC" />
      
      {/* Background Decorator */}
      <View style={Styles.headerBackground}>
        <Image
           source={require('../../../assets/logo.png')}
           style={Styles.headerLogo}
           resizeMode="contain"
        />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={Styles.container}
      >
        <View style={Styles.card}>
          <View style={Styles.headerTextContainer}>
            <Text style={Styles.title}>Welcome Back</Text>
            <Text style={Styles.subtitle}>Login to your ServiceLink account</Text>
          </View>

          <View style={Styles.form}>
            <View style={Styles.inputContainer}>
              <Text style={Styles.inputLabel}>Username</Text>
              <TextInput
                placeholder="Enter your username"
                placeholderTextColor="#A0A0A0"
                value={username}
                onChangeText={setUsername}
                style={Styles.input}
                autoCapitalize="none"
              />
            </View>

            <View style={Styles.inputContainer}>
              <Text style={Styles.inputLabel}>Password</Text>
              <TextInput
                placeholder="Enter your password"
                placeholderTextColor="#A0A0A0"
                value={password}
                onChangeText={setPassword}
                style={Styles.input}
                secureTextEntry
              />
            </View>

            <TouchableOpacity onPress={() => { /* Add Forgot Password Logic Later */ }}>
              <Text style={Styles.forgotPassword}>Forgot Password?</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={Styles.button}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.8}
            >
              <Text style={Styles.buttonText}>
                {loading ? 'Please wait...' : 'Login'}
              </Text>
            </TouchableOpacity>

            <View style={Styles.footerContainer}>
              <Text style={Styles.footerText}>Don't have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                <Text style={Styles.link}>Register</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaProvider>
  );
};

const Styles = StyleSheet.create({
  SafeAreaProvider: {
    flex: 1,
    backgroundColor: '#F0F2F5', 
  },
  headerBackground: {
    backgroundColor: '#a7bda98f',
    height: 300,
    width: '100%',
    position: 'absolute',
    top: 0,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 60, 
  },
  headerLogo: {
    width: 150,
    height: 200,
    opacity: 0.9,
    marginBottom: 10,
    borderRadius: 20,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 30,
    width: '100%',
    // Shadow for iOS
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    // Shadow for Android
    elevation: 8,
  },
  headerTextContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  title: {
    fontSize: 26,
    fontWeight: '800', // Extra bold
    color: '#1A1A1A',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
  },
  form: {
    width: '100%',
  },
  inputContainer: {
    marginBottom: 15,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
    marginBottom: 5,
    marginLeft: 5,
  },
  input: {
    backgroundColor: '#F5F6FA', // Very light blue/gray
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 14,
    fontSize: 15,
    color: '#333',
    borderWidth: 1,
    borderColor: 'transparent', // Setup for focus state later
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    color: '#666',
    fontSize: 13,
    marginBottom: 25,
  },
  button: {
    backgroundColor: '#0066CC',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    // Button Shadow
    shadowColor: '#0066CC',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  footerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
  },
  footerText: {
    color: '#666',
    fontSize: 14,
  },
  link: {
    color: '#0066CC',
    fontWeight: 'bold',
    fontSize: 14,
  },
});

export default LoginScreen;