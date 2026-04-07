import express from 'express';
import * as authController from '../controllers/authController.js';
import { authenticateToken } from '../middleware/auth.js';
import { initializeAdminUser } from '../services/authService.js';

const router = express.Router();

// Public routes
router.post('/signup', authController.signup);
router.post('/login', authController.login);
router.post('/google', authController.googleLogin);
router.post('/refresh-token', authController.refreshToken);

// Protected routes
router.get('/validate', authenticateToken, authController.validateToken);
router.post('/logout', authenticateToken, authController.logout);

// Export router and helper
export { initializeAdminUser };
export default router;