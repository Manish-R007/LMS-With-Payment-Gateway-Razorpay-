import Razorpay from "razorpay";
import { Course } from '../models/courses.model.js'; // Fixed: should be course.model.js (singular)
import { CoursePurchase } from "../models/coursePurchase.model.js";
import crypto from 'crypto';
import { User } from "../models/user.model.js"; // Added User import

// Fixed: Variable name should be 'razorpay' not 'razopay'
const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
});

// controllers/payment.controller.js
export const createRazorpayOrder = async (req, res) => {
    try {
        const userId = req.user._id;
        const { courseId } = req.body;

        console.log('💰 Creating Razorpay order for:', { userId, courseId });

        const course = await Course.findById(courseId);
        if (!course) {
            return res.status(404).json({
                success: false,
                message: "Course not found"
            });
        }

        // Check if user is already enrolled
        const user = await User.findById(userId);
        const isAlreadyEnrolled = user.enrolledCourses?.some(ec => 
            ec.course.toString() === courseId
        );

        if (isAlreadyEnrolled) {
            return res.status(400).json({
                success: false,
                message: "You are already enrolled in this course"
            });
        }

        // Create purchase record
        const newPurchase = new CoursePurchase({
            course: courseId,
            user: userId,
            amount: course.price,
            currency: "INR",
            status: "pending",
            paymentMethod: "razorpay"
        });

        // FIX: Create shorter receipt (max 40 characters)
        const timestamp = Date.now().toString().slice(-6); // Last 6 digits of timestamp
        const shortCourseId = courseId.toString().slice(-8); // Last 8 characters of course ID
        const receipt = `crs_${shortCourseId}_${timestamp}`; // Should be < 40 chars
        
        console.log('📝 Receipt:', receipt, 'Length:', receipt.length);

        const options = {
            amount: Math.round(course.price * 100), // amount in paise
            currency: "INR",
            receipt: receipt, // Use the shorter receipt
            notes: {
                courseId: courseId,
                userId: userId.toString()
            }
        };

        console.log('🔄 Creating Razorpay order with:', options);

        const order = await razorpay.orders.create(options);
        console.log('✅ Razorpay order created:', order.id);

        // Save purchase with order ID
        newPurchase.paymentId = order.id;
        await newPurchase.save();

        res.status(200).json({
            success: true,
            order: {
                id: order.id,
                amount: order.amount,
                currency: order.currency,
                receipt: order.receipt
            },
            key: process.env.RAZORPAY_KEY_ID
        });

    } catch (error) {
        console.error("❌ Payment order creation failed:", error);
        res.status(500).json({
            success: false,
            message: "Failed to create payment order",
            error: error.message
        });
    }
};
export const verifyPayment = async (req, res) => {
    try {
        // Fixed: Variable names should be consistent
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

        console.log('🔍 Verifying payment:', {
            order_id: razorpay_order_id,
            payment_id: razorpay_payment_id
        });

        // Create signature body
        const body = razorpay_order_id + "|" + razorpay_payment_id;
        
        // Fixed: Remove .toString() from body
        const expectedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
            .update(body)
            .digest('hex');

        const isAuthentic = expectedSignature === razorpay_signature;

        if (!isAuthentic) {
            console.error('❌ Payment signature verification failed');
            return res.status(400).json({
                success: false,
                message: "Payment verification failed - invalid signature"
            });
        }

        // Fixed: Find by order_id, not payment_id
        const purchase = await CoursePurchase.findOne({
            paymentId: razorpay_order_id
        });

        if (!purchase) {
            return res.status(404).json({
                success: false,
                message: "Purchase record not found"
            });
        }

        // Fixed: lowercase 'status', not 'Status'
        purchase.status = "completed";
        // Store the actual payment ID as well
        purchase.paymentId = razorpay_payment_id; 
        await purchase.save();

        // Enroll user in the course
        const user = await User.findById(purchase.user);
        if (!user.enrolledCourses) {
            user.enrolledCourses = [];
        }
        
        // Add course to user's enrolled courses
        user.enrolledCourses.push({
            course: purchase.course,
            enrolledAt: new Date(),
            completed: false
        });
        
        await user.save();

        console.log('✅ Payment verified and user enrolled successfully');

        res.status(200).json({
            success: true,
            message: "Payment verified successfully",
            courseId: purchase.course,
            purchaseId: purchase._id
        });

    } catch (error) {
        console.error('❌ Payment verification failed:', error);
        res.status(500).json({
            success: false,
            message: "Payment verification failed",
            error: error.message
        });
    }
}