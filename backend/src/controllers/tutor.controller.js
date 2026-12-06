import { GoogleGenerativeAI } from "@google/generative-ai";
import { ENV } from "../config/env.js";
import { Course } from "../models/course.model.js";
import { Modules } from "../models/module.model.js";

const genAI = new GoogleGenerativeAI(ENV.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-3.5-flash-lite" });

export const askTutor = async (req, res) => {
  try {
    const { courseId, moduleId, question, history = [], voiceMode = false } = req.body;

    if (!question || !question.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter a question",
      });
    }

    const [course, moduleDoc] = await Promise.all([
      courseId ? Course.findById(courseId).select("title description").lean() : null,
      moduleId ? Modules.findById(moduleId).select("title").lean() : null,
    ]);

    const courseContext = course
      ? `Course: "${course.title}"\nCourse Description: "${course.description}"`
      : "Course: General Computer Science";
    const moduleContext = moduleDoc
      ? `Current Lecture Module: "${moduleDoc.title}"`
      : "Current Lecture Module: Not specified";

    const recentHistory = Array.isArray(history) ? history.slice(-10) : [];
    const formattedHistory = recentHistory
      .filter((m) => m && m.text && (m.role === "user" || m.role === "assistant"))
      .map((m) => `${m.role === "user" ? "Student" : "Tutor"}: ${m.text}`)
      .join("\n");

    const prompt = `You are EduSmart AI Tutor, a helpful, concise, and encouraging teaching assistant embedded next to a student's lecture video player.

Context:
${courseContext}
${moduleContext}

Instructions:
- Answer the student's doubt clearly and accurately, connecting it to the current lecture topic when relevant.
${
  voiceMode
    ? "- IMPORTANT: Your reply will be read aloud by a Voice Assistant. Respond in natural, conversational spoken sentences without markdown formatting, asterisks, bullet symbols, or code blocks. Keep it concise (under ~120 words)."
    : "- Use short paragraphs, bullet points, or brief code/worked examples when helpful.\n- Keep explanations focused (under ~200 words unless the student asks for deep detail)."
}
- If helpful, end with one short conceptual check question or next step to reinforce learning.

${formattedHistory ? `Recent Conversation:\n${formattedHistory}\n` : ""}Student Question: ${question.trim()}

Tutor:`;

    const result = await model.generateContent(prompt);
    const answer = result?.response?.text()?.trim();

    if (!answer) {
      return res.status(500).json({
        success: false,
        message: "AI Tutor could not generate a response",
      });
    }

    return res.status(200).json({
      success: true,
      answer,
    });
  } catch (error) {
    console.log("error from askTutor:", error?.message || error);
    return res.status(500).json({
      success: false,
      message: error?.message || "Failed to get response from AI Tutor",
    });
  }
};
