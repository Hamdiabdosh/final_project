"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { 
  Download, Calendar, FileText, Package, DollarSign, TrendingUp, 
  Loader2, Filter, Printer, ChevronDown, CalendarDays 
} from "lucide-react"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"
import { PieChart, Pie, Cell, ResponsiveContainer as PieResponsiveContainer } from "recharts"
import { PDFDownloadLink } from "@react-pdf/renderer"

// Import PDF templates
import StockSummaryPDF, { type StockSummaryData, type StockItem } from "@/components/reports/StockSummaryReport"
import SalesReportPDF, { type SalesReportData, type SalesItem } from "@/components/reports/SalesReportPDF"
import ExpenseReportPDF, { type ExpenseReportData, type ExpenseItem } from "@/components/reports/ExpenseReportPDF"
import ProfitLossReportPDF, { type ProfitLossReportData } from "@/components/reports/ProfitLossReportPDF"

// Report types
type ReportType = 'stock' | 'sales' | 'expense' | 'profit_loss'

// Date range types
type DateRangeType = 'today' | '7days' | '30days' | '90days' | '1year' | 'custom' | 'month'

const dateRangePresets = [
  { label: "Today", value: 'today' as DateRangeType },
  { label: "7 Days", value: '7days' as DateRangeType },
  { label: "30 Days", value: '30days' as DateRangeType },
  { label: "90 Days", value: '90days' as DateRangeType },
  { label: "1 Year", value: '1year' as DateRangeType },
]

const months = [
  { label: "January", value: 0 },
  { label: "February", value: 1 },
  { label: "March", value: 2 },
  { label: "April", value: 3 },
  { label: "May", value: 4 },
  { label: "June", value: 5 },
  { label: "July", value: 6 },
  { label: "August", value: 7 },
  { label: "September", value: 8 },
  { label: "October", value: 9 },
  { label: "November", value: 10 },
  { label: "December", value: 11 },
]

const reportTabs = [
  { label: "Stock Summary", value: 'stock' as ReportType, icon: Package, color: 'blue' },
  { label: "Sales Report", value: 'sales' as ReportType, icon: TrendingUp, color: 'green' },
  { label: "Expense Report", value: 'expense' as ReportType, icon: DollarSign, color: 'red' },
  { label: "Profit & Loss", value: 'profit_loss' as ReportType, icon: FileText, color: 'purple' },
]

// Mock Sales Data
const salesData = [
  { month: "Jan", revenue: 45000, expenses: 12000 },
  { month: "Feb", revenue: 52000, expenses: 14000 },
  { month: "Mar", revenue: 48000, expenses: 13000 },
  { month: "Apr", revenue: 61000, expenses: 15000 },
  { month: "May", revenue: 55000, expenses: 14000 },
  { month: "Jun", revenue: 67000, expenses: 16000 },
]

const expenseData = [
  { name: "Rent", value: 35000 },
  { name: "Salaries", value: 45000 },
  { name: "Utilities", value: 12000 },
  { name: "Transport", value: 8000 },
  { name: "Other", value: 20000 },
]

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"]

// Sample Stock Items
const sampleStockItems: StockItem[] = [
  { id: 1, sku: "SKU-001", product_name: "Premium Widget A", category: "Electronics", quantity_on_hand: 2450, unit_cost: 10.50, unit_price: 19.99, reorder_level: 100, last_updated: "2024-02-07" },
  { id: 2, sku: "SKU-002", product_name: "Deluxe Widget B", category: "Electronics", quantity_on_hand: 1890, unit_cost: 15.75, unit_price: 29.99, reorder_level: 150, last_updated: "2024-02-07" },
  { id: 3, sku: "SKU-003", product_name: "Standard Gadget C", category: "Gadgets", quantity_on_hand: 1234, unit_cost: 8.25, unit_price: 15.99, reorder_level: 200, last_updated: "2024-02-06" },
  { id: 4, sku: "SKU-004", product_name: "Pro Tool D", category: "Tools", quantity_on_hand: 890, unit_cost: 45.00, unit_price: 79.99, reorder_level: 50, last_updated: "2024-02-07" },
  { id: 5, sku: "SKU-005", product_name: "Basic Supply E", category: "Supplies", quantity_on_hand: 3500, unit_cost: 2.50, unit_price: 4.99, reorder_level: 500, last_updated: "2024-02-05" },
  { id: 6, sku: "SKU-006", product_name: "Premium Kit F", category: "Kits", quantity_on_hand: 567, unit_cost: 32.00, unit_price: 59.99, reorder_level: 75, last_updated: "2024-02-07" },
  { id: 7, sku: "SKU-007", product_name: "Economy Pack G", category: "Supplies", quantity_on_hand: 2100, unit_cost: 5.00, unit_price: 9.99, reorder_level: 300, last_updated: "2024-02-06" },
  { id: 8, sku: "SKU-008", product_name: "Deluxe Edition H", category: "Electronics", quantity_on_hand: 445, unit_cost: 55.00, unit_price: 99.99, reorder_level: 40, last_updated: "2024-02-07" },
]

// Sample Sales Items
const sampleSalesItems: SalesItem[] = [
  { id: 1, date: "2024-02-07", invoice_no: "INV-001", product_name: "Premium Widget A", quantity: 50, unit_price: 19.99, total: 999.50, status: "Completed" },
  { id: 2, date: "2024-02-07", invoice_no: "INV-002", product_name: "Deluxe Widget B", quantity: 30, unit_price: 29.99, total: 899.70, status: "Completed" },
  { id: 3, date: "2024-02-06", invoice_no: "INV-003", product_name: "Standard Gadget C", quantity: 100, unit_price: 15.99, total: 1599.00, status: "Completed" },
  { id: 4, date: "2024-02-06", invoice_no: "INV-004", product_name: "Pro Tool D", quantity: 10, unit_price: 79.99, total: 799.90, status: "Pending" },
  { id: 5, date: "2024-02-05", invoice_no: "INV-005", product_name: "Basic Supply E", quantity: 500, unit_price: 4.99, total: 2495.00, status: "Completed" },
]

// Sample Expense Items
const sampleExpenseItems: ExpenseItem[] = [
  { id: 1, date: "2024-02-07", category: "Rent", description: "Monthly warehouse rent", branch: "Main", amount: 15000 },
  { id: 2, date: "2024-02-07", category: "Salaries", description: "Staff payroll - Week 6", branch: "All", amount: 25000 },
  { id: 3, date: "2024-02-06", category: "Utilities", description: "Electricity bill", branch: "Main", amount: 3500 },
  { id: 4, date: "2024-02-06", category: "Transport", description: "Delivery fuel", branch: "All", amount: 2000 },
  { id: 5, date: "2024-05", category: "Supplies", description: "Office supplies", branch: "Main", amount: 1200 },
]

// Generate date range label
const getDateRangeLabel = (type: DateRangeType, customFrom?: string, customTo?: string, month?: number, year?: number) => {
  switch (type) {
    case 'today':
      return new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    case '7days':
      return "Last 7 Days"
    case '30days':
      return "Last 30 Days"
    case '90days':
      return "Last 90 Days"
    case '1year':
      return "Last 1 Year"
    case 'month':
      if (month !== undefined && year) {
        return `${months[month].label} ${year}`
      }
      return "Select Month"
    case 'custom':
      if (customFrom && customTo) {
        return `${customFrom} to ${customTo}`
      }
      return "Custom Range"
    default:
      return ""
  }
}

// PDF Data Generators
const generateStockPDFData = (dateRangeLabel: string): StockSummaryData => {
  const totalValue = sampleStockItems.reduce((sum, item) => sum + (item.quantity_on_hand * item.unit_cost), 0)
  const totalQuantity = sampleStockItems.reduce((sum, item) => sum + item.quantity_on_hand, 0)
  const lowStockItems = sampleStockItems.filter(item => item.quantity_on_hand < item.reorder_level).length

  return {
    companyName: "BizHub Inventory Management",
    companyAddress: "123 Business District, Addis Ababa, Ethiopia",
    companyPhone: "+251 11 123 4567",
    companyEmail: "info@bizhub.com",
    reportTitle: "Stock Summary Report",
    dateRange: dateRangeLabel,
    generatedAt: new Date().toLocaleString("en-US", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" }),
    generatedBy: "Admin User",
    totalProducts: sampleStockItems.length,
    totalQuantity: totalQuantity,
    totalValue: totalValue,
    lowStockItems: lowStockItems,
    topProducts: sampleStockItems.slice().sort((a, b) => b.quantity_on_hand - a.quantity_on_hand),
    allProducts: sampleStockItems,
  }
}

const generateSalesPDFData = (dateRangeLabel: string): SalesReportData => {
  const totalSales = sampleSalesItems.reduce((sum, item) => sum + item.total, 0)
  const pendingOrders = sampleSalesItems.filter(item => item.status === 'Pending').length

  return {
    companyName: "BizHub Inventory Management",
    companyAddress: "123 Business District, Addis Ababa, Ethiopia",
    companyPhone: "+251 11 123 4567",
    companyEmail: "info@bizhub.com",
    reportTitle: "Sales Report",
    dateRange: dateRangeLabel,
    generatedAt: new Date().toLocaleString("en-US", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" }),
    generatedBy: "Admin User",
    totalSales: totalSales,
    totalOrders: sampleSalesItems.length,
    averageOrder: totalSales / sampleSalesItems.length,
    pendingOrders: pendingOrders,
    salesItems: sampleSalesItems,
  }
}

const generateExpensePDFData = (dateRangeLabel: string): ExpenseReportData => {
  const totalExpenses = sampleExpenseItems.reduce((sum, item) => sum + item.amount, 0)
  const categoryBreakdown = [
    { category: "Rent", amount: 15000, percentage: 30 },
    { category: "Salaries", amount: 25000, percentage: 50 },
    { category: "Utilities", amount: 3500, percentage: 7 },
    { category: "Transport", amount: 2000, percentage: 4 },
    { category: "Supplies", amount: 1200, percentage: 2.4 },
  ]

  return {
    companyName: "BizHub Inventory Management",
    companyAddress: "123 Business District, Addis Ababa, Ethiopia",
    companyPhone: "+251 11 123 4567",
    companyEmail: "info@bizhub.com",
    reportTitle: "Expense Report",
    dateRange: dateRangeLabel,
    generatedAt: new Date().toLocaleString("en-US", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" }),
    generatedBy: "Admin User",
    totalExpenses: totalExpenses,
    totalTransactions: sampleExpenseItems.length,
    averageExpense: totalExpenses / sampleExpenseItems.length,
    highestCategory: "Salaries",
    expenses: sampleExpenseItems,
    categoryBreakdown: categoryBreakdown,
  }
}

const generateProfitLossPDFData = (dateRangeLabel: string): ProfitLossReportData => {
  const totalRevenue = 345000
  const totalExpenses = 120000
  const netProfit = totalRevenue - totalExpenses
  const profitMargin = (netProfit / totalRevenue) * 100

  return {
    companyName: "BizHub Inventory Management",
    companyAddress: "123 Business District, Addis Ababa, Ethiopia",
    companyPhone: "+251 11 123 4567",
    companyEmail: "info@bizhub.com",
    reportTitle: "Profit & Loss Statement",
    dateRange: dateRangeLabel,
    generatedAt: new Date().toLocaleString("en-US", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" }),
    generatedBy: "Admin User",
    totalRevenue: totalRevenue,
    totalExpenses: totalExpenses,
    grossProfit: 225000,
    netProfit: netProfit,
    profitMargin: profitMargin,
    revenueBreakdown: [
      { category: "Product Sales", amount: 280000 },
      { category: "Service Income", amount: 45000 },
      { category: "Other Income", amount: 20000 },
    ],
    expenseBreakdown: [
      { category: "Cost of Goods", amount: 80000 },
      { category: "Operating Expenses", amount: 25000 },
      { category: "Salaries", amount: 15000 },
    ],
  }
}

export default function ReportsPage() {
  const [selectedReport, setSelectedReport] = useState<ReportType>('stock')
  const [dateRangeType, setDateRangeType] = useState<DateRangeType>('30days')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth())
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [pdfData, setPdfData] = useState<StockSummaryData | null>(null)

  const currentYear = new Date().getFullYear()
  const years = Array.from({ length: 5 }, (_, i) => currentYear - i)

  const dateRangeLabel = getDateRangeLabel(dateRangeType, customFrom, customTo, selectedMonth, selectedYear)

  useEffect(() => {
    // Generate appropriate PDF data based on report type
    const label = dateRangeLabel || "All Records"
    let data: StockSummaryData | SalesReportData | ExpenseReportData | ProfitLossReportData
    
    switch (selectedReport) {
      case 'stock':
        data = generateStockPDFData(label)
        setPdfData(data as StockSummaryData)
        break
      case 'sales':
        data = generateSalesPDFData(label)
        break
      case 'expense':
        data = generateExpensePDFData(label)
        break
      case 'profit_loss':
        data = generateProfitLossPDFData(label)
        break
    }
  }, [selectedReport, dateRangeLabel])

  const getPDFComponent = () => {
    const label = dateRangeLabel || "All Records"
    switch (selectedReport) {
      case 'stock':
        return <StockSummaryPDF data={generateStockPDFData(label)} />
      case 'sales':
        return <SalesReportPDF data={generateSalesPDFData(label)} />
      case 'expense':
        return <ExpenseReportPDF data={generateExpensePDFData(label)} />
      case 'profit_loss':
        return <ProfitLossReportPDF data={generateProfitLossPDFData(label)} />
      default:
        return <StockSummaryPDF data={generateStockPDFData(label)} />
    }
  }

  const getFileName = () => {
    const dateStr = new Date().toISOString().split('T')[0]
    switch (selectedReport) {
      case 'stock':
        return `Stock_Summary_${dateStr}.pdf`
      case 'sales':
        return `Sales_Report_${dateStr}.pdf`
      case 'expense':
        return `Expense_Report_${dateStr}.pdf`
      case 'profit_loss':
        return `Profit_Loss_${dateStr}.pdf`
      default:
        return `Report_${dateStr}.pdf`
    }
  }

  const totalRevenue = salesData.reduce((sum, item) => sum + item.revenue, 0)
  const totalExpenses = salesData.reduce((sum, item) => sum + item.expenses, 0)
  const netProfit = totalRevenue - totalExpenses
  const profitMargin = ((netProfit / totalRevenue) * 100).toFixed(1)

  return (
    <div className="reports-page min-h-screen">
      <div className="p-1 md:p-2">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }} 
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold mb-2">Reports & Analytics</h1>
          <p className="text-muted-foreground">Generate and download comprehensive business reports</p>
        </motion.div>

        {/* Report Type Tabs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <div className="flex flex-wrap gap-2 bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 rounded-xl p-1 shadow-[0_18px_40px_rgba(2,6,23,0.35)] border border-blue-400/20 text-slate-100 backdrop-blur-xl">
            {reportTabs.map((tab) => (
              <button
                key={tab.value}
                onClick={() => setSelectedReport(tab.value)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium transition-all ${
                  selectedReport === tab.value
                    ? `bg-${tab.color}-500 text-white shadow-md`
                    : "text-slate-300 hover:text-white hover:bg-slate-700/60"
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Date Range Filter Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 backdrop-blur-xl border border-blue-400/20 rounded-2xl p-6 shadow-[0_18px_40px_rgba(2,6,23,0.35)] text-slate-100">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-blue-500/20">
                  <CalendarDays className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-100">Date Range</h3>
                  <p className="text-sm text-slate-300">Select report period</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* Quick Select Buttons */}
                {dateRangePresets.map((preset) => (
                  <button
                    key={preset.value}
                    onClick={() => setDateRangeType(preset.value)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      dateRangeType === preset.value
                        ? "bg-primary text-primary-foreground shadow-md"
                        : "bg-slate-800/70 text-slate-300 hover:bg-slate-700/70"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
                
                {/* Month Picker */}
                <button
                  onClick={() => setDateRangeType('month')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    dateRangeType === 'month'
                      ? "bg-primary text-primary-foreground shadow-md"
                        : "bg-slate-800/70 text-slate-300 hover:bg-slate-700/70"
                  }`}
                >
                  <Calendar className="w-4 h-4" />
                  Month
                  <ChevronDown className="w-3 h-3" />
                </button>

                {/* Custom Range */}
                <button
                  onClick={() => setDateRangeType('custom')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    dateRangeType === 'custom'
                      ? "bg-primary text-primary-foreground shadow-md"
                        : "bg-slate-800/70 text-slate-300 hover:bg-slate-700/70"
                  }`}
                >
                  <Calendar className="w-4 h-4" />
                  Custom
                  <ChevronDown className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Custom Date Pickers */}
            {dateRangeType === 'custom' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="mt-4 pt-4 border-t border-slate-200 dark:border-blue-300/20"
              >
                <div className="flex flex-wrap items-center gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1 text-slate-100">From Date</label>
                    <input
                      type="date"
                      value={customFrom}
                      onChange={(e) => setCustomFrom(e.target.value)}
                      className="px-4 py-2 rounded-lg border border-slate-200 dark:border-blue-300/20 bg-background dark:bg-slate-900/70 text-slate-100"
                    />
                  </div>
                  <span className="text-slate-300">to</span>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-slate-100">To Date</label>
                    <input
                      type="date"
                      value={customTo}
                      onChange={(e) => setCustomTo(e.target.value)}
                      className="px-4 py-2 rounded-lg border border-slate-200 dark:border-blue-300/20 bg-background dark:bg-slate-900/70 text-slate-100"
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {/* Month Picker */}
            {dateRangeType === 'month' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="mt-4 pt-4 border-t border-slate-200 dark:border-blue-300/20"
              >
                <div className="flex flex-wrap items-center gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1 text-slate-100">Select Month</label>
                    <select
                      value={selectedMonth}
                      onChange={(e) => setSelectedMonth(Number(e.target.value))}
                      className="px-4 py-2 rounded-lg border border-slate-200 dark:border-blue-300/20 bg-background dark:bg-slate-900/70 text-slate-100"
                    >
                      {months.map((month) => (
                        <option key={month.value} value={month.value}>
                          {month.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-slate-100">Year</label>
                    <select
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(Number(e.target.value))}
                      className="px-4 py-2 rounded-lg border border-slate-200 dark:border-blue-300/20 bg-background dark:bg-slate-900/70 text-slate-100"
                    >
                      {years.map((year) => (
                        <option key={year} value={year}>
                          {year}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Selected Range Display */}
            <div className="mt-4 pt-4 border-t border-slate-200 dark:border-blue-300/20">
              <span className="text-sm text-slate-300">
                Selected Range: <span className="font-medium text-slate-100">{dateRangeLabel}</span>
              </span>
            </div>
          </div>
        </motion.div>

        {/* PDF Download Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className={`rounded-2xl p-6 shadow-xl ${
            selectedReport === 'stock' ? 'bg-gradient-to-r from-blue-600 to-indigo-600' :
            selectedReport === 'sales' ? 'bg-gradient-to-r from-green-600 to-emerald-600' :
            selectedReport === 'expense' ? 'bg-gradient-to-r from-red-600 to-rose-600' :
            'bg-gradient-to-r from-purple-600 to-violet-600'
          }`}>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-white/20 rounded-xl">
                  <FileText className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">
                    {reportTabs.find(t => t.value === selectedReport)?.label}
                  </h2>
                  <p className="text-white/80 text-sm">Range: {dateRangeLabel}</p>
                </div>
              </div>
              
              <PDFDownloadLink
                document={getPDFComponent()}
                fileName={getFileName()}
                className="flex items-center gap-2 px-6 py-3 bg-blue-500/85 text-white rounded-xl font-semibold hover:bg-blue-500 transition-all shadow-lg"
              >
                {({ loading }) =>
                  loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Download className="w-5 h-5" />
                      Download PDF
                    </>
                  )
                }
              </PDFDownloadLink>
            </div>
          </div>
        </motion.div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { title: "Total Revenue", value: `ETB ${totalRevenue.toLocaleString()}`, icon: TrendingUp, color: "blue", trend: "+12.5%" },
            { title: "Total Expenses", value: `ETB ${totalExpenses.toLocaleString()}`, icon: DollarSign, color: "red", trend: "+5.2%" },
            { title: "Net Profit", value: `ETB ${netProfit.toLocaleString()}`, icon: Package, color: "green", trend: "+18.3%" },
            { title: "Profit Margin", value: `${profitMargin}%`, icon: FileText, color: "purple", trend: "+2.1%" },
          ].map((kpi, index) => (
            <motion.div
              key={kpi.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 backdrop-blur-xl border border-blue-400/20 rounded-2xl p-6 shadow-[0_18px_40px_rgba(2,6,23,0.35)] text-slate-100"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-xl bg-${kpi.color}-100 dark:bg-${kpi.color}-900/30`}>
                  <kpi.icon className={`w-6 h-6 text-${kpi.color}-600 dark:text-${kpi.color}-400`} />
                </div>
                <span className={`text-sm font-medium text-${kpi.color}-300`}>
                  {kpi.trend}
                </span>
              </div>
              <h3 className="text-2xl font-bold text-slate-100">{kpi.value}</h3>
              <p className="text-sm text-slate-300">{kpi.title}</p>
            </motion.div>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Revenue Chart */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 backdrop-blur-xl border border-blue-400/20 rounded-2xl p-6 shadow-[0_18px_40px_rgba(2,6,23,0.35)] text-slate-100"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-slate-100">Revenue vs Expenses</h3>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-blue-500" />
                  <span className="text-sm text-slate-300">Revenue</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-slate-400" />
                  <span className="text-sm text-slate-300">Expenses</span>
                </div>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={salesData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                <defs>
                  <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.95}/>
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.4}/>
                  </linearGradient>
                  <linearGradient id="expensesGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#64748b" stopOpacity={0.9}/>
                    <stop offset="100%" stopColor="#64748b" stopOpacity={0.3}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="0" stroke="rgba(0,0,0,0.03)" vertical={false} />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: '12px', border: '1px solid rgba(0,0,0,0.1)', boxShadow: '0 10px40px rgba(0,0,0,0.1)' }}
                  formatter={(value: number) => [`ETB ${value.toLocaleString()}`, '']}
                />
                <Bar dataKey="revenue" fill="url(#revenueGradient)" radius={[6, 6, 0, 0]} name="Revenue" />
                <Bar dataKey="expenses" fill="url(#expensesGradient)" radius={[6, 6, 0, 0]} name="Expenses" />
              </BarChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Expense Breakdown */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-gradient-to-br from-slate-900/80 via-blue-950/75 to-slate-900/80 backdrop-blur-xl border border-blue-400/20 rounded-2xl p-6 shadow-[0_18px_40px_rgba(2,6,23,0.35)] text-slate-100"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-slate-100">Expense Breakdown</h3>
            </div>
            <PieResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={expenseData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {expenseData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: '12px', border: '1px solid rgba(0,0,0,0.1)' }}
                  formatter={(value: number) => [`ETB ${value.toLocaleString()}`, '']}
                />
              </PieChart>
            </PieResponsiveContainer>
            <div className="flex flex-wrap justify-center gap-4 mt-4">
              {expenseData.map((entry, index) => (
                <div key={entry.name} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                  <span className="text-sm text-slate-300">{entry.name}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}




