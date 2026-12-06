import { checkQuizApi, createQuiz, getQuizApi, getQuizAttemptsApi, submitQuizAttemptApi } from '@/Api/quiz.api'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

export const useCreateQuiz = ()=>{
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn:createQuiz,
        onSuccess:(data)=>{
            toast.success(data.message || 'Quiz generated successfully!')
            queryClient.invalidateQueries({ queryKey: ['getPurchaseCourse'] })
            queryClient.invalidateQueries({ queryKey: ['checkQuiz'] })
        },
        onError:(err)=>{
            toast.error(err?.response?.data?.message || 'Failed to generate quiz')
            console.log(err)
        }
    })
}


export const useGetQuiz = (id)=>{
    return useQuery({
        queryFn:()=>getQuizApi(id),
        queryKey:['getQuiz', id]

    })
}

export const useCheckQuiz =(id)=>{
    return useQuery({
        queryFn:()=>checkQuizApi(id),
        queryKey:['checkQuiz', id],
        enabled:!!id
    })
}

export const useSubmitQuiz = ()=>{
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn:submitQuizAttemptApi,
        onSuccess:(_data, variables)=>{
            queryClient.invalidateQueries({ queryKey: ['quizAttempts', variables.id] })
            queryClient.invalidateQueries({ queryKey: ['checkQuiz'] })
        },
        onError:(err)=>{
            toast.error(err?.response?.data?.message || 'Failed to submit quiz')
        }
    })
}

export const useGetQuizAttempts = (id)=>{
    return useQuery({
        queryFn:()=>getQuizAttemptsApi(id),
        queryKey:['quizAttempts', id],
        enabled:!!id
    })
}