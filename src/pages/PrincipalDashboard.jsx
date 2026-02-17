import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabaseClient'
import { motion } from 'framer-motion'
import {
    BarChart3,
    Download,
    Clock,
    CheckCircle2,
    AlertCircle,
    Filter,
    FileText,
    Home,
    Wrench,
    Loader2,
    RefreshCw,
    Calendar,
    Users,
} from 'lucide-react'

const STATUS_CONFIG = {
    Pending: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', dot: 'bg-amber-500' },
    'In-Progress': { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', dot: 'bg-blue-500' },
    Resolved: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200', dot: 'bg-green-500' },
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

export default function PrincipalDashboard({ session }) {
    const [grievances, setGrievances] = useState([])
    const [loading, setLoading] = useState(true)
    const [filter, setFilter] = useState('All')
    const [categoryFilter, setCategoryFilter] = useState('All')
    const [searchQuery, setSearchQuery] = useState('')

    useEffect(() => {
        fetchData()
    }, [])

    const fetchData = async () => {
        setLoading(true)
        // Fetch grievances with student profile info
        const { data } = await supabase
            .from('grievances')
            .select('*, profiles:student_id(full_name, roll_number)')
            .order('created_at', { ascending: false })

        setGrievances(data || [])
        setLoading(false)
    }

    const filtered = grievances.filter((g) => {
        const matchStatus = filter === 'All' || g.status === filter
        const matchCategory = categoryFilter === 'All' || g.category === categoryFilter
        const matchSearch =
            !searchQuery ||
            g.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            g.profiles?.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            g.profiles?.roll_number?.toLowerCase().includes(searchQuery.toLowerCase())
        return matchStatus && matchCategory && matchSearch
    })

    const stats = {
        total: grievances.length,
        pending: grievances.filter((g) => g.status === 'Pending').length,
        inProgress: grievances.filter((g) => g.status === 'In-Progress').length,
        resolved: grievances.filter((g) => g.status === 'Resolved').length,
        academic: grievances.filter((g) => g.category === 'Academic').length,
        hostel: grievances.filter((g) => g.category === 'Hostel').length,
        infra: grievances.filter((g) => g.category === 'Infrastructure').length,
    }

    const downloadCSV = () => {
        const headers = ['Date', 'Title', 'Description', 'Category', 'Status', 'Student Name', 'Roll Number', 'Attachment']
        const rows = filtered.map((g) => [
            new Date(g.created_at).toLocaleDateString('en-IN'),
            `"${(g.title || '').replace(/"/g, '""')}"`,
            `"${(g.description || '').replace(/"/g, '""')}"`,
            g.category,
            g.status,
            g.profiles?.full_name || '',
            g.profiles?.roll_number || '',
            g.attachment_url || '',
        ])

        const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `grievance_report_${new Date().toISOString().split('T')[0]}.csv`
        link.click()
        URL.revokeObjectURL(url)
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
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between mb-8">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Principal's Dashboard</h1>
                        <p className="text-gray-500 text-sm mt-1">Overview of all grievances and reports</p>
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={fetchData}
                            className="p-2.5 rounded-xl bg-white border border-gray-200 text-gray-500 hover:text-blue-600 hover:border-blue-300 shadow-sm transition-all"
                            title="Refresh"
                        >
                            <RefreshCw className="w-4 h-4" />
                        </button>
                        <button
                            onClick={downloadCSV}
                            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-green-600 to-emerald-600 text-white text-sm font-semibold shadow-lg shadow-green-500/30 hover:shadow-green-500/50 transition-all"
                        >
                            <Download className="w-4 h-4" />
                            Export CSV
                        </button>
                    </div>
                </motion.div>

                {/* Stats Row 1 — By Status */}
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
                    {[
                        { label: 'Total', value: stats.total, icon: BarChart3, color: 'gray' },
                        { label: 'Pending', value: stats.pending, icon: Clock, color: 'amber' },
                        { label: 'In Progress', value: stats.inProgress, icon: AlertCircle, color: 'blue' },
                        { label: 'Resolved', value: stats.resolved, icon: CheckCircle2, color: 'green' },
                    ].map(({ label, value, icon: Icon, color }) => (
                        <div key={label} className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">{label}</span>
                                <Icon className={`w-4 h-4 text-${color}-500`} />
                            </div>
                            <p className="text-2xl font-bold text-gray-900">{value}</p>
                        </div>
                    ))}
                </motion.div>

                {/* Stats Row 2 — By Category */}
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="grid grid-cols-3 gap-4 mb-8">
                    {[
                        { label: 'Academic', value: stats.academic, icon: FileText, color: 'blue' },
                        { label: 'Hostel', value: stats.hostel, icon: Home, color: 'purple' },
                        { label: 'Infrastructure', value: stats.infra, icon: Wrench, color: 'amber' },
                    ].map(({ label, value, icon: Icon, color }) => (
                        <div key={label} className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">{label}</span>
                                <Icon className={`w-4 h-4 text-${color}-500`} />
                            </div>
                            <p className="text-2xl font-bold text-gray-900">{value}</p>
                        </div>
                    ))}
                </motion.div>

                {/* Filters */}
                <div className="flex flex-col sm:flex-row gap-3 mb-6">
                    <div className="relative flex-1">
                        <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search by title, student name, or roll number…"
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-all"
                        />
                    </div>
                    <div className="flex gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5">
                            <Filter className="w-3.5 h-3.5 text-gray-400" />
                            {['All', 'Pending', 'In-Progress', 'Resolved'].map((f) => (
                                <button
                                    key={f}
                                    onClick={() => setFilter(f)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${filter === f
                                            ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30'
                                            : 'bg-white text-gray-500 border border-gray-200 hover:border-blue-300'
                                        }`}
                                >
                                    {f}
                                </button>
                            ))}
                        </div>
                        <div className="flex items-center gap-1.5">
                            {['All', 'Academic', 'Hostel', 'Infrastructure'].map((c) => (
                                <button
                                    key={c}
                                    onClick={() => setCategoryFilter(c)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${categoryFilter === c
                                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/30'
                                            : 'bg-white text-gray-500 border border-gray-200 hover:border-indigo-300'
                                        }`}
                                >
                                    {c}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Grievances Table */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-gray-100 bg-gray-50/50">
                                    <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Date</th>
                                    <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Grievance</th>
                                    <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Student</th>
                                    <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Category</th>
                                    <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                                    <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Attachment</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="text-center py-12 text-gray-400">
                                            No grievances match your filters
                                        </td>
                                    </tr>
                                ) : (
                                    filtered.map((g, i) => {
                                        const CatIcon = CATEGORY_ICONS[g.category] || FileText
                                        return (
                                            <motion.tr
                                                key={g.id}
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                transition={{ delay: i * 0.03 }}
                                                className="border-b border-gray-50 hover:bg-blue-50/30 transition-colors"
                                            >
                                                <td className="px-5 py-3.5 text-gray-500 whitespace-nowrap">
                                                    <div className="flex items-center gap-1.5">
                                                        <Calendar className="w-3.5 h-3.5 text-gray-400" />
                                                        {new Date(g.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                    </div>
                                                </td>
                                                <td className="px-5 py-3.5">
                                                    <p className="font-semibold text-gray-900 truncate max-w-[250px]">{g.title}</p>
                                                    <p className="text-[11px] text-gray-400 truncate max-w-[250px] mt-0.5">{g.description}</p>
                                                </td>
                                                <td className="px-5 py-3.5">
                                                    <p className="font-medium text-gray-800">{g.profiles?.full_name || '—'}</p>
                                                    <p className="text-[11px] text-gray-400">{g.profiles?.roll_number || ''}</p>
                                                </td>
                                                <td className="px-5 py-3.5">
                                                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600">
                                                        <CatIcon className="w-3.5 h-3.5" />
                                                        {g.category}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3.5">
                                                    <StatusBadge status={g.status} />
                                                </td>
                                                <td className="px-5 py-3.5">
                                                    {g.attachment_url ? (
                                                        <a href={g.attachment_url} target="_blank" rel="noreferrer" className="text-xs text-blue-600 hover:underline">
                                                            View
                                                        </a>
                                                    ) : (
                                                        <span className="text-xs text-gray-300">—</span>
                                                    )}
                                                </td>
                                            </motion.tr>
                                        )
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                    {/* Footer with count */}
                    <div className="px-5 py-3 border-t border-gray-100 bg-gray-50/50 flex items-center justify-between">
                        <span className="text-xs text-gray-400">
                            Showing {filtered.length} of {grievances.length} grievances
                        </span>
                        <button
                            onClick={downloadCSV}
                            className="text-xs text-blue-600 hover:underline flex items-center gap-1"
                        >
                            <Download className="w-3 h-3" />
                            Download filtered results
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}
