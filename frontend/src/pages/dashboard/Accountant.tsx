"use client"

import { useState } from "react"
import {
  FileText,
  Clock,
  CheckCircle,
  ShoppingCart,
  Search,
  TrendingUp,
  DollarSign,
  Package,
  RefreshCw,
  Send,
  X,
  Plus,
  AlertTriangle,
  Check,
} from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import { toast } from "sonner"
import { getAuthToken } from "@/lib/auth"
import ModalPortal from "@/components/modal-portal"

interface Message {
  message_id: number
  sender_id: number
  receiver_id: number
  subject: string
  message: string
  status: "read" | "unread"
  approved: boolean | null
  created_at: string
  updated_at: string
  budget_approved?: boolean
  budget_max_price?: number
  budget_delivery_days?: number
  budget_payment_terms?: string
  budget_set_by?: string
}

interface MessageItem {
  id: number
  message_id: number
  product_id: number
  product_name: string
  category_name: string
  description: string
  quantity: number
  estimated_cost: number
  supplier_name: string
}

interface Branch {
  branch_id: number
  name: string
  location: string
  phone: string
  status: string
}

interface Supplier {
  supplier_id: number
  name: string
  phone: string
  email: string
  address: string
}

interface Product {
  product_id: number
  name: string
  supplier_id: number
  category_id: number
  cost_price: number
  retail_price: number
  wholesale_price: number
  low_threshold: number
}

interface Category {
  category_id: number
  name: string
  description: string
}

interface InventoryTransaction {
  transaction_id: number
  product_id: number
  branch_id: number
  type: "Purchase" | "Sale" | "Adjustment"
  quantity: number
  transaction_date: string
  performed_by: number
}

interface ProductStock {
  stock_id: number
  product_id: number
  branch_id: number
  stock_quantity: number
  low_threshold: number
  updated_at: string
}

const mockMessages: Message[] = [
  {
    message_id: 1,
    sender_id: 2,
    receiver_id: 1,
    subject: "Urgent restock for Q1 sales",
    message: "We need to restock our inventory for the upcoming Q1 sales. Please approve the following items.",
    status: "unread",
    approved: null,
    created_at: "2024-01-15T10:30:00Z",
    updated_at: "2024-01-15T10:30:00Z",
    budget_approved: false,
  },
  {
    message_id: 2,
    sender_id: 3,
    receiver_id: 1,
    subject: "Monthly inventory restock",
    message: "Monthly restock request for regular inventory items.",
    status: "read",
    approved: true,
    created_at: "2024-01-14T09:15:00Z",
    updated_at: "2024-01-14T14:20:00Z",
    budget_approved: true,
    budget_max_price: 50000,
    budget_delivery_days: 7,
    budget_payment_terms: "30% advance",
    budget_set_by: "Accountant",
  },
  {
    message_id: 3,
    sender_id: 4,
    receiver_id: 1,
    subject: "Emergency replacement parts",
    message: "Emergency request for replacement parts for damaged equipment.",
    status: "read",
    approved: true,
    created_at: "2024-01-13T16:45:00Z",
    updated_at: "2024-01-13T16:45:00Z",
    budget_approved: false,
  },
  {
    message_id: 4,
    sender_id: 5,
    receiver_id: 1,
    subject: "New product samples for testing",
    message: "Requesting samples of new products to test before bulk purchase.",
    status: "unread",
    approved: null,
    created_at: "2024-01-12T11:00:00Z",
    updated_at: "2024-01-12T11:00:00Z",
  },
  {
    message_id: 5,
    sender_id: 6,
    receiver_id: 1,
    subject: "Office expansion project",
    message: "Furniture and equipment needed for new office expansion.",
    status: "read",
    approved: true,
    created_at: "2024-01-11T08:30:00Z",
    updated_at: "2024-01-11T13:45:00Z",
    budget_approved: true,
    budget_max_price: 150000,
    budget_delivery_days: 14,
    budget_payment_terms: "50% advance",
    budget_set_by: "Accountant",
  },
]

const mockMessageItems: MessageItem[] = [
  { id: 1, message_id: 1, product_id: 1, product_name: "Wireless Keyboard", category_name: "Electronics", description: "Backlit wireless keyboard", quantity: 10, estimated_cost: 25.0, supplier_name: "Tech Supplies Inc." },
  { id: 2, message_id: 1, product_id: 2, product_name: "USB-C Hub", category_name: "Electronics", description: "7-in-1 USB-C hub", quantity: 15, estimated_cost: 35.0, supplier_name: "Tech Supplies Inc." },
  { id: 3, message_id: 1, product_id: 3, product_name: "Office Chair", category_name: "Furniture", description: "Ergonomic chair", quantity: 3, estimated_cost: 150.0, supplier_name: "Office Depot" },
  { id: 4, message_id: 2, product_id: 4, product_name: "Standing Desk", category_name: "Furniture", description: "Adjustable standing desk", quantity: 5, estimated_cost: 300.0, supplier_name: "Office Depot" },
  { id: 5, message_id: 2, product_id: 5, product_name: "Monitor Stand", category_name: "Furniture", description: "Adjustable monitor stand", quantity: 10, estimated_cost: 45.0, supplier_name: "Industrial Parts Co." },
  { id: 6, message_id: 2, product_id: 6, product_name: "Webcam HD", category_name: "Electronics", description: "1080p webcam", quantity: 15, estimated_cost: 40.0, supplier_name: "Tech Supplies Inc." },
  { id: 7, message_id: 3, product_id: 7, product_name: "Laptop Stand", category_name: "Furniture", description: "Aluminum laptop stand", quantity: 5, estimated_cost: 30.0, supplier_name: "Industrial Parts Co." },
  { id: 8, message_id: 3, product_id: 8, product_name: "Wireless Mouse", category_name: "Electronics", description: "Ergonomic wireless mouse", quantity: 20, estimated_cost: 15.0, supplier_name: "Tech Supplies Inc." },
  { id: 9, message_id: 4, product_id: 9, product_name: "Desk Lamp LED", category_name: "Lighting", description: "LED desk lamp", quantity: 8, estimated_cost: 20.0, supplier_name: "Office Depot" },
  { id: 10, message_id: 4, product_id: 10, product_name: "Cable Management Kit", category_name: "Accessories", description: "Complete cable management", quantity: 25, estimated_cost: 12.0, supplier_name: "Industrial Parts Co." },
  { id: 11, message_id: 4, product_id: 11, product_name: "HDMI Cable 2m", category_name: "Accessories", description: "High-speed HDMI cable", quantity: 15, estimated_cost: 18.0, supplier_name: "Tech Supplies Inc." },
  { id: 12, message_id: 5, product_id: 4, product_name: "Standing Desk", category_name: "Furniture", description: "Premium standing desk", quantity: 8, estimated_cost: 300.0, supplier_name: "Office Depot" },
  { id: 13, message_id: 5, product_id: 3, product_name: "Office Chair", category_name: "Furniture", description: "Executive chair", quantity: 4, estimated_cost: 200.0, supplier_name: "Office Depot" },
]

const mockBranches: Branch[] = [
  { branch_id: 1, name: "Main Warehouse", location: "123 Industrial Ave", phone: "555-0101", status: "active" },
  { branch_id: 2, name: "Downtown Store", location: "456 Main St", phone: "555-0102", status: "active" },
  { branch_id: 3, name: "Airport Branch", location: "789 Airport Rd", phone: "555-0103", status: "active" },
  { branch_id: 4, name: "Mall Location", location: "321 Shopping Center", phone: "555-0104", status: "inactive" },
]

const mockSuppliers: Supplier[] = [
  { supplier_id: 1, name: "Tech Supplies Inc.", phone: "555-1001", email: "contact@techsupplies.com", address: "100 Tech Park" },
  { supplier_id: 2, name: "Office Depot", phone: "555-1002", email: "sales@officedepot.com", address: "200 Commerce Blvd" },
  { supplier_id: 3, name: "Industrial Parts Co.", phone: "555-1003", email: "orders@industrialparts.com", address: "300 Factory Lane" },
  { supplier_id: 4, name: "Global Electronics", phone: "555-1004", email: "info@globalelectronics.com", address: "400 World Trade Center" },
]

const mockTransactions: InventoryTransaction[] = [
  { transaction_id: 1, product_id: 1, branch_id: 1, type: "Purchase", quantity: 50, transaction_date: "2024-01-10", performed_by: 1 },
  { transaction_id: 2, product_id: 2, branch_id: 1, type: "Purchase", quantity: 30, transaction_date: "2024-01-10", performed_by: 1 },
  { transaction_id: 3, product_id: 3, branch_id: 2, type: "Sale", quantity: 2, transaction_date: "2024-01-12", performed_by: 2 },
  { transaction_id: 4, product_id: 1, branch_id: 2, type: "Adjustment", quantity: -1, transaction_date: "2024-01-13", performed_by: 1 },
]

const mockProducts: Product[] = [
  { product_id: 1, name: "Wireless Keyboard", supplier_id: 1, category_id: 1, cost_price: 25.0, retail_price: 49.99, wholesale_price: 35.0, low_threshold: 10 },
  { product_id: 2, name: "USB-C Hub", supplier_id: 1, category_id: 1, cost_price: 35.0, retail_price: 69.99, wholesale_price: 45.0, low_threshold: 8 },
  { product_id: 3, name: "Office Chair", supplier_id: 2, category_id: 2, cost_price: 150.0, retail_price: 299.99, wholesale_price: 200.0, low_threshold: 5 },
  { product_id: 4, name: "Standing Desk", supplier_id: 2, category_id: 2, cost_price: 300.0, retail_price: 599.99, wholesale_price: 400.0, low_threshold: 3 },
  { product_id: 5, name: "Monitor Stand", supplier_id: 3, category_id: 2, cost_price: 45.0, retail_price: 89.99, wholesale_price: 60.0, low_threshold: 10 },
  { product_id: 6, name: "Webcam HD", supplier_id: 1, category_id: 1, cost_price: 40.0, retail_price: 79.99, wholesale_price: 55.0, low_threshold: 10 },
  { product_id: 7, name: "Laptop Stand", supplier_id: 3, category_id: 2, cost_price: 30.0, retail_price: 59.99, wholesale_price: 40.0, low_threshold: 10 },
  { product_id: 8, name: "Wireless Mouse", supplier_id: 1, category_id: 1, cost_price: 15.0, retail_price: 29.99, wholesale_price: 20.0, low_threshold: 15 },
  { product_id: 9, name: "Desk Lamp LED", supplier_id: 2, category_id: 3, cost_price: 20.0, retail_price: 39.99, wholesale_price: 28.0, low_threshold: 10 },
  { product_id: 10, name: "Cable Management Kit", supplier_id: 3, category_id: 4, cost_price: 12.0, retail_price: 24.99, wholesale_price: 16.0, low_threshold: 20 },
  { product_id: 11, name: "HDMI Cable 2m", supplier_id: 1, category_id: 4, cost_price: 18.0, retail_price: 34.99, wholesale_price: 25.0, low_threshold: 15 },
  { product_id: 12, name: "Power Strip 6 Outlet", supplier_id: 4, category_id: 1, cost_price: 25.0, retail_price: 49.99, wholesale_price: 35.0, low_threshold: 8 },
]

export default function AccountantPage() {
  const [messages, setMessages] = useState<Message[]>(mockMessages)
  const [transactions, setTransactions] = useState<InventoryTransaction[]>(mockTransactions)
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null)
  const [showDetailsModal, setShowDetailsModal] = useState(false)
  const [showBudgetModal, setShowBudgetModal] = useState(false)
  const [activeTab, setActiveTab] = useState<"all" | "pending" | "approved" | "budget" | "purchased">("all")
  const [searchQuery, setSearchQuery] = useState("")
  
  const [budgetMaxPrice, setBudgetMaxPrice] = useState<number>(0)
  const [budgetDeliveryDays, setBudgetDeliveryDays] = useState<number>(5)
  const [budgetPaymentTerms, setBudgetPaymentTerms] = useState<string>("30% advance")

  const getMessageItems = (messageId: number): MessageItem[] => {
    return mockMessageItems.filter(item => item.message_id === messageId)
  }

  const filteredMessages = messages.filter((message) => {
    const matchesSearch = 
      message.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      message.message.toLowerCase().includes(searchQuery.toLowerCase())
    
    let matchesTab = true
    if (activeTab === "pending") matchesTab = message.approved === null
    else if (activeTab === "approved") matchesTab = message.approved === true && message.budget_approved !== true
    else if (activeTab === "budget") matchesTab = message.approved === true && message.budget_approved !== true
    else if (activeTab === "purchased") matchesTab = false
    
    return matchesSearch && matchesTab
  })

  const stats = {
    total: messages.length,
    pending: messages.filter(m => m.approved === null).length,
    approved: messages.filter(m => m.approved === true).length,
    budgetNeeded: messages.filter(m => m.approved === true && m.budget_approved !== true).length,
    transactions: transactions.length,
  }

  const handleApprove = (id: number) => {
    setMessages(prev => prev.map(m => 
      m.message_id === id ? { ...m, approved: true, status: "read" as const } : m
    ))
    toast.success("Request approved")
  }

  const handleReject = (id: number) => {
    setMessages(prev => prev.map(m => 
      m.message_id === id ? { ...m, approved: false, status: "read" as const } : m
    ))
    toast.error("Request rejected")
  }

  const handleSetBudget = (message: Message) => {
    setSelectedMessage(message)
    setBudgetMaxPrice(message.budget_max_price || 0)
    setBudgetDeliveryDays(message.budget_delivery_days || 5)
    setBudgetPaymentTerms(message.budget_payment_terms || "30% advance")
    setShowBudgetModal(true)
  }

  const saveBudget = async () => {
    if (!selectedMessage) return
    
    try {
      const response = await fetch(`/api/purchase-requests/${selectedMessage.message_id}/budget`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          budget_approved: true,
          budget_max_price: budgetMaxPrice,
          budget_delivery_days: budgetDeliveryDays,
          budget_payment_terms: budgetPaymentTerms,
          budget_set_by: "Accountant",
        }),
      }).catch(() => null)
      
      setMessages(prev => prev.map(m => 
        m.message_id === selectedMessage.message_id 
          ? { 
              ...m, 
              budget_approved: true, 
              budget_max_price: budgetMaxPrice,
              budget_delivery_days: budgetDeliveryDays,
              budget_payment_terms: budgetPaymentTerms,
              budget_set_by: "Accountant"
            } 
          : m
      ))
      
      setShowBudgetModal(false)
      toast.success("Budget approved and saved")
    } catch (error) {
      toast.error("Failed to save budget")
    }
  }

  const totalPurchasedValue = transactions
    .filter(t => t.type === "Purchase")
    .reduce((sum, t) => {
      const product = mockProducts.find(p => p.product_id === t.product_id)
      return sum + (product?.cost_price || 0) * t.quantity
    }, 0)

  return (
    <div className="min-h-screen purchase-requests-page">
      <div className="p-1 md:p-2 space-y-8">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between flex-wrap gap-4"
        >
          <div>
            <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">
              Accountant Dashboard
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-lg">
              Approve requests, set budgets, and record inventory transactions
            </p>
          </div>
          
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-blue-400/20 rounded-2xl px-6 py-4 shadow-[0_18px_40px_rgba(2,6,23,0.35)] text-slate-100 backdrop-blur-xl flex items-center gap-3"
          >
            <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center">
              <DollarSign size={20} className="text-white" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium">Total Purchased</p>
              <p className="text-lg font-bold text-slate-100">${totalPurchasedValue.toFixed(2)}</p>
            </div>
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-2 md:grid-cols-5 gap-4"
        >
          {[
            { label: "Total Requests", value: stats.total, color: "blue" },
            { label: "Pending Approval", value: stats.pending, color: "amber" },
            { label: "Approved", value: stats.approved, color: "emerald" },
            { label: "Need Budget", value: stats.budgetNeeded, color: "rose" },
            { label: "Transactions", value: stats.transactions, color: "violet" },
          ].map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className={`sales-surface bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 border border-${stat.color}-400/20 rounded-2xl p-4 text-slate-100 backdrop-blur-xl`}
            >
              <p className="text-xs text-slate-400 font-medium">{stat.label}</p>
              <p className="text-2xl font-bold">{stat.value}</p>
            </motion.div>
          ))}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col lg:flex-row gap-4"
        >
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search requests..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all shadow-sm"
            />
          </div>
          
          <div className="flex gap-2 flex-wrap">
            {[
              { id: "all", label: "All", icon: FileText },
              { id: "pending", label: "Pending", icon: Clock },
              { id: "approved", label: "Approved", icon: CheckCircle },
              { id: "budget", label: "Budget Needed", icon: DollarSign },
              { id: "purchased", label: "Purchased", icon: ShoppingCart },
            ].map((tab) => (
              <motion.button
                key={tab.id}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`px-4 py-2.5 rounded-xl font-medium text-sm flex items-center gap-2 transition-all ${
                  activeTab === tab.id
                    ? "bg-blue-500/85 text-white shadow-lg"
                    : "bg-white/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 border border-slate-200/60"
                }`}
              >
                <tab.icon size={16} />
                {tab.label}
                {tab.id === "budget" && stats.budgetNeeded > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 bg-red-500 text-white text-[10px] rounded-full">
                    {stats.budgetNeeded}
                  </span>
                )}
              </motion.button>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6"
        >
          <AnimatePresence>
            {filteredMessages.map((message, index) => (
              <motion.div
                key={message.message_id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ delay: index * 0.05 }}
                className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden"
              >
                <div className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${message.status === "unread" ? "bg-blue-500" : "bg-slate-300"}`} />
                      <span className="text-xs text-slate-500">{new Date(message.created_at).toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {message.approved === null && (
                        <span className="px-2 py-1 bg-amber-100 text-amber-700 text-xs rounded-full">Pending</span>
                      )}
                      {message.approved === true && message.budget_approved !== true && (
                        <span className="px-2 py-1 bg-rose-100 text-rose-700 text-xs rounded-full">Needs Budget</span>
                      )}
                      {message.approved === true && message.budget_approved === true && (
                        <span className="px-2 py-1 bg-emerald-100 text-emerald-700 text-xs rounded-full">Budget Set</span>
                      )}
                      {message.approved === false && (
                        <span className="px-2 py-1 bg-red-100 text-red-700 text-xs rounded-full">Rejected</span>
                      )}
                    </div>
                  </div>
                  
                  <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-2">{message.subject}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 mb-4">{message.message}</p>
                  
                  {message.budget_approved === true && (
                    <div className="mb-4 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-700">
                      <div className="flex items-center gap-2 mb-2">
                        <CheckCircle className="w-4 h-4 text-emerald-600" />
                        <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">Budget Approved</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-emerald-600">Max Price:</span>
                          <p className="font-medium">ETB {message.budget_max_price?.toLocaleString()}</p>
                        </div>
                        <div>
                          <span className="text-emerald-600">Delivery:</span>
                          <p className="font-medium">{message.budget_delivery_days} days</p>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  <div className="flex flex-wrap gap-2">
                    {message.approved === null && (
                      <>
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleApprove(message.message_id)}
                          className="flex-1 px-3 py-2 bg-emerald-600 text-white text-sm rounded-lg hover:bg-emerald-700"
                        >
                          Approve
                        </motion.button>
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleReject(message.message_id)}
                          className="flex-1 px-3 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700"
                        >
                          Reject
                        </motion.button>
                      </>
                    )}
                    {message.approved === true && message.budget_approved !== true && (
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleSetBudget(message)}
                        className="w-full px-3 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white text-sm rounded-lg hover:from-blue-700 hover:to-blue-800 flex items-center justify-center gap-2"
                      >
                        <DollarSign className="w-4 h-4" /> Set Budget
                      </motion.button>
                    )}
                    {message.budget_approved === true && (
                      <div className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-sm rounded-lg text-center">
                        Budget set by {message.budget_set_by}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>

        {filteredMessages.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-20"
          >
            <FileText className="w-20 h-20 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-600 dark:text-slate-400 mb-2">No requests found</h3>
            <p className="text-slate-500">
              {searchQuery ? "Try adjusting your search" : "No purchase requests match this filter"}
            </p>
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-12"
        >
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
            <RefreshCw className="w-8 h-8 text-blue-500" />
            Inventory Transactions
          </h2>
          
          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-700">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">ID</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">Type</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">Product</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">Branch</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">Qty</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {transactions.slice(-10).reverse().map((transaction) => (
                  <motion.tr
                    key={transaction.transaction_id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="hover:bg-slate-50 dark:hover:bg-slate-700/50"
                  >
                    <td className="px-6 py-4 text-slate-700 dark:text-slate-300">#{transaction.transaction_id}</td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        transaction.type === "Purchase" 
                          ? "bg-emerald-100 text-emerald-700" 
                          : transaction.type === "Sale"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-amber-100 text-amber-700"
                      }`}>
                        {transaction.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-700 dark:text-slate-300">
                      {mockProducts.find(p => p.product_id === transaction.product_id)?.name || `Product #${transaction.product_id}`}
                    </td>
                    <td className="px-6 py-4 text-slate-700 dark:text-slate-300">
                      {mockBranches.find(b => b.branch_id === transaction.branch_id)?.name || `Branch #${transaction.branch_id}`}
                    </td>
                    <td className="px-6 py-4 text-slate-700 dark:text-slate-300">{transaction.quantity}</td>
                    <td className="px-6 py-4 text-slate-500 dark:text-slate-400">{new Date(transaction.transaction_date).toLocaleDateString()}</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>

      {showBudgetModal && selectedMessage && (
        <ModalPortal>
          <div className="fixed inset-0 z-[9999998] bg-black/50 flex items-center justify-center p-4" onClick={() => setShowBudgetModal(false)}>
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full max-w-md rounded-2xl border border-blue-200 dark:border-blue-700 bg-white dark:bg-slate-800 p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-blue-600" />
                  Set Approved Budget
                </h3>
                <button onClick={() => setShowBudgetModal(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="mb-4 p-3 rounded-lg bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-700">
                <p className="text-sm font-medium text-blue-800 dark:text-blue-200">{selectedMessage.subject}</p>
                <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">{getMessageItems(selectedMessage.message_id).length} items</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">Max Total Budget (ETB)</label>
                  <input
                    type="number"
                    value={budgetMaxPrice}
                    onChange={(e) => setBudgetMaxPrice(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm"
                    placeholder="Enter max budget"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">Max Delivery Days</label>
                  <input
                    type="number"
                    value={budgetDeliveryDays}
                    onChange={(e) => setBudgetDeliveryDays(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">Payment Terms</label>
                  <select
                    value={budgetPaymentTerms}
                    onChange={(e) => setBudgetPaymentTerms(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm"
                  >
                    <option value="10% advance">10% Advance</option>
                    <option value="30% advance">30% Advance</option>
                    <option value="50% advance">50% Advance</option>
                    <option value="100% advance">100% Advance</option>
                    <option value="Net 30">Net 30</option>
                    <option value="Net 60">Net 60</option>
                  </select>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-2">
                <button
                  onClick={() => setShowBudgetModal(false)}
                  className="rounded border border-gray-300 dark:border-gray-600 px-4 py-2 text-sm text-gray-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={saveBudget}
                  className="rounded-lg bg-gradient-to-r from-blue-600 to-blue-700 px-4 py-2 text-sm font-semibold text-white"
                >
                  Save Budget
                </motion.button>
              </div>
            </motion.div>
          </div>
        </ModalPortal>
      )}
    </div>
  )
}
