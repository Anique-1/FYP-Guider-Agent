"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { useAuth } from "@/lib/auth-context"
import GlassCard from "@/components/common/GlassCard"
import AnimatedButton from "@/components/common/AnimatedButton"
import ParticleBackground from "@/components/common/ParticleBackground"
import GradientText from "@/components/common/GradientText"
import FeatureCard from "@/components/animations/FeatureCard"
import {
  DocumentTextIcon,
  LightBulbIcon,
  DocumentChartBarIcon,
  ArrowTrendingUpIcon,
  CubeTransparentIcon,
  ShieldCheckIcon,
  CalendarDaysIcon,
  WrenchScrewdriverIcon,
  ArrowRightIcon,
} from "@heroicons/react/24/outline"

export default function HomePage() {
  const { user } = useAuth()
  const destination = user ? "/dashboard" : "/login"
  const [typewriterText, setTypewriterText] = useState("")
  const fullText = "AI-Powered Final Year Project Guidance System"

  useEffect(() => {
    let i = 0
    const timer = setInterval(() => {
      if (i < fullText.length) {
        setTypewriterText(fullText.slice(0, i + 1))
        i++
      } else {
        clearInterval(timer)
      }
    }, 100)

    return () => clearInterval(timer)
  }, [])

  const features = [
    {
      icon: DocumentTextIcon,
      title: "Resume Analysis & Profile Extraction",
      description: "Intelligent profile analysis and skill extraction",
      color: "from-indigo-500 to-purple-600",
    },
    {
      icon: LightBulbIcon,
      title: "AI-Powered Project Suggestions",
      description: "Get personalized project ideas based on your skills and industry trends",
      color: "from-cyan-500 to-blue-600",
    },
    {
      icon: DocumentChartBarIcon,
      title: "Comprehensive Report Generation",
      description: "Generate detailed project reports with implementation plans, technical specs, and timelines",
      color: "from-emerald-500 to-green-600",
    },
    {
      icon: ArrowTrendingUpIcon,
      title: "Industry Trend Analysis",
      description: "Real-time analysis of current technology trends and market demands",
      color: "from-pink-500 to-rose-600",
    },
    {
      icon: CubeTransparentIcon,
      title: "Technical Architecture Planning",
      description: "Complete system architecture and technical specifications",
      color: "from-orange-500 to-amber-600",
    },
    {
      icon: ShieldCheckIcon,
      title: "Risk Assessment & Mitigation",
      description: "Identify potential risks and receive mitigation strategies",
      color: "from-violet-500 to-purple-600",
    },
    {
      icon: CalendarDaysIcon,
      title: "Implementation Timeline",
      description: "Structured phases with deliverables and milestones",
      color: "from-teal-500 to-cyan-600",
    },
    {
      icon: WrenchScrewdriverIcon,
      title: "Resource Planning",
      description: "Complete resource requirements and cost estimation",
      color: "from-blue-500 to-indigo-600",
    },
  ]

  const techSpecs = [
    { label: "Supported Formats", value: "PDF, DOCX resume parsing" },
    { label: "AI Technologies", value: "OpenAI GPT-4, LangGraph workflow engine" },
    { label: "Data Sources", value: "Real-time web search, industry trend APIs" },
    { label: "Output Formats", value: "PDF reports, interactive chat guidance" },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900/20 to-slate-900">
      <ParticleBackground />

      {/* Header */}
      <header className="relative z-10 p-4 sm:p-6">
        <nav className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="text-xl sm:text-2xl font-bold font-mono gradient-text">FYP Guider</div>
          <Link href={destination}>
            <AnimatedButton variant="secondary" size="small" className="text-sm sm:text-base">
              <span className="hidden sm:inline">Get Started</span>
              <span className="sm:hidden">Start</span>
              <ArrowRightIcon className="w-3 h-3 sm:w-4 sm:h-4 ml-1 sm:ml-2" />
            </AnimatedButton>
          </Link>
        </nav>
      </header>

      {/* Hero Section */}
      <section className="relative z-10 px-4 sm:px-6 py-12 sm:py-20">
        <div className="max-w-6xl mx-auto text-center">
          <h1 className="text-4xl sm:text-6xl md:text-8xl font-bold font-mono mb-6 sm:mb-8 gradient-text float-animation leading-tight">
            FYP Guider Agent
          </h1>
          <div className="text-lg sm:text-xl md:text-2xl text-gray-300 mb-8 sm:mb-12 h-6 sm:h-8 px-4">
            <span className="typewriter">{typewriterText}</span>
          </div>

          <div className="flex justify-center mb-12 sm:mb-20">
            <Link href={destination}>
              <AnimatedButton variant="primary" size="large" className="text-sm sm:text-base px-6 sm:px-8 py-3 sm:py-4">
                <span className="hidden sm:inline">Start Your FYP Journey</span>
                <span className="sm:hidden">Start Journey</span>
                <ArrowRightIcon className="w-4 h-4 sm:w-5 sm:h-5 ml-2" />
              </AnimatedButton>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="relative z-10 px-4 sm:px-6 py-12 sm:py-20">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12 sm:mb-16">
            <GradientText className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 sm:mb-6 px-4">
              Powerful Features
            </GradientText>
            <p className="text-lg sm:text-xl text-gray-300 max-w-3xl mx-auto px-4">
              Comprehensive AI-powered tools to guide you through every aspect of your final year project
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
            {features.map((feature, index) => (
              <FeatureCard
                key={index}
                icon={feature.icon}
                title={feature.title}
                description={feature.description}
                color={feature.color}
                delay={index * 0.1}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Technical Specifications */}
      <section className="relative z-10 px-4 sm:px-6 py-12 sm:py-20">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12 sm:mb-16">
            <GradientText className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 sm:mb-6 px-4">
              Technical Specifications
            </GradientText>
            <p className="text-lg sm:text-xl text-gray-300 px-4">
              Built with cutting-edge AI technologies and modern web standards
            </p>
          </div>

          <GlassCard className="p-6 sm:p-8 mx-4 sm:mx-0">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8">
              {techSpecs.map((spec, index) => (
                <div key={index} className="flex flex-col space-y-2">
                  <dt className="text-xs sm:text-sm font-medium text-gray-400 uppercase tracking-wide">{spec.label}</dt>
                  <dd className="text-base sm:text-lg text-white font-medium leading-relaxed">{spec.value}</dd>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 px-4 sm:px-6 py-8 sm:py-12 border-t border-white/10">
        <div className="max-w-7xl mx-auto text-center">
          <div className="text-xl sm:text-2xl font-bold font-mono gradient-text mb-2 sm:mb-4">FYP Guider Agent</div>
          <p className="text-sm sm:text-base text-gray-400">Empowering students with AI-driven project guidance</p>
        </div>
      </footer>
    </div>
  )
}
