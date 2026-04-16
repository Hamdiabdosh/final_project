"use client"

import type React from "react"

import { useState } from "react"
import { motion } from "framer-motion"
import Link from "@/src/lib/next-link"
import { useRouter } from "@/src/lib/next-navigation"
import { Mail, Lock, ArrowRight, Loader, ArrowLeft } from "lucide-react"

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })

      if (!response.ok) {
        throw new Error("Invalid credentials")
      }

      const data = await response.json()
      localStorage.setItem("token", data.token)
      localStorage.setItem("user", JSON.stringify(data.user))

      // Redirect based on role
      const role = String(data?.user?.role || "").toLowerCase()
      if (role === "admin") {
        router.push("/dashboard")
      } else {
        try {
          const permissionResponse = await fetch("/api/permissions/me", {
            headers: {
              Authorization: `Bearer ${data.token}`,
            },
          })
          if (permissionResponse.ok) {
            const permissionResult = await permissionResponse.json()
            const permissionKeys: string[] = permissionResult?.data?.permissionKeys || []
            const hasDashboardPageAccess = permissionKeys.some((key) => key.startsWith("page_"))
            if (hasDashboardPageAccess) {
              router.push("/dashboard")
              return
            }
          }
        } catch (permissionError) {
          console.error("Permission fetch failed at login:", permissionError)
        }
        router.push("/employee/dashboard")
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6 relative">
      <motion.button
        onClick={() => router.back()}
        whileHover={{ scale: 1.1, x: -4 }}
        whileTap={{ scale: 0.95 }}
        className="absolute -top-16 left-0 p-2 rounded-full hover:bg-white/10 backdrop-blur-md border border-white/10 transition-all duration-300 group"
      >
        <ArrowLeft className="text-foreground group-hover:text-primary transition-colors" size={24} />
      </motion.button>

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
        <div className="flex items-center justify-center gap-2 mb-4">
          <div className="w-12 h-12 bg-gradient-to-br from-primary via-secondary to-accent rounded-xl flex items-center justify-center shadow-lg shadow-primary/30">
            <span className="text-white font-bold text-xl">B</span>
          </div>
          <span className="font-bold text-3xl gradient-text">BizHub</span>
        </div>
        <h1 className="text-4xl font-bold mb-2">Welcome Back</h1>
        <p className="text-muted-foreground text-lg">Sign in to your business account</p>
      </motion.div>

      {/* Form Card */}
      <motion.form
        onSubmit={handleSubmit}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8 shadow-2xl shadow-primary/10 space-y-4"
      >
        {/* Error Message */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm"
          >
            {error}
          </motion.div>
        )}

        {/* Email Field */}
        <div className="space-y-2">
          <label className="text-sm font-semibold text-foreground">Email Address</label>
          <div className="relative group">
            <Mail
              className="absolute left-4 top-4 text-muted-foreground group-focus-within:text-primary transition-colors"
              size={20}
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full pl-12 pr-4 py-3 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all backdrop-blur-sm"
              required
            />
          </div>
        </div>

        {/* Password Field */}
        <div className="space-y-2">
          <label className="text-sm font-semibold text-foreground">Password</label>
          <div className="relative group">
            <Lock
              className="absolute left-4 top-4 text-muted-foreground group-focus-within:text-primary transition-colors"
              size={20}
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full pl-12 pr-4 py-3 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all backdrop-blur-sm"
              required
            />
          </div>
        </div>

        {/* Remember Me & Forgot Password */}
        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 cursor-pointer hover:text-primary transition-colors">
            <input type="checkbox" className="rounded" />
            <span>Remember me</span>
          </label>
          <Link href="#" className="text-primary hover:text-secondary transition-colors font-medium">
            Forgot password?
          </Link>
        </div>

        {/* Submit Button */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-gradient-to-r from-primary via-secondary to-accent text-primary-foreground rounded-lg font-semibold hover:shadow-lg hover:shadow-primary/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader size={20} className="animate-spin" />
              Signing in...
            </>
          ) : (
            <>
              Sign In
              <ArrowRight size={20} />
            </>
          )}
        </motion.button>
      </motion.form>

      {/* Sign Up Link */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="text-center text-muted-foreground"
      >
        Don't have an account?{" "}
        <Link href="/auth/register" className="text-primary font-semibold hover:text-secondary transition-colors">
          Sign up
        </Link>
      </motion.p>
    </div>
  )
}
