import * as portfolioService from '../services/portfolioService.js';
import { fetchStockPrice, calculatePortfolioMetrics } from '../services/priceService.js';
import { needsPriceUpdate } from '../utils/marketHours.js';
import { API_CONFIG } from '../config/constants.js';
import Portfolio from '../models/Portfolio.js';

// Store progress data in memory (use Redis in production)
const progressStore = new Map();

/**
 * Create new portfolio
 */
export const createPortfolio = async (req, res, next) => {
  try {
    const { name, description } = req.body;
    const userId = req.user.userId;
    const username = req.user.username;

    const portfolio = await portfolioService.createPortfolio(userId, username, name, description);

    res.status(201).json(portfolio);
  } catch (error) {
    next(error);
  }
};

/**
 * Get all portfolios for user
 */
export const getAllPortfolios = async (req, res, next) => {
  try {
    const userId = req.user.userId;

    const portfolios = await portfolioService.getUserPortfolios(userId);

    res.json(portfolios);
  } catch (error) {
    next(error);
  }
};

/**
 * Get portfolio by ID
 */
export const getPortfolioById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const portfolio = await portfolioService.getPortfolioById(id, userId);

    res.json(portfolio);
  } catch (error) {
    next(error);
  }
};

/**
 * Update portfolio
 */
export const updatePortfolio = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;
    const userId = req.user.userId;

    const portfolio = await portfolioService.updatePortfolio(id, userId, name, description);

    res.json(portfolio);
  } catch (error) {
    next(error);
  }
};

/**
 * Delete portfolio
 */
export const deletePortfolio = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const result = await portfolioService.deletePortfolio(id, userId);

    res.json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * Add stock to portfolio
 */
export const addStock = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;
    const stockData = req.body;

    const portfolio = await portfolioService.addStock(id, userId, stockData);

    res.status(201).json(portfolio);
  } catch (error) {
    next(error);
  }
};

/**
 * Update stock in portfolio
 */
export const updateStock = async (req, res, next) => {
  try {
    const { id, stockId } = req.params;
    const userId = req.user.userId;
    const stockData = req.body;

    const portfolio = await portfolioService.updateStock(id, userId, stockId, stockData);

    res.json(portfolio);
  } catch (error) {
    next(error);
  }
};

/**
 * Delete stock from portfolio
 */
export const deleteStock = async (req, res, next) => {
  try {
    const { id, stockId } = req.params;
    const userId = req.user.userId;

    const portfolio = await portfolioService.deleteStock(id, userId, stockId);

    res.json(portfolio);
  } catch (error) {
    next(error);
  }
};

/**
 * Fetch prices for all stocks in portfolio (async operation)
 */
export const fetchPrices = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;
    const progressKey = `${userId}-${id}`;

    const portfolio = await portfolioService.getPortfolioById(id, userId);

    // Get stocks that need updates
    const stocksToUpdate = portfolioService.getStocksNeedingPriceUpdate(portfolio);

    if (stocksToUpdate.length === 0) {
      // Initialize progress with status 'completed' for no stocks to update
      portfolioService.initializePriceFetchProgress(progressKey, 0, progressStore);
      const progress = progressStore.get(progressKey) || {};
      progress.status = 'completed';
      progress.portfolio = portfolio;
      progressStore.set(progressKey, progress);

      return res.json({
        message: 'No stocks need price updates',
        total: 0,
        portfolio
      });
    }

    // Initialize progress tracking
    portfolioService.initializePriceFetchProgress(progressKey, stocksToUpdate.length, progressStore);

    // Return immediately, fetch prices in background
    res.json({
      message: 'Price fetch started',
      total: stocksToUpdate.length
    });

    // Background task: Fetch prices asynchronously
    setImmediate(async () => {
      let callCount = 0;
      const startTime = Date.now();
      let errorCount = 0;

      for (const symbol of stocksToUpdate) {
        try {
          // Rate limiting
          callCount++;
          if (callCount > API_CONFIG.maxCallsPerMinute) {
            const elapsedTime = Date.now() - startTime;
            const requiredDelay = (60 * 1000) - elapsedTime;
            if (requiredDelay > 0) {
              await new Promise(resolve => setTimeout(resolve, requiredDelay));
              callCount = 1;
            }
          }

          // Fetch price
          const priceData = await fetchStockPrice(
            symbol,
            process.env.STOCK_API_KEY,
            process.env.STOCK_API_BASE_URL
          );

          // Update portfolio
          await portfolioService.updateStockPrice(id, userId, symbol, priceData.price);

          // Update progress
          portfolioService.updatePriceFetchProgress(progressKey, symbol, true, null, progressStore);

          // Delay between calls
          await new Promise(resolve => setTimeout(resolve, API_CONFIG.delayBetweenCalls));
        } catch (error) {
          errorCount++;
          console.error(`Error fetching price for ${symbol}:`, error.message);
          portfolioService.updatePriceFetchProgress(
            progressKey,
            symbol,
            false,
            error.message,
            progressStore
          );
        }
      }

      // Fetch updated portfolio
      const updatedPortfolio = await Portfolio.findById(id).lean();
      const progress = progressStore.get(progressKey) || {};
      
      // Convert to plain object and add metrics
      if (updatedPortfolio) {
        // Ensure all stocks have required fields serialized properly
        const stocksWithMetrics = (updatedPortfolio.stocks || []).map(stock => ({
          ...stock,
          // Ensure dates are ISO strings
          purchaseDate: stock.purchaseDate instanceof Date ? stock.purchaseDate.toISOString() : stock.purchaseDate,
          priceFetchedAt: stock.priceFetchedAt instanceof Date ? stock.priceFetchedAt.toISOString() : stock.priceFetchedAt,
          cmpDate: stock.cmpDate instanceof Date ? stock.cmpDate.toISOString() : stock.cmpDate,
          _id: stock._id.toString ? stock._id.toString() : stock._id
        }));
        
        progress.portfolio = {
          ...updatedPortfolio,
          stocks: stocksWithMetrics,
          metrics: calculatePortfolioMetrics(stocksWithMetrics)
        };
      }
      
      // Set final status based on errors
      if (errorCount === stocksToUpdate.length) {
        progress.status = 'failed';
        progress.error = 'All stocks failed to fetch prices';
      } else if (errorCount > 0) {
        progress.status = 'completed_with_errors';
      } else {
        progress.status = 'completed';
      }
      
      progressStore.set(progressKey, progress);
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get price fetch progress
 */
export const fetchPricesProgress = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;
    const progressKey = `${userId}-${id}`;

    const progress = portfolioService.getPriceFetchProgress(progressKey, progressStore);

    res.json(progress);
  } catch (error) {
    next(error);
  }
};
