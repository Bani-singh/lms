import React, { useEffect, useRef, useState } from 'react'
import { useAskTutor } from '@/hooks/tutor.hook'
import {
  Bot,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Square,
  Trash2,
  User,
  Volume2,
  VolumeX
} from 'lucide-react'
import { Spinner } from './ui/spinner'
import { toast } from 'sonner'

const STARTER_PROMPTS = [
  'Summarize the key concepts of this lecture',
  'Give me a simple real-world example',
  'What are common exam mistakes on this topic?',
  'Ask me a quick practice question'
]

const PREFERRED_FEMALE_VOICES = [
  'google uk english female',
  'google us english',
  'ava (enhanced)',
  'ava',
  'samantha (enhanced)',
  'samantha',
  'serena',
  'karen',
  'moira',
  'tessa',
  'veena',
  'victoria',
  'allison',
  'kate',
  'zoe',
  'fiona',
  'microsoft zira',
  'microsoft jenny',
  'microsoft aria'
]

const FEMALE_NAME_HINTS = [
  'female', 'samantha', 'ava', 'victoria', 'karen', 'moira', 'tessa',
  'serena', 'veena', 'fiona', 'allison', 'kate', 'zoe', 'susan',
  'zira', 'jenny', 'aria', 'sonia', 'libby', 'nicky', 'natasha'
]

const pickBestFemaleVoice = (voices) => {
  if (!voices?.length) return null
  const englishVoices = voices.filter((v) => v.lang?.toLowerCase().startsWith('en'))
  const pool = englishVoices.length ? englishVoices : voices

  for (const preferred of PREFERRED_FEMALE_VOICES) {
    const match = pool.find((v) => v.name?.toLowerCase().includes(preferred))
    if (match) return match
  }

  const hintMatch = pool.find((v) =>
    FEMALE_NAME_HINTS.some((hint) => v.name?.toLowerCase().includes(hint))
  )
  return hintMatch || pool[0]
}

const cleanTextForSpeech = (text) =>
  (text || '')
    .replace(/```[\s\S]*?```/g, ' code snippet ')
    .replace(/[`*_#>~]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

const AiTutorChat = ({ courseId, courseTitle, activeModule }) => {
  const [input, setInput] = useState('')
  const [chatsByModule, setChatsByModule] = useState({})
  const [voiceMode, setVoiceMode] = useState(true)
  const [isListening, setIsListening] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [liveTranscript, setLiveTranscript] = useState('')
  const [voices, setVoices] = useState([])
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('')

  const bottomRef = useRef(null)
  const recognitionRef = useRef(null)
  const { mutate: askTutor, isPending } = useAskTutor()

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return

    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices()
      if (!available.length) return
      const english = available.filter((v) => v.lang?.toLowerCase().startsWith('en'))
      const list = english.length ? english : available
      setVoices(list)
      setSelectedVoiceURI((prev) => {
        if (prev && list.some((v) => v.voiceURI === prev)) return prev
        const best = pickBestFemaleVoice(list)
        return best?.voiceURI || list[0]?.voiceURI || ''
      })
    }

    loadVoices()
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices)
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices)
    }
  }, [])

  const moduleKey = activeModule?._id || 'general'
  const messages = chatsByModule[moduleKey] || []

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, isPending, moduleKey, liveTranscript])

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    setIsSpeaking(false)
  }

  const speakText = (rawText) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      toast.error('Text-to-Speech is not supported in this browser')
      return
    }
    const clean = cleanTextForSpeech(rawText)
    if (!clean) return

    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(clean)
    const activeVoice =
      voices.find((v) => v.voiceURI === selectedVoiceURI) ||
      pickBestFemaleVoice(window.speechSynthesis.getVoices())
    if (activeVoice) {
      utterance.voice = activeVoice
    }
    utterance.rate = 0.98
    utterance.pitch = 1.06
    utterance.onstart = () => setIsSpeaking(true)
    utterance.onend = () => setIsSpeaking(false)
    utterance.onerror = () => setIsSpeaking(false)
    window.speechSynthesis.speak(utterance)
  }

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop()
        } catch {
          // ignore cleanup errors
        }
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  const sendQuestion = (questionText, usedVoice = false) => {
    const trimmed = questionText.trim()
    if (!trimmed || isPending) return

    stopSpeaking()
    const currentHistory = chatsByModule[moduleKey] || []
    const userMsg = { role: 'user', text: trimmed }

    setChatsByModule((prev) => ({
      ...prev,
      [moduleKey]: [...(prev[moduleKey] || []), userMsg]
    }))
    setInput('')
    setLiveTranscript('')

    askTutor(
      {
        courseId,
        moduleId: activeModule?._id,
        question: trimmed,
        history: currentHistory,
        voiceMode: usedVoice || voiceMode
      },
      {
        onSuccess: (res) => {
          setChatsByModule((prev) => ({
            ...prev,
            [moduleKey]: [
              ...(prev[moduleKey] || []),
              { role: 'assistant', text: res.answer }
            ]
          }))
          if (voiceMode || usedVoice) {
            speakText(res.answer)
          }
        }
      }
    )
  }

  const toggleVoiceListening = () => {
    if (!activeModule?._id) {
      toast.error('Please select a lecture module first')
      return
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop()
      setIsListening(false)
      return
    }

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition

    if (!SpeechRecognition) {
      toast.error('Voice recognition is not supported in this browser. Try Chrome or Edge.')
      return
    }

    stopSpeaking()

    const recognition = new SpeechRecognition()
    recognition.lang = 'en-US'
    recognition.interimResults = true
    recognition.continuous = false
    recognitionRef.current = recognition

    let finalSpoken = ''

    recognition.onstart = () => {
      setIsListening(true)
      setLiveTranscript('')
    }

    recognition.onresult = (event) => {
      let interim = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript
        if (event.results[i].isFinal) {
          finalSpoken += transcript + ' '
        } else {
          interim += transcript
        }
      }
      setLiveTranscript((finalSpoken + interim).trim())
      setInput((finalSpoken + interim).trim())
    }

    recognition.onerror = (event) => {
      setIsListening(false)
      setLiveTranscript('')
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        toast.error('Microphone permission denied. Please allow mic access in browser/system settings.')
      } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
        toast.error(`Voice error: ${event.error}`)
      }
    }

    recognition.onend = () => {
      setIsListening(false)
      const spoken = finalSpoken.trim()
      if (spoken) {
        sendQuestion(spoken, true)
      }
    }

    recognition.start()
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    sendQuestion(input, false)
  }

  const clearChat = () => {
    stopSpeaking()
    setChatsByModule((prev) => ({
      ...prev,
      [moduleKey]: []
    }))
  }

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Context & Voice Controls Bar */}
      <div className="px-6 py-3 bg-emerald-50/70 border-b border-emerald-100 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Voice & Text Tutor</span>
          </div>
          <p className="text-sm font-semibold text-slate-800 truncate mt-0.5">
            {activeModule?.title
              ? `Topic: ${activeModule.title}`
              : courseTitle || 'Select a lecture module to begin'}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {voices.length > 0 && voiceMode && (
            <select
              value={selectedVoiceURI}
              onChange={(e) => setSelectedVoiceURI(e.target.value)}
              className="max-w-[140px] text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
              title="Choose assistant voice"
            >
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name.replace(/Microsoft |Google |Apple /g, '')}
                </option>
              ))}
            </select>
          )}

          {isSpeaking && (
            <button
              type="button"
              onClick={stopSpeaking}
              className="px-2.5 py-1.5 text-xs font-semibold bg-amber-100 hover:bg-amber-200 text-amber-800 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Stop speaking"
            >
              <Square className="w-3 h-3 fill-current" />
              Stop
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (voiceMode) stopSpeaking()
              setVoiceMode((v) => !v)
            }}
            className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer border ${
              voiceMode
                ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
            title="Toggle auto-speak replies"
          >
            {voiceMode ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            {voiceMode ? 'Voice On' : 'Voice Off'}
          </button>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={clearChat}
              className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
              title="Clear conversation"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto">
            <button
              type="button"
              onClick={toggleVoiceListening}
              disabled={!activeModule?._id || isPending}
              className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 transition-all cursor-pointer shadow-md ${
                isListening
                  ? 'bg-red-500 text-white animate-pulse ring-4 ring-red-200'
                  : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
              }`}
              title="Tap to speak your doubt"
            >
              {isListening ? <MicOff className="w-7 h-7" /> : <Mic className="w-7 h-7" />}
            </button>
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              {isListening ? 'Listening to your question...' : 'Speak or Type to Your AI Tutor'}
            </h3>
            <p className="text-sm text-slate-500 mb-6">
              {isListening
                ? liveTranscript || 'Speak clearly about what you want help with...'
                : (
                  <>
                    Tap the mic to ask by voice or pick a prompt for{' '}
                    <span className="font-semibold text-slate-700">
                      {activeModule?.title || 'this course'}
                    </span>
                    .
                  </>
                )}
            </p>

            <div className="grid grid-cols-1 gap-2 w-full">
              {STARTER_PROMPTS.map((promptText, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={!activeModule?._id || isPending}
                  onClick={() => sendQuestion(promptText, false)}
                  className="text-left px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-50 hover:bg-emerald-50 hover:text-emerald-800 border border-slate-200 hover:border-emerald-200 rounded-xl transition-all disabled:opacity-50 cursor-pointer"
                >
                  {promptText}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isUser = msg.role === 'user'
            return (
              <div
                key={idx}
                className={`flex items-start gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? 'bg-emerald-600 text-white rounded-br-sm'
                      : 'bg-slate-100 text-slate-800 border border-slate-200 rounded-bl-sm'
                  }`}
                >
                  <div>{msg.text}</div>
                  {!isUser && (
                    <button
                      type="button"
                      onClick={() => speakText(msg.text)}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-900 cursor-pointer"
                      title="Listen aloud"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      Listen
                    </button>
                  )}
                </div>

                {isUser && (
                  <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            )
          })
        )}

        {isListening && messages.length > 0 && (
          <div className="flex items-center gap-2 text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
            <span>Listening: {liveTranscript || 'Speak now...'}</span>
          </div>
        )}

        {isPending && (
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-slate-100 border border-slate-200 rounded-2xl rounded-bl-sm px-4 py-3 text-sm text-slate-600 flex items-center gap-2">
              <Spinner className="w-4 h-4 text-emerald-600" />
              <span>Thinking...</span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input Bar with Mic Button */}
      <div className="px-6 py-4 border-t border-slate-200 bg-white">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <button
            type="button"
            onClick={toggleVoiceListening}
            disabled={!activeModule?._id || isPending}
            className={`px-3.5 py-3 rounded-xl font-semibold transition-all flex items-center justify-center cursor-pointer disabled:opacity-50 ${
              isListening
                ? 'bg-red-500 hover:bg-red-600 text-white animate-pulse'
                : 'bg-slate-100 hover:bg-emerald-100 text-slate-700 hover:text-emerald-700'
            }`}
            title={isListening ? 'Stop listening' : 'Ask with voice'}
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={!activeModule?._id || isPending}
            placeholder={
              activeModule?._id
                ? `Speak or type a doubt about ${activeModule.title}...`
                : 'Select a module first...'
            }
            className="flex-1 px-4 py-3 bg-slate-50 text-slate-900 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!activeModule?._id || !input.trim() || isPending}
            className="px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <Send className="w-4 h-4" />
            Ask
          </button>
        </form>
      </div>
    </div>
  )
}

export default AiTutorChat
