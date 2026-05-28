"use client"

import React, { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { motion, AnimatePresence } from "framer-motion"
import {
  MessageSquare,
  Plus,
  ArrowLeft,
  LogOut,
  LayoutDashboard,
  User as UserIcon,
  Menu,
  X,
  Loader2,
  Calendar,
  Cpu,
  Send,
  FileText,
  Copy
} from "lucide-react"

interface Message {
  id: string
  type: "user" | "ai"
  content: string
  timestamp: Date
  projectIdeas?: any[]
  hasProjectReport?: boolean
  selectedProject?: string
  context?: string
  reportGenerated?: boolean
  reportContent?: string
}

interface SidebarSession {
  session_id: string
  messages_count: number
  selected_project: string | null
  has_project_report: boolean
  updated_at: string
}

export default function ChatPage() {
  const { user, token, loading: authLoading, logout } = useAuth()
  const router = useRouter()

  const [messages, setMessages] = useState<Message[]>([])
  const [sessionId, setSessionId] = useState<string>("")
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState("")
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [sessionsList, setSessionsList] = useState<SidebarSession[]>([])
  const [sidebarOpen, setSidebarOpen] = useState(true)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messagesContainerRef = useRef<HTMLDivElement>(null)

  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

  // Welcome message template
  const welcomeMessage: Message = {
    id: "welcome",
    type: "ai",
    content: `# Welcome to the FYP Guidance System!

I'm your AI assistant for Final Year Project guidance. Here's what I can help you with:

**Project Development:**
- Generate innovative project ideas based on your profile
- Create comprehensive text-based project reports with detailed documentation
- Provide technical guidance and implementation strategies

**Getting Started:**
1. **Upload your resume** (PDF/DOCX) for personalized project suggestions
2. **Ask for project ideas** tailored to your skills and interests  
3. **Generate detailed reports** with implementation plans, timelines, and technical specifications

**Key Features:**
- Industry trend analysis for relevant project ideas
- Complete project documentation including risk assessment
- Technical architecture and implementation guidance
- Resource requirements and timeline planning

Ready to start your FYP journey? Upload your resume or ask me anything!`,
    timestamp: new Date()
  }

  // Load URL query session id safely in client
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search)
      const session = params.get("session_id")
      if (session) {
        setSessionId(session)
      }
    }
  }, [])

  // Guard routing
  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login")
    } else if (user) {
      fetchSessionsList()
    }
  }, [user, authLoading, token])

  // Reload history when sessionId changes
  useEffect(() => {
    if (sessionId && token) {
      loadSessionHistory(sessionId)
    } else {
      // Reset to welcome message if no session selected
      setMessages([welcomeMessage])
    }
  }, [sessionId, token])

  // Scroll to bottom when messages list changes
  useEffect(() => {
    messagesContainerRef.current?.scrollTo({
      top: messagesContainerRef.current.scrollHeight,
      behavior: 'smooth'
    })
  }, [messages])

  const fetchSessionsList = async () => {
    if (!token) return
    try {
      const response = await fetch(`${API_BASE_URL}/sessions`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })
      if (response.ok) {
        const data = await response.json()
        setSessionsList(data)
      }
    } catch (err) {
      console.error("Error loading chat history sessions list:", err)
    }
  }

  const loadSessionHistory = async (id: string) => {
    if (!token) return
    setIsLoading(true)
    try {
      const response = await fetch(`${API_BASE_URL}/sessions/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })
      if (response.ok) {
        const data = await response.json()
        
        if (data.messages && data.messages.length > 0) {
          const loadedMessages: Message[] = data.messages.map((m: any, index: number) => ({
            id: m.id || `${id}-${index}-${Date.now()}`,
            type: m.role === "user" ? "user" : "ai",
            content: m.content,
            timestamp: new Date(m.timestamp || Date.now()),
            projectIdeas: index === data.messages.length - 1 ? (data.project_ideas || []) : [],
            hasProjectReport: data.has_project_report || false,
            selectedProject: data.selected_project || undefined,
            reportGenerated: data.report_content ? true : false,
            reportContent: data.report_content || undefined
          }))
          setMessages(loadedMessages)
        } else {
          setMessages([welcomeMessage])
        }
      } else {
        setMessages([welcomeMessage])
      }
    } catch (err) {
      console.error("Error loading session:", err)
      setMessages([welcomeMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleSessionSelect = (id: string) => {
    setSessionId(id)
    // Update URL query string without reloading page
    window.history.pushState(null, "", `/chat?session_id=${id}`)
  }

  const handleStartNewSession = () => {
    const newId = crypto.randomUUID()
    setSessionId(newId)
    setMessages([welcomeMessage])
    window.history.pushState(null, "", `/chat?session_id=${newId}`)
    fetchSessionsList()
  }

  const copyToClipboard = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content)
      const successMsg: Message = {
        id: `clipboard-${Date.now()}`,
        type: "ai",
        content: "Report content copied to clipboard successfully!",
        timestamp: new Date()
      }
      setMessages(prev => [...prev, successMsg])
    } catch (error) {
      console.error('Error copying to clipboard:', error)
      const errorMsg: Message = {
        id: `error-${Date.now()}`,
        type: "ai",
        content: "Sorry, I couldn't copy the content to clipboard. Please select and copy manually.",
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMsg])
    }
  }

  const addMessage = (
    content: string,
    type: "user" | "ai"
  ) => {
    const newMessage: Message = {
      id: `${Date.now()}-${Math.random()}`,
      type,
      content,
      timestamp: new Date()
    }
    setMessages(prev => [...prev, newMessage])
    return newMessage
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim() || isLoading || !token) return

    const userMessage: Message = {
      id: Date.now().toString(),
      type: "user",
      content: message.trim(),
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setIsLoading(true)
    setMessage("")

    try {
      const response = await fetch(`${API_BASE_URL}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          message: userMessage.content,
          session_id: sessionId || null
        }),
      })

      if (!response.ok) {
        throw new Error(`Chat request failed! status: ${response.status}`)
      }

      const data = await response.json()

      // Create AI message with details
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: "ai",
        content: data.response,
        timestamp: new Date(),
        projectIdeas: data.project_ideas || [],
        hasProjectReport: data.has_project_report || false,
        selectedProject: data.selected_project || undefined,
        context: data.context || undefined,
        reportGenerated: data.report_generated || false,
        reportContent: data.report_content || undefined
      }

      setMessages(prev => [...prev, aiMessage])

      // If backend returned a new session id, set it
      if (data.session_id && sessionId !== data.session_id) {
        setSessionId(data.session_id)
        window.history.pushState(null, "", `/chat?session_id=${data.session_id}`)
      }

      fetchSessionsList()
    } catch (err) {
      console.error('Error sending chat message:', err)
      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        type: "ai",
        content: "Sorry, I encountered an error communicating with the agent. Please try again.",
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMsg])
    } finally {
      setIsLoading(false)
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !token) return

    setSelectedFile(file)
    setUploading(true)

    // Add upload message immediately
    addMessage(`📄 Uploading resume: ${file.name}`, "user")

    try {
      if (file.name.endsWith('.pdf') || file.name.endsWith('.docx') || file.name.endsWith('.doc')) {
        const formData = new FormData()
        formData.append('file', file)

        const response = await fetch(`${API_BASE_URL}/upload-resume`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          },
          body: formData,
        })

        if (!response.ok) {
          throw new Error(`Upload failed! status: ${response.status}`)
        }

        const data = await response.json()
        
        if (data.session_id) {
          setSessionId(data.session_id)
          window.history.pushState(null, "", `/chat?session_id=${data.session_id}`)
        }

        const profileInfo = data.user_profile
        const profileSummary = `Resume processed successfully! 

**Profile Summary:**
• **Name:** ${profileInfo.name || 'Not specified'}
• **Field:** ${profileInfo.field || 'Not specified'}
• **Experience Level:** ${profileInfo.experience_level || 'Not specified'}
• **Skills:** ${profileInfo.skills?.join(', ') || 'Not specified'}

${data.message}

**What would you like to do next?** I can:
1. 🎯 **Generate project suggestions** based on your profile
2. 📊 **Create a comprehensive project report**
3. 💬 **Answer any questions** about FYP development`

        addMessage(profileSummary, "ai")
        fetchSessionsList()
      } else {
        addMessage(`🔍 Only PDF and DOCX files are supported!`, "ai")
      }
    } catch (error) {
      console.error('Error uploading file:', error)
      addMessage(`⚠️ Failed to upload and parse resume. Please try again.`, "ai")
    } finally {
      setUploading(false)
      setSelectedFile(null)
      e.target.value = ""
    }
  }

  const triggerFileUpload = () => {
    if (uploading || isLoading) return
    document.getElementById("chat-file-input")?.click()
  }

  const formatMessageContent = (content: string) => {
    const lines = content.split('\n')
    
    return lines.map((line, index) => {
      if (line.startsWith('# ')) {
        return (
          <h3 key={index} className="text-xl font-bold text-white mb-3 mt-4 first:mt-0 font-mono">
            {line.substring(2)}
          </h3>
        )
      }
      
      if (line.startsWith('## ')) {
        return (
          <h4 key={index} className="text-lg font-bold text-blue-200 mb-2 mt-3 font-mono">
            {line.substring(3)}
          </h4>
        )
      }

      if (line.startsWith('### ')) {
        return (
          <h5 key={index} className="text-md font-bold text-purple-300 mb-2 mt-2 font-mono">
            {line.substring(4)}
          </h5>
        )
      }
      
      if (line.startsWith('**') && line.endsWith('**')) {
        return (
          <p key={index} className="font-bold text-blue-300 mt-2 mb-1 text-base">
            {line.slice(2, -2)}
          </p>
        )
      }

      const processInlineBold = (text: string) => {
        const parts = text.split(/(\*\*.*?\*\*)/g)
        return parts.map((part, i) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={i} className="font-bold text-blue-200">{part.slice(2, -2)}</strong>
          }
          return part
        })
      }

      if (line.includes('✅')) {
        return (
          <p key={index} className="text-green-300 text-base mt-1 font-medium">
            {processInlineBold(line)}
          </p>
        )
      }

      if (line.match(/^\d+\.\s/)) {
        return (
          <p key={index} className="text-gray-200 mt-2 ml-4 text-base font-medium">
            {processInlineBold(line)}
          </p>
        )
      }

      if (line.startsWith('• ') || line.startsWith('- ')) {
        return (
          <p key={index} className="text-gray-200 text-base mt-1 ml-4 font-medium">
            {processInlineBold(line)}
          </p>
        )
      }

      if (line.trim()) {
        return (
          <p key={index} className="text-white mt-2 leading-relaxed text-base font-medium">
            {processInlineBold(line)}
          </p>
        )
      }

      return <br key={index} />
    })
  }

  const MessageBubble = ({ message }: { message: Message }) => {
    const isUser = message.type === "user"

    return (
      <div className={`flex ${isUser ? "justify-end" : "justify-start"} px-2 sm:px-0 mb-6`}>
        <div className={`flex items-start space-x-3 max-w-[85%] sm:max-w-4xl ${isUser ? "flex-row-reverse space-x-reverse" : ""}`}>
          <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${isUser ? "bg-gradient-to-r from-cyan-500 to-blue-600" : "bg-gradient-to-r from-indigo-500 to-purple-600"}`}>
            {isUser ? (
              <UserIcon className="w-4 h-4 text-white" />
            ) : (
              <Cpu className="w-4 h-4 text-white" />
            )}
          </div>

          <div className="flex flex-col space-y-2 max-w-full">
            <div className={`px-5 py-4 rounded-2xl ${isUser ? "bg-slate-900/60 backdrop-blur border border-cyan-500/20 shadow-cyan-500/5 shadow-md" : "bg-slate-900/60 backdrop-blur border border-purple-500/20 shadow-purple-500/5 shadow-md"}`}>
              <div className="leading-relaxed break-words text-white">
                {formatMessageContent(message.content)}
              </div>
              
              <div className="mt-2.5 text-[10px] text-gray-500 font-semibold font-mono">
                {message.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </div>
            </div>

            {/* Copy to clipboard buttons */}
            {!isUser && message.reportGenerated && message.reportContent && (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => copyToClipboard(message.reportContent!)}
                  className="flex items-center space-x-1.5 px-3 py-1.5 text-xs rounded-lg transition-all duration-200 bg-purple-500/10 border border-purple-500/20 hover:bg-purple-500/20 text-purple-300 font-semibold cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Report</span>
                </button>
              </div>
            )}

            {!isUser && (message.content.includes('Comprehensive Project Report') || 
                        message.content.includes('Executive Summary') || 
                        message.content.includes('Implementation Plan')) && !message.reportContent && (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => copyToClipboard(message.content)}
                  className="flex items-center space-x-1.5 px-3 py-1.5 text-xs rounded-lg transition-all duration-200 bg-purple-500/10 border border-purple-500/20 hover:bg-purple-500/20 text-purple-300 font-semibold cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy to Clipboard</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-cyan-400" />
      </div>
    )
  }

  return (
    <div className="h-screen bg-gradient-to-br from-slate-950 via-purple-950/10 to-slate-955 flex overflow-hidden text-white font-sans relative">
      
      {/* Background blobs */}
      <div className="absolute top-1/4 left-1/3 w-[500px] h-[500px] bg-purple-950/5 rounded-full filter blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-cyan-950/5 rounded-full filter blur-3xl pointer-events-none"></div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-20 md:hidden"
          onClick={() => setSidebarOpen(false)}
        ></div>
      )}

      {/* Left Sidebar (Session list) */}
      <aside className={`fixed md:relative top-0 bottom-0 left-0 w-80 bg-slate-950/80 backdrop-blur-xl border-r border-white/10 z-30 flex flex-col transition-transform duration-300 md:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        
        {/* Sidebar Header */}
        <div className="p-6 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Cpu className="w-5 h-5 text-cyan-400" />
            <span className="text-xl font-bold font-mono tracking-wider bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent">
              FYP Guider
            </span>
          </div>
          <button 
            onClick={() => setSidebarOpen(false)}
            className="md:hidden p-1.5 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Start New Chat Button */}
        <div className="p-4">
          <button
            onClick={handleStartNewSession}
            className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold py-3 px-4 rounded-xl transition-all duration-200 flex items-center justify-center space-x-2 shadow-lg shadow-cyan-500/10 cursor-pointer text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>New Chat Session</span>
          </button>
        </div>

        {/* Sessions List */}
        <div className="flex-1 overflow-y-auto px-4 py-2 space-y-2 select-none">
          <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider px-2 mb-2">Previous Chats</p>
          {sessionsList.length === 0 ? (
            <p className="text-xs text-gray-500 italic text-center py-6">No previous chats. Start one!</p>
          ) : (
            sessionsList.map(s => (
              <button
                key={s.session_id}
                onClick={() => {
                  handleSessionSelect(s.session_id)
                  setSidebarOpen(false) // Close mobile drawer
                }}
                className={`w-full text-left p-3.5 rounded-xl border transition-all text-xs flex flex-col space-y-1.5 cursor-pointer ${
                  sessionId === s.session_id
                    ? "bg-cyan-500/10 border-cyan-500/30 shadow-md text-cyan-200"
                    : "border-white/5 bg-white/5 hover:border-white/15 hover:bg-white/10 text-gray-400"
                }`}
              >
                <div className="flex justify-between items-center w-full">
                  <span className="font-mono font-bold">ID: {s.session_id.slice(0, 8)}...</span>
                  <span className="text-[10px] text-gray-500 font-semibold">
                    {s.messages_count} msgs
                  </span>
                </div>
                {s.selected_project && (
                  <p className="text-white font-medium truncate max-w-[200px]">🎯 {s.selected_project}</p>
                )}
                <div className="flex items-center space-x-1 text-[9px] text-gray-600 font-semibold">
                  <Calendar className="w-3 h-3" />
                  <span>{new Date(s.updated_at).toLocaleDateString()}</span>
                </div>
              </button>
            ))
          )}
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-white/10 bg-slate-950/40 space-y-3">
          <div className="flex items-center space-x-2.5 px-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-r from-cyan-500 to-purple-600 flex items-center justify-center">
              <UserIcon className="w-4 h-4 text-white" />
            </div>
            <div className="truncate flex-1">
              <p className="text-xs font-bold leading-tight truncate">{user?.name}</p>
              <p className="text-[10px] text-gray-500 leading-tight truncate">{user?.email}</p>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/dashboard"
              className="flex items-center justify-center space-x-1 py-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-[10px] font-bold text-gray-300 transition-colors"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </Link>
            <button
              onClick={logout}
              className="flex items-center justify-center space-x-1 py-2 rounded-lg bg-white/5 border border-white/10 hover:bg-red-500/10 hover:border-red-500/20 text-[10px] font-bold text-red-300 transition-all cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Right Chat Panel */}
      <div className="flex-1 flex flex-col overflow-hidden relative z-10">
        
        {/* Chat Header */}
        <header className="flex-shrink-0 p-4 border-b border-white/10 backdrop-blur-md bg-slate-950/20 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white"
              title="Toggle sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-lg font-bold text-white font-mono leading-tight">AI Guidance Assistant</h2>
              {sessionId && (
                <p className="text-[10px] text-gray-500 font-mono mt-0.5 font-bold">
                  Active Session: {sessionId}
                </p>
              )}
            </div>
          </div>
          <Link
            href="/dashboard"
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-white/10 hover:bg-white/5 text-xs font-semibold text-gray-400 hover:text-white transition-all duration-200"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </Link>
        </header>

        {/* Messages list (Scrollable) */}
        <div className="flex-1 overflow-y-auto p-6" ref={messagesContainerRef}>
          <div className="max-w-4xl mx-auto">
            {messages.map((msg, index) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
              >
                <MessageBubble message={msg} />
              </motion.div>
            ))}
            
            {isLoading && (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex justify-start px-2 sm:px-0"
              >
                <div className="flex items-center space-x-3 bg-slate-900/60 border border-white/10 rounded-2xl px-4 py-3">
                  <div className="flex space-x-1">
                    <div className="w-1.5 h-1.5 bg-white/60 rounded-full animate-bounce"></div>
                    <div className="w-1.5 h-1.5 bg-white/60 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                    <div className="w-1.5 h-1.5 bg-white/60 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                  </div>
                  <span className="text-gray-400 text-xs font-semibold">Agent is writing...</span>
                </div>
              </motion.div>
            )}
            
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input panel */}
        <div className="flex-shrink-0 p-6 backdrop-blur-md bg-slate-950/10">
          <div className="max-w-4xl mx-auto">
            <div className="bg-slate-900/60 backdrop-blur border border-white/10 p-4 rounded-2xl shadow-xl relative overflow-hidden">
              <input
                id="chat-file-input"
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleFileUpload}
                className="hidden"
                disabled={uploading || isLoading}
              />

              {selectedFile && (
                <div className="mb-3 p-3 bg-white/5 rounded-xl border border-white/10 flex items-center justify-between">
                  <span className="text-xs text-gray-400 truncate font-semibold">
                    {uploading ? "📤 Uploading resume..." : "📄"} {selectedFile.name}
                  </span>
                  <button 
                    onClick={() => setSelectedFile(null)} 
                    className="text-gray-400 hover:text-white ml-2 text-xs"
                    disabled={uploading}
                  >
                    ✕
                  </button>
                </div>
              )}

              <form onSubmit={handleSubmit} className="flex items-end space-x-4">
                <div className="flex-1 min-w-0">
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      isLoading 
                        ? "Processing request..." 
                        : "Ask about suggestions, upload your resume, or say 'generate report for [project]'"
                    }
                    className="w-full bg-transparent text-white placeholder-gray-500 resize-none focus:outline-none min-h-[50px] max-h-32 text-sm leading-relaxed outline-none"
                    rows={2}
                    disabled={isLoading || uploading}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault()
                        handleSubmit(e)
                      }
                    }}
                  />
                </div>

                <button
                  type="button"
                  onClick={triggerFileUpload}
                  className={`flex-shrink-0 p-3 text-gray-400 hover:text-cyan-400 hover:bg-white/5 rounded-xl transition-all duration-200 cursor-pointer ${
                    (uploading || isLoading) ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                  title="Attach Resume"
                  disabled={uploading || isLoading}
                >
                  <FileText className={`w-5 h-5 ${uploading ? 'animate-pulse' : ''}`} />
                </button>

                <button
                  type="submit"
                  disabled={!message.trim() || isLoading || uploading}
                  className={`flex-shrink-0 p-3 rounded-xl transition-all duration-200 flex items-center justify-center cursor-pointer ${
                    !message.trim() || isLoading || uploading
                      ? 'bg-white/5 border border-white/5 text-gray-600 cursor-not-allowed'
                      : 'bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-white shadow-lg shadow-cyan-500/10'
                  }`}
                >
                  {isLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin text-white" />
                  ) : (
                    <Send className="w-5 h-5" />
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}