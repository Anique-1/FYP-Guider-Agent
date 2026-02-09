import type { ReactNode, ButtonHTMLAttributes } from "react"
import { cn } from "@/lib/utils"

interface AnimatedButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  variant?: "primary" | "secondary" | "ghost"
  size?: "small" | "medium" | "large"
}

export default function AnimatedButton({
  children,
  className,
  variant = "primary",
  size = "medium",
  ...props
}: AnimatedButtonProps) {
  const baseClasses =
    "inline-flex items-center justify-center font-medium rounded-xl transition-all duration-300 transform hover:scale-105 active:scale-95"

  const variants = {
    primary:
      "bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white shadow-lg hover:shadow-xl pulse-glow",
    secondary: "glass text-white hover:bg-white/20 border border-white/20",
    ghost: "text-gray-300 hover:text-white hover:bg-white/10",
  }

  const sizes = {
    small: "px-4 py-2 text-sm",
    medium: "px-6 py-3 text-base",
    large: "px-8 py-4 text-lg",
  }

  return (
    <button className={cn(baseClasses, variants[variant], sizes[size], className)} {...props}>
      {children}
    </button>
  )
}
