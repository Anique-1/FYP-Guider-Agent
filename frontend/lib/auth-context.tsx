"use client"

import React, { createContext, useContext, useState, useEffect } from "react"
import { useRouter } from "next/navigation"

export interface UserProfile {
  name?: string
  field?: string
  education_level?: string
  major?: string
  skills: string[]
  experience_level?: string
  interests: string[]
  programming_languages: string[]
  projects: string[]
  certifications: string[]
}

export interface User {
  id: string
  email: string
  name: string
  user_profile: UserProfile
}

interface AuthContextType {
  user: User | null
  token: string | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (email: string, name: string, password: string) => Promise<void>
  logout: () => void
  updateProfile: (profile: Partial<UserProfile> & { name?: string }) => Promise<void>
  fetchUser: (tokenString?: string) => Promise<User | null>
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

  // Fetch current user details from API
  const fetchUser = async (tokenString?: string): Promise<User | null> => {
    const activeToken = tokenString || token || localStorage.getItem("token")
    if (!activeToken) {
      setUser(null)
      return null
    }

    try {
      const response = await fetch(`${API_BASE_URL}/users/me`, {
        headers: {
          Authorization: `Bearer ${activeToken}`,
        },
      })

      if (response.ok) {
        const userData: User = await response.json()
        setUser(userData)
        return userData
      } else {
        // Token might have expired
        logout()
        return null
      }
    } catch (error) {
      console.error("Error fetching user profile:", error)
      return null
    }
  }

  // Load token on startup
  useEffect(() => {
    const storedToken = localStorage.getItem("token")
    if (storedToken) {
      setToken(storedToken)
      fetchUser(storedToken).finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  // Login action
  const login = async (email: string, password: string) => {
    setLoading(true)
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || "Invalid credentials. Please try again.")
      }

      localStorage.setItem("token", data.access_token)
      setToken(data.access_token)
      
      const loggedUser = await fetchUser(data.access_token)
      if (loggedUser) {
        router.push("/dashboard")
      }
    } catch (error) {
      throw error
    } finally {
      setLoading(false)
    }
  }

  // Register action
  const register = async (email: string, name: string, password: string) => {
    setLoading(true)
    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, name, password }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || "Registration failed. Please try again.")
      }

      localStorage.setItem("token", data.access_token)
      setToken(data.access_token)
      
      const loggedUser = await fetchUser(data.access_token)
      if (loggedUser) {
        router.push("/dashboard")
      }
    } catch (error) {
      throw error
    } finally {
      setLoading(false)
    }
  }

  // Logout action
  const logout = () => {
    localStorage.removeItem("token")
    setToken(null)
    setUser(null)
    router.push("/login")
  }

  // Update profile
  const updateProfile = async (profileData: Partial<UserProfile> & { name?: string }) => {
    const activeToken = token || localStorage.getItem("token")
    if (!activeToken) throw new Error("No authentication token found")

    try {
      const response = await fetch(`${API_BASE_URL}/users/me`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${activeToken}`,
        },
        body: JSON.stringify(profileData),
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.detail || "Failed to update profile info")
      }

      setUser(data)
    } catch (error) {
      console.error("Profile update error:", error)
      throw error
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        updateProfile,
        fetchUser,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
