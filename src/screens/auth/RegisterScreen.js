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
  ScrollView,
  StatusBar,
} from 'react-native';

import { useNavigation } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RadioButton } from 'react-native-paper';
import { AuthContext } from '../../context/AuthContext';

const RegisterScreen = () => {
  const navigation = useNavigation();
  const { register, loading } = useContext(AuthContext);

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [rePassword, setRePassword] = useState('');
  const [userType, setUserType] = useState('CUSTOMER');

  const validateForm = () => {
  if (!username || !email || !phoneNumber || !password || !rePassword) {
    Alert.alert('Error', 'Please fill in all fields.');
    return false;
  }

  if (!phoneNumber.startsWith('254') && !phoneNumber.startsWith('07')) {
    Alert.alert('Error', 'Phone number must start with 254 or 07.');
    return false;
  }

  if (password !== rePassword) {
    Alert.alert('Error', 'Passwords do not match.');
    return false;
  }

  // Define the password strength rules using Regex
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{8,}$/;

  if (!passwordRegex.test(password)) {
    Alert.alert(
      'Weak Password',
      'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character.'
    );
    return false;
  }

  return true;
};

  // NEW: Logical adjustment to handle the context response
  const handleRegister = async () => {
    if (!validateForm()) return;

    const payload = {
      username,
      email,
      phone_number: phoneNumber,
      password,
      re_password: rePassword,
      user_type: userType,
    };

    const result = await register(payload);

    if (result.success) {
      // Registration was successful, toast is shown by context, move to login
      navigation.navigate('Login');
    } else {
      // Extract and format errors like {"email": ["Already taken"]}
      const errorMessages = Object.keys(result.errors)
        .map(key => `${key.replace('_', ' ')}: ${result.errors[key]}`)
        .join('\n');
      
      Alert.alert('Registration Error', errorMessages);
    }
  };

  return (
    <SafeAreaProvider style={Styles.SafeAreaProvider}>
      <StatusBar barStyle="light-content" backgroundColor="#0066CC" />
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
        <ScrollView contentContainerStyle={Styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={Styles.card}>
            <View style={Styles.headerTextContainer}>
              <Text style={Styles.title}>Join Us Today</Text>
              <Text style={Styles.subtitle}>ServiceLink</Text>
            </View>

            <View style={Styles.formContainer}>
              {/* Username Input */}
              <View style={Styles.inputContainer}>
                <Text style={Styles.inputLabel}>Username</Text>
                <TextInput
                  style={Styles.input}
                  placeholder="Enter your username"
                  value={username}
                  onChangeText={setUsername}
                  autoCapitalize="none"
                />
              </View>

              {/* Email Input */}
              <View style={Styles.inputContainer}>
                <Text style={Styles.inputLabel}>Email Address</Text>
                <TextInput
                  style={Styles.input}
                  placeholder="Enter your email"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              {/* Phone Input */}
              <View style={Styles.inputContainer}>
                <Text style={Styles.inputLabel}>Phone Number</Text>
                <TextInput
                  style={Styles.input}
                  placeholder="254..."
                  value={phoneNumber}
                  onChangeText={setPhoneNumber}
                  keyboardType="phone-pad"
                />
              </View>

              <Text style={Styles.sectionTitle}>I am joining as a:</Text>
              <RadioButton.Group onValueChange={setUserType} value={userType}>
                <View style={Styles.radioGroup}>
                   <TouchableOpacity 
                     style={[Styles.radioOption, userType === 'CUSTOMER' && Styles.radioOptionSelected]}
                     onPress={() => setUserType('CUSTOMER')}
                   >
                      <RadioButton value="CUSTOMER" color="#0066CC" />
                      <Text style={Styles.radioLabel}>Customer</Text>
                   </TouchableOpacity>

                   <TouchableOpacity 
                     style={[Styles.radioOption, userType === 'PROVIDER' && Styles.radioOptionSelected]}
                     onPress={() => setUserType('PROVIDER')}
                   >
                      <RadioButton value="PROVIDER" color="#0066CC" />
                      <Text style={Styles.radioLabel}>Service Provider</Text>
                   </TouchableOpacity>
                </View>
              </RadioButton.Group>

              {/* Password Inputs */}
              <View style={Styles.inputContainer}>
                <Text style={Styles.inputLabel}>Password</Text>
                <TextInput
                  style={Styles.input}
                  placeholder="Min 8 characters"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                />
              </View>

              <View style={Styles.inputContainer}>
                <Text style={Styles.inputLabel}>Confirm Password</Text>
                <TextInput
                  style={Styles.input}
                  placeholder="Re-enter password"
                  value={rePassword}
                  onChangeText={setRePassword}
                  secureTextEntry
                />
              </View>

              <TouchableOpacity
                style={Styles.button}
                onPress={handleRegister}
                disabled={loading}
              >
                <Text style={Styles.buttonText}>
                  {loading ? 'Creating Account...' : 'Create Account'}
                </Text>
              </TouchableOpacity>

              <View style={Styles.footerContainer}>
                <Text style={Styles.footerText}>Already have an account? </Text>
                <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                  <Text style={Styles.link}>Login</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
          <View style={{ height: 30 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaProvider>
  );
};

// ... Styles are defined below.

const Styles = StyleSheet.create({
  SafeAreaProvider: {
    flex: 1,
    backgroundColor: '#F0F2F5', // Light gray background
  },
  headerBackground: {
    backgroundColor: 'lightblue',
    height: 150,
    width: '100%',
    position: 'absolute',
    top: 0,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 0,
  },
  headerLogo: {
    width: 150,
    height: 150,
    opacity: 0.9,
    borderRadius: 20,

  },
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingTop: 100, // Push content down to start below header area
    marginTop: 50,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 25,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 8,
  },
  headerTextContainer: {
    alignItems: 'center',
    marginBottom: 25,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1A1A1A',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 14,
    color: '#888',
  },
  formContainer: {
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
    backgroundColor: '#F5F6FA',
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 12, // Slightly smaller vertical padding than login to save space
    fontSize: 15,
    color: '#333',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  sectionTitleContainer: {
    marginTop: 5,
    marginBottom: 10,
    marginLeft: 5,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#444',
  },
  radioGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F6FA',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    width: '48%', // Split width
    borderWidth: 1,
    borderColor: 'transparent',
  },
  radioOptionSelected: {
    borderColor: '#0066CC',
    backgroundColor: '#E6F0FA', // Very light blue tint
  },
  radioLabel: {
    fontSize: 14,
    color: '#333',
    marginLeft: 4,
  },
  button: {
    backgroundColor: '#0066CC',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
    shadowColor: '#0066CC',
    shadowOffset: { width: 0, height: 4 },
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

export default RegisterScreen;