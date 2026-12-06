import { useCreateCouseHook, useDeleteCourse, useGetCourseHook, useUpdateCourse } from '@/hooks/course.hook'
import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useForm } from 'react-hook-form'
import { Spinner } from '@/components/ui/spinner'
import { toast } from 'sonner'
import { useNavigate } from 'react-router-dom'
import { Pencil, Trash2 } from 'lucide-react'

const DashboardProducts = () => {
  const { data } = useGetCourseHook()
  const navigate = useNavigate()
  const { register, handleSubmit, reset: resetForm } = useForm()
  const { mutate, isPending } = useCreateCouseHook()
  const { mutate: deleteCourse } = useDeleteCourse()
  const { mutate: updateCourse, isPending: isUpdating } = useUpdateCourse()
  const [openModule, setOpenModule] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [editingCourse, setEditingCourse] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editAmount, setEditAmount] = useState('')
  const [editThumbnail, setEditThumbnail] = useState(null)

  const getCourseId = (id) => {
    navigate(`/dashboard/CourseModule/${id}`)
  }

  const createCourseHandler = (data) => {
    if (!data.title?.trim() || !data.description?.trim() || !data.amount) {
      toast.error('Please fill in title, description, and price')
      return
    }
    if (!data.thumbnail?.[0]) {
      toast.error('Please select a thumbnail image')
      return
    }
    const formData = new FormData()
    formData.append('title', data.title)
    formData.append('description', data.description)
    formData.append('amount', data.amount)
    formData.append('thumbnail', data.thumbnail[0])

    mutate(formData, {
      onSuccess: (res) => {
        toast.success(res.message)
        setOpenModule(false)
        resetForm()
      }
    })
  }

  const handleDelete = (e, courseId) => {
    // Stop click from bubbling up to the card (which navigates)
    e.stopPropagation()
    if (!window.confirm('Are you sure you want to delete this course? This will also delete all its modules.')) return
    setDeletingId(courseId)
    deleteCourse(courseId, {
      onSettled: () => setDeletingId(null)
    })
  }

  const openEditModal = (e, course) => {
    e.stopPropagation()
    setEditingCourse(course)
    setEditTitle(course.title || '')
    setEditDescription(course.description || '')
    setEditAmount(course.amount ?? '')
    setEditThumbnail(null)
  }

  const handleUpdateCourse = (e) => {
    e.preventDefault()
    if (!editingCourse) return
    if (!editTitle.trim() || !editDescription.trim() || editAmount === '') {
      toast.error('Title, description, and price are required')
      return
    }
    const formData = new FormData()
    formData.append('title', editTitle.trim())
    formData.append('description', editDescription.trim())
    formData.append('amount', editAmount)
    if (editThumbnail) {
      formData.append('thumbnail', editThumbnail)
    }

    updateCourse(
      { courseId: editingCourse._id, payload: formData },
      {
        onSuccess: () => {
          setEditingCourse(null)
          setEditThumbnail(null)
        }
      }
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Courses</h1>

        <Dialog open={openModule} onOpenChange={setOpenModule}>
          <DialogTrigger
            disabled={isPending}
            className="px-5 py-2 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition cursor-pointer"
          >
            + Add Course
          </DialogTrigger>

          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Add New Course</DialogTitle>
              <DialogDescription>
                Fill in the course details and upload a thumbnail image.
              </DialogDescription>
            </DialogHeader>
            <form
              onSubmit={handleSubmit(createCourseHandler)}
              className="mt-4 space-y-4"
            >
              <input
                {...register("title")}
                placeholder="Course Title"
                className="w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />

              <textarea
                {...register("description")}
                placeholder="Course Description"
                rows={3}
                className="w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />

              <input
                type="number"
                {...register("amount")}
                placeholder="Price"
                className="w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />

              <input
                type="file"
                accept="image/*"
                {...register("thumbnail")}
                className="w-full text-sm"
              />

              <button
                disabled={isPending}
                type="submit"
                className="w-full py-3 bg-emerald-600 flex items-center justify-center text-white rounded-lg font-semibold hover:bg-emerald-700 transition cursor-pointer"
              >
                {isPending ? <Spinner /> : "Create Course"}
              </button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Courses Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {data?.courses?.map((item) => (
          <div
            key={item._id}
            onClick={() => getCourseId(item._id)}
            className="relative cursor-pointer bg-white rounded-xl shadow-md hover:shadow-xl transition p-4 group"
          >
            {/* Action buttons — top-right corner */}
            <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition">
              <button
                type="button"
                onClick={(e) => openEditModal(e, item)}
                className="p-2 bg-slate-100 hover:bg-emerald-100 text-slate-600 hover:text-emerald-700 rounded-lg transition cursor-pointer"
                title="Edit course"
              >
                <Pencil className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={(e) => handleDelete(e, item._id)}
                disabled={deletingId === item._id}
                className="p-2 bg-red-50 hover:bg-red-100 text-red-500 hover:text-red-700 rounded-lg transition cursor-pointer"
                title="Delete course"
              >
                {deletingId === item._id
                  ? <Spinner className="w-4 h-4" />
                  : <Trash2 className="w-4 h-4" />
                }
              </button>
            </div>

            <div className="h-40 flex items-center justify-center bg-gray-100 rounded-lg overflow-hidden">
              <img
                src={item.thumbnail}
                alt={item.title}
                className="h-full object-contain group-hover:scale-105 transition"
              />
            </div>

            <div className="mt-4">
              <h2 className="font-semibold text-lg text-gray-900 line-clamp-1">
                {item.title}
              </h2>
              <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                {item.description}
              </p>

              <div className="mt-3 font-bold text-emerald-600">
                ₹ {item.amount}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Edit Course Dialog */}
      <Dialog open={!!editingCourse} onOpenChange={(open) => !open && setEditingCourse(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Course</DialogTitle>
            <DialogDescription>
              Update course details or upload a new thumbnail image.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdateCourse} className="mt-4 space-y-4">
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              placeholder="Course Title"
              className="w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />

            <textarea
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              placeholder="Course Description"
              rows={3}
              className="w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />

            <input
              type="number"
              value={editAmount}
              onChange={(e) => setEditAmount(e.target.value)}
              placeholder="Price"
              className="w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-600">
                Replace Thumbnail (optional)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setEditThumbnail(e.target.files?.[0] || null)}
                className="w-full text-sm"
              />
            </div>

            <button
              disabled={isUpdating}
              type="submit"
              className="w-full py-3 bg-emerald-600 flex items-center justify-center text-white rounded-lg font-semibold hover:bg-emerald-700 transition cursor-pointer disabled:opacity-60"
            >
              {isUpdating ? <Spinner /> : "Save Changes"}
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default DashboardProducts
