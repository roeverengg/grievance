import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { motion } from 'framer-motion'
import {
    Plus,
    Clock,
    CheckCircle2,
    AlertCircle,
    Filter,
    FileText,
    Home,
    Wrench,
    Loader2,
    RefreshCw,
} from 'lucide-react'

const STATUS_CONFIG = {
    Pending: {
        bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', dot: 'bg-amber-500', icon: Clock,
    },
    'In-Progress': {
        bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', dot: 'bg-blue-500', icon: AlertCircle,
    },
    Resolved: {
        bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200', dot: 'bg-green-500', icon: CheckCircle2,
    },
}

const CATEGORY_ICONS = { Academic: FileText, Hostel: Home, Infrastructure: Wrench }

function StatusBadge({ status }) {
    const config = STATUS_CONFIG[status] || STATUS_CONFIG.Pending
    return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${config.bg} ${config.text} ${config.border} border`}>
            <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
            {status}
        </span>
    )
}

export default function Dashboard({ session }) {
    const [profile, setProfile] = useState(null)
    const [grievances, setGrievances] = useState([])
    const [loading, setLoading] = useState(true)
    const [filter, setFilter] = useState('All')
    const [updating, setUpdating] = useState(null)

    const isTeam = profile?.role === 'grievance_team'

    useEffect(() => {
        fetchData()
    }, [session])

    const fetchData = async () => {
        setLoading(true)
        const { data: profileData } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single()

        setProfile(profileData)

        // Grievance team: join with profiles to show student info
        let query
        if (profileData?.role === 'grievance_team') {
            query = supabase
                .from('grievances')
                .select('*, profiles:student_id(full_name, roll_number)')
                .order('created_at', { ascending: false })
        } else {
            // Student: own grievances only (RLS handles this)
            query = supabase
                .from('grievances')
                .select('*')
                .order('created_at', { ascending: false })
        }

        const { data: grievanceData } = await query
        setGrievances(grievanceData || [])
        setLoading(false)
    }

    const handleStatusChange = async (grievanceId, newStatus) => {
        setUpdating(grievanceId)
        const { error } = await supabase
            .from('grievances')
            .update({ status: newStatus })
            .eq('id', grievanceId)

        if (!error) {
            setGrievances((prev) =>
                prev.map((g) => (g.id === grievanceId ? { ...g, status: newStatus } : g))
            )
        }
        setUpdating(null)
    }

    const filteredGrievances =
        filter === 'All' ? grievances : grievances.filter((g) => g.status === filter)

    const stats = {
        total: grievances.length,
        pending: grievances.filter((g) => g.status === 'Pending').length,
        inProgress: grievances.filter((g) => g.status === 'In-Progress').length,
        resolved: grievances.filter((g) => g.status === 'Resolved').length,
    }

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 py-10 px-4">
            <div className="max-w-5xl mx-auto">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center justify-between mb-8"
                >
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">
                            {isTeam ? 'Grievance Management' : 'My Grievances'}
                        </h1>
                        <p className="text-gray-500 text-sm mt-1">
                            {isTeam
                                ? 'Review and resolve student grievances'
                                : `Welcome back, ${profile?.full_name || 'Student'}`}
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={fetchData}
                            className="p-2.5 rounded-xl bg-white border border-gray-200 text-gray-500 hover:text-blue-600 hover:border-blue-300 shadow-sm transition-all"
                            title="Refresh"
                        >
                            <RefreshCw className="w-4 h-4" />
                        </button>
                        {!isTeam && profile?.role === 'student' && (
                            <Link
                                to="/submit"
                                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-semibold shadow-lg shadow-blue-500/30 hover:shadow-blue-500/50 transition-all"
                            >
                                <Plus className="w-4 h-4" />
                                New Grievance
                            </Link>
                        )}
                    </div>
                </motion.div>

                {/* Stats Cards */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8"
                >
                    {[
                        { label: 'Total', value: stats.total, color: 'gray', icon: FileText },
                        { label: 'Pending', value: stats.pending, color: 'amber', icon: Clock },
                        { label: 'In Progress', value: stats.inProgress, color: 'blue', icon: AlertCircle },
                        { label: 'Resolved', value: stats.resolved, color: 'green', icon: CheckCircle2 },
                    ].map(({ label, value, color, icon: Icon }) => (
                        <div key={label} className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">{label}</span>
                                <Icon className={`w-4 h-4 text-${color}-500`} />
                            </div>
                            <p className="text-2xl font-bold text-gray-900">{value}</p>
                        </div>
                    ))}
                </motion.div>

                {/* Filter Tabs */}
                <div className="flex items-center gap-2 mb-6">
                    <Filter className="w-4 h-4 text-gray-400" />
                    {['All', 'Pending', 'In-Progress', 'Resolved'].map((f) => (
                        <button
                            key={f}
                            onClick={() => setFilter(f)}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${filter === f
                                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30'
                                : 'bg-white text-gray-500 border border-gray-200 hover:border-blue-300 hover:text-blue-600'
                                }`}
                        >
                            {f}
                        </button>
                    ))}
                </div>

                {/* Grievance List */}
                <div className="space-y-3">
                    {filteredGrievances.length === 0 ? (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center"
                        >
                            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-gray-100 mb-4">
                                <FileText className="w-6 h-6 text-gray-400" />
                            </div>
                            <h3 className="text-base font-semibold text-gray-700 mb-1">No grievances found</h3>
                            <p className="text-sm text-gray-400">
                                {isTeam ? 'No grievances match this filter.' : 'You haven\'t submitted any grievances yet.'}
                            </p>
                        </motion.div>
                    ) : (
                        filteredGrievances.map((g, index) => {
                            const CatIcon = CATEGORY_ICONS[g.category] || FileText
                            return (
                                <motion.div
                                    key={g.id}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.05 }}
                                    className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all p-5"
                                >
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="flex items-start gap-3 flex-1 min-w-0">
                                            <div className="mt-0.5 p-2 rounded-lg bg-gray-50 border border-gray-100">
                                                <CatIcon className="w-4 h-4 text-gray-400" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h3 className="text-sm font-semibold text-gray-900 truncate">{g.title}</h3>
                                                <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{g.description}</p>
                                                <div className="flex items-center gap-3 mt-2.5 flex-wrap">
                                                    <span className="text-[11px] text-gray-400">
                                                        {new Date(g.created_at).toLocaleDateString('en-IN', {
                                                            day: 'numeric', month: 'short', year: 'numeric',
                                                        })}
                                                    </span>
                                                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 font-medium">
                                                        {g.category}
                                                    </span>
                                                    {/* Show student info for grievance team */}
                                                    {isTeam && g.profiles && (
                                                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 font-medium">
                                                            {g.profiles.full_name} {g.profiles.roll_number ? `(${g.profiles.roll_number})` : ''}
                                                        </span>
                                                    )}
                                                    {g.attachment_url && (
                                                        <a
                                                            href={g.attachment_url}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="text-[11px] text-blue-500 hover:underline"
                                                        >
                                                            View Attachment
                                                        </a>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-3 shrink-0">
                                            {isTeam ? (
                                                <div className="flex items-center gap-2">
                                                    {updating === g.id && (
                                                        <Loader2 className="w-3.5 h-3.5 text-blue-500 animate-spin" />
                                                    )}
                                                    <select
                                                        value={g.status}
                                                        onChange={(e) => handleStatusChange(g.id, e.target.value)}
                                                        disabled={updating === g.id}
                                                        className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-gray-200 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-all disabled:opacity-50"
                                                    >
                                                        <option value="Pending">Pending</option>
                                                        <option value="In-Progress">In-Progress</option>
                                                        <option value="Resolved">Resolved</option>
                                                    </select>
                                                </div>
                                            ) : (
                                                <StatusBadge status={g.status} />
                                            )}
                                        </div>
                                    </div>
                                </motion.div>
                            )
                        })
                    )}
                </div>
            </div>
        </div>
    )
}
