import { GoogleGenerativeAI } from "@google/generative-ai";
import { Quiz } from "../models/quiz.model.js";
import { ENV } from "../config/env.js";
import { Questions } from "../models/question.model.js";
import { Modules } from "../models/module.model.js";
import { QuizAttempt } from "../models/quizAttempt.model.js";

const genAi = new GoogleGenerativeAI(ENV.GEMINI_API_KEY)
const model = genAi.getGenerativeModel({model:'gemini-3.5-flash-lite'})

export const checkQuiz = async(req,res)=>{
    try {
        const moduleId = req.params.id;

        const quiz = await Quiz.findOne({
            userId:req.user._id,
            moduleId
        })

        let bestScore = null
        let attemptCount = 0
        let latestAttempt = null

        if (quiz) {
            const attempts = await QuizAttempt.find({
                userId: req.user._id,
                quizId: quiz._id
            })
                .sort({ createdAt: -1 })
                .select("score totalQuestions percentage aiFeedback createdAt")
                .lean()

            attemptCount = attempts.length
            if (attempts.length > 0) {
                latestAttempt = attempts[0]
                bestScore = Math.max(...attempts.map((a) => a.percentage))
            }
        }

        return res.status(200).json({
            success:true,
            hasQuiz: quiz,
            quiz: quiz|| null,
            attemptCount,
            bestScore,
            latestAttempt
        })
    } catch (error) {
        console.log(error , "from check quiz")
        return res.status(500).json({ success: false, message: error?.message || "Internal server error" })
    }
}


export const generateQuiz = async(req, res)=>{
    try {
        const {moduleId, content} = req.body;
        if(!moduleId || !content){
            return res.status(401).json({
                message:"Something is missing"
            })
        }

        const existingQuiz = await Quiz.findOne({
            userId:req.user._id,
            moduleId
        })

        if(existingQuiz && existingQuiz.questions.length>0){
            return res.status(200).json({
                message:"Quiz already exists for this module",
                quiz: existingQuiz
            })
        }


        const newQuiz = await Quiz.create({
            userId:req.user._id,
            moduleId
        })


        const prompt =`Generate 10 technical multiple-choice questions for "${content}". Each question must have exactly 4 options. "correctOption" MUST be an exact character-for-character match to one of the strings in "options". Return valid JSON in this exact format with no extra text:
        {
          "questions": [
            {
              "question": "string",
              "options": ["string", "string", "string", "string"],
              "correctOption": "string",
              "explanation": "string"
            }
          ]
        }`

        const result = await model.generateContent({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json' }
        })
        const response = result.response
        const text = response.text()

        const cleanText = text
            .replace(/```json/gi, "")
            .replace(/```/g, "")
            .trim()
        const jsonMatch = cleanText.match(/\{[\s\S]*\}/)

        let parsed

        try {
            parsed = JSON.parse(jsonMatch ? jsonMatch[0] : cleanText)
        } catch (error) {
            console.log("failed to parse gemini object", error)
            await Quiz.findByIdAndDelete(newQuiz._id)
            return res.status(500).json({message:"Quiz cannot be generated"})
        }


        const generateQuestion = parsed.questions || []

        if(!Array.isArray(generateQuestion) || generateQuestion.length===0){
            await Quiz.findByIdAndDelete(newQuiz._id)
            return res.status(500).json({message:"No questions generated"})
        }

        const createdQuestion = []

        for(const q of generateQuestion){
            const doc = await Questions.create({
                quizId:newQuiz._id,
                content:q.question,
                options:q.options,
                correctOption:q.correctOption,
                explanation:q.explanation

            })

            createdQuestion.push(doc)
        }


        const ids = createdQuestion.map((q)=>q._id)

        await Quiz.findByIdAndUpdate(
            newQuiz._id, 
            {$push:{questions:{$each:ids}}},
            {new:true}
            
        )

        await Modules.findByIdAndUpdate(
            moduleId,
            {quiz:newQuiz._id},
            {new:true}
        )

        return res.status(201).json({
            message:"Quiz generated",
            quiz: newQuiz
        })
    } catch (error) {
        console.log(error, "error from generateQuiz")
        
        // If it failed after creating the Quiz document but before adding questions,
        // we should delete the empty quiz so the user can try again!
        if (req.body.moduleId) {
            await Quiz.findOneAndDelete({ userId: req.user._id, moduleId: req.body.moduleId, questions: { $size: 0 } });
        }

        return res.status(500).json({ success: false, message: error?.message || "Internal server error" })
    }
}


export const getQuiz = async(req,res)=>{
    try {
        const quizId = req.params.id;
        
        if(!quizId){
            return res.status(401).json({
                message:"quiz id not found"
            })
        }

        const quiz = await Quiz.findOne({
            _id:quizId,
            userId:req.user._id
        })
            .populate("questions")
            .populate("moduleId", "title")

        if(!quiz){
            return res.status(401).json({
                message:"Quiz not found"
            })
        }

        return res.status(200).json({
            success:true,
            quiz
        })
    } catch (error) {
        console.log(error)
        return res.status(500).json({ success: false, message: error?.message || "Internal server error" })
    }
}

export const submitQuizAttempt = async (req, res) => {
    try {
        const quizId = req.params.id
        const { answers = {} } = req.body

        const quiz = await Quiz.findOne({
            _id: quizId,
            userId: req.user._id
        })
            .populate("questions")
            .populate("moduleId", "title")

        if (!quiz) {
            return res.status(404).json({
                success: false,
                message: "Quiz not found"
            })
        }

        const questions = quiz.questions || []
        const totalQuestions = questions.length
        let score = 0
        const gradedAnswers = []
        const missedQuestions = []

        for (const q of questions) {
            const selectedOption = answers[q._id.toString()] || ""
            const isCorrect = selectedOption === q.correctOption
            if (isCorrect) {
                score++
            } else {
                missedQuestions.push({
                    question: q.content,
                    selectedOption: selectedOption || "Not answered",
                    correctOption: q.correctOption
                })
            }
            gradedAnswers.push({
                questionId: q._id,
                selectedOption,
                isCorrect
            })
        }

        const percentage = totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0
        const topicTitle = quiz.moduleId?.title || "this module"

        let aiFeedback = ""
        try {
            const feedbackPrompt = missedQuestions.length === 0
                ? `A student scored ${score}/${totalQuestions} (100%) on a quiz for "${topicTitle}". Give 2-3 sentences of encouraging, personalized study feedback praising their mastery and suggesting one advanced next concept to explore.`
                : `A student scored ${score}/${totalQuestions} (${percentage}%) on a quiz for "${topicTitle}".
Here are the questions they missed:
${missedQuestions.slice(0, 5).map((m, idx) => `${idx + 1}. Q: ${m.question} | Student chose: "${m.selectedOption}" | Correct: "${m.correctOption}"`).join("\n")}

Write concise, encouraging study feedback (3-4 short bullet points or sentences, under 130 words) identifying the specific weak concepts they should review and actionable tips for next time.`

            const aiResult = await model.generateContent(feedbackPrompt)
            aiFeedback = aiResult?.response?.text()?.trim() || ""
        } catch (aiErr) {
            console.log("AI feedback fallback:", aiErr?.message || aiErr)
            aiFeedback = percentage >= 70
                ? `Great score (${percentage}%) on ${topicTitle}! Review the ${missedQuestions.length} missed question(s) below to lock in full mastery.`
                : `You scored ${percentage}% on ${topicTitle}. Review the explanations for the ${missedQuestions.length} missed question(s) and try retaking the quiz.`
        }

        const attempt = await QuizAttempt.create({
            userId: req.user._id,
            quizId: quiz._id,
            moduleId: quiz.moduleId?._id || quiz.moduleId,
            score,
            totalQuestions,
            percentage,
            answers: gradedAnswers,
            aiFeedback
        })

        return res.status(201).json({
            success: true,
            attempt
        })
    } catch (error) {
        console.log("error from submitQuizAttempt:", error)
        return res.status(500).json({
            success: false,
            message: error?.message || "Failed to submit quiz attempt"
        })
    }
}

export const getQuizAttempts = async (req, res) => {
    try {
        const quizId = req.params.id
        const attempts = await QuizAttempt.find({
            quizId,
            userId: req.user._id
        })
            .sort({ createdAt: -1 })
            .select("score totalQuestions percentage aiFeedback createdAt")
            .lean()

        return res.status(200).json({
            success: true,
            attempts
        })
    } catch (error) {
        console.log("error from getQuizAttempts:", error)
        return res.status(500).json({
            success: false,
            message: error?.message || "Failed to fetch quiz attempts"
        })
    }
}