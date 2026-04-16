"use client"

import { motion, AnimatePresence } from "framer-motion"
import ModalPortal from "@/components/modal-portal"
import { Save, Palette, Sun, Moon, Monitor, Type, Layout, LayoutDashboard, ChevronRight, Bell, Volume2, VolumeX, Download, Upload, Database, Shield, RefreshCw, Package, ShoppingCart, Clock, X, Image as ImageIcon, Building2, Users, User, Lock, AlertTriangle, Timer, Calendar, Hourglass, Factory, Zap } from "lucide-react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"

const themes = [
  { id: "light", name: "Light", icon: Sun, description: "Always use light theme" },
  { id: "dark", name: "Dark", icon: Moon, description: "Always use dark theme" },
  { id: "system", name: "System", icon: Monitor, description: "Match system settings" },
]

const accentColors = [
  { id: "blue", name: "Blue", value: "#3b82f6", class: "bg-blue-500" },
  { id: "purple", name: "Purple", value: "#8b5cf6", class: "bg-purple-500" },
  { id: "pink", name: "Pink", value: "#ec4899", class: "bg-pink-500" },
  { id: "red", name: "Red", value: "#ef4444", class: "bg-red-500" },
  { id: "orange", name: "Orange", value: "#f97316", class: "bg-orange-500" },
  { id: "green", name: "Green", value: "#22c55e", class: "bg-green-500" },
  { id: "teal", name: "Teal", value: "#14b8a6", class: "bg-teal-500" },
  { id: "cyan", name: "Cyan", value: "#06b6d4", class: "bg-cyan-500" },
]

const fontSizes = [
  { id: "sm", name: "Small", value: "14px", description: "Compact text size" },
  { id: "base", name: "Medium", value: "16px", description: "Standard text size" },
  { id: "lg", name: "Large", value: "18px", description: "Larger text size" },
]

const sidebarStyles = [
  { id: "default", name: "Default", description: "Standard sidebar" },
  { id: "compact", name: "Compact", description: "Smaller icons, less padding" },
  { id: "floating", name: "Floating", description: "Rounded floating sidebar" },
  { id: "glass", name: "Glass", description: "Modern glassmorphism effect" },
  { id: "minimal", name: "Minimal", description: "Ultra clean, no background" },
  { id: "gradient", name: "Gradient", description: "Vibrant gradient background" },
  { id: "double", name: "Double", description: "Two-tone modern effect" },
  { id: "split", name: "Split", description: "Split design with accent header" },
]

type SettingsTab = "general" | "appearance" | "notifications" | "security" | "backup" | "business" | "dashboard"

// Gradient Icon Component for S logo
function SGradientIcon({ size = 48 }: { size?: number }) {
  return (
    <div 
      className="rounded-xl bg-gradient-to-br from-primary via-secondary to-accent flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <span className="text-white font-bold" style={{ fontSize: size * 0.6 }}>S</span>
    </div>
  )
}

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<SettingsTab>("appearance")
  
  // Load saved business settings from localStorage
  useEffect(() => {
    const fetchBusinessSettings = async () => {
      try {
        const token = localStorage.getItem("token")
        const response = await fetch("/api/settings/business", {
          headers: { 
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        })
        if (response.ok) {
          const result = await response.json()
          if (result.success && result.data) {
            setSettings(prev => ({
              ...prev,
              businessName: result.data.businessName || prev.businessName,
              businessTIN: result.data.businessTIN || prev.businessTIN,
              currency: result.data.currency || prev.currency,
              taxRate: result.data.taxRate || prev.taxRate,
              email: result.data.email || prev.email,
              phone: result.data.phone || prev.phone,
              address: result.data.address || prev.address,
            }))
            if (result.data.logo) {
              setBusinessLogo({ logo: result.data.logo })
            }
          }
        }
      } catch (error) {
        console.error("Failed to fetch business settings:", error)
        const savedBusinessSettings = localStorage.getItem('bizhub-business-settings')
        if (savedBusinessSettings) {
          const parsed = JSON.parse(savedBusinessSettings)
          setSettings(prev => ({
            ...prev,
            businessName: parsed.businessName || prev.businessName,
            businessTIN: parsed.businessTIN || prev.businessTIN,
            currency: parsed.currency || prev.currency,
            taxRate: parsed.taxRate || prev.taxRate,
            email: parsed.email || prev.email,
          }))
        }
      }
    }
    fetchBusinessSettings()
  }, [])
  
  const [settings, setSettings] = useState({
    businessName: "My Business",
    businessTIN: "",
    currency: "ETB",
    taxRate: 15,
    email: "owner@example.com",
    phone: "",
    address: "",
  })

  const [appearance, setAppearance] = useState({
    theme: "system",
    accentColor: "blue",
    fontSize: "base",
    sidebarStyle: "default",
    animations: true,
    highContrast: false,
  })

  const [notifications, setNotifications] = useState({
    soundEnabled: true,
    soundType: "default",
    desktopNotifications: true,
    emailNotifications: false,
  })

  const [sessionTimeout, setSessionTimeout] = useState({
    timeout: "30",
    customMinutes: 60,
    customDays: 0,
    customHours: 0,
  })

  const [roleTimeouts, setRoleTimeouts] = useState({
    cashier: 15,
    admin: 60,
    inventory_staff: 30,
    accountant: 120,
    procurement: 90,
    manager: 240,
  })

  const [customTimeouts, setCustomTimeouts] = useState<{
    [key: string]: { days: number; hours: number; minutes: number }
  }>({})

  const [selectedBranch, setSelectedBranch] = useState<string>("all")

  const [branches, setBranches] = useState<{id: string, name: string}[]>([])

  const [employees, setEmployees] = useState<{users_id: number, username: string, email: string, role: string, status: string, branch_id: number | null}[]>([])

  const [showCustomTimeoutModal, setShowCustomTimeoutModal] = useState<string | null>(null)

  const [tempCustomTimeout, setTempCustomTimeout] = useState({ days: 0, hours: 0, minutes: 0 })

  const [rateLimiting, setRateLimiting] = useState({
    enabled: true,
    maxAttempts: 5,
    lockoutMinutes: 15,
  })

  const [businessLogo, setBusinessLogo] = useState({
    logo: null as string | null,
  })

  const [dashboardWidgets, setDashboardWidgets] = useState<Record<string, Record<string, boolean>>>({})

  // Load saved settings from localStorage
  useEffect(() => {
    const savedAppearance = localStorage.getItem("bizhub-appearance")
    if (savedAppearance) {
      setAppearance(JSON.parse(savedAppearance))
    }
    
    const savedTimeout = localStorage.getItem("bizhub-session-timeout")
    if (savedTimeout) {
      setSessionTimeout(JSON.parse(savedTimeout))
    }
    
    const savedLogo = localStorage.getItem("bizhub-company-logo")
    if (savedLogo) {
      setBusinessLogo({ logo: savedLogo })
    }

    const savedWidgets = localStorage.getItem("bizhub-dashboard-widgets")
    if (savedWidgets) {
      setDashboardWidgets(JSON.parse(savedWidgets))
    }
  }, [])

  // Fetch widget settings from backend
  useEffect(() => {
    const fetchWidgetSettings = async () => {
      try {
        const token = localStorage.getItem("token")
        const response = await fetch("/api/settings/dashboard-widgets", {
          headers: { "Authorization": `Bearer ${token}` }
        })
        if (response.ok) {
          const result = await response.json()
          if (result.success && result.data) {
            setDashboardWidgets(result.data)
            localStorage.setItem("bizhub-dashboard-widgets", JSON.stringify(result.data))
          }
        }
      } catch (error) {
        console.error("Failed to fetch widget settings:", error)
      }
    }
    fetchWidgetSettings()
  }, [])

  // Fetch employees from backend
  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const token = localStorage.getItem("token")
        const response = await fetch("/api/users/employees", {
          headers: { 
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        })
        if (response.ok) {
          const data = await response.json()
          setEmployees(data)
        }
      } catch (error) {
        console.error("Failed to fetch employees:", error)
      }
    }
    fetchEmployees()
  }, [])

  // Fetch security settings from backend
  useEffect(() => {
    const fetchSecuritySettings = async () => {
      try {
        const token = localStorage.getItem("token")
        const response = await fetch("/api/settings/security", {
          headers: { 
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        })
        if (response.ok) {
          const result = await response.json()
          if (result.success && result.data) {
            if (result.data.role_timeouts) {
              setRoleTimeouts(result.data.role_timeouts)
            }
            if (result.data.rate_limiting) {
              setRateLimiting(result.data.rate_limiting)
            }
          }
        }
      } catch (error) {
        console.error("Failed to fetch security settings:", error)
      }
    }
    fetchSecuritySettings()
  }, [])

  // Fetch branches from backend
  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const token = localStorage.getItem("token")
        const response = await fetch("/api/branches", {
          headers: { 
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        })
        if (response.ok) {
          const result = await response.json()
          const branchList = result.data || []
          setBranches([
            { id: "all", name: "All Branches" },
            ...branchList.map((b: any) => ({ 
              id: String(b.branch_id), 
              name: b.name 
            }))
          ])
        }
      } catch (error) {
        console.error("Failed to fetch branches:", error)
      }
    }
    fetchBranches()
  }, [])

  // Apply theme changes
  useEffect(() => {
    const root = document.documentElement
    if (appearance.theme === "dark" || (appearance.theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
      root.classList.add("dark")
    } else {
      root.classList.remove("dark")
    }
  }, [appearance.theme])

  const handleTabChange = (tab: SettingsTab) => {
    setActiveTab(tab)
  }

  const handleSaveAppearance = () => {
    localStorage.setItem("bizhub-appearance", JSON.stringify(appearance))
    const accent = accentColors.find(c => c.id === appearance.accentColor)?.value || "#3b82f6"
    document.documentElement.style.setProperty("--primary", accent)
    alert("Appearance settings saved!")
  }

  // Sound playback function
  const playSound = (soundType: string) => {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
    const oscillator = audioContext.createOscillator()
    const gainNode = audioContext.createGain()
    
    oscillator.connect(gainNode)
    gainNode.connect(audioContext.destination)
    
    switch (soundType) {
      case "chime":
        oscillator.frequency.setValueAtTime(523.25, audioContext.currentTime)
        oscillator.frequency.setValueAtTime(659.25, audioContext.currentTime + 0.1)
        oscillator.frequency.setValueAtTime(783.99, audioContext.currentTime + 0.2)
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5)
        oscillator.start(audioContext.currentTime)
        oscillator.stop(audioContext.currentTime + 0.5)
        break
      case "alert":
        oscillator.frequency.setValueAtTime(880, audioContext.currentTime)
        oscillator.frequency.setValueAtTime(1760, audioContext.currentTime + 0.1)
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3)
        oscillator.start(audioContext.currentTime)
        oscillator.stop(audioContext.currentTime + 0.3)
        break
      default:
        oscillator.frequency.setValueAtTime(440, audioContext.currentTime)
        oscillator.frequency.setValueAtTime(660, audioContext.currentTime + 0.1)
        gainNode.gain.setValueAtTime(0.2, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3)
        oscillator.start(audioContext.currentTime)
        oscillator.stop(audioContext.currentTime + 0.3)
    }
  }

  const tabs = [
    { id: "general", name: "General", icon: Layout },
    { id: "appearance", name: "Appearance", icon: Palette },
    { id: "notifications", name: "Notifications", icon: Bell },
    { id: "security", name: "Security", icon: Shield },
    { id: "dashboard", name: "Dashboard", icon: LayoutDashboard },
    { id: "backup", name: "Backup", icon: Database },
    { id: "business", name: "Business", icon: Building2 },
  ]

  return (
    <div className="min-h-screen p-2 md:p-3 space-y-6">
      <motion.div 
        initial={{ opacity: 0, y: -20 }} 
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-4 mb-8"
      >
        <div className="relative">
          <div className="absolute -inset-1 bg-gradient-to-r from-primary via-secondary to-accent rounded-full blur opacity-30 animate-pulse"></div>
          <h1 className="relative text-4xl font-bold">Settings</h1>
        </div>
        <p className="text-muted-foreground">Customize your experience</p>
      </motion.div>

      {/* Tabs */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }} 
        animate={{ opacity: 1, y: 0 }}
        className="flex gap-2 p-1 bg-card/50 border border-border rounded-xl w-fit overflow-x-auto"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => handleTabChange(tab.id as SettingsTab)}
            className={`px-6 py-2.5 rounded-lg font-medium transition-all duration-300 flex items-center gap-2 whitespace-nowrap ${
              activeTab === tab.id
                ? "bg-primary text-primary-foreground shadow-lg"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
            }`}
          >
            <tab.icon size={18} />
            {tab.name}
          </button>
        ))}
      </motion.div>

      <div>
        {/* Appearance Tab */}
        {activeTab === "appearance" && (
          <motion.div
            key="appearance"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="space-y-8"
          >
            {/* Theme Selection */}
            <div className="bg-card border border-border rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 rounded-xl bg-primary/10">
                  <Sun className="text-primary" size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Theme</h3>
                  <p className="text-sm text-muted-foreground">Choose your preferred theme</p>
                </div>
              </div>
              <div className="grid md:grid-cols-3 gap-4">
                {themes.map((theme) => (
                  <motion.button
                    key={theme.id}
                    onClick={() => setAppearance({ ...appearance, theme: theme.id })}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className={`relative p-4 rounded-xl border-2 transition-all duration-300 ${
                      appearance.theme === theme.id
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    {appearance.theme === theme.id && (
                      <motion.div
                        layoutId="activeTheme"
                        className="absolute inset-0 bg-primary/10 rounded-xl"
                        transition={{ type: "spring", stiffness: 500, damping: 30 }}
                      />
                    )}
                    <div className="relative flex flex-col items-center gap-3">
                      <div className={`p-4 rounded-xl ${
                        theme.id === "light" ? "bg-white border border-gray-200" :
                        theme.id === "dark" ? "bg-gray-900 border border-gray-700" :
                        "bg-gradient-to-br from-white to-gray-900"
                      }`}>
                        <theme.icon size={24} className={theme.id === "dark" ? "text-white" : "text-gray-900"} />
                      </div>
                      <div className="text-center">
                        <p className="font-medium">{theme.name}</p>
                        <p className="text-xs text-muted-foreground">{theme.description}</p>
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Accent Color */}
            <div className="bg-card border border-border rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500">
                  <Palette className="text-white" size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Accent Color</h3>
                  <p className="text-sm text-muted-foreground">Personalize your brand color</p>
                </div>
              </div>
              <div className="grid grid-cols-4 md:grid-cols-8 gap-3">
                {accentColors.map((color) => (
                  <motion.button
                    key={color.id}
                    onClick={() => setAppearance({ ...appearance, accentColor: color.id })}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    className={`relative aspect-square rounded-xl transition-all duration-300 ${
                      appearance.accentColor === color.id
                        ? "ring-2 ring-offset-2 ring-primary scale-110"
                        : "hover:scale-105"
                    } ${color.class}`}
                    title={color.name}
                  >
                    {appearance.accentColor === color.id && (
                      <motion.div
                        layoutId="activeColor"
                        className="absolute inset-0 flex items-center justify-center"
                      >
                        <ChevronRight className="text-white drop-shadow-lg" size={20} />
                      </motion.div>
                    )}
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Font Size */}
            <div className="bg-card border border-border rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 rounded-xl bg-secondary">
                  <Type className="text-secondary-foreground" size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Font Size</h3>
                  <p className="text-sm text-muted-foreground">Adjust text size for readability</p>
                </div>
              </div>
              <div className="grid md:grid-cols-3 gap-4">
                {fontSizes.map((size) => (
                  <motion.button
                    key={size.id}
                    onClick={() => setAppearance({ ...appearance, fontSize: size.id })}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className={`relative p-4 rounded-xl border-2 transition-all duration-300 ${
                      appearance.fontSize === size.id
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    <p style={{ fontSize: size.value }} className="font-medium text-center">
                      Aa
                    </p>
                    <div className="text-center mt-2">
                      <p className="font-medium">{size.name}</p>
                      <p className="text-xs text-muted-foreground">{size.description}</p>
                    </div>
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Sidebar Style */}
            <div className="bg-card border border-border rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 rounded-xl bg-accent">
                  <Layout className="text-accent-foreground" size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Sidebar Style</h3>
                  <p className="text-sm text-muted-foreground">Choose your preferred sidebar design</p>
                </div>
              </div>
              <div className="grid md:grid-cols-4 gap-4">
                {sidebarStyles.map((style) => (
                  <motion.button
                    key={style.id}
                    onClick={() => setAppearance({ ...appearance, sidebarStyle: style.id })}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className={`relative p-4 rounded-xl border-2 transition-all duration-300 ${
                      appearance.sidebarStyle === style.id
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    {appearance.sidebarStyle === style.id && (
                      <motion.div
                        layoutId="activeSidebar"
                        className="absolute inset-0 bg-primary/10 rounded-xl"
                        transition={{ type: "spring", stiffness: 500, damping: 30 }}
                      />
                    )}
                    <div className="relative flex flex-col items-center gap-3">
                      {/* Style Preview */}
                      <div className={`w-full h-12 rounded-lg overflow-hidden flex ${
                        style.id === "glass" ? "backdrop-blur-sm bg-white/20" :
                        style.id === "minimal" ? "bg-transparent" :
                        style.id === "gradient" ? "bg-gradient-to-br from-purple-500 via-pink-500 to-orange-500" :
                        style.id === "double" ? "bg-gradient-to-r from-slate-800 to-slate-700" :
                        style.id === "split" ? "bg-slate-900" :
                        "bg-secondary"
                      }`}>
                        {/* Sidebar Icon Simulation */}
                        <div className={`w-3 h-full ${
                          style.id === "split" ? "bg-primary/50" : ""
                        }`}></div>
                        <div className="flex-1 flex items-center justify-center gap-1">
                          <div className={`rounded ${
                            style.id === "compact" ? "w-3 h-3" : "w-4 h-4"
                          } bg-current opacity-60`}></div>
                          <div className={`rounded ${
                            style.id === "compact" ? "w-3 h-3" : "w-4 h-4"
                          } bg-current opacity-40`}></div>
                          <div className={`rounded ${
                            style.id === "compact" ? "w-3 h-3" : "w-4 h-4"
                          } bg-current opacity-40`}></div>
                        </div>
                        {/* Split header effect */}
                        {style.id === "split" && (
                          <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-primary via-secondary to-accent"></div>
                        )}
                        {/* Glass shine effect */}
                        {style.id === "glass" && (
                          <div className="absolute inset-0 bg-gradient-to-tr from-white/20 to-transparent"></div>
                        )}
                      </div>
                      <div className="text-center">
                        <p className="font-medium">{style.name}</p>
                        <p className="text-xs text-muted-foreground">{style.description}</p>
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Toggle Options */}
            <div className="bg-card border border-border rounded-2xl p-6">
              <h3 className="text-lg font-semibold mb-6">Additional Options</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-xl bg-secondary/30">
                  <div>
                    <p className="font-medium">Animations</p>
                    <p className="text-sm text-muted-foreground">Enable smooth transitions and effects</p>
                  </div>
                  <button
                    onClick={() => setAppearance({ ...appearance, animations: !appearance.animations })}
                    className={`relative w-14 h-8 rounded-full transition-colors duration-300 ${
                      appearance.animations ? "bg-primary" : "bg-muted"
                    }`}
                  >
                    <motion.div
                      layout
                      className="absolute top-1 left-1 w-6 h-6 bg-white rounded-full shadow-md"
                      animate={{ left: appearance.animations ? 26 : 2 }}
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    />
                  </button>
                </div>
                <div className="flex items-center justify-between p-4 rounded-xl bg-secondary/30">
                  <div>
                    <p className="font-medium">High Contrast</p>
                    <p className="text-sm text-muted-foreground">Increase visual contrast for accessibility</p>
                  </div>
                  <button
                    onClick={() => setAppearance({ ...appearance, highContrast: !appearance.highContrast })}
                    className={`relative w-14 h-8 rounded-full transition-colors duration-300 ${
                      appearance.highContrast ? "bg-primary" : "bg-muted"
                    }`}
                  >
                    <motion.div
                      layout
                      className="absolute top-1 left-1 w-6 h-6 bg-white rounded-full shadow-md"
                      animate={{ left: appearance.highContrast ? 26 : 2 }}
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    />
                  </button>
                </div>
              </div>
            </div>

            {/* Save Button */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleSaveAppearance}
              className="w-full py-4 bg-gradient-to-r from-primary via-secondary to-accent text-primary-foreground rounded-xl font-semibold hover:shadow-xl hover:shadow-primary/25 transition-all duration-300 flex items-center justify-center gap-2"
            >
              <Save size={20} />
              Save Appearance Settings
            </motion.button>
          </motion.div>
        )}

        {/* General Tab */}
        {activeTab === "general" && (
          <motion.div
            key="general"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="bg-card border border-border rounded-xl p-8 max-w-2xl space-y-6"
          >
            <div>
              <label className="text-sm font-medium block mb-2">Business Name</label>
              <input
                type="text"
                value={settings.businessName}
                onChange={(e) => setSettings({ ...settings, businessName: e.target.value })}
                className="w-full px-4 py-3 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="text-sm font-medium block mb-2">Business TIN (Tax Identification Number)</label>
              <input
                type="text"
                value={settings.businessTIN}
                onChange={(e) => setSettings({ ...settings, businessTIN: e.target.value })}
                placeholder="Enter your TIN for VAT invoices"
                className="w-full px-4 py-3 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <p className="text-xs text-muted-foreground mt-1">Required for generating formal VAT invoices</p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="text-sm font-medium block mb-2">Currency</label>
                <select
                  value={settings.currency}
                  onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                  className="w-full px-4 py-3 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="ETB">Ethiopian Birr (ETB)</option>
                  <option value="USD">US Dollar (USD)</option>
                  <option value="EUR">Euro (EUR)</option>
                </select>
              </div>

              <div>
                <label className="text-sm font-medium block mb-2">Tax Rate (%)</label>
                <input
                  type="number"
                  value={settings.taxRate}
                  onChange={(e) => setSettings({ ...settings, taxRate: Number.parseInt(e.target.value) })}
                  className="w-full px-4 py-3 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium block mb-2">Email Address</label>
              <input
                type="email"
                value={settings.email}
                onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                className="w-full px-4 py-3 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="text-sm font-medium block mb-2">Phone Number</label>
              <input
                type="text"
                value={settings.phone || ""}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                placeholder="+251912345678"
                className="w-full px-4 py-3 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="text-sm font-medium block mb-2">Business Address</label>
              <textarea
                value={settings.address || ""}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                placeholder="Enter your business address"
                rows={3}
                className="w-full px-4 py-3 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary resize-none"
              />
            </div>

            {/* Company Logo Section */}
            <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <ImageIcon className="text-muted-foreground" size={24} />
                <div>
                  <p className="font-medium">Company Logo</p>
                  <p className="text-sm text-muted-foreground">Upload your company logo for invoices</p>
                </div>
              </div>
              
              {businessLogo.logo ? (
                <div className="relative inline-block">
                  <img 
                    src={businessLogo.logo} 
                    alt="Company Logo" 
                    className="h-24 w-auto rounded-lg border border-border"
                  />
                  <button
                    onClick={() => setBusinessLogo({ logo: null })}
                    className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <label className="cursor-pointer flex flex-col items-center justify-center py-8 border border-dashed border-slate-300 dark:border-slate-600 rounded-lg hover:bg-secondary/30 transition-colors">
                  <Upload className="text-muted-foreground mb-2" size={32} />
                  <span className="text-sm text-muted-foreground">Click to upload logo</span>
                  <span className="text-xs text-muted-foreground mt-1">PNG, JPG up to 2MB</span>
                  <input 
                    type="file" 
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) {
                        if (file.size > 2 * 1024 * 1024) {
                          alert("File size must be less than 2MB")
                          return
                        }
                        const reader = new FileReader()
                        reader.onloadend = () => {
                          setBusinessLogo({ logo: reader.result as string })
                        }
                        reader.readAsDataURL(file)
                      }
                    }}
                  />
                </label>
              )}
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full py-3 bg-primary text-primary-foreground rounded-lg font-semibold hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
              onClick={async () => {
                try {
                  const token = localStorage.getItem("token")
                  const response = await fetch("/api/settings/business", {
                    method: "POST",
                    headers: {
                      "Authorization": `Bearer ${token}`,
                      "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                      ...settings,
                      logo: businessLogo.logo,
                    })
                  })
                  const result = await response.json()
                  if (result.success) {
                    localStorage.setItem('bizhub-business-settings', JSON.stringify(settings))
                    alert('Business settings saved successfully!')
                  } else {
                    alert('Failed to save settings: ' + result.message)
                  }
                } catch (error) {
                  console.error("Failed to save business settings:", error)
                  localStorage.setItem('bizhub-business-settings', JSON.stringify(settings))
                  alert('Business settings saved to local storage!')
                }
              }}
            >
              <Save size={20} />
              Save Settings
            </motion.button>
          </motion.div>
        )}

        {/* Notifications Tab */}
        {activeTab === "notifications" && (
          <motion.div
            key="notifications"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            {/* Notification Sounds */}
            <div className="bg-card border border-border rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 rounded-xl bg-primary/10">
                  <Volume2 className="text-primary" size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Notification Sounds</h3>
                  <p className="text-sm text-muted-foreground">Choose how you want to be notified</p>
                </div>
              </div>
              
              {/* Sound Toggle */}
              <div className="flex items-center justify-between p-4 rounded-xl bg-secondary/30 mb-4">
                <div className="flex items-center gap-3">
                  <Bell className="text-muted-foreground" size={20} />
                  <div>
                    <p className="font-medium">Sound</p>
                    <p className="text-sm text-muted-foreground">Play sound for notifications</p>
                  </div>
                </div>
                <button
                  onClick={() => setNotifications({ ...notifications, soundEnabled: !notifications.soundEnabled })}
                  className={`relative w-14 h-8 rounded-full transition-colors duration-300 ${
                    notifications.soundEnabled ? "bg-primary" : "bg-muted"
                  }`}
                >
                  <motion.div
                    layout
                    className="absolute top-1 left-1 w-6 h-6 bg-white rounded-full shadow-md"
                    animate={{ left: notifications.soundEnabled ? 26 : 2 }}
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  />
                </button>
              </div>
              
              {/* Sound Type */}
              {notifications.soundEnabled && (
                <div className="space-y-3">
                  <p className="text-sm font-medium">Sound Type</p>
                  <div className="grid md:grid-cols-3 gap-3">
                    {[
                      { id: "default", name: "Default", description: "Standard notification" },
                      { id: "chime", name: "Chime", description: "Gentle bell sound" },
                      { id: "alert", name: "Alert", description: "Attention grabbing" },
                    ].map((sound) => (
                      <motion.button
                        key={sound.id}
                        onClick={() => setNotifications({ ...notifications, soundType: sound.id })}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className={`relative p-4 rounded-xl border-2 transition-all duration-300 ${
                          notifications.soundType === sound.id
                            ? "border-primary bg-primary/5"
                            : "border-border hover:border-primary/50"
                        }`}
                      >
                        {notifications.soundType === sound.id && (
                          <motion.div
                            layoutId="activeSound"
                            className="absolute inset-0 bg-primary/10 rounded-xl"
                            transition={{ type: "spring", stiffness: 500, damping: 30 }}
                          />
                        )}
                        <div className="relative flex flex-col items-center gap-2">
                          <Volume2 className="text-muted-foreground" size={24} />
                          <div className="text-center">
                            <p className="font-medium text-sm">{sound.name}</p>
                            <p className="text-xs text-muted-foreground">{sound.description}</p>
                          </div>
                        </div>
                      </motion.button>
                    ))}
                  </div>
                  
                  {/* Preview button */}
                  <Button
                    variant="outline"
                    className="w-full mt-2"
                    onClick={() => {
                      if (notifications.soundEnabled) {
                        playSound(notifications.soundType)
                      }
                    }}
                  >
                    <Volume2 className="w-4 h-4 mr-2" />
                    Preview Sound
                  </Button>
                </div>
              )}
            </div>
            
            {/* Desktop Notifications */}
            <div className="bg-card border border-border rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 rounded-xl bg-secondary">
                  <Bell className="text-secondary-foreground" size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Desktop Notifications</h3>
                  <p className="text-sm text-muted-foreground">Show notifications on your screen</p>
                </div>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-xl bg-secondary/30">
                  <div>
                    <p className="font-medium">Enable Desktop Notifications</p>
                    <p className="text-sm text-muted-foreground">Receive notifications even when the app is open</p>
                  </div>
                  <button
                    onClick={() => setNotifications({ ...notifications, desktopNotifications: !notifications.desktopNotifications })}
                    className={`relative w-14 h-8 rounded-full transition-colors duration-300 ${
                      notifications.desktopNotifications ? "bg-primary" : "bg-muted"
                    }`}
                  >
                    <motion.div
                      layout
                      className="absolute top-1 left-1 w-6 h-6 bg-white rounded-full shadow-md"
                      animate={{ left: notifications.desktopNotifications ? 26 : 2 }}
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    />
                  </button>
                </div>
                
                <div className="flex items-center justify-between p-4 rounded-xl bg-secondary/30">
                  <div>
                    <p className="font-medium">Email Notifications</p>
                    <p className="text-sm text-muted-foreground">Receive notifications via email</p>
                  </div>
                  <button
                    onClick={() => setNotifications({ ...notifications, emailNotifications: !notifications.emailNotifications })}
                    className={`relative w-14 h-8 rounded-full transition-colors duration-300 ${
                      notifications.emailNotifications ? "bg-primary" : "bg-muted"
                    }`}
                  >
                    <motion.div
                      layout
                      className="absolute top-1 left-1 w-6 h-6 bg-white rounded-full shadow-md"
                      animate={{ left: notifications.emailNotifications ? 26 : 2 }}
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    />
                  </button>
                </div>
              </div>
            </div>
            
            {/* Save Button */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full py-4 bg-gradient-to-r from-primary via-secondary to-accent text-primary-foreground rounded-xl font-semibold hover:shadow-xl hover:shadow-primary/25 transition-all duration-300 flex items-center justify-center gap-2"
            >
              <Save size={20} />
              Save Notification Settings
            </motion.button>
          </motion.div>
        )}

        {/* Backup Tab */}
        {activeTab === "backup" && (
          <motion.div
            key="backup"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            {/* Backup Section */}
            <div className="bg-card border border-border rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 rounded-xl bg-primary/10">
                  <Download className="text-primary" size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Backup Your Data</h3>
                  <p className="text-sm text-muted-foreground">Download a copy of your business data</p>
                </div>
              </div>
              
              <div className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="p-4 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-primary/50 transition-all duration-300 flex flex-col items-center gap-2"
                    onClick={() => alert("Full backup initiated...")}
                  >
                    <Database className="text-muted-foreground" size={32} />
                    <p className="font-medium">Full Backup</p>
                    <p className="text-xs text-muted-foreground text-center">Export all business data including products, sales, and inventory</p>
                  </motion.button>
                  
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="p-4 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-primary/50 transition-all duration-300 flex flex-col items-center gap-2"
                    onClick={() => alert("Products backup initiated...")}
                  >
                    <Package className="text-muted-foreground" size={32} />
                    <p className="font-medium">Products Only</p>
                    <p className="text-xs text-muted-foreground text-center">Export only your product catalog and inventory</p>
                  </motion.button>
                </div>
                
                <Button 
                  className="w-full"
                  onClick={() => alert("Downloading backup file...")}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download Backup File
                </Button>
              </div>
            </div>
            
            {/* Restore Section */}
            <div className="bg-card border border-border rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 rounded-xl bg-amber-500/10">
                  <Upload className="text-amber-500" size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Restore Data</h3>
                  <p className="text-sm text-muted-foreground">Restore from a previous backup file</p>
                </div>
              </div>
              
              <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-8 text-center">
                <Upload className="mx-auto text-muted-foreground mb-4" size={48} />
                <p className="font-medium mb-2">Drop your backup file here</p>
                <p className="text-sm text-muted-foreground mb-4">or click to browse</p>
                <Button variant="outline">
                  <Upload className="w-4 h-4 mr-2" />
                  Select Backup File
                </Button>
              </div>
              
              <div className="mt-4 p-4 bg-amber-50 dark:bg-amber-950/30 rounded-xl">
                <p className="text-sm text-amber-800 dark:text-amber-200">
                  <strong>Warning:</strong> Restoring will replace all existing data. Please ensure you have a current backup before proceeding.
                </p>
              </div>
            </div>
            
            {/* Auto Backup */}
            <div className="bg-card border border-border rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 rounded-xl bg-secondary">
                  <RefreshCw className="text-secondary-foreground" size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Auto Backup</h3>
                  <p className="text-sm text-muted-foreground">Automatic backup scheduling</p>
                </div>
              </div>
              
              <div className="flex items-center justify-between p-4 rounded-xl bg-secondary/30">
                <div>
                  <p className="font-medium">Enable Auto Backup</p>
                  <p className="text-sm text-muted-foreground">Automatically backup your data daily</p>
                </div>
                <button
                  className={`relative w-14 h-8 rounded-full transition-colors duration-300 bg-primary`}
                >
                  <motion.div
                    layout
                    className="absolute top-1 left-1 w-6 h-6 bg-white rounded-full shadow-md"
                    animate={{ left: 26 }}
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  />
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Security Tab */}
        {activeTab === "security" && (
          <motion.div
            key="security"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            {/* Branch Selection */}
            <div className="bg-card border border-border rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 rounded-xl bg-primary/10">
                  <Factory className="text-primary" size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Branch Selection</h3>
                  <p className="text-sm text-muted-foreground">Select branch for security settings</p>
                </div>
              </div>
              
              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                className="w-full px-4 py-3 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              >
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>{branch.name}</option>
                ))}
              </select>
            </div>

            {/* Role-Based Session Timeout */}
            <div className="bg-card border border-border rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 rounded-xl bg-primary/10">
                  <Users className="text-primary" size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Session Timeout by Role</h3>
                  <p className="text-sm text-muted-foreground">Set different timeout for each role</p>
                </div>
              </div>
              
              <div className="space-y-4">
                {[
                  { id: "cashier", label: "Cashier", icon: Users },
                  { id: "admin", label: "Admin", icon: User },
                  { id: "inventory_staff", label: "Inventory Staff", icon: Package },
                  { id: "accountant", label: "Accountant", icon: ShoppingCart },
                  { id: "procurement", label: "Procurement", icon: ShoppingCart },
                  { id: "manager", label: "Manager", icon: Users },
                ].map((role) => {
                  const custom = customTimeouts[role.id]
                  const displayTime = custom 
                    ? `${custom.days}d ${custom.hours}h ${custom.minutes}m`
                    : (roleTimeouts[role.id as keyof typeof roleTimeouts] || 0) === 0 
                      ? "Never expires" 
                      : `${roleTimeouts[role.id as keyof typeof roleTimeouts]} minutes`
                  
                  return (
                    <div key={role.id} className="flex items-center justify-between p-4 rounded-xl bg-secondary/30">
                      <div className="flex items-center gap-3">
                        <role.icon size={20} className="text-muted-foreground" />
                        <div>
                          <p className="font-medium">{role.label}</p>
                          <p className="text-sm text-muted-foreground">{displayTime}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <select
                          value={custom ? "custom" : roleTimeouts[role.id as keyof typeof roleTimeouts]?.toString() || "0"}
                          onChange={(e) => {
                            if (e.target.value === "custom") {
                              setShowCustomTimeoutModal(role.id)
                              setTempCustomTimeout(customTimeouts[role.id] || { days: 0, hours: 0, minutes: 0 })
                            } else {
                              setRoleTimeouts({ ...roleTimeouts, [role.id]: parseInt(e.target.value) })
                              const newCustom = { ...customTimeouts }
                              delete newCustom[role.id]
                              setCustomTimeouts(newCustom)
                            }
                          }}
                          className="px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        >
                          <option value="0">Never</option>
                          <option value="5">5 min</option>
                          <option value="15">15 min</option>
                          <option value="30">30 min</option>
                          <option value="60">1 hour</option>
                          <option value="120">2 hours</option>
                          <option value="240">4 hours</option>
                          <option value="480">8 hours</option>
                          <option value="1440">24 hours</option>
                          <option value="custom">Custom</option>
                        </select>
                        {custom && (
                          <button
                            onClick={() => {
                              setShowCustomTimeoutModal(role.id)
                              setTempCustomTimeout(custom)
                            }}
                            className="p-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20"
                            title="Edit custom timeout"
                          >
                            <Clock size={16} />
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Custom Timeout Modal */}
            <ModalPortal>
              <AnimatePresence>
                {showCustomTimeoutModal && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[999999] bg-black/50 flex items-center justify-center"
                    onClick={() => setShowCustomTimeoutModal(null)}
                  >
                    <motion.div
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.9, opacity: 0 }}
                      className="z-[1000000] bg-card border border-border rounded-2xl p-6 w-full max-w-md"
                      onClick={(e) => e.stopPropagation()}
                    >
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-lg font-semibold">Custom Timeout</h3>
                      <button
                        onClick={() => setShowCustomTimeoutModal(null)}
                        className="p-1 rounded-lg hover:bg-secondary"
                      >
                        <X size={20} />
                      </button>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="grid grid-cols-3 gap-4">
                        <div>
                          <label className="text-sm font-medium block mb-2">Days</label>
                          <input
                            type="number"
                            min="0"
                            max="30"
                            value={tempCustomTimeout.days}
                            onChange={(e) => setTempCustomTimeout({ ...tempCustomTimeout, days: parseInt(e.target.value) || 0 })}
                            className="w-full px-4 py-3 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                            placeholder="0"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium block mb-2">Hours</label>
                          <input
                            type="number"
                            min="0"
                            max="23"
                            value={tempCustomTimeout.hours}
                            onChange={(e) => setTempCustomTimeout({ ...tempCustomTimeout, hours: parseInt(e.target.value) || 0 })}
                            className="w-full px-4 py-3 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                            placeholder="0"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium block mb-2">Minutes</label>
                          <input
                            type="number"
                            min="0"
                            max="59"
                            value={tempCustomTimeout.minutes}
                            onChange={(e) => setTempCustomTimeout({ ...tempCustomTimeout, minutes: parseInt(e.target.value) || 0 })}
                            className="w-full px-4 py-3 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                            placeholder="0"
                          />
                        </div>
                      </div>
                      
                      <p className="text-xs text-muted-foreground">
                        Total: {tempCustomTimeout.days} days, {tempCustomTimeout.hours} hours, {tempCustomTimeout.minutes} minutes
                      </p>
                      
                      <div className="flex gap-3 pt-4">
                        <Button
                          variant="outline"
                          className="flex-1"
                          onClick={() => setShowCustomTimeoutModal(null)}
                        >
                          Cancel
                        </Button>
                        <Button
                          className="flex-1"
                          onClick={() => {
                            setCustomTimeouts({ ...customTimeouts, [showCustomTimeoutModal]: tempCustomTimeout })
                            // Remove from roleTimeouts since we're using custom
                            const newRoleTimeouts = { ...roleTimeouts }
                            delete newRoleTimeouts[showCustomTimeoutModal as keyof typeof roleTimeouts]
                            setRoleTimeouts(newRoleTimeouts)
                            setShowCustomTimeoutModal(null)
                          }}
                        >
                          Save
                        </Button>
                      </div>
                    </div>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </ModalPortal>

            {/* Rate Limiting */}
            <div className="bg-card border border-border rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 rounded-xl bg-amber-500/10">
                  <Zap className="text-amber-500" size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Rate Limiting</h3>
                  <p className="text-sm text-muted-foreground">Prevent brute force attacks</p>
                </div>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-xl bg-secondary/30">
                  <div>
                    <p className="font-medium">Enable Rate Limiting</p>
                    <p className="text-sm text-muted-foreground">Limit login attempts to prevent attacks</p>
                  </div>
                  <button
                    onClick={() => setRateLimiting({ ...rateLimiting, enabled: !rateLimiting.enabled })}
                    className={`relative w-14 h-8 rounded-full transition-colors duration-300 ${
                      rateLimiting.enabled ? "bg-primary" : "bg-muted"
                    }`}
                  >
                    <motion.div
                      layout
                      className="absolute top-1 left-1 w-6 h-6 bg-white rounded-full shadow-md"
                      animate={{ left: rateLimiting.enabled ? 26 : 2 }}
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    />
                  </button>
                </div>
                
                {rateLimiting.enabled && (
                  <>
                    <div className="p-4 rounded-xl bg-secondary/30">
                      <label className="text-sm font-medium block mb-2">Max Login Attempts</label>
                      <input
                        type="number"
                        min="1"
                        max="20"
                        value={rateLimiting.maxAttempts}
                        onChange={(e) => setRateLimiting({ ...rateLimiting, maxAttempts: parseInt(e.target.value) || 5 })}
                        className="w-full px-4 py-3 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                      <p className="text-xs text-muted-foreground mt-2">Number of failed attempts before lockout</p>
                    </div>
                    
                    <div className="p-4 rounded-xl bg-secondary/30">
                      <label className="text-sm font-medium block mb-2">Lockout Duration (minutes)</label>
                      <input
                        type="number"
                        min="1"
                        max="1440"
                        value={rateLimiting.lockoutMinutes}
                        onChange={(e) => setRateLimiting({ ...rateLimiting, lockoutMinutes: parseInt(e.target.value) || 15 })}
                        className="w-full px-4 py-3 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                      <p className="text-xs text-muted-foreground mt-2">How long to lock out user after max attempts</p>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Employees List */}
            <div className="bg-card border border-border rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 rounded-xl bg-secondary">
                  <Users className="text-secondary-foreground" size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Employees</h3>
                  <p className="text-sm text-muted-foreground">List of system users</p>
                </div>
              </div>
              
              {employees.length > 0 ? (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {employees.map((employee) => (
                    <div key={employee.users_id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                          <User size={16} className="text-primary" />
                        </div>
                        <div>
                          <span className="font-medium">{employee.username}</span>
                          <p className="text-xs text-muted-foreground">{employee.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs px-2 py-1 rounded-full bg-secondary/50 capitalize">
                          {(employee.role || "unknown").replace("_", " ")}
                        </span>
                        <span className={`text-xs px-2 py-1 rounded-full ${(employee.status || "inactive") === 'active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {employee.status || "inactive"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-4">No employees found</p>
              )}
            </div>
            
            {/* Save Button */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={async () => {
                try {
                  const token = localStorage.getItem("token")
                  const response = await fetch("/api/settings/security", {
                    method: "POST",
                    headers: {
                      "Authorization": `Bearer ${token}`,
                      "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                      role_timeouts: roleTimeouts,
                      rate_limiting: rateLimiting,
                      branch_id: selectedBranch !== "all" ? selectedBranch : null,
                    })
                  })
                  const result = await response.json()
                  if (result.success) {
                    localStorage.setItem("bizhub-session-timeout", JSON.stringify({ 
                      timeout: sessionTimeout.timeout, 
                      customMinutes: sessionTimeout.customMinutes,
                      customDays: sessionTimeout.customDays,
                      customHours: sessionTimeout.customHours,
                      roleTimeouts,
                      customTimeouts,
                      rateLimiting,
                      selectedBranch
                    }))
                    const roleSummary = Object.entries(roleTimeouts).map(([role, mins]) => `${role}: ${mins}min`).join(', ')
                    alert(`Security settings saved!\n\nRole Timeouts: ${roleSummary || 'None configured'}\nRate Limiting: ${rateLimiting.enabled ? 'Enabled (' + rateLimiting.maxAttempts + ' attempts, ' + rateLimiting.lockoutMinutes + ' min lockout)' : 'Disabled'}`)
                  } else {
                    alert('Failed to save: ' + result.message)
                  }
                } catch (error) {
                  console.error("Failed to save security settings:", error)
                  localStorage.setItem("bizhub-session-timeout", JSON.stringify({ 
                    timeout: sessionTimeout.timeout, 
                    customMinutes: sessionTimeout.customMinutes,
                    customDays: sessionTimeout.customDays,
                    customHours: sessionTimeout.customHours,
                    roleTimeouts,
                    customTimeouts,
                    rateLimiting,
                    selectedBranch
                  }))
                  alert('Security settings saved to local storage!')
                }
              }}
              className="w-full mt-6 py-3 bg-primary text-primary-foreground rounded-lg font-semibold hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
            >
              <Save size={20} />
              Save Security Settings
            </motion.button>
          </motion.div>
        )}

        {/* Business Tab */}
        {activeTab === "business" && (
          <motion.div
            key="business"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            {/* Company Logo */}
            <div className="bg-card border border-border rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 rounded-xl bg-primary/10">
                  <ImageIcon className="text-primary" size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Company Logo</h3>
                  <p className="text-sm text-muted-foreground">Upload your company logo for branding</p>
                </div>
              </div>
              
              <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-border rounded-xl bg-secondary/20">
                {/* Logo Preview */}
                <div className="mb-6">
                  {businessLogo.logo ? (
                    <div className="relative group">
                      <img 
                        src={businessLogo.logo} 
                        alt="Company Logo" 
                        className="w-32 h-32 object-contain rounded-xl shadow-lg"
                      />
                      <div className="absolute -top-2 -right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => {
                            setBusinessLogo({ logo: null })
                            localStorage.removeItem("bizhub-company-logo")
                          }}
                          className="p-1 bg-destructive text-destructive-foreground rounded-full hover:scale-110 transition-transform"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-3">
                      <SGradientIcon size={80} />
                      <p className="text-sm text-muted-foreground">Default Logo</p>
                    </div>
                  )}
                </div>
                
                {/* Upload Button */}
                <label className="cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) {
                        const reader = new FileReader()
                        reader.onloadend = () => {
                          const result = reader.result as string
                          setBusinessLogo({ logo: result })
                          localStorage.setItem("bizhub-company-logo", result)
                        }
                        reader.readAsDataURL(file)
                      }
                    }}
                    className="hidden"
                  />
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="px-6 py-3 bg-primary text-primary-foreground rounded-lg font-semibold hover:opacity-90 transition-opacity flex items-center gap-2"
                  >
                    <Upload size={20} />
                    {businessLogo.logo ? "Change Logo" : "Upload Logo"}
                  </motion.button>
                </label>
                
                <p className="text-xs text-muted-foreground mt-4">
                  Supported formats: PNG, JPG, SVG. Max size: 2MB
                </p>
              </div>
              
              {/* Delete Logo Button */}
              {businessLogo.logo && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    setBusinessLogo({ logo: null })
                    localStorage.removeItem("bizhub-company-logo")
                  }}
                  className="w-full mt-4 py-3 bg-destructive/10 text-destructive rounded-lg font-semibold hover:bg-destructive/20 transition-colors flex items-center justify-center gap-2"
                >
                  <X size={20} />
                  Delete Logo (Revert to Default)
                </motion.button>
              )}
            </div>
          </motion.div>
        )}

        {/* Dashboard Tab - Widget Settings */}
        {activeTab === "dashboard" && (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="bg-card border border-border rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 rounded-xl bg-primary/10">
                  <LayoutDashboard className="text-primary" size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Dashboard Widgets</h3>
                  <p className="text-sm text-muted-foreground">Enable or disable widgets for each role</p>
                </div>
              </div>

              <div className="space-y-6">
                {[
                  { role: "admin", label: "Admin", description: "Full access to all widgets" },
                  { role: "manager", label: "Manager", description: "Management dashboard view" },
                  { role: "accountant", label: "Accountant", description: "Financial overview widgets" },
                  { role: "procurement", label: "Procurement", description: "Procurement & purchasing widgets" },
                  { role: "inventory_staff", label: "Inventory Staff", description: "Stock & inventory widgets" },
                  { role: "cashier", label: "Cashier", description: "Sales & transaction widgets" },
                ].map((roleConfig) => (
                  <div key={roleConfig.role} className="border border-border rounded-xl p-4">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h4 className="font-medium">{roleConfig.label}</h4>
                        <p className="text-sm text-muted-foreground">{roleConfig.description}</p>
                      </div>
                      <button
                        onClick={() => {
                          const current = dashboardWidgets[roleConfig.role] || {}
                          setDashboardWidgets({
                            ...dashboardWidgets,
                            [roleConfig.role]: { ...current, enabled: !current.enabled }
                          })
                        }}
                        className={`relative w-14 h-8 rounded-full transition-colors duration-300 ${
                          dashboardWidgets[roleConfig?.role]?.enabled !== false ? "bg-primary" : "bg-muted"
                        }`}
                      >
                        <motion.div
                          layout
                          className="absolute top-1 left-1 w-6 h-6 bg-white rounded-full shadow-md"
                          animate={{ left: dashboardWidgets[roleConfig?.role]?.enabled !== false ? 26 : 2 }}
                          transition={{ type: "spring", stiffness: 500, damping: 30 }}
                        />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {[
                        { key: "recentSales", label: "Recent Sales" },
                        { key: "topProducts", label: "Top Products" },
                        { key: "lowStock", label: "Low Stock Alert" },
                        { key: "activityFeed", label: "Activity Feed" },
                        { key: "revenueChart", label: "Revenue Chart" },
                        { key: "inventorySummary", label: "Inventory Summary" },
                        { key: "purchaseRequests", label: "Purchase Requests" },
                        { key: "quickActions", label: "Quick Actions" },
                      ].map((widget) => (
                        <label
                          key={widget.key}
                          className="flex items-center gap-2 p-2 rounded-lg hover:bg-secondary/30 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={dashboardWidgets[roleConfig?.role]?.[widget.key] ?? true}
                            onChange={(e) => {
                              setDashboardWidgets({
                                ...dashboardWidgets,
                                [roleConfig?.role]: {
                                  ...dashboardWidgets[roleConfig?.role],
                                  [widget.key]: e.target.checked
                                }
                              })
                            }}
                            className="rounded border-border text-primary focus:ring-primary"
                          />
                          <span className="text-sm">{widget.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={async () => {
                try {
                  const token = localStorage.getItem("token")
                  const response = await fetch("/api/settings/dashboard-widgets", {
                    method: "POST",
                    headers: {
                      "Authorization": `Bearer ${token}`,
                      "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ role_widgets: dashboardWidgets })
                  })
                  const result = await response.json()
                  if (result.success) {
                    localStorage.setItem("bizhub-dashboard-widgets", JSON.stringify(dashboardWidgets))
                    alert("Dashboard widget settings saved!")
                  } else {
                    alert("Failed to save: " + result.message)
                  }
                } catch (error) {
                  console.error("Failed to save widget settings:", error)
                  localStorage.setItem("bizhub-dashboard-widgets", JSON.stringify(dashboardWidgets))
                  alert("Dashboard widget settings saved locally!")
                }
              }}
              className="w-full py-4 bg-gradient-to-r from-primary via-secondary to-accent text-primary-foreground rounded-xl font-semibold hover:shadow-xl hover:shadow-primary/25 transition-all duration-300 flex items-center justify-center gap-2"
            >
              <Save size={20} />
              Save Dashboard Settings
            </motion.button>
          </motion.div>
        )}
      </div>
    </div>
  )
}
