import React from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle, Home, BookOpen } from 'lucide-react'

// With Razorpay the payment popup handles success/failure inline —
// this page is kept as a fallback / direct-link success screen.
const PaymenSuccess = () => {
  return (
    <div className='min-h-screen bg-gradient-to-br from-emerald-50 to-green-50 flex items-center justify-center px-6 py-12'>
      <div className='max-w-2xl w-full bg-white rounded-3xl shadow-2xl p-12 text-center border border-emerald-200'>
        <div className='w-28 h-28 bg-emerald-100 rounded-3xl flex items-center justify-center mx-auto mb-8 p-6'>
          <CheckCircle className='w-16 h-16 text-emerald-600' />
        </div>

        <h1 className='text-4xl font-black text-slate-900 mb-4'>Payment Successful!</h1>
        <p className='text-xl text-slate-600 mb-8 leading-relaxed'>
          Your course access is now active. Start learning right away!
        </p>

        <div className='bg-emerald-50 border-2 border-emerald-200 rounded-2xl p-6 mb-10'>
          <div className='flex items-center justify-center gap-3 text-emerald-700'>
            <CheckCircle className='w-6 h-6' />
            <span className='font-semibold'>Course unlocked successfully</span>
          </div>
        </div>

        <div className='flex gap-4 justify-center'>
          <Link to='/YourCourse'>
            <button className='flex items-center gap-2 px-8 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-2xl shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200'>
              <BookOpen className='w-5 h-5' />
              My Courses
            </button>
          </Link>

          <Link to='/'>
            <button className='flex items-center gap-2 px-8 py-4 border-2 border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold rounded-2xl shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200'>
              <Home className='w-5 h-5' />
              Back to Home
            </button>
          </Link>
        </div>
      </div>
    </div>
  )
}

export default PaymenSuccess
