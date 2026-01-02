import express from "express";
import {
    createCourse,
    getInstructorCourses,
    getCourseByIdForInstructor,
    updateCourse,
    addLectureToCourse,
    publishCourse,
    enrollInCourse,
    getEnrolledCourses,
    getLectureById,
    updateLecture,
    deleteLecture
} from "../controllers/course.controller.js";
import { isAuthenticated, requireRole } from "../middleware/auth.middleware.js";
import upload from "../utils/multer.js";

const router = express.Router();

// All routes require authentication
router.use(isAuthenticated);

// Student routes
router.post('/:courseId/enroll', enrollInCourse);
router.get('/enrolled/my-courses', getEnrolledCourses);

// Instructor only routes
router.post('/create', 
    requireRole(['instructor', 'admin']),
    upload.single('thumbnail'),
    createCourse
);

router.get('/instructor/my-courses', 
    requireRole(['instructor', 'admin']),
    getInstructorCourses
);

router.get('/:courseId/manage', 
    requireRole(['instructor', 'admin']),
    getCourseByIdForInstructor
);

router.patch('/:courseId', 
    requireRole(['instructor', 'admin']),
    upload.single('thumbnail'),
    updateCourse
);

router.post('/:courseId/lectures', 
    requireRole(['instructor', 'admin']),
    upload.single('video'),
    addLectureToCourse
);

router.patch('/:courseId/publish', 
    requireRole(['instructor', 'admin']),
    publishCourse
);

// Lecture management routes
router.get('/:courseId/lectures/:lectureId',
    requireRole(['instructor', 'admin']),
    getLectureById
);

router.patch('/:courseId/lectures/:lectureId',
    requireRole(['instructor', 'admin']),
    upload.single('video'),
    updateLecture
);

router.delete('/:courseId/lectures/:lectureId',
    requireRole(['instructor', 'admin']),
    deleteLecture
);

export default router;