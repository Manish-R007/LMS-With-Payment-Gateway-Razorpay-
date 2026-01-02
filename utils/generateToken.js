import jwt from 'jsonwebtoken';

export const generateToken = (res, user, message) => {
    try {
        console.log('🔑 Generating JWT token for user:', user._id);
        
        if (!process.env.JWT_SECRET) {
            console.error('❌ JWT_SECRET is not defined in environment variables');
            throw new Error('JWT_SECRET is not configured');
        }

        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, {
            expiresIn: "1d"
        });

        console.log('✅ JWT token generated successfully');

        // Remove password from user object
        const userResponse = {
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            avatar: user.avatar,
            bio: user.bio,
            enrolledCourses: user.enrolledCourses || []
        };

        // Set cookie
        res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 24 * 60 * 60 * 1000 // 1 day
        });

        console.log('🍪 Cookie set successfully');

        // Send response
        res.status(200).json({
            success: true,
            message,
            user: userResponse,
            token
        });

        console.log('✅ Authentication response sent successfully');

    } catch (error) {
        console.error('❌ Token generation error:', error);
        
        // Send error response instead of throwing
        res.status(500).json({
            success: false,
            message: 'Authentication failed due to server error'
        });
    }
};