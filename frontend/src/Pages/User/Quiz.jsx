import { useGetQuiz, useGetQuizAttempts, useSubmitQuiz } from '@/hooks/quiz.hook'
import React, { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle, XCircle, Trophy, RotateCcw, Sparkles, History } from 'lucide-react'
import { Spinner } from '@/components/ui/spinner'

const Quiz = () => {
  const { id } = useParams()
  const { data, isLoading, isError } = useGetQuiz(id)
  const { data: attemptsData } = useGetQuizAttempts(id)
  const { mutate: submitQuiz, isPending: isSubmitting } = useSubmitQuiz()
  const navigate = useNavigate()

  const [selectedAnswer, setSelectedAnswer] = useState({})
  const [showResult, setShowResult] = useState(false)
  const [score, setScore] = useState(0)
  const [aiFeedback, setAiFeedback] = useState('')

  const handleSelectAnswer = (questionId, selectedOption) => {
    setSelectedAnswer(prev => ({
      ...prev,
      [questionId]: selectedOption
    }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    submitQuiz(
      { id, answers: selectedAnswer },
      {
        onSuccess: (res) => {
          setScore(res?.attempt?.score ?? 0)
          setAiFeedback(res?.attempt?.aiFeedback || '')
          setShowResult(true)
        }
      }
    )
  }

  const handleRetake = () => {
    setShowResult(false)
    setSelectedAnswer({})
    setScore(0)
    setAiFeedback('')
  }

  const pastAttempts = attemptsData?.attempts || []
  const bestPercentage = pastAttempts.length > 0
    ? Math.max(...pastAttempts.map((a) => a.percentage))
    : null

  const questions = data?.quiz?.questions || []
  const totalQuestions = questions.length
  const answeredCount = Object.keys(selectedAnswer).length
  const percentage = totalQuestions > 0 ? (score / totalQuestions) * 100 : 0

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-slate-200 border-t-emerald-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600 font-medium">Loading quiz...</p>
        </div>
      </div>
    )
  }

  if (isError || !data?.quiz || totalQuestions === 0) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-8 max-w-md w-full text-center">
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Quiz Not Found</h2>
          <p className="text-slate-600 mb-6">
            This quiz doesn't belong to your account or hasn't been generated yet.
          </p>
          <button
            onClick={() => navigate(-1)}
            className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl transition-all inline-flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Go Back
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4">
      <div className="max-w-3xl mx-auto">
        {showResult ? (
          // Results View
          <div className="bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
            {/* Header */}
            <div className="bg-emerald-600 text-white p-8 text-center">
              <Trophy className="w-20 h-20 mx-auto mb-4" />
              <h1 className="text-4xl font-black mb-2">Quiz Complete!</h1>
              <p className="text-emerald-100 text-lg">Here's how you did</p>
            </div>

            {/* Score */}
            <div className="p-8 text-center border-b border-slate-200">
              <div className="inline-block">
                <div className="text-6xl font-black text-slate-900 mb-2">
                  {score}<span className="text-3xl text-slate-400">/{totalQuestions}</span>
                </div>
                <div className="text-xl font-semibold text-emerald-600">
                  {percentage.toFixed(0)}% Correct
                </div>
              </div>

              <p className="text-2xl font-bold text-slate-700 mt-6">
                {score === totalQuestions
                  ? '🎉 Perfect Score!'
                  : percentage >= 70
                  ? '👏 Great Job!'
                  : percentage >= 50
                  ? '👍 Good Effort!'
                  : '📚 Keep Learning!'}
              </p>
            </div>

            {/* AI Weak-Topic Study Feedback */}
            {aiFeedback && (
              <div className="mx-8 mt-8 p-6 rounded-2xl bg-emerald-50 border border-emerald-200">
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-base mb-2">
                  <Sparkles className="w-5 h-5 text-emerald-600" />
                  <span>AI Personalized Study Feedback</span>
                </div>
                <p className="text-slate-700 text-sm leading-relaxed whitespace-pre-wrap">
                  {aiFeedback}
                </p>
              </div>
            )}

            {/* Answer Review */}
            <div className="p-8">
              <h3 className="text-2xl font-bold text-slate-900 mb-6">Review Answers</h3>
              
              <div className="space-y-4">
                {questions.map((question, index) => {
                  const userAnswer = selectedAnswer[question._id]
                  const isCorrect = userAnswer === question.correctOption

                  return (
                    <div
                      key={question._id}
                      className={`p-5 rounded-xl border-2 ${
                        isCorrect
                          ? 'border-emerald-500 bg-emerald-50'
                          : 'border-red-500 bg-red-50'
                      }`}
                    >
                      {/* Question */}
                      <div className="flex items-start gap-3 mb-4">
                        {isCorrect ? (
                          <CheckCircle className="w-6 h-6 text-emerald-600 flex-shrink-0 mt-1" />
                        ) : (
                          <XCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-1" />
                        )}
                        <div className="flex-1">
                          <span className="text-sm font-bold text-slate-600">
                            Question {index + 1}
                          </span>
                          <p className="font-semibold text-slate-900 mt-1">
                            {question.content}
                          </p>
                        </div>
                      </div>

                      {/* Answers */}
                      <div className="ml-9 space-y-2 text-sm">
                        <div>
                          <span className="font-semibold text-slate-700">Your Answer: </span>
                          <span className={isCorrect ? 'text-emerald-700 font-semibold' : 'text-red-700 font-semibold'}>
                            {userAnswer || 'No answer'}
                          </span>
                        </div>

                        {!isCorrect && (
                          <div>
                            <span className="font-semibold text-slate-700">Correct Answer: </span>
                            <span className="text-emerald-700 font-semibold">
                              {question.correctOption}
                            </span>
                          </div>
                        )}

                        {question.explanation && (
                          <div className="mt-3 pt-3 border-t border-slate-200">
                            <span className="font-semibold text-slate-700">Explanation: </span>
                            <span className="text-slate-600">{question.explanation}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Actions */}
            <div className="p-8 border-t border-slate-200 flex gap-4">
              <button
                onClick={() => navigate(-1)}
                className="flex-1 px-6 py-4 border-2 border-slate-300 text-slate-700 font-semibold rounded-xl hover:bg-slate-50 transition-all flex items-center justify-center gap-2"
              >
                <ArrowLeft className="w-5 h-5" />
                Back to Course
              </button>
              <button
                onClick={handleRetake}
                className="flex-1 px-6 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl transition-all flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-5 h-5" />
                Retake Quiz
              </button>
            </div>
          </div>
        ) : (
          // Quiz Form
          <div>
            {/* Header */}
            <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 mb-6">
              <button
                onClick={() => navigate(-1)}
                className="flex items-center gap-2 text-slate-600 hover:text-slate-900 font-medium mb-4 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
              <h1 className="text-3xl font-black text-slate-900">
                {data?.quiz?.moduleId?.title || data?.quiz?.content || 'Module Quiz'}
              </h1>
              <p className="text-slate-600 mt-2">
                Answer all {totalQuestions} questions to complete the quiz
              </p>
              
              {/* Progress */}
              <div className="mt-4">
                <div className="flex justify-between text-sm font-semibold text-slate-700 mb-2">
                  <span>Progress</span>
                  <span>{answeredCount}/{totalQuestions}</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 transition-all duration-300"
                    style={{ width: `${(answeredCount / totalQuestions) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Past Attempts History */}
            {pastAttempts.length > 0 && (
              <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-6 mb-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <History className="w-5 h-5 text-emerald-600" />
                    <h2 className="text-lg font-bold text-slate-900">
                      Previous Attempts ({pastAttempts.length})
                    </h2>
                  </div>
                  {bestPercentage !== null && (
                    <span className="text-xs font-bold bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full">
                      Best Score: {bestPercentage}%
                    </span>
                  )}
                </div>

                <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                  {pastAttempts.map((attempt, idx) => (
                    <div
                      key={attempt._id || idx}
                      className="p-4 rounded-xl bg-slate-50 border border-slate-200"
                    >
                      <div className="flex items-center justify-between text-sm font-semibold text-slate-800">
                        <span>
                          Score: {attempt.score}/{attempt.totalQuestions} ({attempt.percentage}%)
                        </span>
                        <span className="text-xs text-slate-500 font-normal">
                          {new Date(attempt.createdAt).toLocaleString()}
                        </span>
                      </div>
                      {attempt.aiFeedback && (
                        <p className="text-xs text-slate-600 mt-2 leading-relaxed whitespace-pre-wrap">
                          {attempt.aiFeedback}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Questions */}
            <form onSubmit={handleSubmit} className="space-y-6">
              {questions.map((question, index) => (
                <div key={question._id} className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6">
                  {/* Question Header */}
                  <div className="mb-5">
                    <span className="inline-block px-3 py-1 bg-emerald-100 text-emerald-700 text-sm font-bold rounded-lg mb-3">
                      Question {index + 1} of {totalQuestions}
                    </span>
                    <p className="text-lg font-semibold text-slate-900 leading-relaxed">
                      {question.content}
                    </p>
                  </div>

                  {/* Options */}
                  <div className="space-y-3">
                    {question.options.map((option, optIndex) => {
                      const isSelected = selectedAnswer[question._id] === option
                      return (
                        <label
                          key={optIndex}
                          className={`flex items-start gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                            isSelected
                              ? 'border-emerald-500 bg-emerald-50'
                              : 'border-slate-200 hover:border-emerald-300 hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`question-${question._id}`}
                            value={option}
                            checked={isSelected}
                            onChange={() => handleSelectAnswer(question._id, option)}
                            className="mt-1 w-5 h-5 text-emerald-600 focus:ring-emerald-500"
                          />
                          <span className="flex-1 text-slate-900 font-medium">{option}</span>
                        </label>
                      )
                    })}
                  </div>
                </div>
              ))}

              {/* Submit Button */}
              <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6">
                <button
                  type="submit"
                  disabled={answeredCount < totalQuestions || isSubmitting}
                  className={`w-full py-4 rounded-xl font-bold text-white text-lg transition-all flex items-center justify-center gap-2 ${
                    answeredCount < totalQuestions || isSubmitting
                      ? 'bg-slate-300 cursor-not-allowed'
                      : 'bg-emerald-600 hover:bg-emerald-700 hover:shadow-xl hover:-translate-y-0.5 cursor-pointer'
                  }`}
                >
                  {isSubmitting ? (
                    <>
                      <Spinner />
                      Grading & Generating AI Feedback...
                    </>
                  ) : answeredCount < totalQuestions ? (
                    `Answer All Questions (${answeredCount}/${totalQuestions})`
                  ) : (
                    'Submit Quiz'
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}

export default Quiz
