import dotenv from 'dotenv';
import express from "express"
import rateLimit from 'express-rate-limit';
import morgan from 'morgan'
import helmet from 'helmet';
import hpp from 'hpp';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import connectToDB from './database/db.js'
import healthrouter from './routes/helth.routes.js';
import userRoute from './routes/user.route.js'
import { globalErrorHandler } from './middleware/error.middleware.js'
import courseRoute from './routes/course.route.js';
import publicCourseRoutes from './routes/public.courses.routes.js';
import certificateRoutes from './routes/certificate.routes.js';
import paymentRoutes from './routes/payment.routes.js';
import progressRoutes from './routes/progress.routes.js';

// Load environment variables
dotenv.config()

const app = express()

// CORS configuration - FIRST
app.use(cors({
    origin: ['http://localhost:3001', 'http://127.0.0.1:3001'],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'],
    credentials: true,
    allowedHeaders: [
        'Content-Type',
        "Authorization",
        "X-Requested-With",
        "Accept",
        "Origin",
        "Access-Control-Allow-Origin",
        "device-remember-token"
    ]
}))

// Body parsing middleware - SECOND
app.use(express.json({
    limit: "10kb"
}))

app.use(express.urlencoded({ extended: true, limit: "10kb" }))

// Cookie parser - THIRD
app.use(cookieParser())

// Rate limiting - FOURTH
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    message: {
        success: false,
        message: "Too many requests from this IP, please try again later"
    },
    standardHeaders: true,
    legacyHeaders: false,
})
app.use('/api', limiter)

// Security middleware - FIFTH
app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    crossOriginEmbedderPolicy: false
}))

// Prevent parameter pollution - SIXTH
app.use(hpp())

// Custom sanitizer middleware (replaces express-mongo-sanitize)
app.use((req, res, next) => {
    const sanitize = (obj) => {
        if (obj && typeof obj === 'object') {
            Object.keys(obj).forEach(key => {
                // Remove keys that start with $ (MongoDB operators)
                if (key.startsWith('$')) {
                    delete obj[key];
                    console.warn(`⚠️  Sanitized MongoDB operator: ${key}`);
                } else if (typeof obj[key] === 'object' && obj[key] !== null) {
                    sanitize(obj[key]);
                }
            });
        }
    };

    // Sanitize request body, query, and params
    if (req.body) sanitize(req.body);
    if (req.query) sanitize(req.query);
    if (req.params) sanitize(req.params);

    next();
});

// Logging - SEVENTH
if (process.env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
} else {
    app.use(morgan('combined'));
}

// Enhanced Request logging middleware with route debugging
app.use((req, res, next) => {
    if (process.env.NODE_ENV === 'development') {
        console.log(`🔍 ${new Date().toISOString()} - ${req.method} ${req.originalUrl}`);
        
        // Log request body (excluding passwords for security)
        if (req.body && Object.keys(req.body).length > 0) {
            const logBody = { ...req.body };
            if (logBody.password) logBody.password = '***';
            if (logBody.confirmPassword) logBody.confirmPassword = '***';
            console.log('📦 Request Body:', logBody);
        }
        
        if (Object.keys(req.query).length > 0) {
            console.log('❓ Query Parameters:', req.query);
        }
    }
    next();
});

// Connect to database
connectToDB()

// Health check route
app.get('/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: "Server is healthy",
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development'
    });
});

// Root route
app.get('/', (req, res) => {
    res.json({
        success: true,
        message: "🚀 Welcome to LMS Backend API",
        version: "1.0.0",
        timestamp: new Date().toISOString(),
        documentation: "Available at /api/docs",
        health: "Check /health for server status"
    });
});

// ==================== DEBUG ROUTES - ADD THESE ====================
// Test if certificate routes are registered
app.get('/api/v1/certificates/test', (req, res) => {
    console.log('✅ Certificate test route hit!');
    res.json({ 
        success: true, 
        message: "Certificate routes are working!",
        timestamp: new Date().toISOString()
    });
});

// Debug route to check all registered routes
app.get('/api/v1/debug/routes', (req, res) => {
    console.log('🔍 Debug routes endpoint hit');
    res.json({
        success: true,
        message: "Debug routes working",
        registeredEndpoints: [
            'GET /api/v1/certificates/test',
            'GET /api/v1/certificates/course/:courseId/status',
            'POST /api/v1/certificates/course/:courseId/generate',
            'GET /api/v1/certificates/my-certificates',
            'GET /api/v1/certificates/:certificateId',
            'GET /api/v1/certificates/verify/:verificationCode'
        ],
        timestamp: new Date().toISOString()
    });
});

// Route to check if middleware is working
app.get('/api/v1/debug/middleware', (req, res) => {
    console.log('🔍 Middleware debug route hit');
    res.json({
        success: true,
        message: "Middleware is working",
        user: req.user || 'No user in request',
        authenticated: !!req.user,
        timestamp: new Date().toISOString()
    });
});

// Debug route to extract all registered routes
app.get('/api/v1/debug/all-routes', (req, res) => {
    const routes = [];
    
    // Helper to extract routes
    const extractRoutes = (stack, prefix = '') => {
        stack.forEach((layer) => {
            if (layer.route) {
                const methods = Object.keys(layer.route.methods).map(m => m.toUpperCase()).join(', ');
                routes.push({
                    method: methods,
                    path: prefix + layer.route.path,
                    regexp: layer.regexp.toString()
                });
            } else if (layer.name === 'router' && layer.handle.stack) {
                extractRoutes(layer.handle.stack, prefix + (layer.regexp.source.replace('\\/?(?=\\/|$)', '').replace(/^\\/, '/')));
            }
        });
    };
    
    extractRoutes(app._router.stack);
    
    console.log('🔍 All registered routes:');
    routes.forEach(route => {
        console.log(`   ${route.method.padEnd(7)} ${route.path}`);
    });
    
    res.json({
        success: true,
        count: routes.length,
        routes: routes.map(r => `${r.method} ${r.path}`),
        timestamp: new Date().toISOString()
    });
});
// ==================== END DEBUG ROUTES ====================

// API routes
// API routes - CORRECT ORDER AND PATHS
app.use('/healthcheck', healthrouter)
app.use('/api/v1/user', userRoute)
app.use('/api/v1/courses', publicCourseRoutes); // Public routes first
app.use('/api/v1/certificates', certificateRoutes);
app.use('/api/v1/payments', paymentRoutes);
app.use('/api/v1/progress', progressRoutes);

// Make sure courseRoute is mounted and working
app.use('/api/v1/courses', courseRoute); // Protected routes second

// Enhanced route registration logging
console.log('\n🚀 Registered API Routes:');
console.log('   - /healthcheck');
console.log('   - /api/v1/user');
console.log('   - /api/v1/courses (public)');
console.log('   - /api/v1/certificates');
console.log('   - /api/v1/payments');
console.log('   - /api/v1/progress');
console.log('   - /api/v1/courses (protected)');
console.log('   - /api/v1/debug/all-routes (for debugging)');
console.log('');

// API documentation route with certificate endpoints
app.get('/api/docs', (req, res) => {
    res.json({
        message: "LMS API Documentation",
        endpoints: {
            auth: {
                signup: "POST /api/v1/user/signup",
                signin: "POST /api/v1/user/signin",
                logout: "POST /api/v1/user/logout",
                profile: {
                    get: "GET /api/v1/user/profile",
                    update: "PATCH /api/v1/user/profile"
                }
            },
            courses: {
                all: "GET /api/v1/courses",
                single: "GET /api/v1/courses/:id",
                enroll: "POST /api/v1/courses/:id/enroll",
                my_courses: "GET /api/v1/courses/enrolled/my-courses",
                instructor_courses: "GET /api/v1/courses/instructor/my-courses"
            },
            certificates: {
                status: "GET /api/v1/certificates/course/:courseId/status",
                generate: "POST /api/v1/certificates/course/:courseId/generate",
                my_certificates: "GET /api/v1/certificates/my-certificates",
                get_certificate: "GET /api/v1/certificates/:certificateId",
                verify: "GET /api/v1/certificates/verify/:verificationCode",
                test: "GET /api/v1/certificates/test"
            },
            progress: {
                get_progress: "GET /api/v1/progress/course-progress/:courseId",
                update_progress: "PATCH /api/v1/progress/course-progress/:courseId",
                mark_lecture_complete: "POST /api/v1/progress/course-progress/:courseId/lectures/:lectureId/complete",
                my_progress: "GET /api/v1/progress/courses"
            },
            payments: {
                create_order: "POST /api/v1/payments/create-order",
                verify: "POST /api/v1/payments/verify"
            },
            health: "GET /healthcheck",
            server: "GET /health",
            debug: {
                routes: "GET /api/v1/debug/routes",
                all_routes: "GET /api/v1/debug/all-routes",
                middleware: "GET /api/v1/debug/middleware",
                certificates: "GET /api/v1/certificates/test"
            }
        }
    });
});

// Enhanced 404 handler with more details
app.use((req, res, next) => {
    console.log(`\n❌ 404 - Route not found: ${req.method} ${req.originalUrl}`);
    console.log(`📝 Available routes (check /api/v1/debug/all-routes for complete list):`);
    console.log(`   - GET /api/v1/certificates/test`);
    console.log(`   - GET /api/v1/certificates/course/:courseId/status`);
    console.log(`   - POST /api/v1/certificates/course/:courseId/generate`);
    console.log(`   - GET /api/v1/progress/course-progress/:courseId`);
    console.log(`   - POST /api/v1/progress/course-progress/:courseId/lectures/:lectureId/complete`);
    
    res.status(404).json({
        success: false,
        status: "error",
        message: `Route ${req.originalUrl} not found on this server`,
        suggestion: "Check /api/docs for available endpoints or /api/v1/debug/all-routes for all routes",
        attemptedRoute: `${req.method} ${req.originalUrl}`,
        timestamp: new Date().toISOString(),
        availableCertificateRoutes: [
            "GET /api/v1/certificates/test",
            "GET /api/v1/certificates/course/:courseId/status",
            "POST /api/v1/certificates/course/:courseId/generate",
            "GET /api/v1/certificates/my-certificates"
        ],
        availableProgressRoutes: [
            "GET /api/v1/progress/course-progress/:courseId",
            "PATCH /api/v1/progress/course-progress/:courseId",
            "POST /api/v1/progress/course-progress/:courseId/lectures/:lectureId/complete",
            "GET /api/v1/progress/courses"
        ]
    });
});

// Global error handling middleware - MUST BE LAST
app.use(globalErrorHandler)

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
    console.log('❌ UNHANDLED REJECTION! Shutting down...');
    console.log(err.name, err.message);
    console.log(err.stack);
    
    // Close server & exit process
    server.close(() => {
        process.exit(1);
    });
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
    console.log('❌ UNCAUGHT EXCEPTION! Shutting down...');
    console.log(err.name, err.message);
    console.log(err.stack);
    process.exit(1);
});

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
    console.log(`
╔══════════════════════════════════════════════════════════════╗
║                    🚀 LMS Backend Server                    ║
╠══════════════════════════════════════════════════════════════╣
║  Port: ${PORT}                                                ║
║  Environment: ${process.env.NODE_ENV || 'development'}                       ║
║  Frontend URL: http://localhost:3001                        ║
║  Backend URL: http://localhost:${PORT}                         ║
║  Health Check: http://localhost:${PORT}/health                ║
║  API Docs: http://localhost:${PORT}/api/docs                 ║
║  Debug Routes: http://localhost:${PORT}/api/v1/debug/all-routes║
║  Cert Test: http://localhost:${PORT}/api/v1/certificates/test║
╚══════════════════════════════════════════════════════════════╝
    `);
    
    // Log important environment variables (without sensitive data)
    console.log('🔧 Configuration:');
    console.log(`   - Node Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`   - Database: ${process.env.MONGO_URI ? 'Configured' : 'Not configured'}`);
    console.log(`   - JWT Secret: ${process.env.JWT_SECRET ? 'Set' : 'Not set'}`);
    console.log(`   - Cloudinary: ${process.env.CLOUDINARY_CLOUD_NAME ? 'Configured' : 'Not configured'}`);
    console.log(`   - Razorpay: ${process.env.RAZORPAY_KEY_ID ? 'Configured' : 'Not configured'}`);
    console.log(`   - Certificate Routes: Registered`);
    console.log(`   - Progress Routes: Registered`);
});

export default app;