"use client"

import { useState, useEffect, useRef } from "react"
import { motion } from "framer-motion"
import { UserCircleIcon, CpuChipIcon, PaperAirplaneIcon, DocumentIcon, ClipboardDocumentIcon } from "@heroicons/react/24/outline"

interface Message {
  id: string
  type: "user" | "ai"
  content: string
  timestamp: Date
  hasProjectReport?: boolean
  selectedProject?: string
  context?: string
  // Updated fields for text-based reports
  projectIdeas?: any[]
  reportGenerated?: boolean
  reportContent?: string
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [sessionId, setSessionId] = useState<string>("")
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState("")
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messagesContainerRef = useRef<HTMLDivElement>(null)

  // API Base URL - adjust according to your setup
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL

  // Initialize with welcome message
  useEffect(() => {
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
    setMessages([welcomeMessage])
  }, [])

  // Scroll to bottom when new messages are added
  useEffect(() => {
    messagesContainerRef.current?.scrollTo({
      top: messagesContainerRef.current.scrollHeight,
      behavior: 'smooth'
    })
  }, [messages])

  const copyToClipboard = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content)
      const successMessage: Message = {
        id: `clipboard-${Date.now()}`,
        type: "ai",
        content: "Report content copied to clipboard successfully!",
        timestamp: new Date()
      }
      setMessages(prev => [...prev, successMessage])
    } catch (error) {
      console.error('Error copying to clipboard:', error)
      const errorMessage: Message = {
        id: `error-${Date.now()}`,
        type: "ai",
        content: "Sorry, I couldn't copy the content to clipboard. Please select and copy manually.",
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMessage])
    }
  }

  const addMessage = (
    content: string,
    type: "user" | "ai",
    hasProjectReport: boolean = false
  ) => {
    const newMessage: Message = {
      id: `${Date.now()}-${Math.random()}`,
      type,
      content,
      timestamp: new Date(),
      hasProjectReport
    }
    setMessages(prev => [...prev, newMessage])
    return newMessage
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim() || isLoading) return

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
        },
        body: JSON.stringify({
          message: userMessage.content,
          session_id: sessionId
        }),
      })

      if (!response.ok) {
        throw new Error(`Chat request failed! status: ${response.status}`)
      }

      const data = await response.json()

      // Create AI message with enhanced report information
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: "ai",
        content: data.response,
        timestamp: new Date(),
        // Updated fields for text-based reports
        projectIdeas: data.project_ideas || [],
        hasProjectReport: data.has_project_report || false,
        selectedProject: data.selected_project || undefined,
        context: data.context || undefined,
        reportGenerated: data.report_generated || false,
        reportContent: data.report_content || undefined
      }

      setMessages(prev => [...prev, aiMessage])

      // Update session ID if provided
      if (data.session_id && !sessionId) {
        setSessionId(data.session_id)
      }

      // Show success notification if report was generated
      if (data.report_generated) {
        console.log('Comprehensive text report generated successfully')
      }

    } catch (error) {
      console.error('Error sending message:', error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: "ai",
        content: "Sorry, I encountered an error. Please try again.",
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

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
          body: formData,
        })

        if (!response.ok) {
          throw new Error(`Upload failed! status: ${response.status}`)
        }

        const data = await response.json()
        
        if (data.session_id) {
          setSessionId(data.session_id)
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

      } else {
        addMessage(`🔍 Uploaded file: ${file.name}`, "ai")
      }

    } catch (error) {
      console.error('Error uploading file:', error)
      addMessage(`⚠️ Failed to upload ${file.name}. Please try again.`, "ai")
    } finally {
      setUploading(false)
      setSelectedFile(null)
      e.target.value = ""
    }
  }

  const triggerFileUpload = () => {
    if (uploading || isLoading) return
    document.getElementById("file-input")?.click()
  }

  const formatMessageContent = (content: string) => {
    const lines = content.split('\n')
    
    return lines.map((line, index) => {
      if (line.startsWith('# ')) {
        return (
          <h3 key={index} className="text-xl font-bold text-white mb-3 mt-4 first:mt-0">
            {line.substring(2)}
          </h3>
        )
      }
      
      if (line.startsWith('## ')) {
        return (
          <h4 key={index} className="text-lg font-bold text-blue-200 mb-2 mt-3">
            {line.substring(3)}
          </h4>
        )
      }

      if (line.startsWith('### ')) {
        return (
          <h5 key={index} className="text-md font-bold text-purple-300 mb-2 mt-2">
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
          <p key={index} className="text-white mt-2 leading-relaxed text-base">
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
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.3 }}
        className={`flex ${isUser ? "justify-end" : "justify-start"} px-2 sm:px-0 mb-6`}
      >
        <div
          className={`flex items-start space-x-3 max-w-[85%] sm:max-w-4xl ${isUser ? "flex-row-reverse space-x-reverse" : ""}`}
        >
          <div
            className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
              isUser 
                ? "bg-gradient-to-r from-cyan-500 to-blue-600" 
                : "bg-gradient-to-r from-indigo-500 to-purple-600"
            }`}
          >
            {isUser ? (
              <UserCircleIcon className="w-5 h-5 text-white" />
            ) : (
              <CpuChipIcon className="w-5 h-5 text-white" />
            )}
          </div>

          <div className="flex flex-col space-y-2 max-w-full">
            <div
              className={`px-4 py-3 rounded-2xl ${
                isUser
                  ? "bg-gradient-to-r from-cyan-500/20 to-blue-600/20 glass border border-cyan-500/30"
                  : "bg-gradient-to-r from-indigo-500/20 to-purple-600/20 glass border border-indigo-500/30"
              }`}
            >
              <div className="leading-relaxed break-words">
                {formatMessageContent(message.content)}
              </div>
              
              <div className="mt-2 text-xs text-gray-400">
                {message.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </div>
            </div>

            {/* Copy to clipboard button for comprehensive reports */}
            {!isUser && message.reportGenerated && message.reportContent && (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => copyToClipboard(message.reportContent!)}
                  className="flex items-center space-x-2 px-3 py-2 text-sm rounded-lg transition-all duration-200 bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-400 hover:to-indigo-400 transform hover:scale-105 text-white font-medium"
                >
                  <ClipboardDocumentIcon className="w-4 h-4" />
                  <span>Copy Report</span>
                </button>
              </div>
            )}

            {/* Copy to clipboard for any comprehensive report content */}
            {!isUser && (message.content.includes('Comprehensive Project Report') || 
                        message.content.includes('Executive Summary') || 
                        message.content.includes('Implementation Plan')) && (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => copyToClipboard(message.content)}
                  className="flex items-center space-x-2 px-3 py-2 text-sm rounded-lg transition-all duration-200 bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-400 hover:to-indigo-400 transform hover:scale-105 text-white font-medium"
                >
                  <ClipboardDocumentIcon className="w-4 h-4" />
                  <span>Copy to Clipboard</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    )
  }

  return (
    <div className="h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex flex-col overflow-hidden">
      {/* Animated background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-cyan-500 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000"></div>
        <div className="absolute top-40 left-40 w-80 h-80 bg-pink-500 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000"></div>
      </div>

      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex-shrink-0 p-6 border-b border-white/10 backdrop-blur-sm z-10"
      >
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold text-white text-center bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">
            FYP Guidance Assistant
          </h1>
          <p className="text-base text-gray-300 text-center mt-2 font-medium">
            AI-Powered Final Year Project Guidance & Comprehensive Report Generation
          </p>
          {sessionId && (
            <p className="text-xs text-gray-400 text-center mt-1">
              Session: {sessionId.slice(0, 8)}...
            </p>
          )}
        </div>
      </motion.div>

      {/* Messages Container - Scrollable */}
      <div className="flex-1 relative z-10 overflow-y-auto" ref={messagesContainerRef}>
        <div className="p-6">
          <div className="max-w-4xl mx-auto">
            {messages.map((message, index) => (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <MessageBubble message={message} />
              </motion.div>
            ))}
            
            {isLoading && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex justify-start px-2 sm:px-0"
              >
                <div className="flex items-center space-x-3 bg-gradient-to-r from-indigo-500/20 to-purple-600/20 glass border border-indigo-500/30 rounded-2xl px-4 py-3">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-white/60 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-white/60 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                    <div className="w-2 h-2 bg-white/60 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                  </div>
                  <span className="text-white text-sm font-medium">Processing your request...</span>
                </div>
              </motion.div>
            )}
            
            <div ref={messagesEndRef} />
          </div>
        </div>
      </div>

      {/* Input Area */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex-shrink-0 p-6 backdrop-blur-sm z-10"
      >
        <div className="max-w-4xl mx-auto">
          <div className="glass p-4 rounded-2xl border border-white/20">
            <input
              id="file-input"
              type="file"
              accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg"
              onChange={handleFileUpload}
              className="hidden"
              disabled={uploading || isLoading}
            />

            {selectedFile && (
              <div className="mb-3 p-3 bg-white/10 rounded-lg flex items-center justify-between">
                <span className="text-sm text-gray-300 truncate font-medium">
                  {uploading ? "📤 Uploading..." : "🔍"} {selectedFile.name}
                </span>
                <button 
                  onClick={() => setSelectedFile(null)} 
                  className="text-gray-400 hover:text-white ml-2 font-bold"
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
                      ? "Processing your request..." 
                      : "Ask me about project ideas, resume analysis, or say 'generate complete report for [project name]'..."
                  }
                  className="w-full bg-transparent text-white placeholder-gray-400 resize-none focus:outline-none min-h-[60px] max-h-32 text-base leading-relaxed font-medium"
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
                className={`flex-shrink-0 p-3 text-gray-400 hover:text-purple-400 hover:bg-white/10 rounded-lg transition-all duration-200 ${
                  (uploading || isLoading) ? 'opacity-50 cursor-not-allowed' : ''
                }`}
                title="Attach file"
                disabled={uploading || isLoading}
              >
                <DocumentIcon className={`w-5 h-5 ${uploading ? 'animate-pulse' : ''}`} />
              </button>

              <button
                type="submit"
                disabled={!message.trim() || isLoading || uploading}
                className={`flex-shrink-0 p-3 min-w-[48px] min-h-[48px] rounded-lg transition-all duration-200 ${
                  !message.trim() || isLoading || uploading
                    ? 'bg-gray-600 cursor-not-allowed opacity-50'
                    : 'bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 transform hover:scale-105'
                }`}
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <PaperAirplaneIcon className="w-5 h-5 text-white" />
                )}
              </button>
            </form>
          </div>
        </div>
      </motion.div>

      <style jsx>{`
        @keyframes blob {
          0% {
            transform: translate(0px, 0px) scale(1);
          }
          33% {
            transform: translate(30px, -50px) scale(1.1);
          }
          66% {
            transform: translate(-20px, 20px) scale(0.9);
          }
          100% {
            transform: translate(0px, 0px) scale(1);
          }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
        .glass {
          backdrop-filter: blur(16px);
          background: rgba(255, 255, 255, 0.1);
        }
      `}</style>
    </div>
  )
}