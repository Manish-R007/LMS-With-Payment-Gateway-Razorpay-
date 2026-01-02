import express from "express";
import { 
    getCourseProgress, 
    markLectureComplete,
    getStudentProgress,
    updateProgress 
} from "../controllers/progress.controller.js";
import { isAuthenticated } from "../middleware/auth.middleware.js";

const router = express.Router();

// Debug middleware
router.use((req, res, next) => {
    console.log('\n📊 PROGRESS ROUTE DEBUG:');
    console.log(`   Method: ${req.method}`);
    console.log(`   URL: ${req.originalUrl}`);
    console.log(`   Path: ${req.path}`);
    console.log(`   User: ${req.user ? req.user._id : 'No user'}`);
    console.log(`   Timestamp: ${new Date().toISOString()}`);
    next();
});

// All routes require authentication
router.use(isAuthenticated);

// Get progress for a specific course
router.get('/course-progress/:courseId', getCourseProgress);

// Update progress for a course
router.patch('/course-progress/:courseId', updateProgress);

// Mark lecture as complete
router.post('/course-progress/:courseId/lectures/:lectureId/complete', markLectureComplete);

// Get all courses progress for current user
router.get('/courses', getStudentProgress);

// Test route
router.get('/test', (req, res) => {
    res.json({
        success: true,
        message: "Progress routes are working",
        user: req.user._id,
        timestamp: new Date().toISOString()
    });
});

// Debug route to check route matching
router.get('/debug/:courseId', (req, res) => {
    console.log('🔍 Progress debug route hit');
    res.json({
        success: true,
        message: "Debug route working",
        courseId: req.params.courseId,
        userId: req.user._id,
        endpoint: `GET /api/v1/progress/course-progress/${req.params.courseId}`,
        timestamp: new Date().toISOString()
    });
});

export default router;