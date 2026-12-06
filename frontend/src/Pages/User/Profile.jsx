import React, { useEffect, useState } from 'react'
import { useUserStore } from '@/Store/user.store'
import { useUpdateProfileHook } from '@/hooks/User.hook'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Spinner } from '@/components/ui/spinner'
import { Camera, Mail, ShieldCheck, User, ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

const Profile = () => {
  const { user } = useUserStore()
  const navigate = useNavigate()
  const { mutate: updateProfile, isPending } = useUpdateProfileHook()

  const [fullName, setFullName] = useState('')
  const [photoFile, setPhotoFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')

  useEffect(() => {
    if (user?.fullName) {
      setFullName(user.fullName)
    }
  }, [user])

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setPhotoFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const formData = new FormData()
    if (fullName.trim()) {
      formData.append('fullName', fullName.trim())
    }
    if (photoFile) {
      formData.append('profilePhoto', photoFile)
    }
    updateProfile(formData)
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-2xl mx-auto">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-slate-600 hover:text-slate-900 font-medium mb-6 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-8">
          <div className="flex items-center justify-between mb-8 pb-6 border-b border-slate-100">
            <div>
              <h1 className="text-2xl font-black text-slate-900">Your Profile</h1>
              <p className="text-sm text-slate-500 mt-1">Manage your account details and photo</p>
            </div>
            {user?.admin && (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-emerald-100 text-emerald-700 px-3 py-1.5 rounded-full">
                <ShieldCheck className="w-4 h-4" />
                Administrator
              </span>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Avatar upload */}
            <div className="flex items-center gap-6">
              <div className="relative">
                <Avatar className="w-24 h-24 ring-4 ring-slate-100">
                  <AvatarImage
                    src={previewUrl || user?.profilePhoto || 'https://github.com/shadcn.png'}
                    className="object-cover"
                  />
                  <AvatarFallback className="bg-slate-200 text-slate-700 font-bold text-xl">
                    {user?.fullName ? user.fullName.slice(0, 2).toUpperCase() : 'US'}
                  </AvatarFallback>
                </Avatar>
                <label
                  htmlFor="profile-photo-input"
                  className="absolute bottom-0 right-0 p-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full shadow-lg cursor-pointer transition-colors"
                  title="Change profile photo"
                >
                  <Camera className="w-4 h-4" />
                </label>
                <input
                  id="profile-photo-input"
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              <div>
                <p className="font-semibold text-slate-900">{user?.fullName || 'User'}</p>
                <p className="text-sm text-slate-500">{user?.email}</p>
                <p className="text-xs text-slate-400 mt-1">Click the camera icon to upload a new photo</p>
              </div>
            </div>

            {/* Full Name */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  required
                  className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            {/* Email (read-only) */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={user?.email || ''}
                  disabled
                  className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-xl bg-slate-50 text-slate-500 cursor-not-allowed"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {isPending ? (
                <>
                  <Spinner />
                  Saving changes...
                </>
              ) : (
                'Save Changes'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default Profile
