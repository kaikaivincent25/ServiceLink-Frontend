import React, { createContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ToastAndroid, Platform, Alert } from 'react-native';

import apiClient, { registerUser, loginUser, getMe } from '../api/client';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    restoreSession();
  }, []);

  const restoreSession = async () => {
    try {
      const accessToken = await AsyncStorage.getItem('accessToken');
      if (!accessToken) {
        setLoading(false);
        return;
      }
      apiClient.defaults.headers.Authorization = `Bearer ${accessToken}`;
      const response = await getMe();
      setUser(response.data);
      setIsAuthenticated(true);
    } catch {
      await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
      setUser(null);
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
  };

  const login = async (username, password) => {
    try {
      setLoading(true);
      const data = await loginUser({ username, password });
      const { access, refresh, user } = data;

      await AsyncStorage.setItem('accessToken', access);
      await AsyncStorage.setItem('refreshToken', refresh);

      apiClient.defaults.headers.Authorization = `Bearer ${access}`;
      setUser(user);
      setIsAuthenticated(true);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.detail || 'Invalid username or password.',
      };
    } finally {
      setLoading(false);
    }
  };

  const register = async (formData) => {
    try {
      setLoading(true);
      const res = await registerUser(formData);

      // Show success only if the request actually succeeds
      if (Platform.OS === 'android') {
        ToastAndroid.show('Registration successful. Login now.', ToastAndroid.LONG);
      } else {
        Alert.alert("Success", "Registration successful. Login now.");

      }

      return { success: true, data: res };
      console.log('Registration successful:', res);
    } catch (error) {
      const status = error.response?.status;
      const data = error.response?.data;

      // Extract specific field errors (e.g., "email": ["This email is already taken"])
      let errorMessages = {};
      
      if (status === 400 && data) {
        // If the backend returns an object of errors, pass it to the UI
        errorMessages = typeof data === 'object' ? data : { general: data };
      } else {
        errorMessages = { non_field_errors: 'Something went wrong. Please try again.' };
      }

      return { success: false, errors: errorMessages };
    } finally {
      setLoading(false);
    }
  };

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