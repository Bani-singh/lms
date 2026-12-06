import axios from "axios"

export const askTutorApi = async (payload) => {
    const res = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/tutor/ask`,
        payload,
        {
            headers: { 'Content-Type': 'application/json' },
            withCredentials: true
        }
    )
    return res.data
}
