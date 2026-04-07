/**
 * Portfolio Model - API calls and data access for portfolio management
 */
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Get token from localStorage
const getAuthToken = () => localStorage.getItem('token');

const getConfig = () => ({
  headers: {
    Authorization: `Bearer ${getAuthToken()}`
  }
});

export const portfolioModel = {
  /**
   * Get all portfolios for the user
   */
  getAll: async () => {
    const response = await axios.get(`${API_BASE_URL}/portfolio`, getConfig());
    return response.data;
  },

  /**
   * Get portfolio by ID
   */
  getById: async (portfolioId) => {
    const response = await axios.get(`${API_BASE_URL}/portfolio/${portfolioId}`, getConfig());
    return response.data;
  },

  /**
   * Create new portfolio
   */
  create: async (data) => {
    const response = await axios.post(`${API_BASE_URL}/portfolio`, data, getConfig());
    return response.data;
  },

  /**
   * Update portfolio
   */
  update: async (portfolioId, data) => {
    const response = await axios.put(
      `${API_BASE_URL}/portfolio/${portfolioId}`,
      data,
      getConfig()
    );
    return response.data;
  },

  /**
   * Delete portfolio
   */
  delete: async (portfolioId) => {
    const response = await axios.delete(
      `${API_BASE_URL}/portfolio/${portfolioId}`,
      getConfig()
    );
    return response.data;
  },

  /**
   * Add stock to portfolio
   */
  addStock: async (portfolioId, stockData) => {
    const response = await axios.post(
      `${API_BASE_URL}/portfolio/${portfolioId}/stocks`,
      stockData,
      getConfig()
    );
    return response.data;
  },

  /**
   * Update stock in portfolio
   */
  updateStock: async (portfolioId, stockId, stockData) => {
    const response = await axios.put(
      `${API_BASE_URL}/portfolio/${portfolioId}/stocks/${stockId}`,
      stockData,
      getConfig()
    );
    return response.data;
  },

  /**
   * Delete stock from portfolio
   */
  deleteStock: async (portfolioId, stockId) => {
    const response = await axios.delete(
      `${API_BASE_URL}/portfolio/${portfolioId}/stocks/${stockId}`,
      getConfig()
    );
    return response.data;
  },

  /**
   * Fetch real-time prices for stocks in portfolio
   */
  fetchPrices: async (portfolioId) => {
    const response = await axios.post(
      `${API_BASE_URL}/portfolio/${portfolioId}/fetch-prices`,
      {},
      getConfig()
    );
    return response.data;
  },

  /**
   * Get price fetch progress
   */
  fetchPricesProgress: async (portfolioId) => {
    const response = await axios.get(
      `${API_BASE_URL}/portfolio/${portfolioId}/fetch-prices/progress`,
      getConfig()
    );
    return response.data;
  }
};

export default portfolioModel;
