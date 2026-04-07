import Portfolio from '../models/Portfolio.js';
import { validateStockInput, validatePortfolioInput } from '../utils/validators.js';
import { recalculateStockMetrics, calculatePortfolioMetrics, fetchStockPrice } from './priceService.js';
import { needsPriceUpdate } from '../utils/marketHours.js';

/**
 * Create new portfolio
 */
export const createPortfolio = async (userId, username, name, description) => {
  const validation = validatePortfolioInput(name, description);
  if (!validation.valid) {
    throw { statusCode: 400, message: validation.error };
  }

  const portfolio = await Portfolio.create({
    userId,
    username,
    name,
    description,
    stocks: []
  });

  return portfolio;
};

/**
 * Get all portfolios for a user
 */
export const getUserPortfolios = async (userId) => {
  const portfolios = await Portfolio.find({ userId })
    .select('_id name description createdAt stocks')
    .lean();

  return portfolios.map(portfolio => ({
    ...portfolio,
    stockCount: portfolio.stocks?.length || 0,
    metrics: calculatePortfolioMetrics(portfolio.stocks)
  }));
};

/**
 * Get portfolio by ID with validation
 */
export const getPortfolioById = async (portfolioId, userId) => {
  const portfolio = await Portfolio.findOne({
    _id: portfolioId,
    userId
  });

  if (!portfolio) {
    throw { statusCode: 404, message: 'Portfolio not found' };
  }

  return {
    ...portfolio.toObject(),
    metrics: calculatePortfolioMetrics(portfolio.stocks)
  };
};

/**
 * Update portfolio details
 */
export const updatePortfolio = async (portfolioId, userId, name, description) => {
  const validation = validatePortfolioInput(name, description);
  if (!validation.valid) {
    throw { statusCode: 400, message: validation.error };
  }

  const portfolio = await Portfolio.findOneAndUpdate(
    { _id: portfolioId, userId },
    { name, description },
    { new: true }
  );

  if (!portfolio) {
    throw { statusCode: 404, message: 'Portfolio not found' };
  }

  return portfolio;
};

/**
 * Delete portfolio
 */
export const deletePortfolio = async (portfolioId, userId) => {
  const result = await Portfolio.findOneAndDelete({
    _id: portfolioId,
    userId
  });

  if (!result) {
    throw { statusCode: 404, message: 'Portfolio not found' };
  }

  return { message: 'Portfolio deleted successfully' };
};

/**
 * Add stock to portfolio
 */
export const addStock = async (portfolioId, userId, stockData) => {
  const validation = validateStockInput(stockData);
  if (!validation.valid) {
    throw { statusCode: 400, message: validation.error };
  }

  const portfolio = await Portfolio.findOne({
    _id: portfolioId,
    userId
  });

  if (!portfolio) {
    throw { statusCode: 404, message: 'Portfolio not found' };
  }

  const newStock = {
    symbol: stockData.symbol.toUpperCase(),
    shortName: stockData.shortName,
    fullName: stockData.fullName,
    ineIsin: stockData.ineIsin,
    purchaseDate: new Date(stockData.purchaseDate),
    quantity: parseFloat(stockData.quantity),
    purchaseAmount: parseFloat(stockData.purchaseAmount)
  };

  portfolio.stocks.push(newStock);
  await portfolio.save();

  return portfolio;
};

/**
 * Update stock in portfolio
 */
export const updateStock = async (portfolioId, userId, stockId, stockData) => {
  const validation = validateStockInput(stockData);
  if (!validation.valid) {
    throw { statusCode: 400, message: validation.error };
  }

  const portfolio = await Portfolio.findOne({
    _id: portfolioId,
    userId,
    'stocks._id': stockId
  });

  if (!portfolio) {
    throw { statusCode: 404, message: 'Stock not found' };
  }

  const stockIndex = portfolio.stocks.findIndex(s => s._id.toString() === stockId);
  if (stockIndex === -1) {
    throw { statusCode: 404, message: 'Stock not found' };
  }

  portfolio.stocks[stockIndex] = {
    ...portfolio.stocks[stockIndex],
    symbol: stockData.symbol.toUpperCase(),
    shortName: stockData.shortName,
    fullName: stockData.fullName,
    ineIsin: stockData.ineIsin,
    purchaseDate: new Date(stockData.purchaseDate),
    quantity: parseFloat(stockData.quantity),
    purchaseAmount: parseFloat(stockData.purchaseAmount)
    // Note: Intentionally NOT preserving old cmpRate and priceFetchedAt
    // Force fresh price fetch after editing since metrics have changed
  };

  // Clear old price data so fresh fetch is required
  delete portfolio.stocks[stockIndex].cmpRate;
  delete portfolio.stocks[stockIndex].priceFetchedAt;
  delete portfolio.stocks[stockIndex].cmpAmount;
  delete portfolio.stocks[stockIndex].cmpDate;
  delete portfolio.stocks[stockIndex].profitLoss;
  delete portfolio.stocks[stockIndex].daysHeld;
  delete portfolio.stocks[stockIndex].taxSlab;
  delete portfolio.stocks[stockIndex].taxAmount;

  await portfolio.save();

  return portfolio;
};

/**
 * Delete stock from portfolio
 */
export const deleteStock = async (portfolioId, userId, stockId) => {
  const portfolio = await Portfolio.findOne({
    _id: portfolioId,
    userId
  });

  if (!portfolio) {
    throw { statusCode: 404, message: 'Portfolio not found' };
  }

  const initialLength = portfolio.stocks.length;
  portfolio.stocks = portfolio.stocks.filter(s => s._id.toString() !== stockId);

  if (portfolio.stocks.length === initialLength) {
    throw { statusCode: 404, message: 'Stock not found' };
  }

  await portfolio.save();

  return portfolio;
};

/**
 * Check which stocks need price updates
 */
export const getStocksNeedingPriceUpdate = (portfolio) => {
  return portfolio.stocks
    .filter(stock => {
      const { needsUpdate } = needsPriceUpdate(stock);
      return needsUpdate;
    })
    .map(stock => stock.symbol);
};

/**
 * Update all stocks with given symbol and price and metrics
 */
export const updateStockPrice = async (portfolioId, userId, symbol, price) => {
  const portfolio = await Portfolio.findOne({
    _id: portfolioId,
    userId
  });

  if (!portfolio) {
    throw { statusCode: 404, message: 'Portfolio not found' };
  }

  // Find all stocks with this symbol (multiple stocks of same company on different dates)
  const matchingStocks = portfolio.stocks.filter(s => s.symbol === symbol.toUpperCase());
  if (matchingStocks.length === 0) {
    throw { statusCode: 404, message: `Stock ${symbol} not found in portfolio` };
  }

  // Update ALL stocks with the same symbol
  matchingStocks.forEach(stock => {
    stock.cmpRate = price;
    stock.priceFetchedAt = new Date();
    recalculateStockMetrics(stock);
  });

  portfolio.lastCmpUpdate = new Date();
  await portfolio.save();

  return portfolio;
};

/**
 * Get price fetch progress
 */
export const getPriceFetchProgress = (progressKey, progressStore) => {
  const progress = progressStore.get(progressKey);

  if (!progress) {
    return {
      status: 'idle',
      message: 'No active price fetch operation'
    };
  }

  return progress;
};

/**
 * Initialize price fetch progress
 */
export const initializePriceFetchProgress = (progressKey, totalStocks, progressStore) => {
  progressStore.set(progressKey, {
    status: 'fetching',
    total: totalStocks,
    completed: 0,
    current: null,
    errors: []
  });
};

/**
 * Update price fetch progress
 */
export const updatePriceFetchProgress = (progressKey, stockSymbol, isSuccess, error, progressStore) => {
  const progress = progressStore.get(progressKey);
  if (!progress) return;

  progress.completed += 1;
  progress.current = stockSymbol;

  if (!isSuccess && error) {
    progress.errors.push({ symbol: stockSymbol, error });
  }

  if (progress.completed === progress.total) {
    progress.status = error ? 'completed_with_errors' : 'completed';
  }

  progressStore.set(progressKey, progress);
};

/**
 * Clear price fetch progress
 */
export const clearPriceFetchProgress = (progressKey, progressStore) => {
  progressStore.delete(progressKey);
};
