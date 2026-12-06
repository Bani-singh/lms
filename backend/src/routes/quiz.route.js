import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import { checkQuiz, generateQuiz, getQuiz, getQuizAttempts, submitQuizAttempt } from "../controllers/quiz.controller.js";


const quizRoute = express.Router()

quizRoute.get("/checkQuiz/:id", protectRoute, checkQuiz)
quizRoute.post("/generateQuiz", protectRoute, generateQuiz)
quizRoute.get('/getQuiz/:id', protectRoute, getQuiz)
quizRoute.post('/submit/:id', protectRoute, submitQuizAttempt)
quizRoute.get('/attempts/:id', protectRoute, getQuizAttempts)


export default quizRoute