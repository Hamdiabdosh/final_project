import React, { useState, useEffect } from "react"
import { Outlet } from "react-router-dom"

import { ProtectedRoute } from "@/components/protected-route"
import DashboardNav from "@/components/dashboard-nav"
import { SidebarProvider, SidebarInset, useSidebar } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Sun,
  Moon,
  Menu,
  Search,
  Bell,
  ChevronDown,
  Building2,
} from "lucide-react"
import { getAuthToken, getUser } from "@/lib/auth"
import { usePathname, useRouter } from "@/src/lib/next-navigation"
import { AnimatePresence, motion } from "framer-motion"
import GlobalSearch from "./GlobalSearch"

interface Branch {
  branch_id: number
  name: string
  status: "active" | "inactive"
}

function DashboardContent() {
  const { toggleSidebar, state } = useSidebar() as any
  const pathname = usePathname()
  const user = getUser()
  const router = useRouter()
  const [sidebarStyle, setSidebarStyle] = useState("default")
  const [theme, setTheme] = useState<"light" | "dark">("light")
  const [showNotifications, setShowNotifications] = useState(false)
  const [showBranchDropdown, setShowBranchDropdown] = useState(false)
  const [branches, setBranches] = useState<Branch[]>([])
  const [selectedBranchId, setSelectedBranchId] = useState<number | null>(null)
  const [notifications, setNotifications] = useState<Array<{ id: number; title: string; message: string; time: string; isRead: boolean }>>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [selectedBranch, setSelectedBranch] = useState("Select Branch")
  const [showSearch, setShowSearch] = useState(false)
  const isSalesFormPage = pathname?.startsWith("/dashboard/sales/new")

  useEffect(() => {
    const savedAppearance = localStorage.getItem("bizhub-appearance")
    if (savedAppearance) {
      const parsed = JSON.parse(savedAppearance)
      setSidebarStyle(parsed.sidebarStyle || "default")
    }
    const savedTheme = localStorage.getItem("bizhub-theme") as "light" | "dark" | null
    if (savedTheme) {
      setTheme(savedTheme)
    }
  }, [])

  useEffect(() => {
    const root = window.document.documentElement
    root.classList.remove("light", "dark")
    root.classList.add(theme)
    localStorage.setItem("bizhub-theme", theme)
  }, [theme])

  // Notification settings state (before useEffect)
  const [notificationSettings, setNotificationSettings] = useState({
    soundEnabled: true,
    soundType: "default"
  })

  // Load saved notification settings (after state)
  useEffect(() => {
    const savedSettings = localStorage.getItem("bizhub-notification-settings")
    if (savedSettings) {
      const parsed = JSON.parse(savedSettings)
      setNotificationSettings(parsed)
    }
  }, [])

  const playNotificationSound = (soundType = "default") => {
    if (!notificationSettings.soundEnabled) return
    
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()
      
      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)
      
      if (soundType === "chime") {
        oscillator.frequency.setValueAtTime(523.25, audioContext.currentTime)
        oscillator.frequency.setValueAtTime(659.25, audioContext.currentTime + 0.1)
        oscillator.frequency.setValueAtTime(783.99, audioContext.currentTime + 0.2)
        gainNode.gain.setValueAtTime(0.2, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5)
        oscillator.start(audioContext.currentTime)
        oscillator.stop(audioContext.currentTime + 0.5)
      } else if (soundType === "alert") {
        oscillator.frequency.setValueAtTime(880, audioContext.currentTime)
        oscillator.frequency.setValueAtTime(1760, audioContext.currentTime + 0.1)
        gainNode.gain.setValueAtTime(0.2, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3)
        oscillator.start(audioContext.currentTime)
        oscillator.stop(audioContext.currentTime + 0.3)
      } else {
        oscillator.frequency.setValueAtTime(440, audioContext.currentTime)
        oscillator.frequency.setValueAtTime(660, audioContext.currentTime + 0.1)
        gainNode.gain.setValueAtTime(0.15, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3)
        oscillator.start(audioContext.currentTime)
        oscillator.stop(audioContext.currentTime + 0.3)
      }
    } catch (e) {
      console.log("Audio not supported")
    }
  }

  const loadNotifications = async () => {
    try {
      const token = getAuthToken()
      if (!token) return

      const [listResp, unreadResp] = await Promise.all([
        fetch("http://localhost:5000/api/notifications?limit=5", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch("http://localhost:5000/api/notifications/unread-count", {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ])

      if (listResp.ok) {
        const result = await listResp.json()
        const rows = Array.isArray(result?.data) ? result.data : []
        
        // Check for new notifications and play sound
        const previousUnread = unreadCount
        const newNotifications = rows.filter((n: any) => !n.is_read)
        
        if (newNotifications.length > previousUnread && previousUnread > 0) {
          playNotificationSound(notificationSettings.soundType)
        }
        
        setNotifications(
          rows.map((n: any) => ({
            id: n.notification_id,
            title: n.title || "Notification",
            message: n.message || "",
            time: n.created_at ? new Date(n.created_at).toLocaleString() : "",
            isRead: Boolean(n.is_read),
          }))
        )
      }

      if (unreadResp.ok) {
        const result = await unreadResp.json()
        setUnreadCount(Number(result?.count || 0))
      }
    } catch (error) {
      console.error("Failed to load notifications:", error)
    }
  }

  useEffect(() => {
    loadNotifications()
    const interval = window.setInterval(loadNotifications, 60000)
    return () => window.clearInterval(interval)
  }, [])

  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const token = localStorage.getItem("token")
        const response = await fetch("http://localhost:5000/api/branches", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        if (!response.ok) return

        const result = await response.json()
        const branchList = (result?.data || []) as Branch[]
        setBranches(branchList)

        const activeBranches = branchList.filter((branch) => branch.status === "active")
        const firstBranch = activeBranches[0] || branchList[0]
        if (firstBranch) {
          setSelectedBranch(firstBranch.name)
          setSelectedBranchId(firstBranch.branch_id)
          localStorage.setItem("bizhub-selected-branch-id", String(firstBranch.branch_id))
          localStorage.setItem("bizhub-selected-branch-name", firstBranch.name)
          window.dispatchEvent(new Event("bizhub-branch-changed"))
        }
      } catch (error) {
        console.error("Failed to fetch branches:", error)
      }
    }

    fetchBranches()
  }, [])

  const getSidebarContainerClass = () => {
    switch (sidebarStyle) {
      case "glass":
        return "sidebar-glass"
      case "minimal":
        return "sidebar-minimal"
      case "gradient":
        return "sidebar-gradient"
      case "double":
        return "sidebar-double"
      case "split":
        return "sidebar-split"
      case "compact":
        return "sidebar-compact"
      case "floating":
        return "sidebar-floating"
      default:
        return ""
    }
  }

  const handleLogout = () => {
    document.cookie = "auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;"
    router.push("/auth/login")
  }

  if (isSalesFormPage) {
    return (
      <div className={`flex min-h-screen w-full bg-transparent dark:bg-slate-900 ${getSidebarContainerClass()}`}>
        <div className="relative z-0 flex-1 bg-transparent p-4 pt-6 md:p-6 md:pt-8">
          <Outlet />
        </div>
      </div>
    )
  }

  return (
    <div className={`flex min-h-screen w-full bg-transparent dark:bg-slate-900 ${getSidebarContainerClass()}`}>
      <DashboardNav />
      <SidebarInset className="flex-1 m-0 p-0 shadow-none rounded-none border-none bg-transparent">
        <div className={`sticky top-0 z-30 flex items-center justify-between px-4 md:px-6 pt-3 ${state === "collapsed" ? "sm:pl-40 md:pl-48" : ""}`}>
          <div className="flex items-center gap-2">
            <button className="md:hidden p-1.5 rounded-full bg-slate-100/70 text-slate-600 hover:bg-slate-200 dark:bg-slate-700/60 dark:text-slate-300 dark:hover:bg-slate-600 transition-colors" onClick={toggleSidebar}>
              <Menu className="h-3.5 w-3.5" />
            </button>
            <div className="hidden sm:flex h-11 min-w-[360px] items-center gap-2 rounded-full border border-slate-200 bg-white px-4 shadow-lg shadow-slate-200/70 dark:border-slate-700 dark:bg-slate-800 dark:shadow-slate-900/40">
              <Search className="h-4 w-4 text-slate-500 dark:text-slate-300" />
              <button
                onClick={() => setShowSearch(true)}
                className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400 dark:text-slate-200 dark:placeholder:text-slate-500 text-left"
              >
                Search...
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                onClick={() => setShowBranchDropdown((prev) => !prev)}
                className="flex h-11 items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-sm text-slate-700 shadow-lg shadow-slate-200/70 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700/70 dark:shadow-slate-900/40"
              >
                <Building2 className="h-4 w-4 text-slate-500 dark:text-slate-300" />
                <span className="max-w-[160px] truncate">{selectedBranch}</span>
                <ChevronDown className="h-4 w-4 text-slate-500 dark:text-slate-300" />
              </button>
              <AnimatePresence>
                {showBranchDropdown && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    className="absolute right-0 top-full mt-2 z-[999999] w-64 overflow-hidden rounded-xl border border-slate-200/70 bg-white shadow-xl dark:border-slate-700/70 dark:bg-slate-800"
                  >
                    <div className="border-b border-slate-200/70 px-3 py-2 text-sm font-semibold text-slate-900 dark:border-slate-700/70 dark:text-white">
                      Branches
                    </div>
                    <div className="max-h-72 overflow-y-auto">
                      {branches.length === 0 ? (
                        <div className="px-3 py-3 text-sm text-slate-500 dark:text-slate-400">No branches found</div>
                      ) : (
                        branches.map((branch) => (
                          <button
                            key={branch.branch_id}
                            onClick={() => {
                              setSelectedBranch(branch.name)
                              setSelectedBranchId(branch.branch_id)
                              setShowBranchDropdown(false)
                              localStorage.setItem("bizhub-selected-branch-id", String(branch.branch_id))
                              localStorage.setItem("bizhub-selected-branch-name", branch.name)
                              window.dispatchEvent(new Event("bizhub-branch-changed"))
                            }}
                            className={`w-full px-3 py-2 text-left text-sm transition-colors ${
                              selectedBranchId === branch.branch_id
                                ? "bg-slate-100 text-slate-900 dark:bg-slate-700/70 dark:text-white"
                                : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700/50"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span>{branch.name}</span>
                              <span
                                className={`text-[10px] font-semibold uppercase ${
                                  branch.status === "active" ? "text-emerald-500" : "text-slate-400"
                                }`}
                              >
                                {branch.status}
                              </span>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              {showBranchDropdown && <div className="fixed inset-0 z-40" onClick={() => setShowBranchDropdown(false)} />}
            </div>

            <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 shadow-lg shadow-slate-200/70 dark:border-slate-700 dark:bg-slate-800 dark:shadow-slate-900/40">
            <div className="relative">
                <Button
                variant="ghost"
                size="icon"
                className="size-9 rounded-full bg-slate-100/70 text-slate-600 hover:bg-slate-200 dark:bg-slate-700/60 dark:text-slate-300 dark:hover:bg-slate-600 transition-all duration-200 relative"
                onClick={() => setShowNotifications((prev) => !prev)}
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-red-500 text-white text-[10px] leading-4 text-center">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                  <span className="sr-only">Notifications</span>
                </Button>
              <AnimatePresence>
                {showNotifications && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    className="absolute right-0 top-full mt-2 w-72 overflow-hidden rounded-xl border border-slate-200/70 bg-white shadow-xl dark:border-slate-700/70 dark:bg-slate-800 z-50"
                  >
                    <div className="border-b border-slate-200/70 px-3 py-2 text-sm font-semibold text-slate-900 dark:border-slate-700/70 dark:text-white">
                      Notifications
                    </div>
                    <div className="max-h-72 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="px-3 py-3 text-xs text-slate-500 dark:text-slate-400">No notifications</div>
                      ) : notifications.map((notification) => (
                        <button
                          key={notification.id}
                          className="w-full border-b border-slate-100 px-3 py-2 text-left last:border-0 hover:bg-slate-50 dark:border-slate-700/60 dark:hover:bg-slate-700/50"
                          onClick={async () => {
                            try {
                              const token = getAuthToken()
                              if (!token || notification.isRead) return
                              await fetch(`http://localhost:5000/api/notifications/${notification.id}/read`, {
                                method: "PUT",
                                headers: { Authorization: `Bearer ${token}` },
                              })
                              loadNotifications()
                            } catch (error) {
                              console.error("Failed to mark notification as read:", error)
                            }
                          }}
                        >
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{notification.title}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{notification.message}</p>
                          <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">{notification.time}</p>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              {showNotifications && <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)} />}
            </div>
            <div className="relative group">
              <button className="flex h-9 items-center gap-1 rounded-full border border-slate-200 bg-white pl-1 pr-1.5 transition-all duration-200 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700/70">
                <Avatar className="h-7 w-7 ring-2 ring-orange-300 dark:ring-orange-500/60">
                  <AvatarImage src="/placeholder-user.jpg" alt="User" />
                  <AvatarFallback className="rounded-full bg-gradient-to-br from-primary to-secondary text-white font-semibold text-xs">
                    {user?.name?.charAt(0) || "A"}
                  </AvatarFallback>
                </Avatar>
                <ChevronDown className="h-4 w-4 text-slate-500 dark:text-slate-300" />
              </button>
              <div className="absolute right-0 top-full mt-2 w-48 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 transform group-hover:translate-y-0 translate-y-2">
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200/60 dark:border-slate-700/50 py-2 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200/60 dark:border-slate-700/50">
                    <p className="text-sm font-medium text-slate-900 dark:text-white">{user?.name || "Admin User"}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{user?.email || "admin@bizhub.com"}</p>
                  </div>
                  <button onClick={handleLogout} className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors">
                    <span className="sr-only">Logout</span>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    Log out
                  </button>
                </div>
              </div>
            </div>
            </div>

            <div className="flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-1.5 shadow-lg shadow-slate-200/70 dark:border-slate-700 dark:bg-slate-800 dark:shadow-slate-900/40">
              <Button
                variant="ghost"
                size="icon"
                className="size-9 rounded-full bg-slate-100/70 text-slate-600 hover:bg-slate-200 dark:bg-slate-700/60 dark:text-slate-300 dark:hover:bg-slate-600 transition-all duration-200"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              >
                <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                <span className="sr-only">Toggle theme</span>
              </Button>
            </div>
          </div>
        </div>
        <div className="relative z-0 flex-1 bg-transparent p-4 pt-6 md:p-6 md:pt-8">
          <Outlet />
        </div>
        <AnimatePresence>
          {showSearch && <GlobalSearch onClose={() => setShowSearch(false)} />}
        </AnimatePresence>
      </SidebarInset>
    </div>
  )
}

export default function DashboardLayout() {
  return (
    <ProtectedRoute>
      <SidebarProvider defaultOpen={true}>
        <DashboardContent />
      </SidebarProvider>
    </ProtectedRoute>
  )
}
