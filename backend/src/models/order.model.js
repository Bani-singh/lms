import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    course: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Course"
    },
    totalAmount: {
        type: Number,
        required: true
    },
    razorpayOrderId: {
        type: String,
        unique: true
    },
    razorpayPaymentId: {
        type: String
    }
}, { timestamps: true })

export const Order = mongoose.model("Order", orderSchema)