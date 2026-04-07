// Market hours configuration (IST)
export const MARKET_HOURS = {
  openHour: 9,
  openMinute: 0,
  closeHour: 16,
  closeMinute: 0,
  timezone: 'Asia/Kolkata'
};

// API rate limiting configuration
export const API_CONFIG = {
  maxCallsPerMinute: 50,
  delayBetweenCalls: 1200,
  batchSize: 10
};

// Tax configuration
export const TAX_CONFIG = {
  longTermThreshold: 366, // days
  longTermRate: 0.125, // 12.5%
  shortTermRate: 0.20 // 20%
};

// Token expiry times
export const TOKEN_EXPIRES = {
  access: '15m',
  refresh: '7d'
};

// Validation patterns
export const VALIDATION_PATTERNS = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  minPasswordLength: 6,
  minSearchLength: 2
};
