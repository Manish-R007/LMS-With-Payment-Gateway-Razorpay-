import express from "express";
import {
    generateCertificate,
    getMyCertificates,
    getCertificateById,
    verifyCertificate,
    getCourseCertificateStatus
} from "../controllers/certificate.controller.js";
import { isAuthenticated } from "../middleware/auth.middleware.js";
import { Course } from "../models/courses.model.js";

const router = express.Router();

// Debug middleware for all certificate routes
router.use((req, res, next) => {
    console.log('\n🎯 CERTIFICATE ROUTE DEBUG:');
    console.log(`   Method: ${req.method}`);
    console.log(`   URL: ${req.originalUrl}`);
    console.log(`   Path: ${req.path}`);
    console.log(`   Base URL: ${req.baseUrl}`);
    console.log(`   User: ${req.user ? req.user._id : 'No user'}`);
    console.log(`   Auth Header: ${req.headers.authorization ? 'Present' : 'Missing'}`);
    console.log(`   Timestamp: ${new Date().toISOString()}`);
    next();
});

// Public test routes (no auth required)
router.get('/test', (req, res) => {
    console.log('✅ Certificate test route hit!');
    res.json({
        success: true,
        message: "Certificate API is working",
        timestamp: new Date().toISOString(),
        user: req.user || 'No authentication required',
        endpoint: 'GET /api/v1/certificates/test'
    });
});

// Public verification route (no auth required)
router.get('/verify/:verificationCode', verifyCertificate);

// Debug route to check enrollment (requires auth)
router.get('/debug/enrollment/:courseId', isAuthenticated, async (req, res) => {
    const { courseId } = req.params;
    const userId = req.user._id;

    console.log('🔍 Debugging enrollment for course:', courseId);
    
    const course = await Course.findById(courseId);
    
    if (!course) {
        return res.json({
            success: false,
            message: 'Course not found',
            courseId,
            userId: userId.toString()
        });
    }

    // Check enrollment
    const isEnrolled = course.enrolledStudents && 
                      Array.isArray(course.enrolledStudents) &&
                      course.enrolledStudents.some(id => 
                          id && id.toString() === userId.toString()
                      );

    res.json({
        success: true,
        data: {
            courseId,
            courseTitle: course.title,
            userId: userId.toString(),
            isEnrolled,
            enrolledStudentsCount: course.enrolledStudents?.length || 0,
            enrolledStudents: course.enrolledStudents?.map(id => id?.toString()) || [],
            certificateEnabled: course.certificate?.isEnabled || false,
            minimumCompletion: course.certificate?.minimumCompletion || 80,
            hasLectures: course.lectures?.length > 0 || false,
            lectureCount: course.lectures?.length || 0
        }
    });
});

// All other routes require authentication
router.use(isAuthenticated);



// Debug route for POST method testing
router.post('/debug/generate/:courseId', (req, res) => {
    console.log('🔍 POST debug route for course:', req.params.courseId);
    res.json({
        success: true,
        message: "POST route is accessible and user is authenticated",
        courseId: req.params.courseId,
        userId: req.user._id,
        userEmail: req.user.email,
        timestamp: new Date().toISOString()
    });
});

// Simple test route (no database queries)
router.get('/test-status/:courseId', isAuthenticated, (req, res) => {
    const { courseId } = req.params;
    const userId = req.user._id;
    
    console.log('🧪 Simple test route for course:', courseId);
    
    res.json({
        success: true,
        data: {
            isEligible: false,
            isCompleted: false,
            completionPercentage: 0,
            minimumRequired: 80,
            hasCertificate: false,
            certificate: null,
            certificateEnabled: true,
            isEnrolled: true,
            courseId: courseId,
            userId: userId.toString(),
            test: "This is a test response without database queries"
        }
    });
});

// Student routes - All require authentication
router.get('/my-certificates', getMyCertificates);
router.get('/course/:courseId/status', getCourseCertificateStatus);
router.post('/course/:courseId/generate', generateCertificate);
router.get('/:certificateId', getCertificateById);

// Route to test certificate generation without actual creation
router.post('/test-generate/:courseId', (req, res) => {
    console.log('🧪 Test certificate generation for course:', req.params.courseId);
    
    res.json({
        success: true,
        message: "Certificate generation test successful",
        testData: {
            courseId: req.params.courseId,
            userId: req.user._id,
            userName: req.user.name,
            userEmail: req.user.email,
            timestamp: new Date().toISOString(),
            requirements: {
                authentication: "PASSED",
                userExists: "PASSED",
                courseExists: "TO BE CHECKED IN CONTROLLER",
                progressCheck: "TO BE CHECKED IN CONTROLLER",
                certificateEnabled: "TO BE CHECKED IN CONTROLLER"
            }
        }
    });
});

export default router;