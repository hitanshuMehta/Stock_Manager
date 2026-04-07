import { VALIDATION_PATTERNS } from '../config/constants.js';

/**
 * Validate email format
 */
export const validateEmail = (email) => {
  return VALIDATION_PATTERNS.email.test(email);
};

/**
 * Validate password strength
 */
export const validatePassword = (password) => {
  if (!password) return { valid: false, error: 'Password is required' };
  if (password.length < VALIDATION_PATTERNS.minPasswordLength) {
    return { valid: false, error: `Password must be at least ${VALIDATION_PATTERNS.minPasswordLength} characters long` };
  }
  return { valid: true };
};

/**
 * Validate username
 */
export const validateUsername = (username) => {
  if (!username) return { valid: false, error: 'Username is required' };
  if (username.length < 3) return { valid: false, error: 'Username must be at least 3 characters' };
  if (username.length > 30) return { valid: false, error: 'Username must be max 30 characters' };
  return { valid: true };
};

/**
 * Validate signup input
 */
export const validateSignupInput = (username, email, password, fullName) => {
  if (!username || !email || !password) {
    return { valid: false, error: 'Username, email and password are required' };
  }

  const usernameValidation = validateUsername(username);
  if (!usernameValidation.valid) return usernameValidation;

  if (!validateEmail(email)) {
    return { valid: false, error: 'Invalid email format' };
  }

  const passwordValidation = validatePassword(password);
  if (!passwordValidation.valid) return passwordValidation;

  return { valid: true };
};

/**
 * Validate login input
 */
export const validateLoginInput = (username, password) => {
  if (!username || !password) {
    return { valid: false, error: 'Username and password required' };
  }
  return { valid: true };
};

/**
 * Validate stock form input
 */
export const validateStockInput = (stockData) => {
  const { symbol, quantity, purchaseDate, purchaseAmount } = stockData;

  if (!symbol || !quantity || !purchaseDate || !purchaseAmount) {
    return { valid: false, error: 'Symbol, quantity, purchase date and amount are required' };
  }

  if (quantity <= 0) {
    return { valid: false, error: 'Quantity must be greater than 0' };
  }

  if (purchaseAmount <= 0) {
    return { valid: false, error: 'Purchase amount must be greater than 0' };
  }

  const date = new Date(purchaseDate);
  if (isNaN(date.getTime())) {
    return { valid: false, error: 'Invalid purchase date' };
  }

  if (date > new Date()) {
    return { valid: false, error: 'Purchase date cannot be in future' };
  }

  return { valid: true };
};

/**
 * Validate portfolio input
 */
export const validatePortfolioInput = (name, description) => {
  if (!name || name.trim().length === 0) {
    return { valid: false, error: 'Portfolio name is required' };
  }

  if (name.length > 100) {
    return { valid: false, error: 'Portfolio name must be max 100 characters' };
  }

  return { valid: true };
};

/**
 * Validate search query
 */
export const validateSearchQuery = (query) => {
  if (!query || query.length < VALIDATION_PATTERNS.minSearchLength) {
    return { valid: false, error: `Search term must be at least ${VALIDATION_PATTERNS.minSearchLength} characters` };
  }
  return { valid: true };
};
