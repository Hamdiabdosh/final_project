"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { useRouter } from "@/src/lib/next-navigation"
import { getAuthToken, getUser } from "@/lib/auth"

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const checkAccess = async () => {
      const token = getAuthToken()
      if (!token) {
        router.push("/auth/login")
        return
      }

      const user = getUser()
      const currentPath = window.location.pathname

      if (user) {
        const role = String((user as any).role || "").toLowerCase()
        const isAdmin = role === "admin"
        const isOnDashboard = currentPath.startsWith("/dashboard")
        const isOnEmployeeDashboard = currentPath.startsWith("/employee")
        let permissionKeys: string[] = []
        try {
          const response = await fetch("http://localhost:5000/api/permissions/me", {
            headers: { Authorization: `Bearer ${token}` },
          })
          if (response.ok) {
            const result = await response.json()
            permissionKeys = result?.data?.permissionKeys || []
          }
        } catch (error) {
          console.error("Permission fetch failed:", error)
        }

        const hasDashboardPageAccess = permissionKeys.some((key) => key.startsWith("page_"))

        if (isAdmin && isOnEmployeeDashboard) {
          router.push("/dashboard")
          return
        }

        if (!isAdmin && isOnDashboard && !hasDashboardPageAccess) {
          router.push("/employee/dashboard")
          return
        }

        if (isAdmin && isOnDashboard) {
          setIsLoading(false)
          return
        }
      }

      setIsLoading(false)
    }

    checkAccess()
  }, [router])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    )
  }

  return <>{children}</>
}
