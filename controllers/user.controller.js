import { ApiError, catchAsync } from "../middleware/error.middleware.js";
import { User } from "../models/user.model.js";
import { deleteMediaFromCloudinary, uploadMedia } from "../utils/cloudinary.js";
import { generateToken } from "../utils/generateToken.js";

export const createUserAccount = catchAsync(async (req, res) => {
    const { name, email, password, role = 'student' } = req.body;
    
    console.log('📝 Registration attempt:', { name, email, role });

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
        throw new ApiError("User already exists with this email", 400);
    }

    // Create user
    const user = await User.create({
        name: name.trim(),
        email: email.toLowerCase().trim(),
        password: password,
        role: role
    });

    console.log('✅ User created successfully:', user._id);

    // Update last active without validation
    user.lastActive = new Date();
    await user.save({ validateBeforeSave: false });

    generateToken(res, user, "Account created successfully");
});

export const authenticateUser = catchAsync(async (req, res) => {
    const { email, password } = req.body;

    console.log('🔐 Login attempt:', email);

    // Input validation
    if (!email || !password) {
        throw new ApiError('Email and password are required', 400);
    }

    // Find user with password field included
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user) {
        console.log('❌ No user found with email:', email);
        throw new ApiError('Invalid email or password', 401);
    }

    console.log('👤 User found:', user._id);

    // Compare password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
        console.log('❌ Invalid password for user:', user._id);
        throw new ApiError('Invalid email or password', 401);
    }

    console.log('✅ Password valid for user:', user._id);

    // Update last active without validation
    user.lastActive = new Date();
    await user.save({ validateBeforeSave: false });

    console.log('🎯 Generating token for user:', user._id);
    generateToken(res, user, `Welcome back ${user.name}`);
});

export const logoutUser = catchAsync(async (req, res) => {
    res.cookie('token', '', { 
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 0 
    });
    
    res.status(200).json({
        success: true,
        message: "Signed out successfully"
    });
});

export const getCurrentUserProfile = catchAsync(async (req, res) => {
    const user = await User.findById(req.id)
        .populate({
            path: "enrolledCourses.course",
            select: 'title thumbnail description instructor'
        })
        .select('-password');

    if (!user) {
        throw new ApiError('User not found', 404);
    }

    res.status(200).json({
        success: true,
        data: user
    });
});

export const updateUserProfile = catchAsync(async (req, res) => {
    const { name, email, bio } = req.body;
    
    if (!name || !email) {
        throw new ApiError('Name and email are required', 400);
    }

    const updateData = {
        name: name.trim(),
        email: email.toLowerCase().trim(),
        bio: bio || ''
    };

    // Handle avatar upload if file exists
    if (req.file) {
        try {
            console.log('📸 Uploading avatar file:', req.file);
            const avatarResult = await uploadMedia(req.file.path);
            updateData.avatar = avatarResult.secure_url;

            // Delete old avatar if it exists and is not default
            const currentUser = await User.findById(req.id);
            if (currentUser.avatar && 
                !currentUser.avatar.includes('default-avatar') && 
                !currentUser.avatar.includes('ui-avatars')) {
                try {
                    await deleteMediaFromCloudinary(currentUser.avatar);
                } catch (deleteError) {
                    console.warn('⚠️ Failed to delete old avatar:', deleteError.message);
                }
            }
        } catch (uploadError) {
            console.error('❌ Avatar upload error:', uploadError);
            throw new ApiError('Failed to upload avatar image', 500);
        }
    }

    // Update user
    const updatedUser = await User.findByIdAndUpdate(
        req.id,
        updateData,
        { 
            new: true, 
            runValidators: true 
        }
    ).select('-password');

    if (!updatedUser) {
        throw new ApiError("User not found", 404);
    }

    res.status(200).json({
        success: true,
        message: 'Profile updated successfully',
        data: updatedUser
    });
});