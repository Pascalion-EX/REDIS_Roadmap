import mongoose from "mongoose";

const lessonSchema = new mongoose.Schema(
    {
        title: {type: String, required: true, unique: true, trim: true},
        description: {type: String, required: true, trim:true},
        category: {type: String, enum:['Math','CS fundamentals','Databases']},
        published: {type: Boolean, default: false},
    },{
        timestamps: true,
    }
);

const Lesson = mongoose.model('Lesson',lessonSchema);
export default Lesson;