import cloudinary from "../config/cloudinary.js";
import { ENV } from "../config/env.js";
import { Course } from "../models/course.model.js";
import { GoogleGenerativeAI } from '@google/generative-ai'
import { User } from "../models/user.model.js"; 
import {Modules} from '../models/module.model.js'
const genAI = new GoogleGenerativeAI(ENV.GEMINI_API_KEY)
const model = genAI.getGenerativeModel({model:'gemini-3.5-flash-lite'})

export const createCourse =async(req , res)=>{
    try {
        const {title, description, amount} = req.body;
        const thumbnail = req.file

        if(!title || !description || amount === undefined || amount === ""){
            return res.status(400).json({
                message:"Please provide all the details"
            })
        }

        if(!thumbnail){
            return res.status(400).json({
                message:"Please provide a course thumbnail"
            })
        }

        let imageUrl =""
        
        const base64 = `data:${req.file.mimetype};base64,${thumbnail.buffer.toString("base64")}`;

        const uploadRes = await cloudinary.uploader.upload(base64,{
            folder:"lmsYT"
        })

        imageUrl = uploadRes.secure_url

        const newCourse = new Course({
            userId:req.user._id,
            title,
            description,
            thumbnail:imageUrl,
            amount
        })

        await newCourse.save()

        return res.status(201).json({
            message:"Course Created Successfully",
            newCourse
        })

    } catch (error) {
        console.log(`error from create course:`, error?.message || error)
        return res.status(500).json({ message: error?.message || "Internal server error", success: false })
    }
}



export const getCourse = async(req, res)=>{
    try {
        
        const {search}  = req.query;

        if(!search || search.trim() === ""){
            const allCourses = await Course.find()

            return res.status(200).json({
                courses:allCourses
            })
        }

        const prompt = `You are a search assistant for an e-learning platform.
The user searched for: "${search}"
Extract the single most important core topic, skill, or technology from their query. 
For example, if they say "I want to study javascript", reply with "javascript" or "JS".
If they say "how to build mobile apps", reply with "react native" or "flutter" or "mobile".
Only reply with a single short keyword or phrase. Do not include any explanations.`;

        let aiText = "";
        try {
            const result = await model.generateContent(prompt);
            aiText = result?.response?.candidates?.[0]?.content?.parts?.[0]?.text
                ?.trim()
                .replace(/[`"\n]/g, "") || "";
        } catch (aiError) {
            console.log("Gemini API error (falling back to literal search):", aiError?.message || aiError);
        }

        console.log("search ", search)
        console.log("Ai text", aiText)

        const searchTerm = aiText || search

        const mongoQuery={
            $or:[
                {title:{$regex:searchTerm, $options:"i"}},
                {description:{$regex:searchTerm, $options:"i"}},
            ]
        }

        const courses = await Course.find(mongoQuery).lean()

        console.log(`found ,${courses.length} , courses ${search}`)


        return res.status(200).json({
            success:true,
            courses,
            count:courses.length,
            searchTerm:search,

        })


    



    } catch (error) {
        console.log(`error from getCourse, ${error}`)
        return res.status(500).json({ success: false, message: error?.message || "Internal Server Error" })
    }
}



export const getSingleCourse=async(req,res)=>{
    try {
        const courseId = req.params.id;

        const course = await Course.findById(courseId).populate("modules")


        if(!course){
            return res.status(401).json({
                message:"Course not found"
            })
        }


        return res.status(200).json(course)
    } catch (error) {
        console.log(error ," from get single course")
        return res.status(500).json({ message: error?.message || "Internal server error" })
    }
}


// user ne 4 course purchase kiye 
// lekin ab user jo hai woh kisi ek course se padhna chahta hai 
// toh user kisi ek course koi padhen k liye selecte karega toh uske liye humne getpurchase course ka controller create kiye hai yeh apko ek single course provide karega from purchased course

export const getPurchasedCourse = async(req,res)=>{
    try {
        const courseId = req.params.id;

        if(!courseId){
            return res.status(401).json({
                message:"course not found"
            })
        }

        const purchasedOrder = await Course.findById(courseId).populate("modules")


        if(!purchasedOrder){
            return res.status(401).json({
                message:"Course not found"
            })
        }


        return res.status(200).json(purchasedOrder)
    } catch (error) {
        console.log(error, "from getPurchased course")
        return res.status(500).json({ message: error?.message || "Internal server error" })
    }
}


export const getAllPurchasedCourse = async(req,res)=>{
    try {
        const userId = req.user._id
        const user = await User.findById(userId).populate("purchasedCourse")
        if(!user){
            return res.status(404).json({ message:"User not found" })
        }
        return res.status(200).json(user)
    } catch (error) {
        console.log(error)
        return res.status(500).json({ message: error?.message || "Internal server error" })
    }
}


export const deleteCourse = async(req, res) => {
    try {
        const courseId = req.params.id
        const course = await Course.findById(courseId)
        if(!course){
            return res.status(404).json({ message: "Course not found" })
        }
        // Delete all modules of this course and remove from enrolled users
        await Modules.deleteMany({ courseId })
        await User.updateMany({ purchasedCourse: courseId }, { $pull: { purchasedCourse: courseId } })
        await Course.findByIdAndDelete(courseId)
        return res.status(200).json({ message: "Course deleted successfully" })
    } catch (error) {
        console.log(error)
        return res.status(500).json({ message: error.message })
    }
}


export const updateCourse = async(req, res) => {
    try {
        const courseId = req.params.id
        const { title, description, amount } = req.body

        const updateData = {}
        if(title) updateData.title = title
        if(description) updateData.description = description
        if(amount) updateData.amount = amount

        if(req.file){
            const base64 = `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`
            const uploadRes = await cloudinary.uploader.upload(base64, { folder: "lmsYT" })
            updateData.thumbnail = uploadRes.secure_url
        }

        const updated = await Course.findByIdAndUpdate(courseId, updateData, { new: true })
        if(!updated){
            return res.status(404).json({ message: "Course not found" })
        }
        return res.status(200).json({ message: "Course updated successfully", course: updated })
    } catch (error) {
        console.log(error)
        return res.status(500).json({ message: error.message })
    }
}