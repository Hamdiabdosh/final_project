import type React from "react"

import { Outlet } from "react-router-dom"
import { ProtectedRoute } from "@/components/protected-route"
import EmployeeNav from "@/components/employee-nav"

export default function EmployeeLayout() {
  return (
    <ProtectedRoute>
      <div className="flex h-screen bg-background">
        <EmployeeNav />
        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </ProtectedRoute>
  )
}