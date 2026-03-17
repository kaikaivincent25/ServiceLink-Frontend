import React, { createContext, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import apiClient, { registerUser, loginUser, getMe } from '../api/client';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    restoreSession();
  }, []);

  // Restore session from AsyncStorage
  const restoreSession = async () => {
    try {
      const accessToken = await AsyncStorage.getItem('accessToken');

      if (!accessToken) {
        setLoading(false);
        return;
      }

      // IMPORTANT: inject token into axios BEFORE calling /me
      apiClient.defaults.headers.Authorization = `Bearer ${accessToken}`;

      const response = await getMe();

      // response.data must be the actual user object
      setUser(response.data);
      setIsAuthenticated(true);
    } catch (error) {
      await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
      setUser(null);
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
  };

  // Login user
  const login = async (username, password) => {
    try {
      setLoading(true);

      const data = await loginUser({ username, password });

      // Expected shape: { access, refresh, user }
      const { access, refresh, user } = data;

      // Persist tokens
      await AsyncStorage.setItem('accessToken', access);
      await AsyncStorage.setItem('refreshToken', refresh);

      // Sync axios immediately
      apiClient.defaults.headers.Authorization = `Bearer ${access}`;

      // Store ONLY the user object
      setUser(user);
      setIsAuthenticated(true);
    } catch (error) {
      console.log('STATUS:', error.response?.status);
      console.log('DATA:', error.response?.data);
      Alert.alert('Login Failed', 'Invalid username or password.');
    } finally {
      setLoading(false);
    }
  };

  // Register user
  const register = async (formData) => {
    try {
      setLoading(true);
      await registerUser(formData);

      Alert.alert(
        'Registration Successful',
        'You can now log in with your credentials.'
      );
    } catch (error) {
      console.log('STATUS:', error.response?.status);
      console.log('DATA:', error.response?.data);
      Alert.alert('Registration Failed', 'Please check your details and try again.');
    } finally {
      setLoading(false);
    }
  };

  // Logout
  const logout = async () => {
    await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
    apiClient.defaults.headers.Authorization = '';
    setUser(null);
    setIsAuthenticated(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
