"use client"

import type React from "react"

import { useState } from "react"
import { PaperAirplaneIcon, DocumentIcon } from "@heroicons/react/24/outline"
import AnimatedButton from "@/components/common/AnimatedButton"
import GlassCard from "@/components/common/GlassCard"

interface InputAreaProps {
  onSendMessage: (message: string) => void
  onFileUpload?: (file: File) => void
  sessionId?: string
  setSessionId?: (sessionId: string) => void
  isLoading?: boolean
}

export default function InputArea({ 
  onSendMessage, 
  onFileUpload, 
  sessionId, 
  setSessionId,
  isLoading = false 
}: InputAreaProps) {
  const [message, setMessage] = useState("")
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)

  // API Base URL - adjust according to your setup
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim() || isLoading) return

    const userMessage = message.trim()
    
    try {
      // Send user message first (optimistic update)
      onSendMessage(userMessage)
      setMessage("")

      // Send message to FastAPI backend
      const response = await fetch(`${API_BASE_URL}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: userMessage,
          session_id: sessionId
        }),
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      
      // Update session ID if new session was created
      if (data.session_id && setSessionId) {
        setSessionId(data.session_id)
      }

      // Send AI response with additional metadata for enhanced features
      const aiResponse = {
        content: data.response || "I'm here to help with your FYP guidance!",
        projectIdeas: data.project_ideas || [],
        hasProjectReport: data.has_project_report || false,
        selectedProject: data.selected_project,
        context: data.context,
        reportGenerated: data.report_generated || false,
        reportContent: data.report_content
      }

      // Add AI response after a short delay for better UX
      setTimeout(() => {
        onSendMessage(aiResponse.content)
      }, 500)

    } catch (error) {
      console.error('Error sending message:', error)
      setTimeout(() => {
        onSendMessage("Sorry, I'm having trouble connecting to the server. Please try again.")
      }, 500)
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setSelectedFile(file)
    setUploading(true)

    // Add upload message immediately
    onSendMessage(`📄 Uploading resume: ${file.name}`)

    try {
      // Handle resume upload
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
        
        // Update session ID
        if (data.session_id && setSessionId) {
          setSessionId(data.session_id)
        }

        // Create detailed profile summary response
        setTimeout(() => {
          const profileInfo = data.user_profile
          const profileSummary = `Resume processed successfully! 

**Profile Summary:**
• **Name:** ${profileInfo.name || 'Not specified'}
• **Field:** ${profileInfo.field || 'Not specified'}
• **Education Level:** ${profileInfo.education_level || 'Not specified'}
• **Major:** ${profileInfo.major || 'Not specified'}
• **Experience Level:** ${profileInfo.experience_level || 'Not specified'}
• **Skills:** ${profileInfo.skills?.join(', ') || 'Not specified'}
• **Programming Languages:** ${profileInfo.programming_languages?.join(', ') || 'Not specified'}

${data.message}

**What would you like to do next?** I can:
1. 🎯 **Generate project suggestions** based on your profile
2. 📊 **Create a comprehensive project report** with detailed documentation
3. 💬 **Answer any questions** about FYP development`

          onSendMessage(profileSummary)
        }, 1000)

      } else {
        // Handle other file types
        if (onFileUpload) {
          onFileUpload(file)
        }
        setTimeout(() => {
          onSendMessage(`📎 Uploaded file: ${file.name}`)
        }, 500)
      }

    } catch (error) {
      console.error('Error uploading file:', error)
      setTimeout(() => {
        onSendMessage(`⚠️ Failed to upload ${file.name}. Please try again.`)
      }, 500)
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

  return (
    <GlassCard className="p-3 sm:p-4 mx-2 sm:mx-0">
      <input
        id="file-input"
        type="file"
        accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg"
        onChange={handleFileUpload}
        className="hidden"
        disabled={uploading || isLoading}
      />

      {selectedFile && (
        <div className="mb-2 p-2 bg-white/10 rounded-lg flex items-center justify-between">
          <span className="text-sm text-gray-300 truncate font-medium">
            {uploading ? "📤 Uploading..." : "📎"} {selectedFile.name}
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

      <form onSubmit={handleSubmit} className="flex items-end space-x-2 sm:space-x-4">
        <div className="flex-1 min-w-0">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={
              isLoading 
                ? "Processing your request..." 
                : "Ask me about project ideas, resume analysis, or say 'generate complete report for [project name]'..."
            }
            className="w-full bg-transparent text-white placeholder-gray-400 resize-none focus:outline-none min-h-[44px] sm:min-h-[60px] max-h-32 text-sm sm:text-base leading-relaxed font-medium"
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
          className={`flex-shrink-0 p-2 sm:p-3 text-gray-400 hover:text-purple-400 hover:bg-white/10 rounded-lg transition-all duration-200 touch-manipulation ${
            (uploading || isLoading) ? 'opacity-50 cursor-not-allowed' : ''
          }`}
          title="Attach file"
          disabled={uploading || isLoading}
        >
          <DocumentIcon className={`w-4 h-4 sm:w-5 sm:h-5 ${uploading ? 'animate-pulse' : ''}`} />
        </button>

        <AnimatedButton
          type="submit"
          variant="primary"
          size="medium"
          disabled={!message.trim() || isLoading || uploading}
          className="flex-shrink-0 p-2 sm:p-3 min-w-[44px] min-h-[44px] sm:min-w-[48px] sm:min-h-[48px] touch-manipulation"
        >
          {isLoading ? (
            <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <PaperAirplaneIcon className="w-4 h-4 sm:w-5 sm:h-5" />
          )}
        </AnimatedButton>
      </form>
    </GlassCard>
  )
}