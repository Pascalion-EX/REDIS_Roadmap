import mongoose from "mongoose";
import Lesson from "../models/lessonModel.js";
import { readLessonCache, recordLessonMiss, invalidateLessonCache } from "../cache/lessonCache.js";

function lessonFields(body) {
    const fields = {};
    for (const key of ["title", "description", "category", "published"]) {
        if (Object.hasOwn(body ?? {}, key)) {
            fields[key] = body[key];
        }
    }
    return fields;
}

export async function createLesson(req, res) {
    const lesson = await Lesson.create(lessonFields(req.body));
    res.status(201).json({ success: true, lesson });
}

export async function getAllLessons(req, res) {
    const lessons = await Lesson.find();
    res.json({ success: true, lessons });
}

export async function getLessonById(req, res) {
    const { id } = req.params;
    if (!mongoose.isObjectIdOrHexString(id)) {
        return res.status(400).json({ success: false, message: "Invalid lesson ID" });
    }

    const cache = await readLessonCache(id);
    if (cache?.lesson) {
        return res.set("X-Cache", "HIT").json({ success: true, lesson: cache.lesson });
    }

    const lesson = await Lesson.findById(id);
    if (!lesson) {
        return res.status(404).json({ success: false, message: "Lesson not found" });
    }
    if (cache) {
        await recordLessonMiss(lesson, cache.revision);
    }
    res.set("X-Cache", cache ? "MISS" : "BYPASS").json({ success: true, lesson });
}

export async function updateLesson(req, res) {
    const fields = lessonFields(req.body);
    if (Object.keys(fields).length === 0) {
        return res.status(400).json({ success: false, message: "Provide at least one lesson field" });
    }

    const lesson = await Lesson.findByIdAndUpdate(
        req.params.id,
        { $set: fields },
        { returnDocument: "after", runValidators: true }
    );
    if (!lesson) {
        return res.status(404).json({ success: false, message: "Lesson not found" });
    }
    await invalidateLessonCache(lesson._id);
    res.json({ success: true, lesson });
}

export async function deleteLesson(req, res) {
    const lesson = await Lesson.findByIdAndDelete(req.params.id);
    if (!lesson) {
        return res.status(404).json({ success: false, message: "Lesson not found" });
    }
    await invalidateLessonCache(lesson._id);
    res.json({ success: true, message: "Lesson deleted" });
}

export function handleLessonError(error, req, res, next) {
    if (error.code === 11000) {
        return res.status(409).json({ success: false, message: "Lesson title already exists" });
    }
    if (error instanceof mongoose.Error.CastError && error.path === "_id") {
        return res.status(400).json({ success: false, message: "Invalid lesson ID" });
    }
    if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
        return res.status(400).json({ success: false, message: error.message });
    }
    console.error("Lesson operation failed:", error);
    res.status(500).json({ success: false, message: "Lesson operation failed" });
}
