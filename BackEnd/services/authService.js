import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import { TOKEN_EXPIRES } from '../config/constants.js';
import { validateSignupInput, validateLoginInput } from '../utils/validators.js';

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

/**
 * Generate JWT access token
 */
const generateAccessToken = (user) => {
  return jwt.sign(
    { userId: user._id, username: user.username, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: TOKEN_EXPIRES.access }
  );
};

/**
 * Generate refresh token
 */
const generateRefreshToken = (user) => {
  return jwt.sign(
    { userId: user._id },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: TOKEN_EXPIRES.refresh }
  );
};

/**
 * Format user response
 */
const formatUserResponse = (user) => ({
  id: user._id,
  username: user.username,
  email: user.email,
  fullName: user.fullName,
  profilePicture: user.profilePicture,
  authProvider: user.authProvider,
  lastLogin: user.lastLogin
});

/**
 * User signup service
 */
export const signupUser = async (username, email, password, fullName) => {
  // Validate input
  const validation = validateSignupInput(username, email, password, fullName);
  if (!validation.valid) {
    throw { statusCode: 400, message: validation.error };
  }

  // Check if user already exists
  const existingUser = await User.findOne({
    $or: [{ email: email.toLowerCase() }, { username: username.toLowerCase() }]
  });

  if (existingUser) {
    if (existingUser.email === email.toLowerCase()) {
      throw { statusCode: 409, message: 'Email already registered' };
    }
    if (existingUser.username === username.toLowerCase()) {
      throw { statusCode: 409, message: 'Username already taken' };
    }
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(password, 12);

  // Create new user
  const user = await User.create({
    username: username.toLowerCase(),
    email: email.toLowerCase(),
    password: hashedPassword,
    fullName: fullName || username,
    authProvider: 'local',
    isVerified: true
  });

  // Generate tokens
  const token = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  return {
    message: 'Signup successful',
    token,
    refreshToken,
    user: formatUserResponse(user)
  };
};

/**
 * User login service
 */
export const loginUser = async (username, password) => {
  // Validate input
  const validation = validateLoginInput(username, password);
  if (!validation.valid) {
    throw { statusCode: 400, message: validation.error };
  }

  // Find user by username or email
  const user = await User.findOne({
    $or: [
      { username: username.toLowerCase() },
      { email: username.toLowerCase() }
    ]
  });

  if (!user) {
    throw { statusCode: 401, message: 'Invalid credentials' };
  }

  // Check auth provider
  if (user.authProvider === 'google') {
    throw { statusCode: 401, message: 'This account uses Google Sign-In. Please login with Google.' };
  }

  // Verify password
  const isValidPassword = await bcrypt.compare(password, user.password);
  if (!isValidPassword) {
    throw { statusCode: 401, message: 'Invalid credentials' };
  }

  // Update last login
  user.lastLogin = new Date();
  await user.save();

  // Generate tokens
  const token = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  return {
    message: 'Login successful',
    token,
    refreshToken,
    user: formatUserResponse(user)
  };
};

/**
 * Google OAuth login service
 */
export const loginWithGoogle = async (credential) => {
  if (!credential) {
    throw { statusCode: 400, message: 'Google credential required' };
  }

  // Verify Google token
  const ticket = await googleClient.verifyIdToken({
    idToken: credential,
    audience: process.env.GOOGLE_CLIENT_ID
  });

  const payload = ticket.getPayload();
  const { sub: googleId, email, name, picture } = payload;

  // Find or create user
  let user = await User.findOne({
    $or: [{ googleId }, { email: email.toLowerCase() }]
  });

  if (user) {
    // Update existing user
    if (!user.googleId) {
      user.googleId = googleId;
    }
    user.lastLogin = new Date();
    user.profilePicture = picture;
    await user.save();
  } else {
    // Create new user
    const username = email.split('@')[0].toLowerCase() + '_' + Date.now();

    user = await User.create({
      username,
      email: email.toLowerCase(),
      fullName: name,
      googleId,
      profilePicture: picture,
      authProvider: 'google',
      isVerified: true
    });
  }

  // Generate tokens
  const token = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  return {
    message: 'Google login successful',
    token,
    refreshToken,
    user: formatUserResponse(user)
  };
};

/**
 * Refresh token service
 */
export const refreshAccessToken = async (refreshToken) => {
  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.userId);

    if (!user) {
      throw { statusCode: 401, message: 'User not found' };
    }

    const newToken = generateAccessToken(user);
    return {
      token: newToken,
      user: formatUserResponse(user)
    };
  } catch (error) {
    throw { statusCode: 401, message: 'Invalid refresh token' };
  }
};

/**
 * Validate token and get user
 */
export const validateTokenAndGetUser = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw { statusCode: 401, message: 'User not found' };
  }

  return {
    valid: true,
    user: formatUserResponse(user)
  };
};

/**
 * Initialize admin user if not exists
 */
export const initializeAdminUser = async () => {
  try {
    if (process.env.APP_USER && process.env.APP_PASS) {
      const existingUser = await User.findOne({ username: process.env.APP_USER });
      if (!existingUser) {
        const hashedPassword = await bcrypt.hash(process.env.APP_PASS, 12);
        await User.create({
          username: process.env.APP_USER,
          email: process.env.APP_USER + '@admin.local',
          password: hashedPassword,
          authProvider: 'local',
          isVerified: true,
          fullName: 'Admin User'
        });
        console.log('✓ Admin user initialized');
      }
    }
  } catch (error) {
    console.error('Error initializing admin user:', error);
  }
};
