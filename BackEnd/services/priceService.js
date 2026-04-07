import axios from 'axios';
import { formatSymbolForAPI } from '../utils/marketHours.js';
import { TAX_CONFIG } from '../config/constants.js';

/**
 * Fetch price from Finnhub API
 */
export const fetchFromFinnhub = async (symbol) => {
  const finnhubKey = process.env.FINNHUB_API_KEY;
  if (!finnhubKey) {
    throw new Error('Finnhub API key not configured');
  }

  const finnhubSymbol = formatSymbolForAPI(symbol, 'finnhub');
  console.log(`[Finnhub] Fetching price for ${symbol} (${finnhubSymbol})`);

  try {
    const response = await axios.get('https://finnhub.io/api/v1/quote', {
      params: {
        symbol: finnhubSymbol,
        token: finnhubKey
      },
      timeout: 15000
    });

    if (!response.data || response.data.c === undefined || response.data.c === null) {
      throw new Error('No price data available from Finnhub');
    }

    if (response.data.c === 0) {
      throw new Error('Invalid price data (zero) from Finnhub');
    }

    console.log(`[Finnhub] ✓ Successfully fetched ${symbol}: ₹${response.data.c}`);

    return {
      date: new Date(),
      price: response.data.c,
      source: 'Finnhub'
    };
  } catch (error) {
    if (error.response?.status === 429) {
      throw new Error('Finnhub API rate limit exceeded');
    }
    throw error;
  }
};

/**
 * Fetch price from Yahoo Finance API
 */
export const fetchFromYahooFinance = async (symbol) => {
  const yahooSymbol = formatSymbolForAPI(symbol, 'yahoo');
  console.log(`[Yahoo Finance] Fetching price for ${symbol} (${yahooSymbol})`);

  try {
    const response = await axios.get(`https://query1.finance.yahoo.com/v8/finance/chart/${yahooSymbol}`, {
      timeout: 15000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });

    if (!response.data?.chart?.result?.[0]?.meta?.regularMarketPrice) {
      throw new Error('No price data available from Yahoo Finance');
    }

    const result = response.data.chart.result[0];
    const price = result.meta.regularMarketPrice;

    if (!price || price === 0) {
      throw new Error('Invalid price data (zero) from Yahoo Finance');
    }

    console.log(`[Yahoo Finance] ✓ Successfully fetched ${symbol}: ₹${price}`);

    return {
      date: new Date(),
      price: price,
      source: 'Yahoo Finance'
    };
  } catch (error) {
    if (error.response?.status === 429) {
      throw new Error('Yahoo Finance API rate limit exceeded');
    }
    throw error;
  }
};

/**
 * Fetch price from Alpha Vantage API
 */
export const fetchFromAlphaVantage = async (symbol, apiKey, baseUrl) => {
  const formattedSymbol = formatSymbolForAPI(symbol, 'alpha');
  console.log(`[Alpha Vantage] Fetching price for ${symbol} (${formattedSymbol})`);

  try {
    const response = await axios.get(baseUrl, {
      params: {
        function: 'TIME_SERIES_DAILY',
        symbol: formattedSymbol,
        outputsize: 'compact',
        apikey: apiKey
      },
      timeout: 15000
    });

    const data = response.data;

    if (data['Error Message']) {
      throw new Error(`Alpha Vantage Error: ${data['Error Message']}`);
    }

    if (data['Note'] && data['Note'].includes('call frequency')) {
      throw new Error('API rate limit exceeded');
    }

    const timeSeries = data['Time Series (Daily)'];
    if (!timeSeries || Object.keys(timeSeries).length === 0) {
      throw new Error('No price data available from Alpha Vantage');
    }

    const dates = Object.keys(timeSeries).sort((a, b) => new Date(b) - new Date(a));
    const latestDate = dates[0];
    const latestData = timeSeries[latestDate];

    if (!latestData || !latestData['4. close']) {
      throw new Error('No recent price data available from Alpha Vantage');
    }

    const price = parseFloat(latestData['4. close']);
    
    if (!price || price === 0) {
      throw new Error('Invalid price data (zero) from Alpha Vantage');
    }

    console.log(`[Alpha Vantage] ✓ Successfully fetched ${symbol}: ₹${price}`);

    return {
      date: new Date(),
      price: price,
      source: 'Alpha Vantage'
    };
  } catch (error) {
    if (error.response?.status === 429) {
      throw new Error('Alpha Vantage API rate limit exceeded');
    }
    throw error;
  }
};

/**
 * Fetch stock price from multiple API sources with fallback
 */
export const fetchStockPrice = async (symbol, alphaVantageKey = null, alphaVantageUrl = null) => {
  const errors = [];

  // Try Finnhub
  try {
    console.log(`Attempting to fetch ${symbol} from Finnhub...`);
    return await fetchFromFinnhub(symbol);
  } catch (error) {
    const errorMsg = error.message || error.toString();
    errors.push(`Finnhub: ${errorMsg}`);
    console.warn(`[Finnhub] Failed for ${symbol}: ${errorMsg}`);
  }

  // Try Yahoo Finance
  try {
    console.log(`Attempting to fetch ${symbol} from Yahoo Finance...`);
    return await fetchFromYahooFinance(symbol);
  } catch (error) {
    const errorMsg = error.message || error.toString();
    errors.push(`Yahoo Finance: ${errorMsg}`);
    console.warn(`[Yahoo Finance] Failed for ${symbol}: ${errorMsg}`);
  }

  // Try Alpha Vantage if keys are provided
  if (alphaVantageKey && alphaVantageUrl) {
    try {
      console.log(`Attempting to fetch ${symbol} from Alpha Vantage...`);
      return await fetchFromAlphaVantage(symbol, alphaVantageKey, alphaVantageUrl);
    } catch (error) {
      const errorMsg = error.message || error.toString();
      errors.push(`Alpha Vantage: ${errorMsg}`);
      console.warn(`[Alpha Vantage] Failed for ${symbol}: ${errorMsg}`);
    }
  } else {
    console.warn('[Alpha Vantage] API keys not configured, skipping...');
  }

  console.error(`All APIs failed for ${symbol}:`, errors);
  throw new Error(`Failed to fetch price for ${symbol}. Errors: ${errors.join('; ')}`);
};

/**
 * Recalculate stock metrics based on current price
 */
export const recalculateStockMetrics = (stock, currentDate = new Date()) => {
  if (!stock.cmpRate) return;

  const cmpAmount = stock.cmpRate * stock.quantity;
  const profitLoss = cmpAmount - stock.purchaseAmount;
  const daysHeld = Math.floor((currentDate - stock.purchaseDate) / (1000 * 60 * 60 * 24));
  const taxSlab = daysHeld >= TAX_CONFIG.longTermThreshold ? 'Long Term' : 'Short Term';
  const taxRate = taxSlab === 'Long Term' ? TAX_CONFIG.longTermRate : TAX_CONFIG.shortTermRate;
  const taxAmount = Math.max(profitLoss, 0) * taxRate;

  stock.cmpDate = currentDate;
  stock.cmpAmount = cmpAmount;
  stock.profitLoss = profitLoss;
  stock.daysHeld = daysHeld;
  stock.taxSlab = taxSlab;
  stock.taxAmount = taxAmount;
};

/**
 * Calculate total portfolio metrics
 */
export const calculatePortfolioMetrics = (stocks) => {
  if (!stocks || stocks.length === 0) {
    return {
      totalInvested: 0,
      totalCurrentValue: 0,
      totalGainLoss: 0,
      totalReturnPercent: 0,
      totalTax: 0
    };
  }

  const totalInvested = stocks.reduce((sum, stock) => sum + (stock.purchaseAmount || 0), 0);
  const totalCurrentValue = stocks.reduce((sum, stock) => sum + (stock.cmpAmount || 0), 0);
  const totalGainLoss = stocks.reduce((sum, stock) => sum + (stock.profitLoss || 0), 0);
  const totalTax = stocks.reduce((sum, stock) => sum + (stock.taxAmount || 0), 0);

  const totalReturnPercent = totalInvested > 0 ? (totalGainLoss / totalInvested) * 100 : 0;

  return {
    totalInvested,
    totalCurrentValue,
    totalGainLoss,
    totalReturnPercent,
    totalTax
  };
};
