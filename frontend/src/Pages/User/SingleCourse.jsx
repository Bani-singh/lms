import { Spinner } from '@/components/ui/spinner'
import { useGetSingleCourseHook } from '@/hooks/course.hook'
import { usePayment } from '@/hooks/payment.hook'
import { useUserStore } from '@/Store/user.store'
import { ShieldCheck, CheckCircle2, PlayCircle } from 'lucide-react'
import React from 'react'
import { useNavigate, useParams } from 'react-router-dom'

const SingleCourse = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data, isLoading } = useGetSingleCourseHook(id)
  const { mutate, isPending } = usePayment()
  const { user } = useUserStore()

  const isAdmin = user?.admin === true
  const isAlreadyPurchased = user?.purchasedCourse?.some(
    (courseId) => (typeof courseId === 'string' ? courseId : courseId?._id) === id
  )

  const purchaseHandler = (course) => {
    if (isAdmin) return  // extra safety — admin cannot purchase
    const product = {
      products: {
        _id: course._id,
        name: course.title,
        price: course.amount,
        image: course.thumbnail,
      },
    }
    mutate(product)
  }

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <Spinner />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-10 bg-white rounded-2xl shadow-lg p-8">

        {/* Course Image */}
        <div className="flex items-center justify-center">
          <img
            src={data?.thumbnail}
            alt={data?.title}
            className="w-full max-h-[320px] object-contain rounded-xl"
          />
        </div>

        {/* Course Details */}
        <div className="flex flex-col justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              {data?.title}
            </h1>

            <p className="text-gray-600 mb-6 leading-relaxed">
              {data?.description || "Upgrade your skills with this professional course."}
            </p>

            <div className="flex items-center gap-4 mb-8">
              <span className="text-3xl font-bold text-emerald-600">
                ₹{data?.amount}
              </span>
              <span className="text-sm text-gray-400 line-through">
                ₹{Number(data?.amount) + 999}
              </span>
            </div>

            <p className="text-sm text-gray-500 mb-4">
              {data?.modules?.length || 0} module{data?.modules?.length !== 1 ? 's' : ''} included
            </p>

            {data?.modules?.length > 0 && (
              <div className="mb-6 space-y-2 max-h-40 overflow-y-auto pr-1">
                {data.modules.map((mod, idx) => (
                  <div key={mod._id || idx} className="flex items-center gap-2 text-sm text-gray-600 bg-gray-50 px-3 py-2 rounded-lg">
                    <PlayCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span className="truncate">{idx + 1}. {mod.title}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* CTA — different for admin, enrolled student, or new buyer */}
          {isAdmin ? (
            <div className="w-full py-4 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center gap-3 text-slate-600">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <span className="font-semibold">Admin View — Students can purchase this course</span>
            </div>
          ) : isAlreadyPurchased ? (
            <button
              onClick={() => navigate(`/YourCourse/${id}`)}
              className="w-full py-4 rounded-xl bg-emerald-600 text-white font-semibold text-lg
              hover:bg-emerald-700 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-5 h-5" />
              Already Enrolled — Go to Course
            </button>
          ) : (
            <button
              disabled={isPending}
              onClick={() => purchaseHandler(data)}
              className="w-full py-4 rounded-xl bg-emerald-600 text-white font-semibold text-lg
              hover:bg-emerald-700 transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
            >
              {isPending ? <><Spinner /> Processing...</> : 'Buy Now'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default SingleCourse
