import express from 'express';
import * as portfolioController from '../controllers/portfolioController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Apply authentication middleware to all routes
router.use(authenticateToken);

// Portfolio CRUD routes
router.post('/', portfolioController.createPortfolio);
router.get('/', portfolioController.getAllPortfolios);
router.get('/:id', portfolioController.getPortfolioById);
router.put('/:id', portfolioController.updatePortfolio);
router.delete('/:id', portfolioController.deletePortfolio);

// Stock routes
router.post('/:id/stocks', portfolioController.addStock);
router.put('/:id/stocks/:stockId', portfolioController.updateStock);
router.delete('/:id/stocks/:stockId', portfolioController.deleteStock);

// Price fetching routes
router.post('/:id/fetch-prices', portfolioController.fetchPrices);
router.get('/:id/fetch-prices/progress', portfolioController.fetchPricesProgress);

export default router;