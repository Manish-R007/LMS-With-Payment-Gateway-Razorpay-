import { ApiError, catchAsync } from "../middleware/error.middleware.js";
import { Course } from "../models/courses.model.js";
import { Lecture } from "../models/lecture.model.js";
import { User } from "../models/user.model.js";
import { uploadMedia, deleteMediaFromCloudinary } from "../utils/cloudinary.js";

// Public Controllers
export const getPublishedCourses = catchAsync(async (req, res) => {
    const { category, level, page = 1, limit = 10, search } = req.query;
    
    console.log('📚 Fetching published courses');

    const filter = { isPublished: true };
    
    if (category && category !== 'all') filter.category = category;
    if (level && level !== 'all') filter.level = level;
    
    if (search) {
        filter.$or = [
            { title: { $regex: search, $options: 'i' } },
            { subTitle: { $regex: search, $options: 'i' } },
            { description: { $regex: search, $options: 'i' } }
        ];
    }

    const courses = await Course.find(filter)
        .populate('instructor', 'name avatar')
        .select('title subTitle description thumbnail price level category totalDuration totalLectures enrolledStudents instructor isPublished')
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);

    const total = await Course.countDocuments(filter);

    // Calculate students enrolled count
    const coursesWithCount = courses.map(course => ({
        ...course.toObject(),
        studentsEnrolled: course.enrolledStudents?.length || 0
    }));

    res.status(200).json({
        success: true,
        data: coursesWithCount,
        pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total,
            pages: Math.ceil(total / limit)
        }
    });
});

export const getCourseById = catchAsync(async (req, res) => {
    const { courseId } = req.params;

    console.log('📚 Fetching course:', courseId);

    const course = await Course.findOne({ 
        _id: courseId, 
        isPublished: true 
    }).populate('instructor', 'name email avatar bio');

    if (!course) {
        throw new ApiError('Course not found or not published', 404);
    }

    const courseData = {
        ...course.toObject(),
        studentsEnrolled: course.enrolledStudents?.length || 0,
        rating: 4.5,
        totalDuration: course.totalDuration || 0
    };

    res.status(200).json({
        success: true,
        data: courseData
    });
});

export const getCourseLectures = catchAsync(async (req, res) => {
    const { courseId } = req.params;

    console.log('📚 Fetching lectures for course:', courseId);

    // Check if user is enrolled or is instructor
    const course = await Course.findById(courseId);
    if (!course) {
        throw new ApiError('Course not found', 404);
    }

    const isInstructor = course.instructor.toString() === req.user._id.toString();
    const isEnrolled = req.user.enrolledCourses?.some(ec => ec.course.toString() === courseId);
    
    // Get lectures with full details
    const lectures = await Lecture.find({ _id: { $in: course.lectures } })
        .select('title description videoUrl duration isPreview order publicId')
        .sort({ order: 1 });

    console.log('📚 Found lectures:', lectures.length);
    lectures.forEach((lecture, index) => {
        console.log(`📚 Lecture ${index}:`, {
            title: lecture.title,
            videoUrl: lecture.videoUrl,
            duration: lecture.duration
        });
    });

    // For published courses, allow preview of lectures marked as preview
    if (!isInstructor && !isEnrolled && course.isPublished) {
        const previewLectures = lectures.filter(lecture => lecture.isPreview);
        return res.status(200).json({
            success: true,
            data: previewLectures,
            message: 'Preview lectures only'
        });
    }
    
    if (!isInstructor && !isEnrolled) {
        throw new ApiError('Access denied. Please enroll in the course first.', 403);
    }

    res.status(200).json({
        success: true,
        data: lectures
    });
});

export const searchCourses = catchAsync(async (req, res) => {
    const { query, category, level, page = 1, limit = 10 } = req.query;

    console.log('🔍 Searching courses:', query);

    const filter = { isPublished: true };
    
    if (query) {
        filter.$or = [
            { title: { $regex: query, $options: 'i' } },
            { subTitle: { $regex: query, $options: 'i' } },
            { description: { $regex: query, $options: 'i' } }
        ];
    }
    
    if (category && category !== 'all') filter.category = category;
    if (level && level !== 'all') filter.level = level;

    const courses = await Course.find(filter)
        .populate('instructor', 'name avatar')
        .select('title subTitle description thumbnail price level category totalDuration totalLectures enrolledStudents instructor')
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);

    const total = await Course.countDocuments(filter);

    const coursesWithCount = courses.map(course => ({
        ...course.toObject(),
        studentsEnrolled: course.enrolledStudents?.length || 0,
        rating: 4.5
    }));

    res.status(200).json({
        success: true,
        data: coursesWithCount,
        pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total,
            pages: Math.ceil(total / limit)
        }
    });
});

export const getCoursesByCategory = catchAsync(async (req, res) => {
    const { category } = req.params;
    const { page = 1, limit = 10 } = req.query;

    console.log('📚 Fetching courses by category:', category);

    const courses = await Course.find({ 
        category, 
        isPublished: true 
    })
        .populate('instructor', 'name avatar')
        .select('title subTitle description thumbnail price level category totalDuration totalLectures enrolledStudents instructor')
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);

    const total = await Course.countDocuments({ category, isPublished: true });

    const coursesWithCount = courses.map(course => ({
        ...course.toObject(),
        studentsEnrolled: course.enrolledStudents?.length || 0,
        rating: 4.5
    }));

    res.status(200).json({
        success: true,
        data: coursesWithCount,
        pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total,
            pages: Math.ceil(total / limit)
        }
    });
});

export const getPopularCourses = catchAsync(async (req, res) => {
    const { limit = 10 } = req.query;

    console.log('📚 Fetching popular courses');

    const courses = await Course.find({ isPublished: true })
        .populate('instructor', 'name avatar')
        .select('title subTitle description thumbnail price level category totalDuration totalLectures enrolledStudents instructor')
        .sort({ 'enrolledStudents': -1, createdAt: -1 })
        .limit(parseInt(limit));

    const coursesWithCount = courses.map(course => ({
        ...course.toObject(),
        studentsEnrolled: course.enrolledStudents?.length || 0,
        rating: 4.5
    }));

    res.status(200).json({
        success: true,
        data: coursesWithCount
    });
});

// Enrollment Controllers
export const enrollInCourse = catchAsync(async (req, res) => {
    const { courseId } = req.params;

    console.log('🎓 Enrolling user in course:', { userId: req.user._id, courseId });

    const course = await Course.findOne({ _id: courseId, isPublished: true });
    if (!course) {
        throw new ApiError('Course not found or not published', 404);
    }

    // Check if already enrolled
    const alreadyEnrolled = course.enrolledStudents.some(studentId => 
        studentId.toString() === req.user._id.toString()
    );
    
    if (alreadyEnrolled) {
        throw new ApiError('Already enrolled in this course', 400);
    }

    // Add user to course's enrolled students
    course.enrolledStudents.push(req.user._id);
    await course.save();

    // Add course to user's enrolled courses
    if (!req.user.enrolledCourses) {
        req.user.enrolledCourses = [];
    }
    
    req.user.enrolledCourses.push({
        course: courseId,
        enrolledAt: new Date()
    });
    
    await req.user.save();

    res.status(200).json({
        success: true,
        message: 'Successfully enrolled in course',
        data: {
            courseId: course._id,
            enrolledAt: new Date()
        }
    });
});

export const getEnrolledCourses = catchAsync(async (req, res) => {
    console.log('📚 Fetching enrolled courses for user:', req.user._id);

    await req.user.populate({
        path: 'enrolledCourses.course',
        select: 'title subTitle description thumbnail price level category totalDuration totalLectures instructor isPublished',
        populate: {
            path: 'instructor',
            select: 'name avatar'
        }
    });

    const enrolledCourses = req.user.enrolledCourses.map(item => ({
        ...item.course.toObject(),
        enrolledAt: item.enrolledAt,
        studentsEnrolled: item.course.enrolledStudents?.length || 0,
        rating: 4.5
    }));

    res.status(200).json({
        success: true,
        data: enrolledCourses
    });
});

// Instructor Controllers
export const createCourse = catchAsync(async (req, res) => {
    const { title, subTitle, description, category, level, price } = req.body;
    
    console.log('📝 Creating course request received:', { 
        title, 
        category, 
        price, 
        instructor: req.user?._id,
        hasFile: !!req.file
    });

    // Validate user authentication
    if (!req.user || !req.user._id) {
        console.error('❌ No user found in request');
        throw new ApiError('User authentication required', 401);
    }

    // Validate required fields
    if (!title || !category || !price) {
        console.error('❌ Missing required fields:', { title, category, price });
        throw new ApiError('Title, category, and price are required', 400);
    }

    let thumbnailUrl = '';
    
    // Handle thumbnail upload if provided
    if (req.file) {
        try {
            console.log('📸 Uploading course thumbnail, file details:', {
                originalname: req.file.originalname,
                mimetype: req.file.mimetype,
                size: req.file.size
            });
            const thumbnailResult = await uploadMedia(req.file.path);
            thumbnailUrl = thumbnailResult.secure_url;
            console.log('✅ Thumbnail uploaded successfully:', thumbnailUrl);
        } catch (uploadError) {
            console.error('❌ Thumbnail upload error:', uploadError);
            throw new ApiError('Failed to upload course thumbnail: ' + uploadError.message, 500);
        }
    } else {
        throw new ApiError('Course thumbnail is required', 400);
    }

    try {
        // Create course
        const course = await Course.create({
            title: title.trim(),
            subTitle: subTitle?.trim() || '',
            description: description?.trim() || '',
            category: category.trim(),
            level: level || 'Beginner',
            price: parseFloat(price),
            thumbnail: thumbnailUrl,
            instructor: req.user._id,
            isPublished: false
        });

        console.log('✅ Course created successfully:', course._id);

        // Populate instructor details
        await course.populate('instructor', 'name email avatar');

        res.status(201).json({
            success: true,
            message: 'Course created successfully',
            data: course
        });

    } catch (dbError) {
        console.error('❌ Database error creating course:', dbError);
        throw new ApiError('Failed to create course in database: ' + dbError.message, 500);
    }
});

export const getInstructorCourses = catchAsync(async (req, res) => {
    const instructorId = req.user._id;
    
    console.log('📚 Fetching courses for instructor:', instructorId);

    const courses = await Course.find({ instructor: instructorId })
        .populate('instructor', 'name email avatar')
        .sort({ createdAt: -1 });

    const coursesWithStats = courses.map(course => ({
        ...course.toObject(),
        studentsEnrolled: course.enrolledStudents?.length || 0,
        rating: 4.5
    }));

    res.status(200).json({
        success: true,
        data: coursesWithStats,
        count: courses?.length || 0
    });
});

export const getCourseByIdForInstructor = catchAsync(async (req, res) => {
    const { courseId } = req.params;

    console.log('📚 Fetching course for instructor:', courseId);

    const course = await Course.findById(courseId)
        .populate('instructor', 'name email avatar')
        .populate({
            path: 'lectures',
            select: 'title description videoUrl duration isPreview order publicId createdAt',
            options: { sort: { order: 1 } }
        });

    if (!course) {
        throw new ApiError('Course not found', 404);
    }

    // Check if user is the instructor or has access
    if (course.instructor._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        throw new ApiError('Access denied', 403);
    }

    console.log('📚 Course lectures found:', course.lectures?.length || 0);
    
    // Debug: Check each lecture's videoUrl
    if (course.lectures && course.lectures.length > 0) {
        course.lectures.forEach((lecture, index) => {
            console.log(`📚 Lecture ${index}:`, {
                title: lecture.title,
                videoUrl: lecture.videoUrl,
                hasVideoUrl: !!lecture.videoUrl
            });
        });
    } else {
        console.log('📚 No lectures found for this course');
    }

    const courseData = {
        ...course.toObject(),
        studentsEnrolled: course.enrolledStudents?.length || 0,
        rating: 4.5
    };

    res.status(200).json({
        success: true,
        data: courseData
    });
});

export const updateCourse = catchAsync(async (req, res) => {
    const { courseId } = req.params;
    const updateData = { ...req.body };

    console.log('📝 Updating course:', courseId);

    const course = await Course.findById(courseId);

    if (!course) {
        throw new ApiError('Course not found', 404);
    }

    // Check if user is the instructor
    if (course.instructor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        throw new ApiError('Access denied', 403);
    }

    // Handle thumbnail upload if provided
    if (req.file) {
        try {
            console.log('📸 Uploading new thumbnail');
            const thumbnailResult = await uploadMedia(req.file.path);
            updateData.thumbnail = thumbnailResult.secure_url;

            // Delete old thumbnail if it exists
            if (course.thumbnail) {
                try {
                    await deleteMediaFromCloudinary(course.thumbnail);
                } catch (deleteError) {
                    console.warn('⚠️ Failed to delete old thumbnail:', deleteError.message);
                }
            }
        } catch (uploadError) {
            console.error('❌ Thumbnail upload error:', uploadError);
            throw new ApiError('Failed to upload course thumbnail', 500);
        }
    }

    // Update course
    const updatedCourse = await Course.findByIdAndUpdate(
        courseId,
        updateData,
        { new: true, runValidators: true }
    ).populate('instructor', 'name email avatar');

    res.status(200).json({
        success: true,
        message: 'Course updated successfully',
        data: updatedCourse
    });
});

export const addLectureToCourse = catchAsync(async (req, res) => {
    const { courseId } = req.params;
    const { title, description, duration, isPreview = false, order } = req.body;

    console.log('🎬 Adding lecture to course:', courseId);
    console.log('🎬 Request body:', { title, description, duration, isPreview, order });
    console.log('🎬 Has file:', !!req.file);

    const course = await Course.findById(courseId);

    if (!course) {
        throw new ApiError('Course not found', 404);
    }

    // Check if user is the instructor
    if (course.instructor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        throw new ApiError('Access denied', 403);
    }

    let videoUrl = '';
    let publicId = '';

    // Handle video upload if provided
    if (req.file) {
        try {
            console.log('📹 Uploading lecture video:', {
                originalname: req.file.originalname,
                mimetype: req.file.mimetype,
                size: req.file.size,
                path: req.file.path
            });
            
            const videoResult = await uploadMedia(req.file.path, 'video');
            videoUrl = videoResult.secure_url;
            publicId = videoResult.public_id;
            console.log('✅ Video uploaded successfully:', videoUrl);
        } catch (uploadError) {
            console.error('❌ Video upload error:', uploadError);
            throw new ApiError('Failed to upload lecture video: ' + uploadError.message, 500);
        }
    } else {
        throw new ApiError('Video file is required', 400);
    }

    // Create lecture
    const lecture = await Lecture.create({
        title: title.trim(),
        description: description?.trim() || '',
        videoUrl,
        duration: parseFloat(duration) || 0,
        publicId,
        isPreview: Boolean(isPreview),
        order: parseInt(order) || course.lectures.length + 1
    });

    console.log('✅ Lecture created with videoUrl:', lecture.videoUrl);

    // Add lecture to course
    course.lectures.push(lecture._id);
    course.totalLectures = course.lectures.length;
    
    // Update total duration
    course.totalDuration = (course.totalDuration || 0) + (parseFloat(duration) || 0);
    
    await course.save();

    // Populate the course with lectures for response
    const updatedCourse = await Course.findById(courseId)
        .populate('instructor', 'name email avatar')
        .populate({
            path: 'lectures',
            select: 'title description videoUrl duration isPreview order publicId',
            options: { sort: { order: 1 } }
        });

    res.status(201).json({
        success: true,
        message: 'Lecture added successfully',
        data: {
            course: updatedCourse,
            lecture
        }
    });
});

export const publishCourse = catchAsync(async (req, res) => {
    const { courseId } = req.params;

    console.log('🚀 Publishing course:', courseId);

    const course = await Course.findById(courseId)
        .populate({
            path: 'lectures',
            select: 'title videoUrl duration'
        });

    if (!course) {
        throw new ApiError('Course not found', 404);
    }

    // Check if user is the instructor
    if (course.instructor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        throw new ApiError('Access denied', 403);
    }

    // Check if course has at least one lecture
    if (course.lectures.length === 0) {
        throw new ApiError('Cannot publish course without any lectures', 400);
    }

    // Check if all lectures have video URLs
    const lecturesWithoutVideos = course.lectures.filter(lecture => !lecture.videoUrl);
    if (lecturesWithoutVideos.length > 0) {
        console.error('❌ Lectures without videos:', lecturesWithoutVideos.map(l => l.title));
        throw new ApiError(`Cannot publish course. ${lecturesWithoutVideos.length} lecture(s) are missing video files.`, 400);
    }

    // Check if thumbnail exists
    if (!course.thumbnail) {
        throw new ApiError('Cannot publish course without a thumbnail', 400);
    }

    // Update course to published
    course.isPublished = true;
    await course.save();

    console.log('✅ Course published successfully:', courseId);

    res.status(200).json({
        success: true,
        message: 'Course published successfully',
        data: course
    });
});

// Get single lecture
export const getLectureById = catchAsync(async (req, res) => {
    const { courseId, lectureId } = req.params;

    console.log('📚 Fetching lecture:', { courseId, lectureId });

    const course = await Course.findById(courseId);
    if (!course) {
        throw new ApiError('Course not found', 404);
    }

    // Check if user is enrolled or is instructor
    const isInstructor = course.instructor.toString() === req.user._id.toString();
    const isEnrolled = req.user.enrolledCourses?.some(ec => ec.course.toString() === courseId);
    
    if (!isInstructor && !isEnrolled) {
        throw new ApiError('Access denied. Please enroll in the course first.', 403);
    }

    const lecture = await Lecture.findById(lectureId);
    if (!lecture) {
        throw new ApiError('Lecture not found', 404);
    }

    // Verify lecture belongs to course
    if (!course.lectures.includes(lectureId)) {
        throw new ApiError('Lecture does not belong to this course', 400);
    }

    res.status(200).json({
        success: true,
        data: lecture
    });
});

// Update lecture
export const updateLecture = catchAsync(async (req, res) => {
    const { courseId, lectureId } = req.params;
    const updateData = { ...req.body };

    console.log('📝 Updating lecture:', { courseId, lectureId });

    const course = await Course.findById(courseId);
    if (!course) {
        throw new ApiError('Course not found', 404);
    }

    // Check if user is the instructor
    if (course.instructor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        throw new ApiError('Access denied', 403);
    }

    const lecture = await Lecture.findById(lectureId);
    if (!lecture) {
        throw new ApiError('Lecture not found', 404);
    }

    // Verify lecture belongs to course
    if (!course.lectures.includes(lectureId)) {
        throw new ApiError('Lecture does not belong to this course', 400);
    }

    // Handle video upload if provided
    if (req.file) {
        try {
            console.log('📹 Uploading new lecture video');
            const videoResult = await uploadMedia(req.file.path, 'video');
            updateData.videoUrl = videoResult.secure_url;
            updateData.publicId = videoResult.public_id;

            // Delete old video if it exists
            if (lecture.publicId) {
                try {
                    await deleteMediaFromCloudinary(lecture.publicId, 'video');
                } catch (deleteError) {
                    console.warn('⚠️ Failed to delete old video:', deleteError.message);
                }
            }
        } catch (uploadError) {
            console.error('❌ Video upload error:', uploadError);
            throw new ApiError('Failed to upload lecture video', 500);
        }
    }

    // Update lecture
    const updatedLecture = await Lecture.findByIdAndUpdate(
        lectureId,
        updateData,
        { new: true, runValidators: true }
    );

    // Update course total duration if duration changed
    if (updateData.duration && parseFloat(updateData.duration) !== lecture.duration) {
        const durationDiff = parseFloat(updateData.duration) - lecture.duration;
        course.totalDuration = (course.totalDuration || 0) + durationDiff;
        await course.save();
    }

    res.status(200).json({
        success: true,
        message: 'Lecture updated successfully',
        data: updatedLecture
    });
});

// Delete lecture
export const deleteLecture = catchAsync(async (req, res) => {
    const { courseId, lectureId } = req.params;

    console.log('🗑️ Deleting lecture:', { courseId, lectureId });

    const course = await Course.findById(courseId);
    if (!course) {
        throw new ApiError('Course not found', 404);
    }

    // Check if user is the instructor
    if (course.instructor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        throw new ApiError('Access denied', 403);
    }

    const lecture = await Lecture.findById(lectureId);
    if (!lecture) {
        throw new ApiError('Lecture not found', 404);
    }

    // Verify lecture belongs to course
    if (!course.lectures.includes(lectureId)) {
        throw new ApiError('Lecture does not belong to this course', 400);
    }

    // Delete video from Cloudinary
    if (lecture.publicId) {
        try {
            await deleteMediaFromCloudinary(lecture.publicId, 'video');
        } catch (deleteError) {
            console.warn('⚠️ Failed to delete video from Cloudinary:', deleteError.message);
        }
    }

    // Remove lecture from course
    course.lectures = course.lectures.filter(id => id.toString() !== lectureId);
    course.totalLectures = course.lectures.length;
    course.totalDuration = (course.totalDuration || 0) - (lecture.duration || 0);
    await course.save();

    // Delete lecture document
    await Lecture.findByIdAndDelete(lectureId);

    res.status(200).json({
        success: true,
        message: 'Lecture deleted successfully',
        data: {
            courseId,
            lectureId
        }
    });
});

export default {
    // Public
    getPublishedCourses,
    getCourseById,
    getCourseLectures,
    searchCourses,
    getCoursesByCategory,
    getPopularCourses,
    
    // Enrollment
    enrollInCourse,
    getEnrolledCourses,
    
    // Instructor
    createCourse,
    getInstructorCourses,
    getCourseByIdForInstructor,
    updateCourse,
    addLectureToCourse,
    publishCourse,
    
    // Lecture management
    getLectureById,
    updateLecture,
    deleteLecture
};