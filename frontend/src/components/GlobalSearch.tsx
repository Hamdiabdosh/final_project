"use client"

import { useState, useEffect, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { Search, X, FileText, Users, Package, Building2, ShoppingCart, ChevronRight } from "lucide-react"
import { getAuthToken } from "@/lib/auth"
import { searchEntities, QuickSearchResult } from "@/lib/search"

interface GlobalSearchProps {
  onClose?: () => void
}

export default function GlobalSearch({ onClose }: GlobalSearchProps) {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<{
    purchase_requests: any[]
    suppliers: any[]
    products: any[]
    customers: any[]
    employees: any[]
  } | null>(null)
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    const searchTimeout = setTimeout(async () => {
      if (query.length >= 2) {
        setLoading(true)
        try {
          const data = await searchEntities(query)
          setResults(data)
          
          // Set initial active tab if results exist
          if (!activeTab) {
            const tabs = ['purchase_requests', 'suppliers', 'products', 'customers', 'employees']
            for (const tab of tabs) {
              if (data[tab]?.length > 0) {
                setActiveTab(tab)
                break
              }
            }
          }
        } catch (error) {
          console.error("Search error:", error)
        } finally {
          setLoading(false)
        }
      } else {
        setResults(null)
        setActiveTab(null)
      }
    }, 300)

    return () => clearTimeout(searchTimeout)
  }, [query])

  const handleResultClick = (type: string, id: number) => {
    switch (type) {
      case 'purchase_requests':
        navigate(`/dashboard/purchase-orders/${id}/lifecycle`)
        break
      case 'suppliers':
        navigate(`/dashboard/suppliers`)
        break
      case 'products':
        navigate(`/dashboard/products`)
        break
      case 'customers':
        navigate(`/dashboard/customers`)
        break
      case 'employees':
        navigate(`/dashboard/employees`)
        break
    }
    onClose?.()
  }

  const tabs = [
    { key: 'purchase_requests', label: 'Purchase Requests', icon: ShoppingCart },
    { key: 'suppliers', label: 'Suppliers', icon: Building2 },
    { key: 'products', label: 'Products', icon: Package },
    { key: 'customers', label: 'Customers', icon: Users },
    { key: 'employees', label: 'Employees', icon: FileText },
  ]

  const currentResults = activeTab && results ? results[activeTab] : []

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-2xl rounded-xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-700" onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-700 p-4">
          <Search className="h-5 w-5 text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search purchase requests, suppliers, products..."
            className="flex-1 bg-transparent text-slate-900 dark:text-white outline-none placeholder:text-slate-400"
          />
          {query && (
            <button onClick={() => setQuery("")} className="text-slate-400 hover:text-slate-600">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {query.length >= 2 && (
          <div className="flex flex-col max-h-[60vh]">
            <div className="flex gap-1 border-b border-slate-200 dark:border-slate-700 p-2 overflow-x-auto">
              {tabs.map(tab => {
                const count = results?.[tab.key]?.length || 0
                return (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm whitespace-nowrap transition-colors ${
                      activeTab === tab.key
                        ? "bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300"
                        : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                    }`}
                  >
                    <tab.icon className="h-4 w-4" />
                    {tab.label}
                    {count > 0 && (
                      <span className="ml-1 rounded-full bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 text-xs">
                        {count}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>

            <div className="overflow-y-auto p-2">
              {loading ? (
                <div className="p-8 text-center text-slate-500">
                  <div className="animate-spin h-6 w-6 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-2" />
                  Searching...
                </div>
              ) : currentResults.length > 0 ? (
                <div className="space-y-1">
                  {currentResults.map((item: any) => (
                    <button
                      key={item.purchase_request_id || item.supplier_id || item.product_id || item.customer_id || item.users_id}
                      onClick={() => handleResultClick(activeTab, item.purchase_request_id || item.supplier_id || item.product_id || item.customer_id || item.users_id)}
                      className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                    >
                      <div>
                        <div className="font-medium text-slate-900 dark:text-white">
                          {item.request_number || item.name || item.username || item.title}
                        </div>
                        <div className="text-sm text-slate-500">
                          {item.supplier_name || item.email || item.sku || item.phone || item.status}
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-slate-500">
                  No results found for "{query}"
                </div>
              )}
            </div>
          </div>
        )}

        {query.length < 2 && (
          <div className="p-4 text-sm text-slate-500">
            Type at least 2 characters to search
          </div>
        )}
      </div>
    </div>
  )
}
