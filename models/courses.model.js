import mongoose from "mongoose";

const courseSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, "Course title is required"],
        trim: true,
        maxLength: [100, "Course title should not exceed 100 characters"]
    },
    subTitle: {
        type: String,
        trim: true,
        maxLength: [200, "Course subtitle should not exceed 200 characters"]
    },
    description: {
        type: String, 
        trim: true
    },
    category: {
        type: String,
        required: [true, "Course category is required"],
        trim: true
    },
    level: {
        type: String,
        enum: {
            values: ["Beginner", "Intermediate", "Advanced"],
            message: "Level must be Beginner, Intermediate, or Advanced"
        },
        default: "Beginner"
    },
    price: {
        type: Number,
        required: [true, "Course price is required"],
        min: [0, "Price cannot be negative"],
    },
    thumbnail: {
        type: String,
        required: [true, "Course thumbnail is required"]
    },
    enrolledStudents: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }
    ],
    lectures: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Lecture'
        }
    ],
    instructor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, "Instructor is required"]
    },
    isPublished: {
        type: Boolean,
        default: false
    },
    totalDuration: {
        type: Number,
        default: 0
    },
    totalLectures: {
        type: Number,
        default: 0
    },
    // Certificate Configuration
    certificate: {
        isEnabled: {
            type: Boolean,
            default: true
        },
        template: {
            type: String,
            enum: ['default', 'premium', 'minimal'],
            default: 'default'
        },
        issuerName: {
            type: String,
            default: 'Learnify Academy'
        },
        signatureImage: {
            type: String, // URL to signature image
            default: ''
        },
        minimumCompletion: {
            type: Number,
            default: 80, // Minimum percentage required for certificate
            min: 0,
            max: 100
        }
    }
}, {
    timestamps: true,
    toJSON: {virtuals: true},
    toObject: {virtuals: true}
});

courseSchema.virtual('avgRating').get(function (){
    return 0; // TODO
});

courseSchema.pre('save', function (next){
    if(this.lectures){
        this.totalLectures = this.lectures.length;
        next();
    }
    next();
});

export const Course = mongoose.model("Course", courseSchema);