import { Request, Response, NextFunction } from 'express';
import { User } from '../models/User.js';
import { hashPassword, comparePassword } from '../utils/password.js';
import { signToken } from '../utils/jwt.js';
import { registerSchema, loginSchema } from '../validators/auth.validator.js';
import { getDBStatus } from '../config/db.js';
import { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { nanoid } from 'nanoid';

// In-memory fallback for users if MongoDB is unavailable
const memoryUsers = new Map<string, any>();

export const register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const validated = registerSchema.parse(req.body);
    const email = validated.email.toLowerCase();

    const dbStatus = getDBStatus();
    let existingUser = null;

    if (dbStatus.connected) {
      existingUser = await User.findOne({ email });
    } else {
      existingUser = memoryUsers.get(email);
    }

    if (existingUser) {
      res.status(400).json({ success: false, message: 'An account with this email already exists' });
      return;
    }

    const hashedPassword = await hashPassword(validated.password);
    let userId = nanoid(12);

    if (dbStatus.connected) {
      const newUser = await User.create({
        name: validated.name,
        email,
        password: hashedPassword,
        avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(validated.name)}`,
      });
      userId = newUser._id.toString();
    } else {
      const memUser = {
        _id: userId,
        name: validated.name,
        email,
        password: hashedPassword,
        avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(validated.name)}`,
        createdAt: new Date(),
      };
      memoryUsers.set(email, memUser);
      memoryUsers.set(userId, memUser);
    }

    const token = signToken({
      userId,
      name: validated.name,
      email,
    });

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      token,
      user: {
        id: userId,
        name: validated.name,
        email,
        avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(validated.name)}`,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const validated = loginSchema.parse(req.body);
    const email = validated.email.toLowerCase();

    const dbStatus = getDBStatus();
    let user = null;

    if (dbStatus.connected) {
      user = await User.findOne({ email });
    } else {
      user = memoryUsers.get(email);
    }

    if (!user) {
      res.status(401).json({ success: false, message: 'Invalid email or password' });
      return;
    }

    const isMatch = await comparePassword(validated.password, user.password);
    if (!isMatch) {
      res.status(401).json({ success: false, message: 'Invalid email or password' });
      return;
    }

    const userId = user._id.toString();
    const token = signToken({
      userId,
      name: user.name,
      email: user.email,
    });

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: userId,
        name: user.name,
        email: user.email,
        avatar: user.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(user.name)}`,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const dbStatus = getDBStatus();
    let user = null;

    if (dbStatus.connected) {
      user = await User.findById(req.user.userId).select('-password');
    } else {
      user = memoryUsers.get(req.user.userId) || memoryUsers.get(req.user.email);
    }

    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    res.status(200).json({
      success: true,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        avatar: user.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(user.name)}`,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const logout = (req: Request, res: Response): void => {
  res.status(200).json({ success: true, message: 'Logged out successfully' });
};
