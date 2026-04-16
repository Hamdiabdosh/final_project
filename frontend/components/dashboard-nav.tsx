 "use client"

import Link from "@/src/lib/next-link"
import { usePathname } from "@/src/lib/next-navigation"
import { getUser } from "@/lib/auth"
import { motion, AnimatePresence } from "framer-motion"
import { useEffect, useState, useRef } from "react"
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Receipt,
  BarChart3,
  Users,
  Shield,
  Bell,
  Warehouse,
  Settings,
  Lightbulb,
  ChevronUp,
  RefreshCw,
  AlertTriangle,
  ArrowLeftRight,
  Calculator,
  Building2,
  Settings2,
  UserCheck,
  Activity,
  History,
} from "lucide-react"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  useSidebar,
} from "@/components/ui/sidebar"

interface NavItem {
  icon: React.ComponentType<{ className?: string }>
  label: string
  href: string
  description?: string
  dropdown?: NavItem[]
  children?: NavItem[]
}

interface NavGroup {
  title: string
  items: NavItem[]
}

interface DashboardNavProps {
  sidebarStyle?: string
}

const navGroups = [
  {
    title: "Overview",
    items: [
      { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard", description: "Business overview" },
      { icon: BarChart3, label: "Reports", href: "/dashboard/reports", description: "Analytics & insights" },
    ],
  },
  {
    title: "Accounting",
    items: [
      { icon: Calculator, label: "Purchase Requests", href: "/dashboard/purchase-requests", description: "Manage inventory purchases" },
      { icon: ShoppingCart, label: "Procurement Orders", href: "/dashboard/procurement-orders", description: "Place supplier orders" },
      { icon: Receipt, label: "Accountant Payments", href: "/dashboard/accountant-payments", description: "Pay and post receipts" },
      { icon: Receipt, label: "Accountant", href: "/dashboard/accountant", description: "Financial management" },
    ],
  },
  {
    title: "Operations",
    items: [
      { icon: ShoppingCart, label: "Sales", href: "/dashboard/sales", description: "Sales management" },
      { icon: Package, label: "Products", href: "/dashboard/products", description: "Product catalog" },
      { icon: Settings2, label: "Attributes", href: "/dashboard/product-attributes", description: "Product variants" },
      { icon: Building2, label: "Suppliers", href: "/dashboard/suppliers", description: "Supplier management" },
      { icon: UserCheck, label: "Customers", href: "/dashboard/customers", description: "Customer management" },
      { 
        icon: BarChart3, 
        label: "Inventory", 
        href: "/dashboard/inventory", 
        description: "Stock management", 
        dropdown: [
          { label: "Stock Overview", href: "/dashboard/inventory", icon: Warehouse },
          { label: "Stock Transfer", href: "/dashboard/inventory/transfer", icon: ArrowLeftRight },
          { label: "Receive Stock", href: "/dashboard/inventory/receive", icon: Package },
          { label: "Movement History", href: "/dashboard/inventory/movements", icon: RefreshCw },
          { label: "Issues Report", href: "/dashboard/inventory/issues", icon: AlertTriangle },
        ]
      },
      { icon: Receipt, label: "Expenses", href: "/dashboard/expenses", description: "Cost tracking" },
    ],
  },
  {
    title: "Management",
    items: [
      { icon: Users, label: "Employees", href: "/dashboard/employees", description: "Team management" },
      { icon: Building2, label: "Branches", href: "/dashboard/branches", description: "Branch management" },
      { icon: Shield, label: "Permissions", href: "/dashboard/permissions", description: "Access control" },
      { icon: Bell, label: "Notifications", href: "/dashboard/notifications", description: "System alerts" },
      { icon: Activity, label: "Audit Logs", href: "/dashboard/audit-logs", description: "System activity tracking" },
      { icon: History, label: "Login History", href: "/dashboard/login-history", description: "User login tracking" },
    ],
  },
  {
    title: "Innovation",
    items: [
      { icon: Lightbulb, label: "Ideas & Plans", href: "/dashboard/ideas", description: "Creative workspace" },
    ],
  },
]

const ADMIN_ALLOWED_PATHS = [
  "/dashboard",
  "/dashboard/reports",
  "/dashboard/purchase-requests",
  "/dashboard/procurement-orders",
  "/dashboard/accountant-payments",
  "/dashboard/accountant",
  "/dashboard/sales",
  "/dashboard/products",
  "/dashboard/product-attributes",
  "/dashboard/suppliers",
  "/dashboard/customers",
  "/dashboard/inventory",
  "/dashboard/inventory/transfer",
  "/dashboard/expenses",
  "/dashboard/employees",
  "/dashboard/branches",
  "/dashboard/permissions",
  "/dashboard/notifications",
  "/dashboard/ideas",
"/dashboard/settings",
  "/dashboard/audit-logs",
  "/dashboard/login-history",
]

const PAGE_PERMISSION_BY_PATH: Record<string, string> = {
  "/dashboard": "page_dashboard",
  "/dashboard/reports": "page_reports",
  "/dashboard/purchase-requests": "page_purchase_requests",
  "/dashboard/procurement-orders": "page_purchase_requests",
  "/dashboard/accountant-payments": "page_accountant",
  "/dashboard/accountant": "page_accountant",
  "/dashboard/sales": "page_sales",
  "/dashboard/products": "page_products",
  "/dashboard/product-attributes": "page_product_attributes",
  "/dashboard/suppliers": "page_suppliers",
  "/dashboard/customers": "page_customers",
  "/dashboard/inventory": "page_inventory",
  "/dashboard/inventory/transfer": "page_inventory",
  "/dashboard/expenses": "page_expenses",
  "/dashboard/employees": "page_employees",
  "/dashboard/branches": "page_branches",
  "/dashboard/permissions": "page_permissions",
  "/dashboard/notifications": "page_notifications",
  "/dashboard/ideas": "page_ideas",
  "/dashboard/settings": "page_settings",
  "/dashboard/audit-logs": "page_audit_logs",
}

function AppSidebar({ sidebarStyle: propStyle }: DashboardNavProps) {
  const pathname = usePathname()
  const { state, toggleSidebar } = useSidebar()
  const [mounted, setMounted] = useState(false)
  const [sidebarStyle, setSidebarStyle] = useState("default")
  const [permissionKeys, setPermissionKeys] = useState<string[]>([])
  const [permissionsLoaded, setPermissionsLoaded] = useState(false)
  const user = getUser() as any
  const userRole = String(user?.role || "").toLowerCase()
  const isLimitedAdmin = userRole === "admin"

  useEffect(() => {
    setMounted(true)
    // Load sidebar style from localStorage
    const loadAppearance = () => {
      const savedAppearance = localStorage.getItem("bizhub-appearance")
      if (savedAppearance) {
        try {
          const parsed = JSON.parse(savedAppearance)
          setSidebarStyle(parsed.sidebarStyle || "default")
        } catch (e) {
          console.error("Error parsing appearance:", e)
        }
      }
    }
    
    loadAppearance()
    
    // Listen for localStorage changes (when settings are saved in another tab/window)
    window.addEventListener('storage', loadAppearance)
    
    // Also check periodically for changes in same window
    const interval = setInterval(loadAppearance, 1000)
    
    return () => {
      window.removeEventListener('storage', loadAppearance)
      clearInterval(interval)
    }
  }, [])

  useEffect(() => {
    const fetchPermissions = async () => {
      try {
        const token = localStorage.getItem("token")
        const response = await fetch("http://localhost:5000/api/permissions/me", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
        if (!response.ok) return
        const result = await response.json()
        setPermissionKeys(result?.data?.permissionKeys || [])
      } catch (error) {
        console.error("Failed to fetch permissions:", error)
      } finally {
        setPermissionsLoaded(true)
      }
    }

    const handlePermissionsChange = () => {
      fetchPermissions()
    }

    fetchPermissions()
    window.addEventListener("bizhub-permissions-changed", handlePermissionsChange)
    return () => window.removeEventListener("bizhub-permissions-changed", handlePermissionsChange)
  }, [])

  // Use prop style if provided, otherwise use state
  const currentStyle = propStyle || sidebarStyle

  const isCollapsed = state === "collapsed"
const hasPagePermission = (href: string) => {
    // Allow certain pages for everyone for testing
    if (
      href === "/dashboard/purchase-requests" ||
      href === "/dashboard/procurement-orders" ||
      href === "/dashboard/accountant-payments" ||
      href === "/dashboard/product-attributes" ||
      href === "/dashboard/customers" ||
      href === "/dashboard/audit-logs" ||
      href === "/dashboard/login-history"
    ) {
      return true
    }
    const matchedEntry = Object.entries(PAGE_PERMISSION_BY_PATH)
      .sort((a, b) => b[0].length - a[0].length)
      .find(([path]) => href === path || href.startsWith(`${path}/`))
    if (!matchedEntry) return true
    const requiredKey = matchedEntry[1]
    return permissionKeys.includes(requiredKey)
  }

  const visibleNavGroups = isLimitedAdmin
    ? navGroups
        .map((group) => ({
          ...group,
          items: group.items.filter((item) =>
            ADMIN_ALLOWED_PATHS.some((allowed) => item.href === allowed || item.href.startsWith(`${allowed}/`)) &&
            (!permissionsLoaded || hasPagePermission(item.href))
          ),
        }))
        .filter((group) => group.items.length > 0)
    : navGroups
        .map((group) => ({
          ...group,
          items: group.items.filter((item) => hasPagePermission(item.href)),
        }))
        .filter((group) => group.items.length > 0)

  const collapsedNavItems = visibleNavGroups.flatMap((group) => group.items)
  const collapsedTopItems = collapsedNavItems.slice(0, 2)
  const collapsedMainItems = collapsedNavItems.slice(2)

  // Get style-specific classes - Always use modern fintech style
  const getSidebarClass = () => {
    // Always use modern fintech gray style with cylinder shadow when collapsed
    const baseClass = `bg-[#F5F6F8] dark:bg-slate-900 border-transparent dark:border-slate-700 ${
      isCollapsed ? "ml-0 mr-2 my-0 rounded-none border-none shadow-none" : "rounded-2xl mx-2 my-4"
    }`
    // Add cylinder shadow effect when collapsed
    if (isCollapsed) {
      return baseClass
    }
    return baseClass
  }

  const getHeaderClass = () => {
    switch (currentStyle) {
      case "gradient":
        return "border-white/20"
      case "double":
        return "border-slate-700"
      case "split":
        return "bg-gradient-to-r from-primary to-secondary border-transparent"
      case "floating":
        return "border-slate-200/60 dark:border-slate-700/50"
      default:
        return "border-slate-200/60 dark:border-slate-700/50"
    }
  }

  const getFooterClass = () => {
    switch (currentStyle) {
      case "gradient":
        return "border-white/20"
      case "double":
        return "border-slate-700"
      case "split":
        return "border-slate-800"
      case "floating":
        return "border-slate-200/60 dark:border-slate-700/50"
      default:
        return "border-slate-200/60 dark:border-slate-700/50"
    }
  }

  const getGroupLabelClass = () => {
    switch (currentStyle) {
      case "gradient":
        return "text-white/70"
      case "double":
        return "text-slate-400"
      case "split":
        return "text-slate-400"
      default:
        return "text-slate-400 dark:text-slate-500"
    }
  }

  const getNavItemClass = (isActive: boolean) => {
    switch (currentStyle) {
      case "gradient":
        return isActive
          ? "bg-white/20 dark:bg-slate-800/80 text-white"
          : "text-white/80 hover:bg-white/10 dark:hover:bg-slate-800/60"
      case "double":
        return isActive
          ? "bg-slate-700/80 text-white"
          : "text-slate-300 hover:bg-slate-700/60"
      case "split":
        return isActive
          ? "bg-slate-800/90 text-white"
          : "text-slate-300 hover:bg-slate-800/70"
      case "glass":
        return isActive
          ? "bg-white/20 dark:bg-slate-800/70"
          : "hover:bg-white/10 dark:hover:bg-slate-800/50"
      default:
        return isActive
          ? "bg-slate-100 dark:bg-slate-800/50"
          : "hover:bg-slate-100 dark:hover:bg-slate-800/50"
    }
  }

  const getIconClass = (isActive: boolean) => {
    switch (currentStyle) {
      case "gradient":
      case "double":
      case "split":
        return isActive
          ? "bg-black text-white dark:bg-blue-500 dark:text-white"
          : "bg-slate-700/50 text-white/70"
      default:
        return isActive
          ? "bg-black text-white dark:bg-blue-500 dark:text-white"
          : "bg-white text-slate-600 ring-1 ring-slate-200 group-hover:bg-black group-hover:text-white dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700 dark:group-hover:bg-blue-500 dark:group-hover:text-white"
    }
  }

  const getTextClass = (isActive: boolean) => {
    switch (currentStyle) {
      case "gradient":
      case "double":
      case "split":
        return isActive ? "text-white" : "text-white/80"
      default:
        return isActive
          ? "text-slate-900 dark:text-white"
          : "text-slate-700 dark:text-slate-300"
    }
  }

  // Don't render until mounted to avoid hydration mismatch
  if (!mounted) {
    return (
      <Sidebar
        variant="sidebar"
        collapsible="icon"
        className="bg-slate-50/50 dark:bg-slate-900/50 border-r border-slate-200/60 dark:border-slate-700/50 h-screen sticky top-0 transition-all duration-300"
        style={{
          '--sidebar-width': '280px',
          '--sidebar-width-icon': '72px',
        } as React.CSSProperties}
      >
        <SidebarHeader className="h-16 px-4 flex items-center justify-center">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary via-secondary to-accent flex items-center justify-center shadow-lg">
            <span className="text-white font-bold text-lg drop-shadow-md">S</span>
          </div>
        </SidebarHeader>
      </Sidebar>
    )
  }

  return (
    <Sidebar
      variant="sidebar"
      collapsible="icon"
      className={`relative z-20 ${isCollapsed ? 'overflow-visible' : 'overflow-hidden'} h-screen sticky top-0 transition-all duration-300 ${getSidebarClass()}`}
      style={{
        '--sidebar-width': '280px',
        '--sidebar-width-icon': '72px',
      } as React.CSSProperties}
    >
      <SidebarHeader className={`h-16 px-4 pt-4 flex items-center ${isCollapsed ? "justify-start border-b-0 px-2 overflow-visible" : `justify-start border-b ${getHeaderClass()}`}`}>
        {/* Full logo - visible only when expanded */}
        <div className={`flex items-center gap-3 transition-all duration-300 ${
          isCollapsed ? 'opacity-0 w-0 overflow-hidden' : 'opacity-100'
        }`}>
          <div className="flex items-center px-1">
            <div className="flex h-12 min-w-[170px] items-center rounded-full border border-slate-200 bg-white px-2 pr-4 shadow-[0_10px_24px_rgba(15,23,42,0.14)] dark:border-slate-700 dark:bg-slate-800 dark:shadow-[0_10px_24px_rgba(2,6,23,0.40)]">
              <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary via-secondary to-accent text-white shadow-[0_6px_14px_rgba(59,130,246,0.2)] ring-1 ring-slate-200 dark:ring-slate-700">
                <span className="text-[17px] font-extrabold leading-none drop-shadow-md">S</span>
              </div>
              <span className="ml-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                Sami General Trading
              </span>
            </div>
          </div>
        </div>
        
        {/* Condensed logo - visible only when collapsed */}
        <div className={`transition-all duration-300 ${
          isCollapsed ? 'opacity-100' : 'opacity-0 w-0 overflow-hidden'
        }`}>
          <div className="flex items-center px-1">
            <div className="flex h-12 min-w-[170px] items-center rounded-full border border-slate-200 bg-white px-2 pr-4 shadow-[0_10px_24px_rgba(15,23,42,0.14)] dark:border-slate-700 dark:bg-slate-800 dark:shadow-[0_10px_24px_rgba(2,6,23,0.40)]">
              <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary via-secondary to-accent text-white shadow-[0_6px_14px_rgba(59,130,246,0.2)] ring-1 ring-slate-200 dark:ring-slate-700">
                <span className="text-[17px] font-extrabold leading-none drop-shadow-md">S</span>
              </div>
              <span className="ml-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                Sami General Trading
              </span>
            </div>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className={isCollapsed ? "overflow-visible px-2 pt-3 pb-2" : "px-2 py-4"}>
        {isCollapsed ? (
          <div className="flex h-full flex-col">
            {/* First capsule with Dashboard and Reports icons - with collapse button on right edge */}
            <div className="relative mb-3">
              <div className="rounded-full border border-slate-200 bg-white py-1 shadow-[0_10px_24px_rgba(15,23,42,0.08)] dark:border-slate-700 dark:bg-slate-800/65 dark:shadow-none">
                {collapsedTopItems.map((item) => (
                  <NavItemComponent
                    key={item.href}
                    item={item}
                    isCollapsed={isCollapsed}
                    pathname={pathname}
                    currentStyle={currentStyle}
                  />
                ))}
              </div>
              {/* Collapse/Expand button on the right edge of the first capsule */}
              <button
                onClick={toggleSidebar}
                aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                className="group absolute right-0 top-1/2 z-20 -translate-y-1/2 translate-x-1/2 rounded-full border border-slate-200 bg-white p-1.5 text-slate-500 shadow-[0_8px_18px_rgba(15,23,42,0.12)] transition-all duration-200 hover:bg-slate-50 hover:text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <ChevronUp className={`h-4 w-4 ${isCollapsed ? 'rotate-90' : '-rotate-90'}`} />
                <div className="pointer-events-none absolute left-full top-1/2 z-[60] ml-2 -translate-y-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-xs text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 dark:bg-slate-100 dark:text-slate-900">
                  {isCollapsed ? "Expand" : "Collapse"}
                </div>
              </button>
            </div>
            <div className="rounded-full border border-slate-200 bg-white py-1 shadow-[0_10px_24px_rgba(15,23,42,0.08)] dark:border-slate-700 dark:bg-slate-800/65 dark:shadow-none">
              {collapsedMainItems.map((item) => (
                <NavItemComponent
                  key={item.href}
                  item={item}
                  isCollapsed={isCollapsed}
                  pathname={pathname}
                  currentStyle={currentStyle}
                />
              ))}
            </div>
            <div className="flex-1" />
          </div>
        ) : (
          visibleNavGroups.map((group) => (
            <SidebarGroup key={group.title} className="mb-4">
              <SidebarGroupLabel className={`text-xs font-semibold uppercase tracking-wider px-3 mb-2 transition-opacity duration-300 ${getGroupLabelClass()}`}>
                {group.title}
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <div className="space-y-1">
                  {group.items.map((item) => (
                    <NavItemComponent 
                      key={item.href} 
                      item={item} 
                      isCollapsed={isCollapsed} 
                      pathname={pathname}
                      currentStyle={currentStyle}
                    />
                  ))}
                </div>
              </SidebarGroupContent>
            </SidebarGroup>
          ))
        )}
      </SidebarContent>

      <SidebarFooter className={isCollapsed ? "p-2 pb-3" : `border-t p-2 ${getFooterClass()}`}>
        {isCollapsed ? (
          <div className="rounded-full border border-slate-200 bg-white py-1 shadow-[0_10px_24px_rgba(15,23,42,0.08)] dark:border-slate-700 dark:bg-slate-800/65 dark:shadow-none">
            <Link href="/dashboard/settings" aria-label="Settings">
              <div className="group relative flex items-center justify-center py-1 transition-all duration-200">
                <motion.div
                  className={`relative flex h-10 w-10 items-center justify-center rounded-full transition-all duration-300 ${
                    pathname === "/dashboard/settings"
                      ? "bg-black text-white dark:bg-blue-500 dark:text-white"
                      : "bg-white text-slate-600 ring-1 ring-slate-200 shadow-sm dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
                  }`}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Settings className="h-5 w-5" />
                </motion.div>
                <div className="pointer-events-none absolute left-full top-1/2 z-[60] ml-2 -translate-y-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-xs text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 dark:bg-slate-100 dark:text-slate-900">
                  Settings
                </div>
              </div>
            </Link>
            <button
              onClick={toggleSidebar}
              aria-label="Expand sidebar"
              className="group relative flex w-full items-center justify-center py-1"
            >
              <motion.div
                className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-600 ring-1 ring-slate-200 shadow-sm transition-all duration-300 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <ChevronUp className="h-4 w-4 rotate-90" />
              </motion.div>
              <div className="pointer-events-none absolute left-full top-1/2 z-[60] ml-2 -translate-y-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-xs text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 dark:bg-slate-100 dark:text-slate-900">
                Expand
              </div>
            </button>
          </div>
        ) : (
          <>
            <Link href="/dashboard/settings" aria-label="Settings">
              <div
                className={`group relative flex items-center transition-all duration-200 relative h-10 px-3 rounded-lg ${getNavItemClass(pathname === "/dashboard/settings")}`}
              >
                <motion.div
                  className={`relative flex items-center justify-center transition-all duration-300 w-8 h-8 mr-3 ${getIconClass(pathname === "/dashboard/settings")} rounded-full`}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Settings className="h-4 w-4" />
                </motion.div>
                <span className={`text-sm font-medium transition-all duration-300 opacity-100 ${getTextClass(pathname === "/dashboard/settings")}`}>
                  Settings
                </span>
                <div className="pointer-events-none absolute left-full top-1/2 z-[60] ml-2 -translate-y-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-xs text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 dark:bg-slate-100 dark:text-slate-900">
                  Settings
                </div>
              </div>
            </Link>
          <button
            onClick={toggleSidebar}
            aria-label="Collapse sidebar"
            className={`group relative mt-1 flex h-10 w-full items-center rounded-lg px-3 transition-all duration-200 ${getNavItemClass(false)}`}
          >
            <motion.div
              className="mr-3 flex h-8 w-8 items-center justify-center rounded-full bg-slate-200/60 text-slate-600 transition-all duration-300 dark:bg-slate-700/50 dark:text-slate-400"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <ChevronUp className="h-4 w-4 -rotate-90" />
            </motion.div>
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Collapse</span>
            <div className="pointer-events-none absolute left-full top-1/2 z-[60] ml-2 -translate-y-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-xs text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 dark:bg-slate-100 dark:text-slate-900">
              Collapse
            </div>
          </button>
          </>
        )}
      </SidebarFooter>
    </Sidebar>
  )
}

// NavItemComponent for handling expandable dropdowns
function NavItemComponent({ 
  item, 
  isCollapsed, 
  pathname, 
  currentStyle
}: {
  item: NavItem
  isCollapsed: boolean
  pathname: string
  currentStyle: string
}) {
  const [isExpanded, setIsExpanded] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const hasDropdown = item.dropdown && item.dropdown.length > 0
  const routeMatches = (href: string) => pathname === href || pathname.startsWith(href + "/")
  const hasActiveDescendant = (node: NavItem): boolean =>
    Boolean(node.dropdown?.some((child) => routeMatches(child.href) || hasActiveDescendant(child)))
  
  const isActive = routeMatches(item.href)
  const isChildActive = Boolean(hasDropdown && hasActiveDescendant(item))
  const shouldExpand = isActive || isChildActive || isExpanded

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsExpanded(false)
      }
    }
    
    if (isExpanded) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isExpanded])

  // Toggle expand on click (doesn't prevent navigation for items with dropdown)
  const toggleExpand = (e: React.MouseEvent) => {
    if (hasDropdown) {
      e.preventDefault()
      e.stopPropagation()
      setIsExpanded(!isExpanded)
    }
    // For items without dropdown, navigation happens normally via Link
  }

  const Icon = item.icon

  // Style classes
  const getNavItemClassLocal = (isActive: boolean) => {
    switch (currentStyle) {
      case "gradient":
        return isActive
          ? "bg-white/20 dark:bg-slate-800/80 text-white"
          : "text-white/80 hover:bg-white/10 dark:hover:bg-slate-800/60"
      case "double":
        return isActive
          ? "bg-slate-700/80 text-white"
          : "text-slate-300 hover:bg-slate-700/60"
      case "split":
        return isActive
          ? "bg-slate-800/90 text-white"
          : "text-slate-300 hover:bg-slate-800/70"
      case "glass":
        return isActive
          ? "bg-white/20 dark:bg-slate-800/70"
          : "hover:bg-white/10 dark:hover:bg-slate-800/50"
      default:
        return isActive
          ? "bg-slate-100 dark:bg-slate-800/50"
          : "hover:bg-slate-100 dark:hover:bg-slate-800/50"
    }
  }

  const getIconClassLocal = (isActive: boolean) => {
    switch (currentStyle) {
      case "gradient":
      case "double":
      case "split":
        return isActive
          ? "bg-black text-white dark:bg-blue-500 dark:text-white"
          : "bg-slate-700/50 text-white/70"
      default:
        return isActive
          ? "bg-black text-white dark:bg-blue-500 dark:text-white"
          : "bg-white text-slate-600 ring-1 ring-slate-200 group-hover:bg-black group-hover:text-white dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700 dark:group-hover:bg-blue-500 dark:group-hover:text-white"
    }
  }

  const getTextClassLocal = (isActive: boolean) => {
    switch (currentStyle) {
      case "gradient":
      case "double":
      case "split":
        return isActive ? "text-white" : "text-white/80"
      default:
        return isActive
          ? "text-slate-900 dark:text-white"
          : "text-slate-700 dark:text-slate-300"
    }
  }

  if (isCollapsed) {
    return (
      <div ref={dropdownRef} className="relative">
        <Link href={item.href} aria-label={item.label}>
          <div className="group flex items-center justify-center py-1">
            <motion.div
              className={`relative flex h-10 w-10 items-center justify-center rounded-full transition-all duration-200 ${
                isActive || isChildActive
                  ? "bg-black text-white dark:bg-blue-500 dark:text-white"
                  : "bg-white text-slate-600 ring-1 ring-slate-200 shadow-[0_6px_14px_rgba(15,23,42,0.12)] group-hover:bg-black group-hover:text-white dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700 dark:group-hover:bg-blue-500 dark:group-hover:text-white"
              } shadow-sm`}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
            >
              <Icon className="h-4 w-4" />
            </motion.div>
            <div className="pointer-events-none absolute left-full top-1/2 z-[60] ml-2 -translate-y-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-xs text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 dark:bg-slate-100 dark:text-slate-900">
              {item.label}
            </div>
          </div>
        </Link>
      </div>
    )
  }

  return (
    <div ref={dropdownRef} className="relative nav-item-container">
      <Link href={hasDropdown ? "#" : item.href}>
        <div
          className={`group flex items-center transition-all duration-200 relative ${
            hasDropdown ? "h-auto py-2" : "h-10"
          } px-3 rounded-lg ${getNavItemClassLocal(isActive || isChildActive)}`}
          onClick={toggleExpand}
        >
            <motion.div
              className={`relative flex items-center justify-center transition-all duration-300 ${
                isCollapsed ? "w-[50px] h-[50px] shadow-xl shadow-slate-300/40 dark:shadow-slate-700/40" : "w-8 h-8 mr-3"
            } ${getIconClassLocal(isActive || isChildActive)} rounded-full shrink-0`}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
            <Icon className={`transition-all duration-300 ${
              isCollapsed ? "h-5 w-5" : "h-4 w-4"
            }`} />
          </motion.div>
          
          <div className={`flex flex-col gap-0.5 flex-1 min-w-0 transition-all duration-300 ${
            isCollapsed ? "opacity-0 w-0 overflow-hidden" : "opacity-100"
          }`}>
            <span className={`text-sm font-medium transition-colors truncate ${getTextClassLocal(isActive || isChildActive)}`}>
              {item.label}
            </span>
            {item.description && (
              <span className={`text-xs transition-colors truncate ${
                currentStyle === "gradient" || currentStyle === "double" || currentStyle === "split"
                  ? "text-white/60"
                  : "text-slate-500 dark:text-slate-400"
              }`}>
                {item.description}
              </span>
            )}
          </div>
          
          {/* Chevron indicator for expandable items - ChevronUp when expanded, ChevronDown when collapsed */}
          {hasDropdown && (
            <motion.div
              className={`ml-auto shrink-0 ${
                currentStyle === "gradient" || currentStyle === "double" || currentStyle === "split"
                  ? "text-white/60"
                  : "text-slate-400"
              }`}
              animate={{ rotate: shouldExpand ? 0 : -180 }}
              transition={{ duration: 0.2 }}
            >
              <ChevronUp className="h-4 w-4" />
            </motion.div>
          )}
          
          {isActive && !hasDropdown && (
            <motion.div
              layoutId="activeIndicator"
              className={`absolute right-0 w-1 rounded-l-full ${
                currentStyle === "gradient" || currentStyle === "double" || currentStyle === "split"
                  ? "bg-white"
                  : "bg-gradient-to-b from-primary to-secondary"
              }`}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              style={{ height: "24px", top: "50%", transform: "translateY(-50%)" }}
            />
          )}
        </div>
      </Link>
      
      {/* Expandable Dropdown - Modern clean design */}
      <AnimatePresence>
        {hasDropdown && shouldExpand && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="overflow-hidden ml-4"
          >
            {/* Modern dropdown container - clean without tree lines */}
            {/* Tree Design Dropdown */}
            <div className="overflow-hidden ml-4">
              <div className="ml-4 pl-4 border-l border-slate-200/50 dark:border-slate-700/50 py-1 space-y-0.5">
                {item.dropdown!.map((child) => {
                  const ChildIcon = child.icon
                  const isChildActive = Boolean(routeMatches(child.href) || hasActiveDescendant(child))
                  
                  return (
                    <Link key={child.href} href={child.href}>
                      <motion.div
                        whileHover={{ x: 4 }}
                        className={`group flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200 relative ${
                          isChildActive 
                            ? "bg-primary/10 text-primary dark:text-primary-foreground"
                            : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-200"
                        }`}
                      >
                        {/* Active indicator bar */}
                        {isChildActive && (
                          <motion.div
                            layoutId="activeIndicator"
                            className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-4 rounded-full bg-primary"
                          />
                        )}
                        
                        <ChildIcon className={`h-4 w-4 flex-shrink-0 ${isChildActive ? 'text-primary' : 'text-slate-400 dark:text-slate-500'}`} />
                        <span className="text-sm font-medium truncate">{child.label}</span>
                      </motion.div>
                    </Link>
                  )
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}


export default function DashboardNav({ sidebarStyle }: DashboardNavProps) {
  return <AppSidebar sidebarStyle={sidebarStyle} />
}
