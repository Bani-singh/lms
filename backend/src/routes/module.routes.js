import express from "express";
import { adminRoute, protectRoute } from "../middleware/auth.middleware.js";
import { createModule, deleteModule, getComment, getSingleCourseModule } from "../controllers/module.controller.js";
import { videoUpload } from "../middleware/videoUpload.js";

const moduleRoute = express.Router()

moduleRoute.post('/createModule', protectRoute, adminRoute, videoUpload.single('video'), createModule)
moduleRoute.get('/getModule/:id', protectRoute, getSingleCourseModule)
moduleRoute.get('/comment/:id', protectRoute, getComment)
moduleRoute.delete('/deleteModule/:id', protectRoute, adminRoute, deleteModule)

export default moduleRoute