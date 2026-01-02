import mongoose from "mongoose";

const lectureProgressSchema = new mongoose.Schema({
    lecture : {
        type : mongoose.Schema.Types.ObjectId,
        ref : "Lecture",
        required : [true, 'Lecture refernce is required']
    },
    isCompleted :{
        type : Boolean,
        default : false
    },
    watchTime : {
        type: Number,
        default:0
    },
    lastWatched : {
        type : Number,
        default : Date.now
    }
})

const courseProgressSchema = new mongoose.Schema({
    user : {
        type : mongoose.Schema.Types.ObjectId,
        ref : "User",
        required : [true , "User refernce is required"]
    },
    course : {
        type : mongoose.Schema.Types.ObjectId,
        ref : "Course",
        required : [true , "Course user refernce is required"]
    },
    isCompleted : {
        type : Boolean,
        default : false
    },
    completionPercentage : {
        type : Number,
        default : 0,
        min : 0,
        max : 100
    },
    lectureProgress : [lectureProgressSchema],
    lastAccessed: {
        type: Date,
        default : Date.now
    }
},{
    timestamps: true
})

courseProgressSchema.pre('save' , function(next){
    if(this.lectureProgress.length > 0){
        const completedLecture = this.lectureProgress.filter(lp => lp.isCompleted).length
        Math.round((completedLecture/ this.lectureProgress.length) * 100)
        this.isCompleted = this.completionPercentage === 100
    }
    next()
})


courseProgressSchema.methods.updateLastAccessed = function (){
    this.lastAccessed = Date.now()
    return this.save({ValidateBeforeSave : true})
}

export const CourseProgress = mongoose.model('CourseProgress',courseProgressSchema)
