import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { motion, AnimatePresence } from 'framer-motion'
import {
    FileText,
    Upload,
    CheckCircle2,
    ChevronRight,
    ChevronLeft,
    AlertCircle,
    Loader2,
    Building2,
    Home,
    Wrench,
} from 'lucide-react'

const CATEGORIES = [
    { value: 'Academic', label: 'Academic', icon: FileText, color: 'blue' },
    { value: 'Hostel', label: 'Hostel', icon: Home, color: 'purple' },
    { value: 'Infrastructure', label: 'Infrastructure', icon: Wrench, color: 'amber' },
]

const STEPS = ['Details', 'Category & Attachment', 'Review & Submit']

const slideVariants = {
    enter: (direction) => ({ x: direction > 0 ? 80 : -80, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (direction) => ({ x: direction < 0 ? 80 : -80, opacity: 0 }),
}

export default function GrievanceForm({ session }) {
    const navigate = useNavigate()
    const [step, setStep] = useState(0)
    const [direction, setDirection] = useState(0)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState(false)

    const [formData, setFormData] = useState({
        title: '',
        description: '',
        category: '',
        attachment: null,
    })

    const update = (field, value) =>
        setFormData((prev) => ({ ...prev, [field]: value }))

    const nextStep = () => {
        setDirection(1)
        setStep((s) => Math.min(s + 1, 2))
    }
    const prevStep = () => {
        setDirection(-1)
        setStep((s) => Math.max(s - 1, 0))
    }

    const canNext = () => {
        if (step === 0) return formData.title.trim() && formData.description.trim()
        if (step === 1) return formData.category
        return true
    }

    const handleSubmit = async () => {
        setLoading(true)
        setError('')
        try {
            let attachmentUrl = null

            // Upload file if present
            if (formData.attachment) {
                const file = formData.attachment
                const fileExt = file.name.split('.').pop()
                const fileName = `${session.user.id}/${Date.now()}.${fileExt}`

                const { error: uploadError } = await supabase.storage
                    .from('attachments')
                    .upload(fileName, file)

                if (uploadError) throw uploadError

                const { data: urlData } = supabase.storage
                    .from('attachments')
                    .getPublicUrl(fileName)

                attachmentUrl = urlData.publicUrl
            }

            // Insert grievance
            const { error: insertError } = await supabase.from('grievances').insert({
                title: formData.title,
                description: formData.description,
                category: formData.category,
                student_id: session.user.id,
                attachment_url: attachmentUrl,
            })

            if (insertError) throw insertError
            setSuccess(true)
            setTimeout(() => navigate('/dashboard'), 2000)
        } catch (err) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    if (success) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 px-4">
                <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="bg-white rounded-2xl shadow-xl p-10 text-center max-w-sm"
                >
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-4">
                        <CheckCircle2 className="w-8 h-8 text-green-600" />
                    </div>
                    <h2 className="text-xl font-bold text-gray-900 mb-2">Grievance Submitted!</h2>
                    <p className="text-gray-500 text-sm">Redirecting to your dashboard…</p>
                </motion.div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 py-10 px-4">
            <div className="max-w-2xl mx-auto">
                {/* Header */}
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
                    <h1 className="text-2xl font-bold text-gray-900">Submit a Grievance</h1>
                    <p className="text-gray-500 text-sm mt-1">Fill in the details below. All submissions are confidential.</p>
                </motion.div>

                {/* Progress Steps */}
                <div className="flex items-center justify-between mb-8">
                    {STEPS.map((label, i) => (
                        <div key={label} className="flex items-center flex-1">
                            <div className="flex items-center gap-2">
                                <div
                                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${i <= step
                                            ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/30'
                                            : 'bg-gray-200 text-gray-400'
                                        }`}
                                >
                                    {i < step ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
                                </div>
                                <span
                                    className={`text-xs font-medium hidden sm:block ${i <= step ? 'text-blue-700' : 'text-gray-400'
                                        }`}
                                >
                                    {label}
                                </span>
                            </div>
                            {i < STEPS.length - 1 && (
                                <div className={`flex-1 h-0.5 mx-3 rounded transition-colors duration-300 ${i < step ? 'bg-blue-500' : 'bg-gray-200'
                                    }`} />
                            )}
                        </div>
                    ))}
                </div>

                {/* Form Card */}
                <div className="bg-white rounded-2xl shadow-xl shadow-gray-200/60 border border-gray-100 overflow-hidden">
                    <div className="p-6 sm:p-8 min-h-[300px]">
                        <AnimatePresence mode="wait" custom={direction}>
                            {/* Step 0: Details */}
                            {step === 0 && (
                                <motion.div
                                    key="step-0"
                                    custom={direction}
                                    variants={slideVariants}
                                    initial="enter"
                                    animate="center"
                                    exit="exit"
                                    transition={{ duration: 0.25 }}
                                    className="space-y-5"
                                >
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Title</label>
                                        <input
                                            type="text"
                                            value={formData.title}
                                            onChange={(e) => update('title', e.target.value)}
                                            className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50/50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-all"
                                            placeholder="Brief summary of your concern"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Description</label>
                                        <textarea
                                            value={formData.description}
                                            onChange={(e) => update('description', e.target.value)}
                                            rows={5}
                                            className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50/50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-all resize-none"
                                            placeholder="Provide detailed information about the issue…"
                                        />
                                    </div>
                                </motion.div>
                            )}

                            {/* Step 1: Category & Attachment */}
                            {step === 1 && (
                                <motion.div
                                    key="step-1"
                                    custom={direction}
                                    variants={slideVariants}
                                    initial="enter"
                                    animate="center"
                                    exit="exit"
                                    transition={{ duration: 0.25 }}
                                    className="space-y-6"
                                >
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-3">Category</label>
                                        <div className="grid grid-cols-3 gap-3">
                                            {CATEGORIES.map(({ value, label, icon: Icon, color }) => (
                                                <button
                                                    key={value}
                                                    type="button"
                                                    onClick={() => update('category', value)}
                                                    className={`p-4 rounded-xl border-2 text-center transition-all duration-200 ${formData.category === value
                                                            ? `border-${color}-500 bg-${color}-50 shadow-md`
                                                            : 'border-gray-200 hover:border-gray-300 bg-white'
                                                        }`}
                                                >
                                                    <Icon
                                                        className={`w-6 h-6 mx-auto mb-2 ${formData.category === value ? `text-${color}-600` : 'text-gray-400'
                                                            }`}
                                                    />
                                                    <span
                                                        className={`text-xs font-semibold ${formData.category === value ? `text-${color}-700` : 'text-gray-500'
                                                            }`}
                                                    >
                                                        {label}
                                                    </span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                            Attachment <span className="text-gray-400 font-normal">(optional)</span>
                                        </label>
                                        <label className="flex items-center gap-3 px-4 py-3 rounded-xl border-2 border-dashed border-gray-300 bg-gray-50/50 cursor-pointer hover:border-blue-400 hover:bg-blue-50/30 transition-all">
                                            <Upload className="w-5 h-5 text-gray-400" />
                                            <span className="text-sm text-gray-500">
                                                {formData.attachment ? formData.attachment.name : 'Click to upload a file'}
                                            </span>
                                            <input
                                                type="file"
                                                className="hidden"
                                                accept="image/*,.pdf,.doc,.docx"
                                                onChange={(e) => update('attachment', e.target.files?.[0] || null)}
                                            />
                                        </label>
                                    </div>
                                </motion.div>
                            )}

                            {/* Step 2: Review */}
                            {step === 2 && (
                                <motion.div
                                    key="step-2"
                                    custom={direction}
                                    variants={slideVariants}
                                    initial="enter"
                                    animate="center"
                                    exit="exit"
                                    transition={{ duration: 0.25 }}
                                    className="space-y-4"
                                >
                                    <h3 className="text-lg font-semibold text-gray-800">Review Your Submission</h3>
                                    <div className="space-y-3 bg-gray-50 rounded-xl p-5 border border-gray-100">
                                        <div>
                                            <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">Title</span>
                                            <p className="text-sm text-gray-800 font-medium mt-0.5">{formData.title}</p>
                                        </div>
                                        <div>
                                            <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">Description</span>
                                            <p className="text-sm text-gray-700 mt-0.5 whitespace-pre-wrap">{formData.description}</p>
                                        </div>
                                        <div className="flex gap-6">
                                            <div>
                                                <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">Category</span>
                                                <p className="text-sm text-gray-800 font-medium mt-0.5">{formData.category}</p>
                                            </div>
                                            <div>
                                                <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">Attachment</span>
                                                <p className="text-sm text-gray-800 mt-0.5">
                                                    {formData.attachment ? formData.attachment.name : 'None'}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Error */}
                    {error && (
                        <div className="px-8 pb-2">
                            <div className="flex items-center gap-2 text-sm bg-red-50 text-red-600 px-4 py-2.5 rounded-xl border border-red-100">
                                <AlertCircle className="w-4 h-4 shrink-0" />
                                {error}
                            </div>
                        </div>
                    )}

                    {/* Navigation Buttons */}
                    <div className="flex items-center justify-between p-6 sm:p-8 pt-4 border-t border-gray-100 mt-2">
                        <button
                            type="button"
                            onClick={prevStep}
                            disabled={step === 0}
                            className="flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        >
                            <ChevronLeft className="w-4 h-4" />
                            Back
                        </button>

                        {step < 2 ? (
                            <button
                                type="button"
                                onClick={nextStep}
                                disabled={!canNext()}
                                className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-semibold shadow-lg shadow-blue-500/30 hover:shadow-blue-500/50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                            >
                                Next
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={handleSubmit}
                                disabled={loading}
                                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-green-600 to-emerald-600 text-white text-sm font-semibold shadow-lg shadow-green-500/30 hover:shadow-green-500/50 disabled:opacity-60 disabled:cursor-not-allowed transition-all"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        Submitting…
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle2 className="w-4 h-4" />
                                        Submit Grievance
                                    </>
                                )}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
