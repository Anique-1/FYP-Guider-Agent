"use client"

import { motion } from "framer-motion"
import { UserCircleIcon, CpuChipIcon, ClipboardDocumentIcon, LightBulbIcon, CheckCircleIcon } from "@heroicons/react/24/outline"
import { useState } from "react"
import AnimatedButton from "@/components/common/AnimatedButton"

interface Message {
  id: string
  type: "user" | "ai"
  content: string
  timestamp: Date
  projectIdeas?: Array<{
    title: string
    description: string
    field: string
    difficulty: string
    technologies: string[]
    timeline: string
    real_world_impact: string
  }>
  hasProjectReport?: boolean
  selectedProject?: string
  context?: string
  reportGenerated?: boolean
  reportContent?: string
}

interface MessageBubbleProps {
  message: Message
  sessionId?: string
  onSendMessage?: (message: string) => void
}

export default function MessageBubble({ message, sessionId, onSendMessage }: MessageBubbleProps) {
  const isUser = message.type === "user"
  const [copying, setCopying] = useState(false)
  const [generatingReport, setGeneratingReport] = useState<string | null>(null)

  // API Base URL
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL

  const copyToClipboard = async (content: string) => {
    setCopying(true)
    try {
      await navigator.clipboard.writeText(content)
      if (onSendMessage) {
        onSendMessage("📋 Report content copied to clipboard successfully!")
      }
    } catch (error) {
      console.error('Error copying to clipboard:', error)
      if (onSendMessage) {
        onSendMessage("❌ Sorry, I couldn't copy the content to clipboard. Please select and copy manually.")
      }
    } finally {
      setCopying(false)
    }
  }

  const handleGenerateReport = async (projectTitle: string) => {
    if (!sessionId || !onSendMessage) return

    setGeneratingReport(projectTitle)
    try {
      onSendMessage(`generate comprehensive report for ${projectTitle}`)
    } catch (error) {
      console.error('Error generating report:', error)
      onSendMessage(`Failed to generate report for ${projectTitle}. Please try again.`)
    } finally {
      setTimeout(() => setGeneratingReport(null), 2000)
    }
  }

  const handleGetProjectSuggestions = async () => {
    if (!onSendMessage) return
    onSendMessage("Please suggest some project ideas based on my profile")
  }

  const formatMessageContent = (content: string) => {
    const lines = content.split('\n')
    
    return lines.map((line, index) => {
      // Handle main headers (# )
      if (line.startsWith('# ')) {
        return (
          <h3 key={index} className="text-lg sm:text-xl font-bold text-white mb-2 sm:mb-3 mt-3 sm:mt-4 first:mt-0">
            {line.substring(2)}
          </h3>
        )
      }
      
      // Handle sub headers (## )
      if (line.startsWith('## ')) {
        return (
          <h4 key={index} className="text-base sm:text-lg font-bold text-blue-200 mb-1 sm:mb-2 mt-2 sm:mt-3">
            {line.substring(3)}
          </h4>
        )
      }

      // Handle sub-sub headers (### )
      if (line.startsWith('### ')) {
        return (
          <h5 key={index} className="text-sm sm:text-md font-bold text-purple-300 mb-1 sm:mb-2 mt-1 sm:mt-2">
            {line.substring(4)}
          </h5>
        )
      }
      
      // Handle bold lines (**text**)
      if (line.startsWith('**') && line.endsWith('**')) {
        return (
          <p key={index} className="font-bold text-blue-300 mt-1 sm:mt-2 mb-1 text-sm sm:text-base">
            {line.slice(2, -2)}
          </p>
        )
      }

      // Function to process inline bold text within paragraphs
      const processInlineBold = (text: string) => {
        const parts = text.split(/(\*\*.*?\*\*)/g)
        return parts.map((part, i) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={i} className="font-bold text-blue-200">{part.slice(2, -2)}</strong>
          }
          return part
        })
      }

      // Handle success indicators (✅)
      if (line.includes('✅')) {
        return (
          <p key={index} className="text-green-300 text-sm sm:text-base mt-1 font-medium">
            {processInlineBold(line)}
          </p>
        )
      }

      // Handle report status indicators
      if (line.includes('PDF Generated') || line.includes('COMPLETE')) {
        return (
          <div key={index} className="flex items-center space-x-2 mt-1 sm:mt-2 mb-1 sm:mb-2">
            <CheckCircleIcon className="w-4 h-4 sm:w-5 sm:h-5 text-green-400" />
            <p className="text-green-300 font-semibold text-sm sm:text-base">
              {processInlineBold(line.replace('**', '').replace('**', ''))}
            </p>
          </div>
        )
      }

      // Handle file location display
      if (line.includes('File Location') || line.includes('backend/reports/') || line.includes('Report saved:')) {
        return (
          <div key={index} className="bg-gray-800/50 rounded-lg p-2 sm:p-3 mt-1 sm:mt-2 mb-1 sm:mb-2 border border-gray-600">
            <p className="text-green-400 text-xs sm:text-sm font-mono">
              {line}
            </p>
          </div>
        )
      }

      // Handle numbered lists
      if (line.match(/^\d+\.\s/)) {
        return (
          <p key={index} className="text-gray-200 mt-1 sm:mt-2 ml-3 sm:ml-4 text-sm sm:text-base font-medium">
            {processInlineBold(line)}
          </p>
        )
      }

      // Handle bullet points (• or -)
      if (line.startsWith('• ') || line.startsWith('- ')) {
        return (
          <p key={index} className="text-gray-200 text-sm sm:text-base mt-1 ml-3 sm:ml-4 font-medium">
            {processInlineBold(line)}
          </p>
        )
      }

      // Handle horizontal rules
      if (line.trim() === '---') {
        return <hr key={index} className="border-gray-600 my-2 sm:my-4" />
      }

      // Regular paragraphs
      if (line.trim()) {
        return (
          <p key={index} className="text-white mt-1 sm:mt-2 leading-relaxed text-sm sm:text-base whitespace-pre-wrap">
            {processInlineBold(line)}
          </p>
        )
      }

      // Empty lines
      return <br key={index} />
    })
  }

  // Check if this is the welcome message (based on content from the image)
  const isWelcomeMessage = message.content.includes("Welcome to the FYP Guidance System!") ||
                          message.content.includes("I'm your AI assistant for Final Year Project guidance");

  // Check if this message contains a comprehensive report
  const hasComprehensiveReport = message.reportGenerated || 
                               message.reportContent ||
                               message.content.includes('Comprehensive Project Report') || 
                               message.content.includes('Executive Summary') || 
                               message.content.includes('Implementation Plan') ||
                               message.content.includes('Report Status') ||
                               message.content.includes('COMPLETE - Comprehensive Analysis Ready')

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.3 }}
      className={`w-full ${isWelcomeMessage ? "min-h-screen flex justify-center items-center" : "px-2 sm:px-0 mb-4 sm:mb-6"}`}
      style={isWelcomeMessage ? { background: "linear-gradient(135deg, #4b5bdc, #a62bc2)" } : {}}
    >
      {isWelcomeMessage ? (
        <div className="bg-white bg-opacity-10 backdrop-blur-md p-6 rounded-2xl text-center max-w-md">
          <div className="flex justify-center mb-4">
            <div className="w-10 h-10 bg-purple-500 rounded-full flex items-center justify-center">
              <CpuChipIcon className="w-6 h-6 text-white" />
            </div>
          </div>
          <div className="text-white">
            {formatMessageContent(message.content)}
          </div>
          <div className="mt-4">
            <button
              onClick={() => onSendMessage && onSendMessage("Ask me about project ideas, resume")}
              className="bg-white bg-opacity-20 text-white px-4 py-2 rounded-lg text-sm hover:bg-opacity-30 transition"
            >
              Ask me about project ideas, resume <span className="ml-2">▶</span>
            </button>
          </div>
        </div>
      ) : (
        <div
          className={`flex items-start space-x-2 sm:space-x-3 ${isUser ? "justify-end flex-row-reverse space-x-reverse" : "justify-start"} max-w-[90%] sm:max-w-4xl`}
        >
          <div
            className={`flex-shrink-0 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center ${
              isUser 
                ? "bg-gradient-to-r from-cyan-500 to-blue-600" 
                : "bg-gradient-to-r from-indigo-500 to-purple-600"
            }`}
          >
            {isUser ? (
              <UserCircleIcon className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            ) : (
              <CpuChipIcon className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            )}
          </div>

          <div className="flex flex-col space-y-2 max-w-full overflow-x-auto">
            <div
              className={`px-3 py-2 sm:px-4 sm:py-3 rounded-2xl ${
                isUser
                  ? "bg-gradient-to-r from-cyan-500/20 to-blue-600/20 glass border border-cyan-500/30"
                  : "bg-gradient-to-r from-indigo-500/20 to-purple-600/20 glass border border-indigo-500/30"
              } break-words whitespace-pre-wrap`}
            >
              <div className="leading-relaxed">
                {formatMessageContent(message.content)}
              </div>
              
              <div className="mt-1 sm:mt-2 text-xs sm:text-xs text-gray-400">
                {message.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </div>
            </div>

            {/* Action buttons for AI messages */}
            {!isUser && (
              <div className="flex flex-wrap gap-2">
                {/* Copy comprehensive report to clipboard */}
                {hasComprehensiveReport && (
                  <AnimatedButton
                    onClick={() => copyToClipboard(message.reportContent || message.content)}
                    variant="secondary"
                    size="small"
                    disabled={copying}
                    className="flex items-center space-x-1 sm:space-x-2 text-xs bg-gradient-to-r from-purple-600/20 to-indigo-600/20 border border-purple-500/30 hover:from-purple-500/30 hover:to-indigo-500/30"
                  >
                    <ClipboardDocumentIcon className="w-3 h-3 sm:w-4 sm:h-4" />
                    <span>{copying ? 'Copying...' : 'Copy Report'}</span>
                  </AnimatedButton>
                )}

                {/* Generate project suggestions button */}
                {(message.content.includes('What would you like to do next') || 
                  message.content.includes('How can I help')) && onSendMessage && (
                  <AnimatedButton
                    onClick={handleGetProjectSuggestions}
                    variant="secondary"
                    size="small"
                    className="flex items-center space-x-1 sm:space-x-2 text-xs"
                  >
                    <LightBulbIcon className="w-3 h-3 sm:w-4 sm:h-4" />
                    <span>Get Project Ideas</span>
                  </AnimatedButton>
                )}

                {/* Generate report buttons for project ideas */}
                {message.projectIdeas && message.projectIdeas.length > 0 && onSendMessage && (
                  <div className="w-full mt-1 sm:mt-2">
                    <p className="text-xs text-gray-400 mb-1 sm:mb-2">Quick Actions:</p>
                    <div className="flex flex-wrap gap-2">
                      {message.projectIdeas.map((project, index) => (
                        <AnimatedButton
                          key={index}
                          onClick={() => handleGenerateReport(project.title)}
                          variant="secondary"
                          size="small"
                          disabled={generatingReport === project.title}
                          className="flex items-center space-x-1 sm:space-x-2 text-xs bg-gradient-to-r from-green-600/20 to-emerald-600/20 border border-green-500/30 hover:from-green-500/30 hover:to-emerald-500/30"
                        >
                          <ClipboardDocumentIcon className="w-3 h-3 sm:w-4 sm:h-4" />
                          <span>
                            {generatingReport === project.title ? 'Generating...' : `Report: ${project.title}`}
                          </span>
                        </AnimatedButton>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </motion.div>
  )
}