import { checkOutSuccessApi, purchaseCourseApi } from '@/Api/purchase.api'
import { useUserStore } from '@/Store/user.store'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useNavigate } from 'react-router-dom'

// Dynamically load the Razorpay checkout script once
const loadRazorpayScript = () => {
    return new Promise((resolve) => {
        if (window.Razorpay) {
            resolve(true)
            return
        }
        const existing = document.getElementById('razorpay-script')
        if (existing) existing.remove()
        const script = document.createElement('script')
        script.id = 'razorpay-script'
        script.src = 'https://checkout.razorpay.com/v1/checkout.js'
        script.onload = () => resolve(true)
        script.onerror = () => {
            script.remove()
            resolve(false)
        }
        document.body.appendChild(script)
    })
}

// Hook: verify payment signature on backend after Razorpay popup succeeds
export const useCheckoutSuccess = () => {
    const navigate = useNavigate()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (paymentData) => checkOutSuccessApi(paymentData),
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ['getUser'] })
            queryClient.invalidateQueries({ queryKey: ['getAllPurchaseCourse'] })
            toast.success(data.message || 'Payment successful! Course unlocked 🎉')
            setTimeout(() => navigate('/YourCourse'), 1500)
        },
        onError: (err) => {
            toast.error(err?.response?.data?.message || 'Payment verification failed')
            console.log(err)
        }
    })
}

// Hook: initiate Razorpay order and open the payment popup
export const usePayment = () => {
    // useCheckoutSuccess is a hook — must be called at the top level of this custom hook
    const { mutate: verifyPayment } = useCheckoutSuccess()
    const user = useUserStore((state) => state.user)

    return useMutation({
        mutationFn: purchaseCourseApi,
        onSuccess: async (data) => {
            const { orderId, amount, currency, keyId, courseId, courseName, courseImage } = data

            const loaded = await loadRazorpayScript()
            if (!loaded || !window.Razorpay) {
                toast.error('Failed to load payment gateway. Please try again.')
                return
            }

            const options = {
                key: keyId,
                amount,
                currency,
                name: 'EduSmart',
                description: courseName,
                image: courseImage || '/logo.png',
                order_id: orderId,
                handler: (response) => {
                    // Called by Razorpay on successful payment — send to backend for verification
                    verifyPayment({
                        razorpay_order_id: response.razorpay_order_id,
                        razorpay_payment_id: response.razorpay_payment_id,
                        razorpay_signature: response.razorpay_signature,
                        courseId
                    })
                },
                prefill: {
                    name: user?.fullName || '',
                    email: user?.email || ''
                },
                theme: {
                    color: '#059669'  // emerald-600 to match app UI
                },
                modal: {
                    ondismiss: () => {
                        toast.info('Payment cancelled')
                    }
                }
            }

            const rzp = new window.Razorpay(options)
            rzp.open()
        },
        onError: (err) => {
            toast.error(err?.response?.data?.message || 'Payment initiation failed')
            console.log(err)
        }
    })
}