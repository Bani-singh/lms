import axios from "axios"

// Step 1 – Create a Razorpay order on the backend
export const purchaseCourseApi = async (payload) => {
    const res = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/payment/checkout`,
        payload,
        {
            headers: { 'Content-Type': 'application/json' },
            withCredentials: true
        }
    )
    return res.data
}

// Step 2 – Verify payment signature on the backend
export const checkOutSuccessApi = async (paymentData) => {
    const res = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/payment/checkout-success`,
        paymentData,
        {
            headers: { 'Content-Type': 'application/json' },
            withCredentials: true
        }
    )
    return res.data
}