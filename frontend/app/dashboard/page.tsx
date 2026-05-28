"use client"

import React, { useState, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { motion } from "framer-motion"
import {
  MessageSquare,
  FileText,
  UploadCloud,
  User as UserIcon,
  LogOut,
  Plus,
  ArrowRight,
  Loader2,
  Calendar,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Cpu
} from "lucide-react"
import ParticleBackground from "@/components/common/ParticleBackground"

interface RecentSession {
  session_id: string
  messages_count: number
  selected_project: string | null
  has_report: boolean
  updated_at: string
}

interface DashboardStats {
  user_name: string
  email: string
  chat_sessions_count: number
  reports_count: number
  resume_uploaded: boolean
  recent_sessions: RecentSession[]
  skills_count: number
}

export default function DashboardPage() {
  const { user, token, logout, loading: authLoading } = useAuth()
  const router = useRouter()
  
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [dragActive, setDragActive] = useState(false)

  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

  const fetchDashboardData = async () => {
    if (!token) return
    try {
      const response = await fetch(`${API_BASE_URL}/users/dashboard`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      if (response.ok) {
        const data = await response.json()
        setStats(data)
      }
    } catch (error) {
      console.error("Error fetching dashboard statistics:", error)
    } finally {
      setLoading(false)
    }
  }

  // Auth redirect guard
  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login")
    } else if (user) {
      fetchDashboardData()
    }
  }, [user, authLoading, token])

  const handleFileUpload = async (file: File) => {
    if (!file || !token) return
    if (!file.name.endsWith('.pdf') && !file.name.endsWith('.docx') && !file.name.endsWith('.doc')) {
      alert("Only PDF and DOCX files are supported")
      return
    }

    setUploading(true)
    const formData = new FormData()
    formData.append("file", file)

    try {
      const response = await fetch(`${API_BASE_URL}/upload-resume`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      })

      if (response.ok) {
        const data = await response.json()
        // Automatically redirect to the newly created chat session
        router.push(`/chat?session_id=${data.session_id}`)
      } else {
        const errData = await response.json()
        alert(errData.detail || "Failed to process resume")
      }
    } catch (error) {
      console.error("Resume upload error:", error)
      alert("An error occurred during upload. Please try again.")
    } finally {
      setUploading(false)
    }
  }

  const triggerFileInput = () => {
    document.getElementById("dashboard-file-input")?.click()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFileUpload(file)
  }

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    const file = e.dataTransfer.files?.[0]
    if (file) handleFileUpload(file)
  }

  const startNewChat = async () => {
    // Generate a random UUID and navigate to chat page
    const newSessionId = crypto.randomUUID()
    router.push(`/chat?session_id=${newSessionId}`)
  }

  if (authLoading || loading || !stats) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 animate-spin text-cyan-400 mx-auto mb-4" />
          <p className="text-gray-400 font-medium">Loading Dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-purple-950/10 to-slate-950 text-white">
      <ParticleBackground />

      {/* Header */}
      <header className="relative z-10 border-b border-white/10 backdrop-blur-md bg-slate-950/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-8">
            <Link href="/dashboard" className="text-2xl font-bold font-mono tracking-wider bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent">
              FYP Guider
            </Link>
            <nav className="hidden md:flex space-x-6">
              <Link href="/dashboard" className="text-cyan-400 font-semibold text-sm">Dashboard</Link>
              <Link href="/chat" className="text-gray-300 hover:text-white transition-colors text-sm">AI Guidance</Link>
              <Link href="/profile" className="text-gray-300 hover:text-white transition-colors text-sm">Skill Profile</Link>
            </nav>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 text-sm text-gray-300 mr-2">
              <UserIcon className="w-4 h-4 text-cyan-400" />
              <span className="hidden sm:inline font-medium">{user?.name}</span>
            </div>
            <button
              onClick={logout}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-white/10 bg-white/5 hover:bg-red-500/10 hover:border-red-500/20 text-xs font-semibold transition-all duration-200 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        
        {/* Welcome Section */}
        <div className="mb-10">
          <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
            Welcome back, {stats.user_name}!
          </h1>
          <p className="text-gray-400 mt-1">Get personalized guidance and documentation for your Final Year Project.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          <motion.div
            whileHover={{ y: -4 }}
            className="bg-slate-900/40 backdrop-blur-xl border border-white/10 p-6 rounded-2xl relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 w-1 h-full bg-cyan-500"></div>
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Chat Sessions</p>
                <h3 className="text-3xl font-bold mt-2">{stats.chat_sessions_count}</h3>
              </div>
              <div className="p-3 bg-cyan-500/10 rounded-xl text-cyan-400">
                <MessageSquare className="w-6 h-6" />
              </div>
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -4 }}
            className="bg-slate-900/40 backdrop-blur-xl border border-white/10 p-6 rounded-2xl relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 w-1 h-full bg-purple-500"></div>
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Reports Ready</p>
                <h3 className="text-3xl font-bold mt-2">{stats.reports_count}</h3>
              </div>
              <div className="p-3 bg-purple-500/10 rounded-xl text-purple-400">
                <FileText className="w-6 h-6" />
              </div>
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -4 }}
            className="bg-slate-900/40 backdrop-blur-xl border border-white/10 p-6 rounded-2xl relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500"></div>
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Resume Uploaded</p>
                <div className="flex items-center space-x-2 mt-3">
                  {stats.resume_uploaded ? (
                    <>
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                      <span className="text-emerald-400 text-sm font-semibold">Active Profile</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-5 h-5 text-gray-500" />
                      <span className="text-gray-400 text-sm font-semibold">Pending</span>
                    </>
                  )}
                </div>
              </div>
              <div className={`p-3 rounded-xl ${stats.resume_uploaded ? "bg-emerald-500/10 text-emerald-400" : "bg-gray-500/10 text-gray-400"}`}>
                <UploadCloud className="w-6 h-6" />
              </div>
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -4 }}
            className="bg-slate-900/40 backdrop-blur-xl border border-white/10 p-6 rounded-2xl relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 w-1 h-full bg-pink-500"></div>
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Extracted Skills</p>
                <h3 className="text-3xl font-bold mt-2">{stats.skills_count}</h3>
              </div>
              <div className="p-3 bg-pink-500/10 rounded-xl text-pink-400">
                <TrendingUp className="w-6 h-6" />
              </div>
            </div>
          </motion.div>
        </div>

        {/* Dashboard Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column: Actions & Resume */}
          <div className="space-y-8 lg:col-span-1">
            
            {/* Quick Actions Card */}
            <div className="bg-slate-900/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
              <h2 className="text-lg font-bold mb-4 font-mono text-cyan-400 flex items-center space-x-2">
                <Cpu className="w-5 h-5" />
                <span>AI Guidance Tool</span>
              </h2>
              <div className="space-y-4">
                <button
                  onClick={startNewChat}
                  className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold py-3 px-4 rounded-xl transition-all duration-200 flex items-center justify-center space-x-2 transform hover:scale-[1.01] shadow-lg shadow-cyan-500/10"
                >
                  <Plus className="w-5 h-5" />
                  <span>Start New Session</span>
                </button>
                
                <Link
                  href="/profile"
                  className="w-full bg-white/5 hover:bg-white/10 border border-white/10 text-white font-semibold py-3 px-4 rounded-xl transition-all duration-200 flex items-center justify-center space-x-2 text-sm"
                >
                  <UserIcon className="w-4 h-4 text-cyan-400" />
                  <span>Update Skill Profile</span>
                </Link>
              </div>
            </div>

            {/* Resume Upload Box */}
            <div className="bg-slate-900/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
              <h2 className="text-lg font-bold mb-3 font-mono text-purple-400">Upload Resume</h2>
              <p className="text-xs text-gray-400 mb-4">
                Upload your CV to extract skills and automatically sync your profile for better recommendations.
              </p>
              
              <input
                id="dashboard-file-input"
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleFileChange}
                className="hidden"
                disabled={uploading}
              />

              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={triggerFileInput}
                className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-200 ${
                  dragActive
                    ? "border-cyan-400 bg-cyan-500/10"
                    : "border-white/10 hover:border-cyan-500/40 hover:bg-white/5"
                } ${uploading ? "opacity-50 pointer-events-none" : ""}`}
              >
                {uploading ? (
                  <div className="space-y-2">
                    <Loader2 className="w-8 h-8 animate-spin text-purple-400 mx-auto" />
                    <p className="text-xs text-gray-300">Extracting profile details...</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <UploadCloud className="w-8 h-8 text-gray-400 mx-auto" />
                    <p className="text-sm font-semibold">Drag & Drop Resume</p>
                    <p className="text-xs text-gray-500">Supports PDF, DOCX (Max 5MB)</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Sessions List */}
          <div className="lg:col-span-2">
            <div className="bg-slate-900/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6 min-h-[400px]">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold font-mono text-purple-300">Recent Chat Sessions</h2>
                <span className="text-xs text-gray-400 font-semibold">{stats.recent_sessions.length} sessions listed</span>
              </div>

              {stats.recent_sessions.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center border border-white/5 rounded-2xl bg-white/5">
                  <MessageSquare className="w-12 h-12 text-gray-600 mb-3" />
                  <p className="text-gray-400 font-medium">No guidance sessions yet.</p>
                  <button 
                    onClick={startNewChat}
                    className="text-cyan-400 hover:text-cyan-300 text-sm font-semibold mt-2 flex items-center space-x-1"
                  >
                    <span>Click here to start your first session</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {stats.recent_sessions.map((session) => (
                    <div
                      key={session.session_id}
                      className="border border-white/10 hover:border-white/20 rounded-xl p-5 bg-slate-950/40 hover:bg-slate-950/60 transition-all duration-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center space-x-3">
                          <span className="text-sm font-bold text-white font-mono">
                            Session ID: {session.session_id.slice(0, 8)}...
                          </span>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-gray-400 font-medium">
                            {session.messages_count} messages
                          </span>
                        </div>
                        {session.selected_project ? (
                          <p className="text-sm text-cyan-200 font-medium">
                            🎯 Project: <strong className="text-cyan-400 font-bold">{session.selected_project}</strong>
                          </p>
                        ) : (
                          <p className="text-xs text-gray-500 italic">No project finalized yet</p>
                        )}
                        <div className="flex items-center space-x-1 text-xs text-gray-500 font-medium">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>
                            Updated {new Date(session.updated_at).toLocaleDateString()} at{" "}
                            {new Date(session.updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3 w-full sm:w-auto">
                        {session.has_report && (
                          <Link
                            href={`/chat?session_id=${session.session_id}`}
                            className="flex-1 sm:flex-initial text-center px-3 py-2 rounded-lg bg-purple-500/20 border border-purple-500/30 hover:bg-purple-500/35 text-xs font-bold text-purple-300 transition-all"
                          >
                            View Report
                          </Link>
                        )}
                        <Link
                          href={`/chat?session_id=${session.session_id}`}
                          className="flex-1 sm:flex-initial text-center px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-xs font-bold text-white flex items-center justify-center space-x-1.5 transition-all shadow-sm"
                        >
                          <span>Resume</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
