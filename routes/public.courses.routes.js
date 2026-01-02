import express from "express";
import {
    getPublishedCourses,
    getCourseById,
    getCourseLectures,
    searchCourses,
    getCoursesByCategory,
    getPopularCourses
} from "../controllers/course.controller.js";
import { isAuthenticated } from "../middleware/auth.middleware.js";

const router = express.Router();

// Public routes - no authentication required for browsing
router.get('/', getPublishedCourses);
router.get('/search', searchCourses);
router.get('/popular', getPopularCourses);
router.get('/category/:category', getCoursesByCategory);
router.get('/:courseId', getCourseById); // Public course details
router.get('/:courseId/lectures', isAuthenticated, getCourseLectures); // Lectures require auth

export default router;