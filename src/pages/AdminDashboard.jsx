import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabaseClient'
import { motion } from 'framer-motion'
import {
    Users,
    Search,
    Shield,
    ShieldCheck,
    GraduationCap,
    UserCog,
    Loader2,
    RefreshCw,
    AlertCircle,
} from 'lucide-react'

const ROLE_CONFIG = {
    student: { label: 'Student', icon: GraduationCap, color: 'blue', bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
    admin: { label: 'Admin', icon: ShieldCheck, color: 'red', bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
    principal: { label: 'Principal', icon: Shield, color: 'purple', bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
    grievance_team: { label: 'Grievance Team', icon: UserCog, color: 'amber', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
}

function RoleBadge({ role }) {
    const config = ROLE_CONFIG[role] || ROLE_CONFIG.student
    return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${config.bg} ${config.text} ${config.border} border`}>
            <config.icon className="w-3 h-3" />
            {config.label}
        </span>
    )
}

export default function AdminDashboard({ session }) {
    const [users, setUsers] = useState([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [roleFilter, setRoleFilter] = useState('All')
    const [updating, setUpdating] = useState(null)
    const [error, setError] = useState('')

    useEffect(() => {
        fetchUsers()
    }, [])

    const fetchUsers = async () => {
        setLoading(true)
        setError('')
        const { data, error: fetchError } = await supabase
            .from('profiles')
            .select('*')
            .order('created_at', { ascending: false })

        if (fetchError) {
            setError(fetchError.message)
        } else {
            setUsers(data || [])
        }
        setLoading(false)
    }

    const handleRoleChange = async (userId, newRole) => {
        if (userId === session.user.id) {
            setError("You can't change your own role.")
            return
        }
        setUpdating(userId)
        setError('')
        const { error: updateError } = await supabase
            .from('profiles')
            .update({ role: newRole })
            .eq('id', userId)

        if (updateError) {
            setError(updateError.message)
        } else {
            setUsers((prev) =>
                prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
            )
        }
        setUpdating(null)
    }

    const filteredUsers = users.filter((u) => {
        const matchesSearch =
            !search ||
            u.full_name?.toLowerCase().includes(search.toLowerCase()) ||
            u.roll_number?.toLowerCase().includes(search.toLowerCase())
        const matchesRole = roleFilter === 'All' || u.role === roleFilter
        return matchesSearch && matchesRole
    })

    const stats = {
        total: users.length,
        students: users.filter((u) => u.role === 'student').length,
        admins: users.filter((u) => u.role === 'admin').length,
        principals: users.filter((u) => u.role === 'principal').length,
        team: users.filter((u) => u.role === 'grievance_team').length,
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
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between mb-8">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
                        <p className="text-gray-500 text-sm mt-1">Manage roles and permissions for all users</p>
                    </div>
                    <button
                        onClick={fetchUsers}
                        className="p-2.5 rounded-xl bg-white border border-gray-200 text-gray-500 hover:text-blue-600 hover:border-blue-300 shadow-sm transition-all"
                        title="Refresh"
                    >
                        <RefreshCw className="w-4 h-4" />
                    </button>
                </motion.div>

                {/* Stats */}
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-8">
                    {[
                        { label: 'Total Users', value: stats.total, icon: Users, color: 'gray' },
                        { label: 'Students', value: stats.students, icon: GraduationCap, color: 'blue' },
                        { label: 'Admins', value: stats.admins, icon: ShieldCheck, color: 'red' },
                        { label: 'Principals', value: stats.principals, icon: Shield, color: 'purple' },
                        { label: 'Gr. Team', value: stats.team, icon: UserCog, color: 'amber' },
                    ].map(({ label, value, icon: Icon, color }) => (
                        <div key={label} className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
                            <div className="flex items-center justify-between mb-1.5">
                                <span className="text-[11px] font-medium text-gray-400 uppercase tracking-wide">{label}</span>
                                <Icon className={`w-4 h-4 text-${color}-500`} />
                            </div>
                            <p className="text-xl font-bold text-gray-900">{value}</p>
                        </div>
                    ))}
                </motion.div>

                {/* Search + Filter */}
                <div className="flex flex-col sm:flex-row gap-3 mb-6">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by name or roll number…"
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-all"
                        />
                    </div>
                    <div className="flex gap-2">
                        {['All', 'student', 'admin', 'principal', 'grievance_team'].map((r) => (
                            <button
                                key={r}
                                onClick={() => setRoleFilter(r)}
                                className={`px-3 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${roleFilter === r
                                        ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30'
                                        : 'bg-white text-gray-500 border border-gray-200 hover:border-blue-300'
                                    }`}
                            >
                                {r === 'All' ? 'All' : ROLE_CONFIG[r]?.label || r}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Error */}
                {error && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-2 text-sm bg-red-50 text-red-600 px-4 py-2.5 rounded-xl border border-red-100 mb-4">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        {error}
                    </motion.div>
                )}

                {/* Users Table */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-gray-100 bg-gray-50/50">
                                    <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">User</th>
                                    <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Roll No.</th>
                                    <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Current Role</th>
                                    <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Change Role</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredUsers.length === 0 ? (
                                    <tr>
                                        <td colSpan={4} className="text-center py-12 text-gray-400">
                                            No users found
                                        </td>
                                    </tr>
                                ) : (
                                    filteredUsers.map((user, i) => (
                                        <motion.tr
                                            key={user.id}
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            transition={{ delay: i * 0.03 }}
                                            className="border-b border-gray-50 hover:bg-blue-50/30 transition-colors"
                                        >
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold">
                                                        {(user.full_name || '?')[0].toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <p className="font-semibold text-gray-900">{user.full_name || 'Unnamed'}</p>
                                                        <p className="text-[11px] text-gray-400">{user.id === session.user.id ? '(You)' : ''}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-5 py-3.5 text-gray-600">{user.roll_number || '—'}</td>
                                            <td className="px-5 py-3.5">
                                                <RoleBadge role={user.role} />
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center gap-2">
                                                    {updating === user.id && (
                                                        <Loader2 className="w-3.5 h-3.5 text-blue-500 animate-spin" />
                                                    )}
                                                    <select
                                                        value={user.role}
                                                        onChange={(e) => handleRoleChange(user.id, e.target.value)}
                                                        disabled={updating === user.id || user.id === session.user.id}
                                                        className="text-xs font-medium px-3 py-1.5 rounded-lg border border-gray-200 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-all disabled:opacity-40"
                                                    >
                                                        <option value="student">Student</option>
                                                        <option value="admin">Admin</option>
                                                        <option value="principal">Principal</option>
                                                        <option value="grievance_team">Grievance Team</option>
                                                    </select>
                                                </div>
                                            </td>
                                        </motion.tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    )
}
