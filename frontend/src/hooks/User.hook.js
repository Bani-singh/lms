import { getUser, loginApi, logoutApi, registerApi, updateProfileApi } from "@/Api/user.api"
import { useUserStore } from "@/Store/user.store"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"

export const useRegisterHook = ()=>{
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn:registerApi,
        onSuccess:(data)=>{
            queryClient.invalidateQueries({ queryKey: ['getUser'] })
            toast.success(data.message)
            if(data?.message?.toLowerCase().includes('admin')){
                navigate('/dashboard')
            } else {
                navigate("/")
            }
        },
        onError:(err)=>{
            toast.error(err?.response?.data?.message || 'Registration failed')
        }
    })
}

export const useLoginHook = ()=>{
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn:loginApi,
        onSuccess:(data)=>{
            queryClient.invalidateQueries({ queryKey: ['getUser'] })
            toast.success(data?.message)
            // Backend returns "Welcome back admin" for admin users
            if(data?.message?.toLowerCase().includes('admin')){
                navigate('/dashboard')
            } else {
                navigate('/')
            }
        },
        onError:(err)=>{
            toast.error(err?.response?.data?.message || 'Login failed')
        }
    })
}

export const useGetUserHook = ()=>{
    return useQuery({
        queryFn:getUser,
        queryKey:['getUser'],
        retry:false
    })
}


export const useLoggedOut=()=>{
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const clearUser = useUserStore((state) => state.clearUser)
    return useMutation({
        mutationFn:logoutApi,
        onSuccess:(data)=>{
            clearUser()
            queryClient.clear()
            toast.success(data?.message)
            navigate('/login')
        },
        onError:(err)=>{
            toast.error(err?.response?.data?.message || 'Logout failed')
        }
    })
}

export const useUpdateProfileHook = ()=>{
    const queryClient = useQueryClient()
    const setUser = useUserStore((state) => state.setUser)
    return useMutation({
        mutationFn:updateProfileApi,
        onSuccess:(data)=>{
            if(data?.user){
                setUser(data.user)
            }
            queryClient.invalidateQueries({ queryKey: ['getUser'] })
            toast.success(data?.message || 'Profile updated successfully')
        },
        onError:(err)=>{
            toast.error(err?.response?.data?.message || 'Failed to update profile')
        }
    })
}