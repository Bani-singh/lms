import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import { askTutor } from "../controllers/tutor.controller.js";

const tutorRoute = express.Router();

tutorRoute.post("/ask", protectRoute, askTutor);

export default tutorRoute;
