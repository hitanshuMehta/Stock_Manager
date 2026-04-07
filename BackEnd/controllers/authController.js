import * as authService from '../services/authService.js';

/**
 * Handle user signup
 */
export const signup = async (req, res, next) => {
  try {
    const { username, email, password, fullName } = req.body;

    const result = await authService.signupUser(username, email, password, fullName);

    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * Handle user login
 */
export const login = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    const result = await authService.loginUser(username, password);

    res.json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * Handle Google OAuth login
 */
export const googleLogin = async (req, res, next) => {
  try {
    const { credential } = req.body;

    const result = await authService.loginWithGoogle(credential);

    res.json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * Handle token refresh
 */
export const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token required' });
    }

    const result = await authService.refreshAccessToken(refreshToken);

    res.json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * Validate token and get user data
 */
export const validateToken = async (req, res, next) => {
  try {
    const result = await authService.validateTokenAndGetUser(req.user.userId);

    res.json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * Handle user logout
 */
export const logout = async (req, res) => {
  // Token invalidation is handled on frontend by removing token from localStorage
  // Backend can implement blacklist in future if needed
  res.json({ message: 'Logout successful' });
};
