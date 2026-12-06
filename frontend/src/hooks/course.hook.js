import { createCourseApi, deleteCourseApi, getAllPurchaseCourseApi, getCourseApi, getPurchaseCourseApi, getSingleCourseApi, updateCourseApi } from '@/Api/course.api'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

export const useCreateCouseHook=()=>{
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn:createCourseApi,
        onSuccess:(data)=>{
           queryClient.invalidateQueries({ queryKey: ['getCourse'] })
        },
        onError:(err)=>{
            toast.error(err?.response?.data?.message || 'Failed to create course')
            console.log(err)
        }
    })
}


export const useGetCourseHook = (search)=>{
    return useQuery({
        queryFn:()=>getCourseApi(search),
        queryKey:['getCourse', search]
    })
}

export const useGetSingleCourseHook =(id)=>{
    return useQuery({
        queryFn:()=>getSingleCourseApi(id),
        queryKey:['getSingleCourse',id]
    })
}


export const useGetPurchaseCourse=(courseId)=>{
    return useQuery({
        queryFn:()=>getPurchaseCourseApi(courseId),
        queryKey:['getPurchaseCourse', courseId]
    })
}

export const useGetAllPurchaseCourse=()=>{
    return useQuery({
        queryFn:getAllPurchaseCourseApi,
        queryKey:['getAllPurchaseCourse']
    })
}

export const useDeleteCourse = () => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (courseId) => deleteCourseApi(courseId),
        onSuccess: (data) => {
            toast.success(data.message || 'Course deleted successfully')
            queryClient.invalidateQueries({ queryKey: ['getCourse'] })
        },
        onError: (err) => {
            toast.error(err?.response?.data?.message || 'Failed to delete course')
            console.log(err)
        }
    })
}

export const useUpdateCourse = () => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: updateCourseApi,
        onSuccess: (data) => {
            toast.success(data.message || 'Course updated successfully')
            queryClient.invalidateQueries({ queryKey: ['getCourse'] })
            queryClient.invalidateQueries({ queryKey: ['getSingleCourse'] })
        },
        onError: (err) => {
            toast.error(err?.response?.data?.message || 'Failed to update course')
            console.log(err)
        }
    })
}