// models/certificate.model.js
import mongoose from "mongoose";

const certificateSchema = new mongoose.Schema({
    certificateId: {
        type: String,
        required: true,
        unique: true
    },
    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    course: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Course',
        required: true
    },
    courseProgress: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'CourseProgress',
        required: true
    },
    completionDate: {
        type: Date,
        required: true
    },
    issuedDate: {
        type: Date,
        default: Date.now
    },
    certificateUrl: {
        type: String // URL to generated certificate PDF/image
    },
    verificationCode: {
        type: String,
        required: true,
        unique: true
    },
    status: {
        type: String,
        enum: ['issued', 'revoked'],
        default: 'issued'
    },
    metadata: {
        completionPercentage: Number,
        totalLectures: Number,
        completedLectures: Number,
        courseDuration: Number,
        finalGrade: String // Optional: A, B, C, etc.
    }
}, {
    timestamps: true
});

// Generate unique certificate ID and verification code
certificateSchema.pre('save', function(next) {
    if (!this.certificateId) {
        this.certificateId = `CERT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }
    if (!this.verificationCode) {
        this.verificationCode = Math.random().toString(36).substr(2, 12).toUpperCase();
    }
    next();
});

// Index for faster queries
certificateSchema.index({ student: 1, course: 1 }, { unique: true });
certificateSchema.index({ verificationCode: 1 });

export const Certificate = mongoose.model("Certificate", certificateSchema);