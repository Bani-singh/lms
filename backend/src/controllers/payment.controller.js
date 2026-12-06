import crypto from 'crypto'
import { razorpay } from '../config/razorpay.js'
import { ENV } from '../config/env.js'
import { Course } from '../models/course.model.js'
import { Order } from '../models/order.model.js'
import { User } from '../models/user.model.js'

// Step 1 – Create a Razorpay order (called when user clicks "Buy Now")
export const createCheckOutSession = async (req, res) => {
    try {
        // Admins cannot purchase courses
        if (req.user.admin) {
            return res.status(403).json({ message: 'Admins cannot purchase courses' })
        }

        const { products } = req.body

        if (!products) {
            return res.status(400).json({ message: 'Please provide course' })
        }

        const courseId = products._id
        const course = await Course.findById(courseId)
        if (!course) {
            return res.status(404).json({ message: 'Course not found' })
        }

        // Prevent duplicate purchase
        const alreadyPurchased = await Order.findOne({
            user: req.user._id,
            course: courseId
        })
        if (alreadyPurchased) {
            return res.status(400).json({ message: 'You already have this course' })
        }

        // Amount must be in paise (₹1 = 100 paise) — always use authoritative DB price
        const amountInPaise = Math.round(course.amount * 100)
        if (!Number.isFinite(amountInPaise) || amountInPaise < 100) {
            return res.status(400).json({ message: 'Invalid course amount for payment' })
        }

        const razorpayOrder = await razorpay.orders.create({
            amount: amountInPaise,
            currency: 'INR',
            receipt: `rcpt_${courseId.toString().slice(-8)}_${Date.now()}`,
            notes: {
                courseId: courseId.toString(),
                userId: req.user._id.toString(),
                courseName: course.title
            }
        })

        return res.status(201).json({
            success: true,
            orderId: razorpayOrder.id,          // razorpay order id
            amount: razorpayOrder.amount,        // in paise
            currency: razorpayOrder.currency,
            keyId: ENV.RAZORPAY_KEY_ID,          // frontend needs this to open the popup
            courseId: courseId.toString(),        // sent back so frontend can pass on verify
            courseName: course.title,
            courseImage: course.thumbnail || products.image
        })
    } catch (error) {
        console.log(error, 'from createCheckOutSession')
        return res.status(500).json({ message: error?.message || 'Internal server error' })
    }
}

// Step 2 – Verify signature & record order (called after payment popup succeeds)
export const checkoutSuccess = async (req, res) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature, courseId } = req.body

        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !courseId) {
            return res.status(400).json({ message: 'Payment details missing' })
        }

        // Verify HMAC signature
        const body = `${razorpay_order_id}|${razorpay_payment_id}`
        const expectedSignature = crypto
            .createHmac('sha256', ENV.RAZORPAY_KEY_SECRET)
            .update(body)
            .digest('hex')

        if (expectedSignature !== razorpay_signature) {
            return res.status(400).json({ message: 'Payment verification failed' })
        }

        // Prevent duplicate order recording
        const existingOrder = await Order.findOne({ razorpayOrderId: razorpay_order_id })
        if (existingOrder) {
            return res.status(200).json({ message: 'Order already recorded' })
        }

        // Fetch payment amount from Razorpay to store the real paid amount
        const payment = await razorpay.payments.fetch(razorpay_payment_id)
        const totalAmount = payment.amount / 100 // convert paise → ₹

        const newOrder = new Order({
            user: req.user._id,
            course: courseId,
            totalAmount,
            razorpayOrderId: razorpay_order_id,
            razorpayPaymentId: razorpay_payment_id
        })
        await newOrder.save()

        // Unlock the course for the user (avoid duplicates)
        await User.findByIdAndUpdate(req.user._id, {
            $addToSet: { purchasedCourse: courseId }
        })

        return res.status(201).json({
            message: 'Payment successful',
            orderId: newOrder._id
        })
    } catch (error) {
        console.log(error, 'from checkoutSuccess')
        return res.status(500).json({ message: error?.message || 'Internal server error' })
    }
}