import { Certificate } from "../models/certificate.model.js";
import { Course } from "../models/courses.model.js";
import { CourseProgress } from "../models/courseProgress.js";
import { User } from "../models/user.model.js";
import { ApiError, catchAsync } from "../middleware/error.middleware.js";
// In certificate.controller.js - Update the generateCertificate function
export const generateCertificate = catchAsync(async (req, res) => {
    const { courseId } = req.params;
    const userId = req.user._id;

    console.log(`\n🎯 CERTIFICATE GENERATION for user ${userId}, course ${courseId}`);

    // 1. Get course with certificate info
    const course = await Course.findById(courseId).select('+certificate');
    if (!course) {
        console.log(`❌ Course not found: ${courseId}`);
        throw new ApiError('Course not found', 404);
    }

    console.log(`✅ Course found: "${course.title}"`);
    console.log(`📋 Certificate config:`, course.certificate);

    // 2. Check certificate enabled
    if (!course.certificate?.isEnabled) {
        console.log(`❌ Certificate not enabled for this course`);
        throw new ApiError('Certificate is not enabled for this course', 400);
    }

    // 3. Check enrollment
    const isEnrolled = course.enrolledStudents?.some(id => 
        id && id.toString() === userId.toString()
    );
    
    if (!isEnrolled) {
        console.log(`❌ User ${userId} not enrolled in course ${courseId}`);
        throw new ApiError('You are not enrolled in this course', 403);
    }

    console.log(`✅ User is enrolled`);

    // 4. Get course progress
    const courseProgress = await CourseProgress.findOne({
        user: userId,
        course: courseId
    });

    if (!courseProgress) {
        console.log(`❌ No progress found for user ${userId} in course ${courseId}`);
        throw new ApiError('Course progress not found. Please complete some lectures first.', 404);
    }

    console.log(`📊 Progress found:`, {
        completionPercentage: courseProgress.completionPercentage,
        isCompleted: courseProgress.isCompleted,
        lectureCount: courseProgress.lectureProgress?.length || 0,
        completedLectures: courseProgress.lectureProgress?.filter(lp => lp.isCompleted).length || 0
    });

    // 5. Check completion requirements
    const minCompletion = course.certificate?.minimumCompletion || 80;
    
    console.log(`📏 Requirements:`, {
        current: courseProgress.completionPercentage,
        required: minCompletion,
        meetsRequirement: courseProgress.completionPercentage >= minCompletion
    });

    if (courseProgress.completionPercentage < minCompletion) {
        console.log(`❌ Insufficient completion: ${courseProgress.completionPercentage}% < ${minCompletion}%`);
        throw new ApiError(`Minimum ${minCompletion}% completion required for certificate. Current: ${courseProgress.completionPercentage}%`, 400);
    }

    // 6. Check if certificate already exists
    const existingCertificate = await Certificate.findOne({
        student: userId,
        course: courseId
    });

    if (existingCertificate) {
        console.log(`✅ Certificate already exists: ${existingCertificate._id}`);
        return res.status(200).json({
            success: true,
            message: 'Certificate already exists',
            data: existingCertificate
        });
    }

    // 7. Create new certificate
    console.log(`🔄 Creating new certificate...`);
    
    const certificate = await Certificate.create({
        student: userId,
        course: courseId,
        courseProgress: courseProgress._id,
        completionDate: new Date(),
        metadata: {
            completionPercentage: courseProgress.completionPercentage,
            totalLectures: courseProgress.lectureProgress?.length || 0,
            completedLectures: courseProgress.lectureProgress?.filter(lp => lp.isCompleted).length || 0,
            courseDuration: course.totalDuration || 0
        }
    });

    // Populate data
    await certificate.populate('student', 'name email');
    await certificate.populate('course', 'title instructor');

    console.log(`🎉 Certificate created: ${certificate._id}`);
    console.log(`📄 Certificate ID: ${certificate.certificateId}`);
    console.log(`🔍 Verification Code: ${certificate.verificationCode}`);

    res.status(201).json({
        success: true,
        message: 'Certificate generated successfully',
        data: certificate
    });
});

export const getMyCertificates = catchAsync(async (req, res) => {
    const userId = req.user._id;

    console.log(`\n🎯 CERTIFICATE CONTROLLER CALLED: getMyCertificates`);
    console.log(`📝 Request Details:`, {
        userId: userId.toString(),
        method: req.method,
        url: req.originalUrl
    });

    console.log(`🔍 Fetching certificates for user ${userId}...`);
    const certificates = await Certificate.find({ student: userId })
        .populate('course', 'title thumbnail category level instructor')
        .populate('student', 'name')
        .sort({ issuedDate: -1 });

    console.log(`✅ Found ${certificates.length} certificates for user`);
    
    certificates.forEach((cert, index) => {
        console.log(`   ${index + 1}. ${cert.course?.title} - ${cert.createdAt}`);
    });

    res.status(200).json({
        success: true,
        data: certificates,
        count: certificates.length
    });
});

export const getCertificateById = catchAsync(async (req, res) => {
    const { certificateId } = req.params;

    console.log(`\n🎯 CERTIFICATE CONTROLLER CALLED: getCertificateById`);
    console.log(`📝 Request Details:`, {
        certificateId,
        method: req.method,
        url: req.originalUrl
    });

    console.log(`🔍 Looking up certificate ${certificateId}...`);
    const certificate = await Certificate.findOne({ _id: certificateId })
        .populate('student', 'name email')
        .populate('course', 'title description category level instructor thumbnail')
        .populate('courseProgress');

    if (!certificate) {
        console.log(`❌ CERTIFICATE NOT FOUND: ${certificateId}`);
        throw new ApiError('Certificate not found', 404);
    }

    console.log(`✅ Certificate found:`, {
        id: certificate._id,
        student: certificate.student?.name,
        course: certificate.course?.title,
        status: certificate.status
    });

    res.status(200).json({
        success: true,
        data: certificate
    });
});

export const verifyCertificate = catchAsync(async (req, res) => {
    const { verificationCode } = req.params;

    console.log(`\n🎯 CERTIFICATE CONTROLLER CALLED: verifyCertificate`);
    console.log(`📝 Request Details:`, {
        verificationCode,
        method: req.method,
        url: req.originalUrl
    });

    console.log(`🔍 Verifying certificate with code: ${verificationCode}...`);
    const certificate = await Certificate.findOne({ verificationCode })
        .populate('student', 'name email')
        .populate('course', 'title instructor')
        .populate('courseProgress');

    if (!certificate) {
        console.log(`❌ INVALID VERIFICATION CODE: ${verificationCode}`);
        throw new ApiError('Invalid verification code', 404);
    }

    console.log(`✅ Certificate found for verification:`, {
        id: certificate._id,
        student: certificate.student?.name,
        course: certificate.course?.title,
        status: certificate.status
    });

    if (certificate.status === 'revoked') {
        console.log(`❌ CERTIFICATE REVOKED: ${certificate._id}`);
        throw new ApiError('This certificate has been revoked', 400);
    }

    console.log(`✅ CERTIFICATE VERIFICATION SUCCESSFUL`);
    console.log(`   - Certificate ID: ${certificate._id}`);
    console.log(`   - Student: ${certificate.student?.name}`);
    console.log(`   - Course: ${certificate.course?.title}`);
    console.log(`   - Issue Date: ${certificate.createdAt}`);

    res.status(200).json({
        success: true,
        message: 'Certificate verified successfully',
        data: {
            certificate: certificate,
            isValid: true,
            status: 'verified'
        }
    });
});

export const getCourseCertificateStatus = catchAsync(async (req, res) => {
    const { courseId } = req.params;
    const userId = req.user._id;

    console.log(`\n🎯 CERTIFICATE CONTROLLER CALLED: getCourseCertificateStatus`);
    console.log(`📝 Request Details:`, {
        courseId,
        userId: userId.toString(),
        method: req.method,
        url: req.originalUrl
    });

    try {
        // Step 1: Check if course exists
        console.log(`🔍 Step 1: Looking up course ${courseId}...`);
        const course = await Course.findById(courseId);
        
        if (!course) {
            console.log(`❌ COURSE NOT FOUND: ${courseId}`);
            return res.status(404).json({
                success: false,
                message: 'Course not found',
                data: {
                    isEligible: false,
                    isCompleted: false,
                    completionPercentage: 0,
                    minimumRequired: 80,
                    hasCertificate: false,
                    certificate: null,
                    certificateEnabled: false,
                    isEnrolled: false,
                    error: 'Course not found'
                }
            });
        }

        console.log(`✅ Course found: "${course.title}"`);

        // Step 2: Check enrollment
        console.log(`🔍 Step 2: Checking enrollment...`);
        let isEnrolled = false;
        
        if (course.enrolledStudents && Array.isArray(course.enrolledStudents)) {
            isEnrolled = course.enrolledStudents.some(id => {
                return id && id.toString() === userId.toString();
            });
        }

        console.log(`📊 Enrollment status:`, {
            isEnrolled,
            enrolledStudentsCount: course.enrolledStudents?.length || 0
        });

        if (!isEnrolled) {
            console.log(`⚠️ User not enrolled in course ${courseId}`);
            return res.status(200).json({
                success: true,
                data: {
                    isEligible: false,
                    isCompleted: false,
                    completionPercentage: 0,
                    minimumRequired: course.certificate?.minimumCompletion || 80,
                    hasCertificate: false,
                    certificate: null,
                    certificateEnabled: course.certificate?.isEnabled || false,
                    isEnrolled: false,
                    message: "Not enrolled in this course"
                }
            });
        }

        // Step 3: Check course progress
        console.log(`🔍 Step 3: Checking course progress...`);
        let courseProgress = await CourseProgress.findOne({
            user: userId,
            course: courseId
        });

        if (!courseProgress) {
            console.log(`📝 No progress found, creating initial progress...`);
            
            // Create initial progress
            let lectureProgress = [];
            
            if (course.lectures && Array.isArray(course.lectures) && course.lectures.length > 0) {
                lectureProgress = course.lectures.map(lecture => ({
                    lecture: lecture._id || lecture,
                    isCompleted: false,
                    completedAt: null
                }));
            }

            try {
                courseProgress = await CourseProgress.create({
                    user: userId,
                    course: courseId,
                    lectureProgress: lectureProgress,
                    completionPercentage: 0,
                    isCompleted: false
                });
                console.log(`✅ Created new progress record: ${courseProgress._id}`);
            } catch (progressError) {
                console.error(`❌ Failed to create progress:`, progressError);
                // Continue with empty progress
                courseProgress = {
                    completionPercentage: 0,
                    isCompleted: false,
                    lectureProgress: []
                };
            }
        }

        console.log(`📊 Progress data:`, {
            isCompleted: courseProgress.isCompleted,
            completionPercentage: courseProgress.completionPercentage || 0,
            totalLectures: courseProgress.lectureProgress?.length || 0,
            completedLectures: courseProgress.lectureProgress?.filter(lp => lp.isCompleted).length || 0
        });

        // Step 4: Check for existing certificate
        console.log(`🔍 Step 4: Checking for existing certificate...`);
        let certificate = null;
        try {
            certificate = await Certificate.findOne({
                student: userId,
                course: courseId
            });
            console.log(`✅ Certificate check: ${certificate ? 'Exists' : 'Not found'}`);
        } catch (certError) {
            console.error(`❌ Error checking certificate:`, certError);
            certificate = null;
        }

        // Step 5: Prepare response data
        const minCompletion = course.certificate?.minimumCompletion || 80;
        const completionPercentage = courseProgress.completionPercentage || 0;
        const isCompleted = courseProgress.isCompleted || false;

        const status = {
            isEligible: completionPercentage >= minCompletion,
            isCompleted: isCompleted,
            completionPercentage: completionPercentage,
            minimumRequired: minCompletion,
            hasCertificate: !!certificate,
            certificate: certificate || null,
            certificateEnabled: course.certificate?.isEnabled || false,
            isEnrolled: true,
            courseTitle: course.title,
            courseId: courseId,
            userId: userId.toString()
        };

        console.log(`✅ Certificate status result:`, {
            isEligible: status.isEligible,
            isCompleted: status.isCompleted,
            completionPercentage: `${status.completionPercentage}%`,
            hasCertificate: status.hasCertificate,
            certificateEnabled: status.certificateEnabled,
            minimumRequired: `${status.minimumRequired}%`
        });

        res.status(200).json({
            success: true,
            data: status
        });

    } catch (error) {
        console.error(`❌ UNEXPECTED ERROR in getCourseCertificateStatus:`, error);
        console.error(`❌ Error stack:`, error.stack);
        
        // Return a safe fallback response
        res.status(200).json({
            success: true,
            data: {
                isEligible: false,
                isCompleted: false,
                completionPercentage: 0,
                minimumRequired: 80,
                hasCertificate: false,
                certificate: null,
                certificateEnabled: false,
                isEnrolled: false,
                error: "Server error occurred",
                message: "Unable to fetch certificate status"
            }
        });
    }
});
// Additional utility function for certificate listing
export const getAllCertificates = catchAsync(async (req, res) => {
    console.log(`\n🎯 CERTIFICATE CONTROLLER CALLED: getAllCertificates`);
    
    const certificates = await Certificate.find({})
        .populate('student', 'name email')
        .populate('course', 'title instructor')
        .sort({ createdAt: -1 });

    console.log(`✅ Found ${certificates.length} total certificates in system`);

    res.status(200).json({
        success: true,
        data: certificates,
        count: certificates.length
    });
});