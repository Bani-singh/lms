import { createModuleApi, deleteModuleApi, getCommentApi, getModuleApi } from '@/Api/module.api'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

export const useCreateModule=()=>{
    const queryClient  = useQueryClient()
    return useMutation({
        mutationFn:createModuleApi,
        onSuccess:(data)=>{
            toast.success('Module created successfully!')
            queryClient.invalidateQueries({ queryKey: ['getSingleCourse'] })
        },
        onError:(err)=>{
            toast.error(err?.response?.data?.message || 'Failed to create module')
            console.log(err)
        }
    })
}


export const useGetModule = (id)=>{
    return useQuery({
        queryFn:()=>getModuleApi(id),
        queryKey:['getModule',id]
    })
}

export const useGetComment = (id)=>{
    return useQuery({
        queryFn:()=>getCommentApi(id),
        queryKey:['getComment',id],
        enabled:!!id
    })
}

export const useDeleteModule = () => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (moduleId) => deleteModuleApi(moduleId),
        onSuccess: (data) => {
            toast.success(data.message || 'Module deleted')
            queryClient.invalidateQueries({ queryKey: ['getSingleCourse'] })
        },
        onError: (err) => {
            toast.error(err?.response?.data?.message || 'Failed to delete module')
            console.log(err)
        }
    })
}