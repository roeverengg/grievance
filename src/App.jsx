import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom'
import { supabase } from './lib/supabaseClient'
import { motion } from 'framer-motion'
import {
  BookOpen,
  LayoutDashboard,
  PenLine,
  LogOut,
  Menu,
  X,
  Users,
  Shield,
  UserCog,
} from 'lucide-react'

import Auth from './pages/Auth'
import Dashboard from './pages/Dashboard'
import AdminDashboard from './pages/AdminDashboard'
import PrincipalDashboard from './pages/PrincipalDashboard'
import GrievanceForm from './components/GrievanceForm'
import ProtectedRoute from './components/ProtectedRoute'

function Navbar({ session, profile, onLogout }) {
  const [mobileOpen, setMobileOpen] = useState(false)

  if (!session) return null

  const role = profile?.role || 'student'

  // Build nav links based on role
  const navLinks = []
  if (role === 'admin') {
    navLinks.push({ to: '/admin', icon: Users, label: 'Users' })
    navLinks.push({ to: '/dashboard', icon: LayoutDashboard, label: 'Grievances' })
  } else if (role === 'principal') {
    navLinks.push({ to: '/principal', icon: Shield, label: 'Dashboard' })
  } else if (role === 'grievance_team') {
    navLinks.push({ to: '/dashboard', icon: UserCog, label: 'Manage' })
  } else {
    navLinks.push({ to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' })
    navLinks.push({ to: '/submit', icon: PenLine, label: 'Submit' })
  }

  return (
    <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-lg border-b border-gray-200/60 shadow-sm">
      <div className="max-w-5xl mx-auto px-4 flex items-center justify-between h-14">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center shadow-md shadow-blue-500/20">
            <BookOpen className="w-4 h-4 text-white" />
          </div>
          <span className="text-sm font-bold text-gray-900 hidden sm:block">
            COGS<span className="text-blue-600"> Portal</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden sm:flex items-center gap-1">
          {navLinks.map(({ to, icon: Icon, label }) => (
            <Link
              key={to}
              to={to}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-gray-600 hover:text-blue-700 hover:bg-blue-50 transition-all"
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </Link>
          ))}
          {/* Role badge */}
          <span className="ml-2 px-2 py-1 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-gray-100 text-gray-500">
            {role === 'grievance_team' ? 'Team' : role}
          </span>
          <button
            onClick={onLogout}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-gray-400 hover:text-red-600 hover:bg-red-50 transition-all ml-1"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </div>

        {/* Mobile toggle */}
        <button
          className="sm:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="sm:hidden border-t border-gray-100 bg-white px-4 py-3 space-y-1"
        >
          {navLinks.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
            >
              {label}
            </Link>
          ))}
          <button
            onClick={() => { setMobileOpen(false); onLogout() }}
            className="w-full text-left px-3 py-2 rounded-lg text-sm text-red-600 hover:bg-red-50 transition-colors"
          >
            Logout
          </button>
        </motion.div>
      )}
    </nav>
  )
}

function getDefaultRoute(role) {
  switch (role) {
    case 'admin': return '/admin'
    case 'principal': return '/principal'
    case 'grievance_team': return '/dashboard'
    default: return '/dashboard'
  }
}

export default function App() {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) fetchProfile(session.user.id)
      else setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session)
        if (session) fetchProfile(session.user.id)
        else {
          setProfile(null)
          setLoading(false)
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [])

  const fetchProfile = async (userId) => {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()
    setProfile(data)
    setLoading(false)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setSession(null)
    setProfile(null)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
        <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const defaultRoute = session ? getDefaultRoute(profile?.role) : '/auth'

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
        <Navbar session={session} profile={profile} onLogout={handleLogout} />

        <Routes>
          {/* Auth */}
          <Route
            path="/auth"
            element={session ? <Navigate to={defaultRoute} replace /> : <Auth />}
          />

          {/* Student & Grievance Team Dashboard */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute session={session}>
                <Dashboard session={session} />
              </ProtectedRoute>
            }
          />

          {/* Admin — User Management */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute session={session}>
                <AdminDashboard session={session} />
              </ProtectedRoute>
            }
          />

          {/* Principal — Overview & Reports */}
          <Route
            path="/principal"
            element={
              <ProtectedRoute session={session}>
                <PrincipalDashboard session={session} />
              </ProtectedRoute>
            }
          />

          {/* Submit Grievance (student only) */}
          <Route
            path="/submit"
            element={
              <ProtectedRoute session={session}>
                <GrievanceForm session={session} />
              </ProtectedRoute>
            }
          />

          {/* Default */}
          <Route path="*" element={<Navigate to={defaultRoute} replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}
