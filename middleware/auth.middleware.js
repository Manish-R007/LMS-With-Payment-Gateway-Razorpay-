import jwt from 'jsonwebtoken';
import { ApiError, catchAsync } from './error.middleware.js';
import { User } from '../models/user.model.js';

export const isAuthenticated = catchAsync(async (req, res, next) => {
    try {
        // Get token from header or cookie
        let token;
        
        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        } else if (req.cookies.token) {
            token = req.cookies.token;
        }

        if (!token) {
            throw new ApiError('Access denied. No token provided.', 401);
        }

        if (!process.env.JWT_SECRET) {
            throw new ApiError('JWT secret not configured', 500);
        }

        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // Get user from token
        const user = await User.findById(decoded.userId).select('-password');
        
        if (!user) {
            throw new ApiError('User not found', 401);
        }

        // Add user to request
        req.user = user;
        req.id = user._id;
        
        next();
    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            throw new ApiError('Invalid token', 401);
        }
        if (error.name === 'TokenExpiredError') {
            throw new ApiError('Token expired', 401);
        }
        throw error;
    }
});

export const requireRole = (roles) => {
    return (req, res, next) => {
        if (!req.user) {
            throw new ApiError('Authentication required', 401);
        }

        if (!roles.includes(req.user.role)) {
            throw new ApiError('Access denied. Insufficient permissions.', 403);
        }

        next();
    };
};