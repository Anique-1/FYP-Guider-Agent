"use client"

import React, { useState, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { motion } from "framer-motion"
import {
  User as UserIcon,
  ArrowLeft,
  Loader2,
  Save,
  CheckCircle,
  Briefcase,
  BookOpen,
  Settings,
  Code
} from "lucide-react"
import ParticleBackground from "@/components/common/ParticleBackground"

export default function ProfilePage() {
  const { user, updateProfile, loading: authLoading } = useAuth()
  const router = useRouter()

  const [name, setName] = useState("")
  const [field, setField] = useState("")
  const [educationLevel, setEducationLevel] = useState("Bachelors")
  const [major, setMajor] = useState("")
  const [experienceLevel, setExperienceLevel] = useState("Intermediate")
  
  // Comma-separated strings for lists
  const [skills, setSkills] = useState("")
  const [interests, setInterests] = useState("")
  const [languages, setLanguages] = useState("")
  const [projects, setProjects] = useState("")
  const [certifications, setCertifications] = useState("")

  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Populate state on load
  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login")
    } else if (user) {
      setName(user.name || "")
      
      const profile = user.user_profile || {}
      setField(profile.field || "computer science")
      setEducationLevel(profile.education_level || "Bachelors")
      setMajor(profile.major || "")
      setExperienceLevel(profile.experience_level || "Intermediate")
      
      setSkills(profile.skills?.join(", ") || "")
      setInterests(profile.interests?.join(", ") || "")
      setLanguages(profile.programming_languages?.join(", ") || "")
      setProjects(profile.projects?.join(", ") || "")
      setCertifications(profile.certifications?.join(", ") || "")
    }
  }, [user, authLoading])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSuccess(false)

    // Helper to parse strings to lists
    const parseList = (str: string) => 
      str.split(",")
         .map(item => item.trim())
         .filter(item => item.length > 0)

    try {
      await updateProfile({
        name,
        field,
        education_level: educationLevel,
        major,
        experience_level: experienceLevel,
        skills: parseList(skills),
        interests: parseList(interests),
        programming_languages: parseList(languages),
        projects: parseList(projects),
        certifications: parseList(certifications)
      })
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err: any) {
      setError(err.message || "Failed to update profile. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 animate-spin text-cyan-400 mx-auto mb-4" />
          <p className="text-gray-400 font-medium">Loading Profile...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-purple-950/10 to-slate-950 text-white">
      <ParticleBackground />

      {/* Header */}
      <header className="relative z-10 border-b border-white/10 backdrop-blur-md bg-slate-950/30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <Link
            href="/dashboard"
            className="flex items-center space-x-2 text-sm text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </Link>
          <h1 className="text-xl font-bold font-mono tracking-wider bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent">
            Update Skill Profile
          </h1>
          <div className="w-20"></div> {/* Spacer for symmetry */}
        </div>
      </header>

      {/* Main Container */}
      <main className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-10">
        
        {success && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center space-x-3 text-emerald-300 text-sm font-semibold"
          >
            <CheckCircle className="w-5 h-5 flex-shrink-0" />
            <span>Profile saved successfully!</span>
          </motion.div>
        )}

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center space-x-3 text-red-200 text-sm font-semibold"
          >
            <CheckCircle className="w-5 h-5 flex-shrink-0" />
            <span>{error}</span>
          </motion.div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Left panel: Quick view */}
          <div className="md:col-span-1 space-y-6">
            <div className="bg-slate-900/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6 text-center">
              <div className="w-20 h-20 bg-gradient-to-r from-cyan-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4 border border-white/10 shadow-lg shadow-cyan-500/10">
                <UserIcon className="w-10 h-10 text-white" />
              </div>
              <h3 className="text-xl font-bold text-white leading-snug">{name || "User Profile"}</h3>
              <p className="text-xs text-cyan-400 font-semibold uppercase tracking-wider mt-1">{educationLevel} of {major || "Science"}</p>
              <p className="text-xs text-gray-500 mt-0.5">{user.email}</p>
              
              <div className="border-t border-white/10 my-6"></div>
              
              <div className="text-left space-y-4">
                <div className="flex items-center space-x-3">
                  <BookOpen className="w-4 h-4 text-purple-400 flex-shrink-0" />
                  <div>
                    <p className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">Primary Field</p>
                    <p className="text-sm text-gray-300 capitalize font-medium">{field}</p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <Briefcase className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                  <div>
                    <p className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">Experience Level</p>
                    <p className="text-sm text-gray-300 font-medium">{experienceLevel}</p>
                  </div>
                </div>
              </div>
            </div>
            
            <button
              type="submit"
              disabled={saving}
              className="w-full bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-white font-semibold py-3 px-4 rounded-xl transition-all duration-200 flex items-center justify-center space-x-2 transform hover:scale-[1.01] shadow-lg shadow-cyan-500/15 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Saving Profile...</span>
                </>
              ) : (
                <>
                  <Save className="w-5 h-5" />
                  <span>Save Profile</span>
                </>
              )}
            </button>
          </div>

          {/* Right panel: Form inputs */}
          <div className="md:col-span-2 space-y-6">
            
            {/* Account Settings */}
            <div className="bg-slate-900/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
              <h3 className="text-lg font-bold mb-4 font-mono text-cyan-400 flex items-center space-x-2 border-b border-white/5 pb-3">
                <Settings className="w-5 h-5" />
                <span>Account Info</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full bg-slate-950/80 border border-white/15 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 rounded-xl py-3 px-4 text-white outline-none transition-all text-sm font-medium"
                    disabled={saving}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                    Email Address (Read-only)
                  </label>
                  <input
                    type="email"
                    value={user.email}
                    readOnly
                    className="w-full bg-slate-950/40 border border-white/5 rounded-xl py-3 px-4 text-gray-500 outline-none text-sm font-medium cursor-not-allowed"
                  />
                </div>
              </div>
            </div>

            {/* Profile specifications */}
            <div className="bg-slate-900/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
              <h3 className="text-lg font-bold mb-4 font-mono text-purple-300 flex items-center space-x-2 border-b border-white/5 pb-3">
                <BookOpen className="w-5 h-5" />
                <span>Education & Field details</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                    Education Level
                  </label>
                  <select
                    value={educationLevel}
                    onChange={(e) => setEducationLevel(e.target.value)}
                    className="w-full bg-slate-950 border border-white/15 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 rounded-xl py-3 px-4 text-white outline-none transition-all text-sm font-medium"
                    disabled={saving}
                  >
                    <option value="Bachelors">Bachelors</option>
                    <option value="Masters">Masters</option>
                    <option value="PhD">PhD</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                    Major / Specialization
                  </label>
                  <input
                    type="text"
                    value={major}
                    onChange={(e) => setMajor(e.target.value)}
                    placeholder="Computer Science"
                    className="w-full bg-slate-950/80 border border-white/15 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 rounded-xl py-3 px-4 text-white outline-none transition-all text-sm font-medium"
                    disabled={saving}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                    Experience Level
                  </label>
                  <select
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value)}
                    className="w-full bg-slate-950 border border-white/15 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 rounded-xl py-3 px-4 text-white outline-none transition-all text-sm font-medium"
                    disabled={saving}
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                    Primary Field of Interest
                  </label>
                  <input
                    type="text"
                    value={field}
                    onChange={(e) => setField(e.target.value)}
                    placeholder="Web Development, Machine Learning, Cybersecurity"
                    className="w-full bg-slate-950/80 border border-white/15 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 rounded-xl py-3 px-4 text-white outline-none transition-all text-sm font-medium"
                    disabled={saving}
                  />
                </div>
              </div>
            </div>

            {/* Technical Skills & Lists */}
            <div className="bg-slate-900/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
              <h3 className="text-lg font-bold mb-4 font-mono text-emerald-400 flex items-center space-x-2 border-b border-white/5 pb-3">
                <Code className="w-5 h-5" />
                <span>Skills & Background (comma separated lists)</span>
              </h3>
              
              <div className="space-y-6">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                    Key Technical Skills
                  </label>
                  <textarea
                    rows={2}
                    value={skills}
                    onChange={(e) => setSkills(e.target.value)}
                    placeholder="React, FastAPI, Docker, SQL, Git"
                    className="w-full bg-slate-950 border border-white/15 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 rounded-xl py-3 px-4 text-white outline-none transition-all text-sm font-medium resize-none"
                    disabled={saving}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                    Programming Languages
                  </label>
                  <input
                    type="text"
                    value={languages}
                    onChange={(e) => setLanguages(e.target.value)}
                    placeholder="Python, JavaScript, TypeScript, C++"
                    className="w-full bg-slate-950/80 border border-white/15 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 rounded-xl py-3 px-4 text-white outline-none transition-all text-sm font-medium"
                    disabled={saving}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                    Interests / Domains
                  </label>
                  <textarea
                    rows={2}
                    value={interests}
                    onChange={(e) => setInterests(e.target.value)}
                    placeholder="Natural Language Processing, Cloud Computing, Edge IoT"
                    className="w-full bg-slate-950 border border-white/15 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 rounded-xl py-3 px-4 text-white outline-none transition-all text-sm font-medium resize-none"
                    disabled={saving}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                    Past Projects
                  </label>
                  <textarea
                    rows={2}
                    value={projects}
                    onChange={(e) => setProjects(e.target.value)}
                    placeholder="E-Commerce Website, Weather API, Task Manager Mobile App"
                    className="w-full bg-slate-950 border border-white/15 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 rounded-xl py-3 px-4 text-white outline-none transition-all text-sm font-medium resize-none"
                    disabled={saving}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                    Certifications
                  </label>
                  <input
                    type="text"
                    value={certifications}
                    onChange={(e) => setCertifications(e.target.value)}
                    placeholder="AWS Certified Solutions Architect, Google IT Automation Certificate"
                    className="w-full bg-slate-950/80 border border-white/15 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 rounded-xl py-3 px-4 text-white outline-none transition-all text-sm font-medium"
                    disabled={saving}
                  />
                </div>
              </div>
            </div>
          </div>
        </form>
      </main>
    </div>
  )
}
