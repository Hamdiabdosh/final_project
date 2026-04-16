"use client"

import { useEffect, useState, useRef } from "react"
import { motion } from "framer-motion"
import { ArrowRightLeft, Plus, Send, Package, CheckCircle, XCircle, Truck, Search, Printer, Eye } from "lucide-react"

interface Transfer {
  transfer_id: number
  transfer_number: string
  source_branch_id: number
  destination_branch_id: number
  source_branch_name: string
  destination_branch_name: string
  status: string
  approval_status: string
  approval_reason: string
  approved_by_name: string
  notes: string
  requested_by_name: string
  sent_at: string
  received_at: string
  created_at: string
  items: TransferItem[]
}

interface TransferItem {
  transfer_item_id: number
  product_id: number
  product_name: string
  quantity: number
  sent_quantity: number
  received_quantity: number
}

interface Branch {
  branch_id: number
  name: string
}

interface Product {
  product_id: number
  name: string
  stock_quantity?: number
  branch_id?: number
}

const API_BASE_URL = "http://localhost:5000/api"

const getAuthHeaders = () => {
  const token = localStorage.getItem("token")
  return {
    Authorization: token ? `Bearer ${token}` : "",
    "Content-Type": "application/json",
  }
}

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  pending_approval: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400",
  approved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400",
  rejected: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  in_transit: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  partially_received: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
  received: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
}

const statusLabels: Record<string, string> = {
  pending: "Pending",
  pending_approval: "Pending Approval",
  approved: "Approved",
  rejected: "Rejected",
  in_transit: "In Transit",
  partially_received: "Partially Received",
  received: "Received",
  cancelled: "Cancelled",
}

export default function InventoryTransfers() {
  const [transfers, setTransfers] = useState<Transfer[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [filterStatus, setFilterStatus] = useState<string>("")
  const [selectedTransfer, setSelectedTransfer] = useState<Transfer | null>(null)
  const [showPrintPreview, setShowPrintPreview] = useState(false)

  const [newTransfer, setNewTransfer] = useState({
    source_branch_id: "",
    destination_branch_id: "",
    notes: "",
    items: [] as { product_id: number; product_name: string; quantity: number }[],
  })

  const [selectedBranchId, setSelectedBranchId] = useState<number | null>(null)

  const handlePrintTransfer = (transfer: Transfer) => {
    setSelectedTransfer(transfer)
    setShowPrintPreview(true)
  }

  const printRef = useRef<HTMLDivElement>(null)

  const handlePrint = () => {
    const printContent = printRef.current
    if (!printContent) return
    
    const printWindow = window.open('', '_blank')
    if (!printWindow) return
    
    printWindow.document.write(`
      <html>
        <head>
          <title>Stock Transfer - ${selectedTransfer?.transfer_number}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            table { width: 100%; border-collapse: collapse; margin: 20px 0; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background: #f5f5f5; }
            .header { text-align: center; margin-bottom: 20px; }
            .info { margin: 10px 0; }
            .signature { margin-top: 40px; display: flex; justify-content: space-between; }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
        </body>
      </html>
    `)
    printWindow.document.close()
    printWindow.print()
  }

  useEffect(() => {
    const branchId = localStorage.getItem("bizhub-selected-branch-id")
    if (branchId) setSelectedBranchId(parseInt(branchId))
  }, [])

  useEffect(() => {
    fetchData()
  }, [filterStatus])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [transfersRes, branchesRes, productsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/inventory/transfers${filterStatus ? `?status=${filterStatus}` : ""}`, {
          headers: getAuthHeaders(),
        }),
        fetch(`${API_BASE_URL}/branches`, { headers: getAuthHeaders() }),
        fetch(`${API_BASE_URL}/products`, { headers: getAuthHeaders() }),
      ])

      if (transfersRes.ok) {
        const trData = await transfersRes.json()
        setTransfers(trData.data || [])
      }
      if (branchesRes.ok) {
        const bData = await branchesRes.json()
        setBranches(bData.data || [])
      }
      if (productsRes.ok) {
        const pData = await productsRes.json()
        setProducts(pData.data?.slice(0, 100) || [])
      }
    } catch (error) {
      console.error("Failed to fetch data:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateTransfer = async () => {
    if (!newTransfer.source_branch_id || !newTransfer.destination_branch_id || newTransfer.items.length === 0) {
      alert("Please fill all required fields")
      return
    }

    if (newTransfer.source_branch_id === newTransfer.destination_branch_id) {
      alert("Source and destination branches must be different")
      return
    }

    try {
      const res = await fetch(`${API_BASE_URL}/inventory/transfers`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          source_branch_id: parseInt(newTransfer.source_branch_id),
          destination_branch_id: parseInt(newTransfer.destination_branch_id),
          notes: newTransfer.notes,
          items: newTransfer.items,
        }),
      })

      if (res.ok) {
        alert("Transfer created successfully!")
        setShowCreateModal(false)
        setNewTransfer({ source_branch_id: "", destination_branch_id: "", notes: "", items: [] })
        fetchData()
      } else {
        const err = await res.json()
        alert(err.message || "Failed to create transfer")
      }
    } catch (error) {
      console.error("Create transfer error:", error)
      alert("Failed to create transfer")
    }
  }

const handleSendTransfer = async (transferId: number) => {
    const transfer = transfers.find(t => t.transfer_id === transferId)
    
    if (transfer?.approval_status === 'rejected') {
      alert("This transfer was rejected. Please create a new transfer or request approval again.")
      return
    }
    
    if (transfer?.approval_status === 'pending') {
      alert("This transfer is pending approval. Please wait for manager approval.")
      return
    }

    try {
      const res = await fetch(`${API_BASE_URL}/inventory/transfers/${transferId}/send`, {
        method: "POST",
        headers: getAuthHeaders(),
      })

      if (res.ok) {
        alert("Transfer sent successfully!")
        fetchData()
      } else {
        const err = await res.json()
        alert(err.message || "Failed to send transfer")
      }
    } catch (error) {
      console.error("Send transfer error:", error)
      alert("Failed to send transfer")
    }
  }

  const handleRequestApproval = async (transferId: number) => {
    try {
      const res = await fetch(`${API_BASE_URL}/inventory/transfers/${transferId}/request-approval`, {
        method: "POST",
        headers: getAuthHeaders(),
      })
      if (res.ok) {
        alert("Approval requested! Manager will review this transfer.")
        fetchData()
      } else {
        const err = await res.json()
        alert(err.message || "Failed to request approval")
      }
    } catch (error) {
      console.error("Request approval error:", error)
    }
  }

  const handleApproveTransfer = async (transferId: number, approved: boolean) => {
    const reason = approved ? "" : prompt("Enter rejection reason:")
    if (!approved && !reason) {
      alert("Rejection reason is required")
      return
    }
    
    try {
      const res = await fetch(`${API_BASE_URL}/inventory/transfers/${transferId}/process-approval`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ action: approved ? "approved" : "rejected", reason }),
      })
      if (res.ok) {
        alert(approved ? "Transfer approved!" : "Transfer rejected!")
        fetchData()
      } else {
        const err = await res.json()
        alert(err.message || "Failed to process approval")
      }
    } catch (error) {
      console.error("Process approval error:", error)
    }
  }

  const [showPartialReceiveModal, setShowPartialReceiveModal] = useState(false)
  const [partialReceiveItems, setPartialReceiveItems] = useState<Record<number, { received_quantity: number; discrepancy_reason: string }>>({})

  const handleReceiveTransfer = async (transferId: number) => {
    const transfer = transfers.find(t => t.transfer_id === transferId)
    if (!transfer) return
    
    // Check if there are any items with discrepancy already
    const hasExistingDiscrepancy = transfer.items?.some(item => 
      item.received_quantity !== item.sent_quantity && item.received_quantity > 0
    )
    
    if (hasExistingDiscrepancy) {
      // Already received, just confirm
      if (!confirm("This transfer has already been received. Are you sure?")) return
    } else {
      // Show partial receive modal to allow adjusting quantities
      setShowPartialReceiveModal(true)
      setSelectedTransfer(transfer)
      
      // Initialize with full quantities
      const initialItems: Record<number, { received_quantity: number; discrepancy_reason: string }> = {}
      transfer.items?.forEach(item => {
        initialItems[item.transfer_item_id] = {
          received_quantity: item.sent_quantity,
          discrepancy_reason: ""
        }
      })
      setPartialReceiveItems(initialItems)
    }
  }

  const confirmReceiveWithItems = async () => {
    if (!selectedTransfer) return
    
    try {
      const res = await fetch(`${API_BASE_URL}/inventory/transfers/${selectedTransfer.transfer_id}/receive`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ 
          received_items: Object.entries(partialReceiveItems).map(([id, data]) => ({
            transfer_item_id: parseInt(id),
            received_quantity: data.received_quantity,
            discrepancy_reason: data.discrepancy_reason || null
          }))
        }),
      })
      if (res.ok) {
        const result = await res.json()
        alert(result.hasDiscrepancy ? "Transfer received with discrepancies!" : "Transfer received successfully!")
        setShowPartialReceiveModal(false)
        fetchData()
      } else {
        const err = await res.json()
        alert(err.message || "Failed to receive transfer")
      }
    } catch (error) {
      console.error("Receive transfer error:", error)
    }
  }

  const handleCancelTransfer = async (transferId: number) => {
    const reason = prompt("Please enter cancellation reason:")
    if (!reason) return

    try {
      const res = await fetch(`${API_BASE_URL}/inventory/transfers/${transferId}/cancel`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ reason }),
      })

      if (res.ok) {
        alert("Transfer cancelled successfully!")
        fetchData()
      } else {
        const err = await res.json()
        alert(err.message || "Failed to cancel transfer")
      }
    } catch (error) {
      console.error("Cancel transfer error:", error)
      alert("Failed to cancel transfer")
    }
  }

  const addItem = () => {
    setNewTransfer((prev) => ({
      ...prev,
      items: [...prev.items, { product_id: 0, product_name: "", quantity: 1 }],
    }))
  }

  const updateItem = (index: number, field: string, value: any) => {
    const updatedItems = [...newTransfer.items]
    updatedItems[index] = { ...updatedItems[index], [field]: value }

    if (field === "product_id") {
      const product = products.find((p) => p.product_id === parseInt(value))
      if (product) updatedItems[index].product_name = product.name
    }

    setNewTransfer((prev) => ({ ...prev, items: updatedItems }))
  }

  const removeItem = (index: number) => {
    setNewTransfer((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }))
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 p-4 md:p-6">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Inventory Transfers</h1>
            <p className="text-slate-600 dark:text-slate-400 mt-1">Transfer stock between branches</p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Transfer
          </button>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-6 flex flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
          >
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="in_transit">In Transit</option>
            <option value="received">Received</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </motion.div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : transfers.length === 0 ? (
        <div className="text-center py-12">
          <ArrowRightLeft className="w-12 h-12 mx-auto text-slate-400 mb-4" />
          <p className="text-slate-600 dark:text-slate-400">No transfers found</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {transfers.map((transfer) => (
            <motion.div
              key={transfer.transfer_id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm"
            >
              <div className="flex items-start justify-between flex-wrap gap-4">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <span className="font-mono text-lg font-semibold text-slate-900 dark:text-white">
                      {transfer.transfer_number}
                    </span>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[transfer.status]}`}>
                      {statusLabels[transfer.status] || transfer.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                    <Building2 className="w-4 h-4" />
                    <span>{transfer.source_branch_name}</span>
                    <ArrowRightLeft className="w-4 h-4 text-blue-500" />
                    <span>{transfer.destination_branch_name}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {new Date(transfer.created_at).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handlePrintTransfer(transfer)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 text-slate-600 text-sm rounded-lg hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600"
                  >
                    <Printer className="w-4 h-4" />
                    Print
                  </button>
                  
                  {/* Approval Status Badge */}
                  {transfer.approval_status && transfer.approval_status !== 'pending' && (
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[transfer.approval_status]}`}>
                      {statusLabels[transfer.approval_status] || transfer.approval_status}
                    </span>
                  )}
                  
                  {/* Request Approval Button - for pending transfers without approval */}
                  {transfer.status === "pending" && (!transfer.approval_status || transfer.approval_status === null) && (
                    <button
                      onClick={() => handleRequestApproval(transfer.transfer_id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-orange-100 text-orange-600 text-sm rounded-lg hover:bg-orange-200 dark:bg-orange-900/30 dark:text-orange-400"
                    >
                      <Eye className="w-4 h-4" />
                      Request Approval
                    </button>
                  )}
                  
                  {/* Manager can approve/reject pending approvals */}
                  {transfer.approval_status === "pending" && (
                    <>
                      <button
                        onClick={() => handleApproveTransfer(transfer.transfer_id, true)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Approve
                      </button>
                      <button
                        onClick={() => handleApproveTransfer(transfer.transfer_id, false)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-red-100 text-red-600 text-sm rounded-lg hover:bg-red-200 dark:bg-red-900/30 dark:text-red-400"
                      >
                        <XCircle className="w-4 h-4" />
                        Reject
                      </button>
                    </>
                  )}
                  
                  {/* Send Button - only for approved transfers */}
                  {transfer.status === "pending" && transfer.approval_status === "approved" && (
                    <button
                      onClick={() => handleSendTransfer(transfer.transfer_id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700"
                    >
                      <Truck className="w-4 h-4" />
                      Send
                    </button>
                  )}
                  
                  {/* Show warning if trying to send without approval */}
                  {transfer.status === "pending" && transfer.approval_status !== "approved" && transfer.approval_status !== "pending" && (
                    <span className="text-xs text-orange-600 dark:text-orange-400">
                      Needs approval
                    </span>
                  )}
                  
                  {/* Receive Button */}
                  {(transfer.status === "in_transit" || transfer.status === "partially_received") && (
                    <button
                      onClick={() => handleReceiveTransfer(transfer.transfer_id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700"
                    >
                      <CheckCircle className="w-4 h-4" />
                      {transfer.status === "partially_received" ? "View Received" : "Receive"}
                    </button>
                  )}
                  {transfer.status === "pending" && (
                    <button
                      onClick={() => handleCancelTransfer(transfer.transfer_id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-red-100 text-red-600 text-sm rounded-lg hover:bg-red-200 dark:bg-red-900/30 dark:text-red-400"
                    >
                      <XCircle className="w-4 h-4" />
                      Cancel
                    </button>
                  )}
                </div>
              </div>

              {transfer.items && transfer.items.length > 0 && (
                <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Items:</p>
                  <div className="flex flex-wrap gap-2">
                    {transfer.items.map((item) => (
                      <span
                        key={item.transfer_item_id}
                        className="inline-flex items-center gap-1 px-2 py-1 bg-slate-100 dark:bg-slate-700 rounded text-xs"
                      >
                        <Package className="w-3 h-3" />
                        {item.product_name} × {item.quantity}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-slate-800 rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
          >
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-4">Create New Transfer</h2>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Source Branch
                  </label>
                  <select
                    value={newTransfer.source_branch_id}
                    onChange={(e) => setNewTransfer({ ...newTransfer, source_branch_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700"
                  >
                    <option value="">Select Source</option>
                    {branches.map((b) => (
                      <option key={b.branch_id} value={b.branch_id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Destination Branch
                  </label>
                  <select
                    value={newTransfer.destination_branch_id}
                    onChange={(e) => setNewTransfer({ ...newTransfer, destination_branch_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700"
                  >
                    <option value="">Select Destination</option>
                    {branches.map((b) => (
                      <option key={b.branch_id} value={b.branch_id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Notes</label>
                <textarea
                  value={newTransfer.notes}
                  onChange={(e) => setNewTransfer({ ...newTransfer, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700"
                  rows={2}
                  placeholder="Optional notes..."
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Items</label>
                  <button
                    type="button"
                    onClick={addItem}
                    className="text-sm text-blue-600 hover:text-blue-700"
                  >
                    + Add Item
                  </button>
                </div>
                {newTransfer.items.length === 0 ? (
                  <p className="text-sm text-slate-500">No items added</p>
                ) : (
                  <div className="space-y-2">
                    {newTransfer.items.map((item, index) => (
                      <div key={index} className="flex items-center gap-2 p-2 bg-slate-50 dark:bg-slate-700 rounded-lg">
                        <select
                          value={item.product_id}
                          onChange={(e) => updateItem(index, "product_id", e.target.value)}
                          className="flex-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm"
                        >
                          <option value={0}>Select Product</option>
                          {products.map((p) => (
                            <option key={p.product_id} value={p.product_id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          value={item.quantity}
                          onChange={(e) => updateItem(index, "quantity", parseInt(e.target.value) || 0)}
                          className="w-20 px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm"
                          min={1}
                        />
                        <button
                          type="button"
                          onClick={() => removeItem(index)}
                          className="text-red-500 hover:text-red-600"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 text-slate-600 hover:text-slate-800 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateTransfer}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Create Transfer
              </button>
            </div>
            </motion.div>
        </div>
      )}

      {/* Print Preview Modal */}
      {showPrintPreview && selectedTransfer && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-auto">
            <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                Transfer Document - {selectedTransfer.transfer_number}
              </h3>
              <button
                onClick={() => setShowPrintPreview(false)}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            
            <div ref={printRef} className="p-6">
              <div className="text-center border-b-2 border-slate-800 dark:border-slate-200 pb-4 mb-6">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">STOCK TRANSFER NOTE</h2>
                <p className="text-slate-600 dark:text-slate-400">BizHub Enterprise ERP</p>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Transfer No:</p>
                  <p className="font-mono font-semibold text-slate-900 dark:text-white">{selectedTransfer.transfer_number}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Date:</p>
                  <p className="font-semibold text-slate-900 dark:text-white">{new Date(selectedTransfer.created_at).toLocaleDateString()}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">From Branch:</p>
                  <p className="font-semibold text-slate-900 dark:text-white">{selectedTransfer.source_branch_name}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">To Branch:</p>
                  <p className="font-semibold text-slate-900 dark:text-white">{selectedTransfer.destination_branch_name}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Status:</p>
                  <p className="font-semibold text-slate-900 dark:text-white capitalize">{selectedTransfer.status.replace('_', ' ')}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Requested By:</p>
                  <p className="font-semibold text-slate-900 dark:text-white">{selectedTransfer.requested_by_name || 'N/A'}</p>
                </div>
              </div>

              <table className="w-full border-collapse border border-slate-300 dark:border-slate-600 mb-6">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-700">
                    <th className="border border-slate-300 dark:border-slate-600 px-3 py-2 text-left text-sm font-semibold">Product</th>
                    <th className="border border-slate-300 dark:border-slate-600 px-3 py-2 text-center text-sm font-semibold">Qty</th>
                    <th className="border border-slate-300 dark:border-slate-600 px-3 py-2 text-center text-sm font-semibold">Sent</th>
                    <th className="border border-slate-300 dark:border-slate-600 px-3 py-2 text-center text-sm font-semibold">Received</th>
                  </tr>
                </thead>
                <tbody>
                  {(selectedTransfer.items || []).map((item) => (
                    <tr key={item.transfer_item_id}>
                      <td className="border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm">{item.product_name}</td>
                      <td className="border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm text-center">{item.quantity}</td>
                      <td className="border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm text-center">{item.sent_quantity || '-'}</td>
                      <td className="border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm text-center">{item.received_quantity || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {selectedTransfer.notes && (
                <div className="mb-6">
                  <p className="text-sm text-slate-500 dark:text-slate-400">Notes:</p>
                  <p className="text-slate-900 dark:text-white">{selectedTransfer.notes}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-8 mt-8 pt-8 border-t border-slate-300 dark:border-slate-600">
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">Prepared By:</p>
                  <p className="border-b border-slate-300 dark:border-slate-600 pb-2">{selectedTransfer.requested_by_name || '________________'}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">Approved By:</p>
                  <p className="border-b border-slate-300 dark:border-slate-600 pb-2">{selectedTransfer.approved_by_name || '________________'}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-8 mt-8">
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">Signature (Source):</p>
                  <p className="border-b border-slate-300 dark:border-slate-600 pb-2">________________</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">Signature (Receiver):</p>
                  <p className="border-b border-slate-300 dark:border-slate-600 pb-2">________________</p>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-2">
              <button
                onClick={() => setShowPrintPreview(false)}
                className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg"
              >
                Close
              </button>
              <button
                onClick={handlePrint}
                className="px-4 py-2 bg-primary text-white rounded-lg hover:opacity-90 flex items-center gap-2"
              >
                <Printer className="w-4 h-4" />
                Print Document
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Partial Receive Modal */}
      <PartialReceiveModal 
        isOpen={showPartialReceiveModal}
        onClose={() => setShowPartialReceiveModal(false)}
        transfer={selectedTransfer}
        items={partialReceiveItems}
        onUpdateItem={(id, field, value) => setPartialReceiveItems(prev => ({
          ...prev,
          [id]: { ...prev[id], [field]: value }
        }))}
        onConfirm={confirmReceiveWithItems}
      />
    </div>
  )
}

// Partial Receive Modal Component
function PartialReceiveModal({ 
  isOpen, 
  onClose, 
  transfer, 
  items, 
  onUpdateItem, 
  onConfirm 
}: {
  isOpen: boolean
  onClose: () => void
  transfer: Transfer | null
  items: Record<number, { received_quantity: number; discrepancy_reason: string }>
  onUpdateItem: (id: number, field: string, value: any) => void
  onConfirm: () => void
}) {
  if (!isOpen || !transfer) return null
  
  const totalSent = transfer.items?.reduce((sum, item) => sum + item.sent_quantity, 0) || 0
  const totalReceived = Object.values(items).reduce((sum, item) => sum + item.received_quantity, 0)
  const hasDiscrepancy = totalReceived !== totalSent
  
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-800 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-auto">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            Receive Transfer - {transfer.transfer_number}
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg">
            <XCircle className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-4 space-y-4">
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
            <p className="text-sm text-blue-800 dark:text-blue-200">
              Adjust received quantities if items were damaged, lost, or different from what was sent.
            </p>
          </div>
          
          {transfer.items?.map((item) => (
            <div key={item.transfer_item_id} className="border border-slate-200 dark:border-slate-700 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-slate-900 dark:text-white">{item.product_name}</span>
                <span className="text-sm text-slate-500">Sent: {item.sent_quantity}</span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-500 dark:text-slate-400">Received Qty</label>
                  <input
                    type="number"
                    min={0}
                    max={item.sent_quantity}
                    value={items[item.transfer_item_id]?.received_quantity || 0}
                    onChange={(e) => onUpdateItem(item.transfer_item_id, 'received_quantity', parseInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg dark:bg-slate-700"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-500 dark:text-slate-400">Discrepancy Reason (optional)</label>
                  <select
                    value={items[item.transfer_item_id]?.discrepancy_reason || ""}
                    onChange={(e) => onUpdateItem(item.transfer_item_id, 'discrepancy_reason', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg dark:bg-slate-700"
                  >
                    <option value="">No discrepancy</option>
                    <option value="damaged">Damaged</option>
                    <option value="missing">Missing/Lost</option>
                    <option value="wrong_item">Wrong Item</option>
                    <option value="expired">Expired</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
            </div>
          ))}
          
          <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-700">
            <div>
              <p className="text-sm text-slate-500">Total Sent: {totalSent}</p>
              <p className={`font-semibold ${hasDiscrepancy ? 'text-orange-600' : 'text-green-600'}`}>
                Total Received: {totalReceived} 
                {hasDiscrepancy && ` (${totalSent - totalReceived} difference)`}
              </p>
            </div>
          </div>
        </div>
        
        <div className="p-4 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
          >
            <CheckCircle className="w-4 h-4" />
            Confirm Receipt
          </button>
        </div>
      </div>
    </div>
  )
}

function Building2({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
    </svg>
  )
}