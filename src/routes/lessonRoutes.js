import { Router } from "express";
import {
    createLesson,
    getAllLessons,
    getLessonById,
    updateLesson,
    deleteLesson,
    handleLessonError
} from "../controllers/lessonController.js";

const router = Router();

router.route("/").post(createLesson).get(getAllLessons);
router.route("/:id").get(getLessonById).put(updateLesson).delete(deleteLesson);
router.use(handleLessonError);

export default router;
