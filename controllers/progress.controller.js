import { CourseProgress } from "../models/courseProgress.js";
import { Course } from "../models/courses.model.js";
import { ApiError, catchAsync } from "../middleware/error.middleware.js";

export const getCourseProgress = catchAsync(async (req, res) => {
    const { courseId } = req.params;
    const userId = req.user._id;

    console.log(`\n📊 PROGRESS CONTROLLER: getCourseProgress`);
    console.log(`📝 Request Details:`, {
        courseId,
        userId: userId.toString(),
        method: req.method,
        url: req.originalUrl
    });

    // First, check if course exists
    const course = await Course.findById(courseId);
    if (!course) {
        console.log(`❌ Course not found: ${courseId}`);
        throw new ApiError('Course not found', 404);
    }

    console.log(`✅ Course found: "${course.title}"`);

    // Check if user is enrolled (more robust check)
    let isEnrolled = false;
    
    if (course.enrolledStudents && Array.isArray(course.enrolledStudents)) {
        isEnrolled = course.enrolledStudents.some(id => {
            return id && id.toString() === userId.toString();
        });
    }
    
    console.log(`🔍 Enrollment check:`, {
        enrolledStudentsCount: course.enrolledStudents?.length || 0,
        isEnrolled: isEnrolled,
        userId: userId.toString(),
        enrolledStudents: course.enrolledStudents?.map(id => id?.toString()) || []
    });

    if (!isEnrolled) {
        console.log(`❌ User not enrolled in course`);
        // Instead of throwing 403, return empty progress for better UX
        return res.status(200).json({
            success: true,
            data: {
                _id: null,
                user: userId,
                course: courseId,
                completionPercentage: 0,
                isCompleted: false,
                lectureProgress: [],
                message: "Not enrolled in this course"
            }
        });
    }

    // Find or create progress
    let progress = await CourseProgress.findOne({
        user: userId,
        course: courseId
    })
    .populate('course', 'title thumbnail instructor totalDuration')
    .populate('lectureProgress.lecture', 'title duration order');

    if (!progress) {
        console.log(`📝 No progress found, creating initial progress...`);
        
        // Create initial progress with all lectures from the course
        let lectureProgress = [];
        
        // Get lectures from course or use empty array
        if (course.lectures && Array.isArray(course.lectures) && course.lectures.length > 0) {
            lectureProgress = course.lectures.map(lecture => ({
                lecture: lecture._id || lecture,
                isCompleted: false,
                completedAt: null
            }));
        }

        progress = await CourseProgress.create({
            user: userId,
            course: courseId,
            lectureProgress: lectureProgress,
            completionPercentage: 0,
            isCompleted: false
        });

        console.log(`✅ Created new progress record:`, progress._id);
        
        // Populate the newly created progress
        await progress.populate('course', 'title thumbnail instructor totalDuration');
        if (lectureProgress.length > 0) {
            await progress.populate('lectureProgress.lecture', 'title duration order');
        }
    }

    // Calculate completion statistics
    const totalLectures = progress.lectureProgress.length;
    const completedLectures = progress.lectureProgress.filter(lp => lp.isCompleted).length;
    const completionPercentage = totalLectures > 0 
        ? Math.round((completedLectures / totalLectures) * 100) 
        : 0;
    const isCompleted = completionPercentage >= 100;

    // Update progress stats if they're different
    if (progress.completionPercentage !== completionPercentage || 
        progress.isCompleted !== isCompleted) {
        progress.completionPercentage = completionPercentage;
        progress.isCompleted = isCompleted;
        await progress.save();
    }

    console.log(`📊 Progress Statistics:`, {
        totalLectures,
        completedLectures,
        completionPercentage: `${completionPercentage}%`,
        isCompleted
    });

    res.status(200).json({
        success: true,
        data: {
            _id: progress._id,
            user: progress.user,
            course: progress.course,
            completionPercentage,
            isCompleted,
            lectureProgress: progress.lectureProgress,
            createdAt: progress.createdAt,
            updatedAt: progress.updatedAt
        }
    });
});

export const markLectureComplete = catchAsync(async (req, res) => {
    const { courseId, lectureId } = req.params;
    const userId = req.user._id;

    console.log(`\n📊 PROGRESS CONTROLLER: markLectureComplete`);
    console.log(`📝 Request Details:`, {
        courseId,
        lectureId,
        userId: userId.toString(),
        method: req.method,
        url: req.originalUrl
    });

    const progress = await CourseProgress.findOne({
        user: userId,
        course: courseId
    });

    if (!progress) {
        console.log(`❌ Progress not found for user ${userId} in course ${courseId}`);
        
        // Create progress if it doesn't exist
        const course = await Course.findById(courseId);
        if (!course) {
            throw new ApiError('Course not found', 404);
        }

        // Create initial progress
        const lectureProgress = course.lectures && course.lectures.length > 0 
            ? course.lectures.map(lecture => ({
                lecture: lecture._id || lecture,
                isCompleted: lecture._id?.toString() === lectureId || lecture.toString() === lectureId,
                completedAt: lecture._id?.toString() === lectureId || lecture.toString() === lectureId ? new Date() : null
            }))
            : [{ lecture: lectureId, isCompleted: true, completedAt: new Date() }];

        const newProgress = await CourseProgress.create({
            user: userId,
            course: courseId,
            lectureProgress: lectureProgress,
            completionPercentage: lectureProgress.filter(lp => lp.isCompleted).length > 0 ? 100 : 0,
            isCompleted: lectureProgress.filter(lp => lp.isCompleted).length > 0
        });

        console.log(`✅ Created new progress with lecture marked complete:`, newProgress._id);

        return res.status(200).json({
            success: true,
            message: `Lecture marked as complete`,
            data: {
                progress: newProgress,
                completionPercentage: newProgress.completionPercentage,
                isCompleted: newProgress.isCompleted
            }
        });
    }

    // Find the lecture progress
    const lectureProgress = progress.lectureProgress.find(lp => {
        return lp.lecture && (lp.lecture.toString() === lectureId || lp.lecture._id?.toString() === lectureId);
    });

    if (!lectureProgress) {
        console.log(`📝 Lecture ${lectureId} not found in progress, adding it...`);
        
        // Add the lecture to progress
        progress.lectureProgress.push({
            lecture: lectureId,
            isCompleted: true,
            completedAt: new Date()
        });
    } else {
        // Toggle completion status
        lectureProgress.isCompleted = !lectureProgress.isCompleted;
        lectureProgress.completedAt = lectureProgress.isCompleted ? new Date() : null;
        console.log(`✅ Lecture ${lectureId} ${lectureProgress.isCompleted ? 'completed' : 'marked incomplete'}`);
    }

    // Recalculate overall progress
    const totalLectures = progress.lectureProgress.length;
    const completedLectures = progress.lectureProgress.filter(lp => lp.isCompleted).length;
    progress.completionPercentage = totalLectures > 0 
        ? Math.round((completedLectures / totalLectures) * 100) 
        : 0;
    
    // Check if course is completed (100% or more)
    progress.isCompleted = progress.completionPercentage >= 100;

    await progress.save();

    console.log(`📊 Updated Progress:`, {
        completionPercentage: `${progress.completionPercentage}%`,
        isCompleted: progress.isCompleted,
        completedLectures,
        totalLectures
    });

    res.status(200).json({
        success: true,
        message: `Lecture ${lectureProgress?.isCompleted ? 'completed' : 'marked incomplete'}`,
        data: {
            progress: progress,
            completionPercentage: progress.completionPercentage,
            isCompleted: progress.isCompleted
        }
    });
});

export const getStudentProgress = catchAsync(async (req, res) => {
    const userId = req.user._id;

    console.log(`\n📊 PROGRESS CONTROLLER: getStudentProgress`);
    console.log(`📝 Request Details:`, {
        userId: userId.toString(),
        method: req.method,
        url: req.originalUrl
    });

    const progress = await CourseProgress.find({ user: userId })
        .populate('course', 'title thumbnail category level instructor')
        .populate('lectureProgress.lecture', 'title duration order')
        .sort({ updatedAt: -1 });

    console.log(`✅ Found ${progress.length} progress records for user`);

    res.status(200).json({
        success: true,
        data: progress,
        count: progress.length
    });
});

export const updateProgress = catchAsync(async (req, res) => {
    const { courseId } = req.params;
    const userId = req.user._id;
    const { lectureProgress } = req.body;

    console.log(`\n📊 PROGRESS CONTROLLER: updateProgress`);
    console.log(`📝 Request Details:`, {
        courseId,
        userId: userId.toString(),
        method: req.method,
        url: req.originalUrl,
        lectureProgressCount: lectureProgress?.length || 0
    });

    const progress = await CourseProgress.findOneAndUpdate(
        { user: userId, course: courseId },
        { 
            lectureProgress,
            // Recalculate completion percentage
            completionPercentage: lectureProgress?.length > 0 
                ? Math.round((lectureProgress.filter(lp => lp.isCompleted).length / lectureProgress.length) * 100) 
                : 0,
            isCompleted: lectureProgress?.length > 0 
                ? Math.round((lectureProgress.filter(lp => lp.isCompleted).length / lectureProgress.length) * 100) >= 100 
                : false
        },
        { new: true, upsert: true, runValidators: true }
    ).populate('course', 'title thumbnail instructor totalDuration')
     .populate('lectureProgress.lecture', 'title duration order');

    console.log(`✅ Progress updated:`, progress._id);

    res.status(200).json({
        success: true,
        data: progress
    });
});