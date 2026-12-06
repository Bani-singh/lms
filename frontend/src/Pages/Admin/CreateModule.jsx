import { useGetSingleCourseHook } from '@/hooks/course.hook'
import { useCreateModule, useDeleteModule } from '@/hooks/module.hook'
import React, { useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger
} from "@/components/ui/dialog"
import { useForm } from 'react-hook-form'
import { Spinner } from '@/components/ui/spinner'
import { PlayCircle, Trash2 } from 'lucide-react'

const CreateModule = () => {
  const { id } = useParams()
  const { data } = useGetSingleCourseHook(id)
  const [openModule, setOpenModule] = useState(false)
  const [selectedModule, setSelectedModule] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  const { register, handleSubmit, reset } = useForm()
  const { mutate, isPending } = useCreateModule()
  const { mutate: deleteModule } = useDeleteModule()

  const moduleFormHandler = (data) => {
    const formData = new FormData()
    formData.append('title', data.title)
    formData.append('video', data.video[0])
    formData.append('courseId', id)

    mutate(formData, {
      onSuccess: () => {
        setOpenModule(false)
        reset()
      }
    })
  }

  const handleDeleteModule = (e, moduleId) => {
    e.stopPropagation()
    if (!window.confirm('Delete this module? This cannot be undone.')) return
    setDeletingId(moduleId)
    deleteModule(moduleId, {
      onSettled: () => setDeletingId(null)
    })
  }

  return (
    <div className='p-8 max-w-4xl mx-auto'>
      {/* Course Header */}
      <div className='mb-12'>
        <h1 className='text-3xl font-black text-slate-900 mb-2'>{data?.title}</h1>
        <div className='flex items-center gap-2 text-sm text-slate-600'>
          <span>Total Modules: {data?.modules?.length || 0}</span>
        </div>
      </div>

      {/* Create Module Button */}
      <Dialog open={openModule} onOpenChange={setOpenModule}>
        <DialogTrigger className='inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-2xl shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200'>
          <svg className='w-5 h-5' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
            <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M12 6v6m0 0v6m0-6h6m-6 0H6' />
          </svg>
          Create New Module
        </DialogTrigger>

        <DialogContent className='max-w-md'>
          <DialogHeader>
            <DialogTitle className='text-2xl font-bold'>New Module</DialogTitle>
            <form onSubmit={handleSubmit(moduleFormHandler)} className='space-y-6 mt-6'>
              <div>
                <label className='block text-sm font-semibold text-slate-700 mb-2'>Module Title</label>
                <input
                  type="text"
                  placeholder='Enter module title'
                  className='w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 focus:outline-none transition-all'
                  {...register('title', { required: true })}
                />
              </div>

              <div>
                <label className='block text-sm font-semibold text-slate-700 mb-2'>Video File</label>
                <input
                  type="file"
                  accept='video/*'
                  className='w-full px-4 py-3 border-2 border-slate-200 rounded-xl file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 transition-all cursor-pointer'
                  {...register('video', { required: true })}
                />
              </div>

              <button
                type='submit'
                disabled={isPending}
                className='w-full flex items-center justify-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-500 text-white font-semibold rounded-2xl shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200'
              >
                {isPending ? (
                  <>
                    <Spinner />
                    Creating...
                  </>
                ) : (
                  'Create Module'
                )}
              </button>
            </form>
          </DialogHeader>
        </DialogContent>
      </Dialog>

      {/* Modules List */}
      <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-12'>
        {data?.modules?.map((item, index) => (
          <div
            key={item._id || index}
            onClick={() => setSelectedModule(item)}
            className='relative group bg-white border border-slate-200 rounded-2xl p-8 hover:shadow-xl hover:-translate-y-1 transition-all duration-200 cursor-pointer hover:border-slate-300'
          >
            {/* Delete button — top-right, shows on hover */}
            <button
              onClick={(e) => handleDeleteModule(e, item._id)}
              disabled={deletingId === item._id}
              className='absolute top-3 right-3 p-2 bg-red-50 hover:bg-red-100 text-red-500 hover:text-red-700 rounded-lg transition opacity-0 group-hover:opacity-100'
              title='Delete module'
            >
              {deletingId === item._id
                ? <Spinner className='w-4 h-4' />
                : <Trash2 className='w-4 h-4' />
              }
            </button>

            <div className='flex items-center gap-3 mb-4'>
              <div className='w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center flex-shrink-0'>
                <PlayCircle className='w-6 h-6 text-emerald-600' />
              </div>
              <div>
                <h3 className='font-bold text-xl text-slate-900 group-hover:text-slate-700'>{item.title}</h3>
                <p className='text-sm text-slate-500'>Module {index + 1} • Click to watch</p>
              </div>
            </div>
            <div className='w-full bg-slate-200 rounded-full h-2'>
              <div className='bg-emerald-500 h-2 rounded-full w-3/4'></div>
            </div>
          </div>
        ))}
      </div>

      {/* Video Preview Dialog for Admin */}
      <Dialog open={!!selectedModule} onOpenChange={(open) => !open && setSelectedModule(null)}>
        <DialogContent className='sm:max-w-3xl'>
          <DialogHeader>
            <DialogTitle className='text-xl font-bold text-slate-900'>
              {selectedModule?.title}
            </DialogTitle>
          </DialogHeader>
          {selectedModule?.video ? (
            <div className='mt-2 rounded-xl overflow-hidden bg-slate-900 aspect-video'>
              <video
                key={selectedModule._id}
                src={selectedModule.video}
                controls
                autoPlay
                className='w-full h-full object-contain'
              />
            </div>
          ) : (
            <p className='text-sm text-slate-500 py-8 text-center'>No video available for this module.</p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default CreateModule
