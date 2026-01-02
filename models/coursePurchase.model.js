import mongoose from "mongoose";

const coursePurchaseSchema = new mongoose.Schema({
    course: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Course",
        required: [true, "Course reference is required"]
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: [true, 'User reference is required'] // Fixed spelling
    },
    amount: {
        type: Number,
        required: [true, "Purchase amount is required"],
        min: [0, "Amount must be non-negative"]
    },
    currency: {
        type: String,
        required: [true, "Currency is required"],
        uppercase: true,
        default: "INR" // Changed from USD to INR for Razorpay
    },
    status: { // FIXED: Changed from 'Status' to 'status' (lowercase)
        type: String,
        enum: ["pending", "completed", "failed", "refunded"],
        default: "pending"
    },
    paymentMethod: {
        type: String,
        required: [true, "Payment method is required"],
        default: "razorpay" // Added default value
    },
    paymentId: {
        type: String,
        required: [true, "Payment id is required"]
    },
    refundId: {
        type: String
    },
    refundAmount: {
        type: Number,
        min: [0, "Refund amount must be non-negative"]
    },
    refundReason: {
        type: String
    },
    metadata: {
        type: Map,
        of: String
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// FIXED: Index names must match schema field names (lowercase 'status')
coursePurchaseSchema.index({ user: 1, course: 1 });
coursePurchaseSchema.index({ status: 1 }); // FIXED: lowercase 'status'
coursePurchaseSchema.index({ createdAt: -1 });

coursePurchaseSchema.virtual('isRefundable').get(function () {
    if (this.status !== 'completed') return false; // FIXED: lowercase 'status'
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // FIXED: Added missing * 1000
    return this.createdAt > thirtyDaysAgo;
});

// FIXED: Completely rewritten processRefund method
coursePurchaseSchema.methods.processRefund = async function (reason, amount) {
    this.refundReason = reason; // FIXED: was 'this.reason'
    this.status = 'refunded'; // FIXED: was 'refunded' without quotes
    this.refundAmount = amount || this.amount;
    this.refundedAt = new Date(); // Added refund timestamp
    return this.save();
}

export const CoursePurchase = mongoose.model('CoursePurchase', coursePurchaseSchema);