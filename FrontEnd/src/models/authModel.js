/**
 * Auth Model - API calls and data access for authentication
 * This layer handles all communication with the backend auth endpoints
 */
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const authAPI = axios.create({
  baseURL: `${API_BASE_URL}/auth`,
  timeout: 30000,
});

export const authModel = {
  /**
   * User signup
   */
  signup: async (username, email, password, fullName) => {
    const response = await axios.post(`${API_BASE_URL}/auth/signup`, {
      username,
      email,
      password,
      fullName
    });
    return response.data;
  },

  /**
   * User login
   */
  login: async (username, password) => {
    const response = await axios.post(`${API_BASE_URL}/auth/login`, {
      username,
      password
    });
    return response.data;
  },

  /**
   * Google OAuth login
   */
  googleLogin: async (credential) => {
    const response = await axios.post(`${API_BASE_URL}/auth/google`, {
      credential
    });
    return response.data;
  },

  /**
   * Refresh access token
   */
  refreshToken: async (refreshToken) => {
    const response = await axios.post(`${API_BASE_URL}/auth/refresh-token`, {
      refreshToken
    });
    return response.data;
  },

  /**
   * Validate token and get user
   */
  validateToken: async (token) => {
    const response = await axios.get(`${API_BASE_URL}/auth/validate`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    return response.data;
  },

  /**
   * User logout
   */
  logout: async (token) => {
    const response = await axios.post(`${API_BASE_URL}/auth/logout`, {}, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    return response.data;
  }
};

export default authModel;
