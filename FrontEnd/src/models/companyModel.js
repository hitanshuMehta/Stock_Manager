/**
 * Company Model - API calls and data access for company/stock information
 */
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const companyModel = {
  /**
   * Search companies by name, symbol, or ISIN
   */
  search: async (query) => {
    const response = await axios.get(`${API_BASE_URL}/companies/search`, {
      params: { q: query },
      timeout: 10000
    });
    return response.data;
  },

  /**
   * Get company by stock symbol
   */
  getBySymbol: async (symbol) => {
    const response = await axios.get(
      `${API_BASE_URL}/companies/symbol/${symbol}`,
      { timeout: 10000 }
    );
    return response.data;
  },

  /**
   * Get all companies with pagination
   */
  getAll: async (page = 1, limit = 50) => {
    const response = await axios.get(`${API_BASE_URL}/companies/all`, {
      params: { page, limit },
      timeout: 10000
    });
    return response.data;
  }
};

export default companyModel;
