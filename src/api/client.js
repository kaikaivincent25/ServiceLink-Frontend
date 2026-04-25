import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE_URL = 'http://192.168.0.100:8000';  // physical emulator
//const BASE_URL = 'http://10.0.2.2:8000';   // android studio emulator


const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * REQUEST INTERCEPTOR
 */
apiClient.interceptors.request.use(
  async (config) => {
    // 1. IF THIS IS A RETRY:
    // The new token was already attached in the response interceptor. 
    // Do not touch the headers; just let it pass.
    if (config._retry) {
      console.log('🔄 Retrying request with headers:', config.headers.Authorization);
      return config;
    }

    // 2. NORMAL REQUEST:
    // Load token from storage and attach it.
    const accessToken = await AsyncStorage.getItem('accessToken');
    if (accessToken) {
      // Support for newer Axios versions that use AxiosHeaders object
      if (config.headers.set) {
        config.headers.set('Authorization', `Bearer ${accessToken}`);
      } else {
        config.headers.Authorization = `Bearer ${accessToken}`;
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * RESPONSE INTERCEPTOR
 */
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Check if error is 401 and we haven't tried to refresh yet
    if (
      error.response &&
      error.response.status === 401 &&
      !originalRequest._retry
    ) {
      console.log('⚠️ 401 Detected. Attempting refresh...');
      originalRequest._retry = true;

      try {
        const refreshToken = await AsyncStorage.getItem('refreshToken');

        if (!refreshToken) {
          console.log('❌ No refresh token available.');
          return Promise.reject(error);
        }

        // Use a separate axios instance to prevent infinite loops
        const refreshResponse = await axios.post(
          `${BASE_URL}/api/auth/token/refresh/`,
          { refresh: refreshToken }
        );

        const newAccessToken = refreshResponse.data.access;
        console.log('✅ Token Refreshed:', newAccessToken.slice(-10)); // Log last 10 chars for verification

        // 1. Save new token
        await AsyncStorage.setItem('accessToken', newAccessToken);

        // 2. Update default headers for future requests
        if (apiClient.defaults.headers.common) {
           apiClient.defaults.headers.common['Authorization'] = `Bearer ${newAccessToken}`;
        }
        
        // 3. UPDATE THE FAILED REQUEST'S HEADERS
        // This is the critical fix. We must handle both plain objects and AxiosHeaders.
        const bearerToken = `Bearer ${newAccessToken}`;
        
        if (originalRequest.headers.set) {
            // Newer Axios (v1.x+)
            originalRequest.headers.set('Authorization', bearerToken);
        } else {
            // Older Axios
            originalRequest.headers['Authorization'] = bearerToken;
        }

        console.log('🚀 Retrying original request...');
        return apiClient(originalRequest);

      } catch (refreshError) {
        console.log('❌ Refresh failed. Logging out.');
        await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export const registerUser = async (payload) => {
  return apiClient.post('/api/auth/register/', payload);
};

export const loginUser = async (payload) => {
  const response = await apiClient.post('/api/auth/login/', payload);
  const { access, refresh } = response.data;
  
  await AsyncStorage.setItem('accessToken', access);
  await AsyncStorage.setItem('refreshToken', refresh);
  
  // Update defaults immediately
  if (apiClient.defaults.headers.common) {
      apiClient.defaults.headers.common['Authorization'] = `Bearer ${access}`;
  }

  return response.data;
};

export const getMe = async () => {
  return apiClient.get('/api/auth/profile/');
};

export default apiClient;