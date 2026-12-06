import { askTutorApi } from "@/Api/tutor.api"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"

export const useAskTutor = () => {
    return useMutation({
        mutationFn: askTutorApi,
        onError: (err) => {
            toast.error(err?.response?.data?.message || "Failed to get response from AI Tutor")
        }
    })
}
