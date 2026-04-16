"use client"

import { useEffect, useMemo, useState } from "react"
import { motion } from "framer-motion"
import { CheckCircle2, ClipboardCheck, PackageCheck, RefreshCw, ShieldAlert, Truck } from "lucide-react"
import { getAuthToken } from "@/lib/auth"
import { toast } from "sonner"

interface ReadyItem {
  purchase_request_item_id: number
  product_id?: number | null
  variant_id?: number | null
  product_name: string
  variant_name?: string | null
  requested_quantity: number
  unit_cost: number
}

interface ReadyRequest {
  purchase_request_id: number
  request_number: string
  supplier_name: string
  branch_name: string
  branch_id: number
  status: string
  notes?: string | null
  items: ReadyItem[]
}

interface ReceiptItem {
  stock_receipt_item_id: number
  product_name: string
  expected_quantity: number
  received_quantity: number
  damaged_quantity: number
  missing_quantity: number
  notes?: string | null
}

interface StockReceipt {
  stock_receipt_id: number
  receipt_number: string
  status: string
  items: ReceiptItem[]
}

interface EditableLine extends ReceiptItem {
  expired_quantity: number
}

export default function ReceiveStockPage() {
  const [readyRequests, setReadyRequests] = useState<ReadyRequest[]>([])
  const [selectedRequest, setSelectedRequest] = useState<ReadyRequest | null>(null)
  const [activeReceipt, setActiveReceipt] = useState<StockReceipt | null>(null)
  const [lines, setLines] = useState<EditableLine[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [receiptNotes, setReceiptNotes] = useState("")
  const [priceDecision, setPriceDecision] = useState<any>(null)

  const token = getAuthToken()

  const fetchReadyRequests = async () => {
    if (!token) return
    try {
      const response = await fetch("/api/stock-receipts/requests/ready", {
        headers: { Authorization: `Bearer ${token}` },
      })
      const result = await response.json()
      const rows = Array.isArray(result) ? result : (result?.data || [])
      setReadyRequests(rows as ReadyRequest[])
      if (!selectedRequest && rows.length > 0) {
        setSelectedRequest(rows[0] as ReadyRequest)
      }
    } catch (error) {
      console.error("Failed to fetch ready requests:", error)
    } finally {
      setLoading(false)
    }
  }

  const fetchPriceDecision = async (requestId: number) => {
    if (!token) return
    try {
      const response = await fetch(`/api/purchase-requests/${requestId}/price-decision`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) return
      const result = await response.json()
      setPriceDecision(result?.data || null)
    } catch (error) {
      console.error("Failed to fetch price decision:", error)
    }
  }

  useEffect(() => {
    fetchReadyRequests()
  }, [])

  useEffect(() => {
    if (selectedRequest) {
      fetchPriceDecision(selectedRequest.purchase_request_id)
    }
  }, [selectedRequest])

  useEffect(() => {
    fetchReadyRequests()
  }, [])

  const startReceipt = async () => {
    if (!selectedRequest || !token) return
    setActionLoading(true)
    try {
      const createResp = await fetch("/api/stock-receipts", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          purchase_request_id: selectedRequest.purchase_request_id,
          branch_id: selectedRequest.branch_id,
          notes: selectedRequest.notes || "Receipt started by inventory staff",
        }),
      })
      const createResult = await createResp.json().catch(() => ({}))
      if (!createResp.ok) throw new Error(createResult?.message || "Could not create stock receipt")
      const receipt = createResult?.data as StockReceipt
      if (!receipt?.stock_receipt_id) throw new Error("Receipt created but no receipt ID returned")
      setActiveReceipt(receipt)
      setLines(
        (receipt.items || []).map((line) => ({
          ...line,
          expired_quantity: 0,
        }))
      )
      setReceiptNotes(receipt?.status || "")
    } catch (error: any) {
      toast.error(error?.message || "Failed to start receipt")
    } finally {
      setActionLoading(false)
    }
  }

  const updateLine = (lineId: number, key: keyof EditableLine, value: number | string) => {
    setLines((prev) =>
      prev.map((line) => {
        if (line.stock_receipt_item_id !== lineId) return line
        const next = { ...line, [key]: value } as EditableLine
        if (key === "received_quantity") {
          const expected = Number(next.expected_quantity || 0)
          const received = Number(next.received_quantity || 0)
          next.missing_quantity = Math.max(expected - received, 0)
        }
        return next
      })
    )
  }

  const saveInspection = async () => {
    if (!activeReceipt || !token) return
    setActionLoading(true)
    try {
      const payloadItems = lines.map((line) => ({
        stock_receipt_item_id: line.stock_receipt_item_id,
        expected_quantity: Number(line.expected_quantity || 0),
        received_quantity: Number(line.received_quantity || 0),
        damaged_quantity: Number(line.damaged_quantity || 0) + Number(line.expired_quantity || 0),
        missing_quantity: Number(line.missing_quantity || 0),
        notes:
          line.expired_quantity > 0
            ? `${line.notes || ""} Expired: ${line.expired_quantity}`.trim()
            : (line.notes || null),
      }))
      const response = await fetch(`/api/stock-receipts/${activeReceipt.stock_receipt_id}/inspect`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: payloadItems,
          notes: receiptNotes || "Inspection completed",
        }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result?.message || "Failed to save inspection")
      setActiveReceipt(result?.data as StockReceipt)
      toast.success("Inspection saved successfully.")
    } catch (error: any) {
      toast.error(error?.message || "Failed to save inspection")
    } finally {
      setActionLoading(false)
    }
  }

  const acceptReceipt = async () => {
    if (!activeReceipt || !token) return
    setActionLoading(true)
    try {
      const response = await fetch(`/api/stock-receipts/${activeReceipt.stock_receipt_id}/accept`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ notes: "Accepted by inventory team" }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result?.message || "Failed to accept receipt")
      setActiveReceipt(result?.data as StockReceipt)
      toast.success("Receipt accepted. Stock has been posted.")
      await fetchReadyRequests()
    } catch (error: any) {
      toast.error(error?.message || "Failed to accept receipt")
    } finally {
      setActionLoading(false)
    }
  }

  const totals = useMemo(() => {
    return lines.reduce(
      (acc, line) => {
        const expected = Number(line.expected_quantity || 0)
        const received = Number(line.received_quantity || 0)
        const damaged = Number(line.damaged_quantity || 0)
        const expired = Number(line.expired_quantity || 0)
        const missing = Number(line.missing_quantity || 0)
        const good = Math.max(received - damaged - expired, 0)
        acc.ordered += expected
        acc.received += received
        acc.good += good
        acc.damaged += damaged
        acc.expired += expired
        acc.missing += missing
        return acc
      },
      { ordered: 0, received: 0, good: 0, damaged: 0, expired: 0, missing: 0 }
    )
  }, [lines])

  return (
    <div className="p-1 md:p-2 space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Receive Stock</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Ordered to Received to Damaged/Expired to Missing to Accept into inventory.
          </p>
        </div>
        <button
          onClick={fetchReadyRequests}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm text-white hover:bg-slate-700"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-1 sales-surface rounded-2xl border border-cyan-400/20 bg-gradient-to-br from-slate-900 via-cyan-950 to-slate-900 p-4 text-slate-100">
          <div className="flex items-center gap-2 mb-3">
            <Truck size={16} className="text-cyan-300" />
            <h2 className="text-sm font-semibold">Ready To Receive Queue</h2>
          </div>
          {loading ? <p className="text-sm text-slate-300">Loading queue...</p> : null}
          <div className="space-y-2 max-h-[64vh] overflow-auto pr-1">
            {readyRequests.map((request) => (
              <button
                key={request.purchase_request_id}
                onClick={() => {
                  setSelectedRequest(request)
                  setActiveReceipt(null)
                  setLines([])
                }}
                className={`w-full rounded-xl border p-3 text-left transition ${
                  selectedRequest?.purchase_request_id === request.purchase_request_id
                    ? "border-cyan-400 bg-cyan-500/20"
                    : "border-slate-700 bg-slate-800/40 hover:bg-slate-800/70"
                }`}
              >
                <p className="text-sm font-semibold">{request.request_number}</p>
                <p className="text-xs text-slate-300">{request.supplier_name}</p>
                <p className="text-xs text-slate-400">{request.branch_name}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="xl:col-span-2 sales-surface rounded-2xl border border-cyan-400/20 bg-gradient-to-br from-slate-900 via-cyan-950 to-slate-900 p-5 text-slate-100">
          {!selectedRequest ? (
            <p className="text-sm text-slate-300">Select a ready request to start receiving.</p>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-xl font-bold">{selectedRequest.request_number}</h3>
                  <p className="text-xs text-slate-300">
                    {selectedRequest.supplier_name} | {selectedRequest.branch_name}
                  </p>
                </div>
                {!activeReceipt ? (
                  <button
                    onClick={startReceipt}
                    disabled={actionLoading}
                    className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2 text-sm hover:bg-cyan-500 disabled:opacity-60"
                  >
                    <ClipboardCheck size={16} />
                    Start Receipt
                  </button>
                ) : (
                  <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs text-emerald-300">
                    {activeReceipt.receipt_number} ({activeReceipt.status})
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {[
                  { label: "Ordered", value: totals.ordered, tone: "text-slate-100", icon: PackageCheck },
                  { label: "Received", value: totals.received, tone: "text-cyan-300", icon: ClipboardCheck },
                  { label: "Good Stock", value: totals.good, tone: "text-emerald-300", icon: CheckCircle2 },
                  { label: "Damaged", value: totals.damaged, tone: "text-amber-300", icon: ShieldAlert },
                  { label: "Expired", value: totals.expired, tone: "text-rose-300", icon: ShieldAlert },
                  { label: "Missing", value: totals.missing, tone: "text-orange-300", icon: ShieldAlert },
                ].map((card) => (
                  <motion.div key={card.label} whileHover={{ y: -2 }} className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-slate-400">{card.label}</p>
                      <card.icon size={14} className="text-slate-400" />
                    </div>
                    <p className={`mt-1 text-2xl font-bold ${card.tone}`}>{card.value}</p>
                  </motion.div>
                ))}
              </div>

              {/* Pricing Summary from Price Decision */}
              {priceDecision && priceDecision.decision_status === 'approved' && (
                <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-4">
                  <h4 className="text-sm font-semibold text-violet-300 mb-3">Approved Pricing</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-xs text-slate-400">Cost Price</p>
                      <p className="text-lg font-bold text-slate-100">{Number(priceDecision.new_cost || 0).toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Retail Price</p>
                      <p className="text-lg font-bold text-emerald-400">{Number(priceDecision.final_retail || 0).toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Margin</p>
                      <p className="text-lg font-bold text-cyan-400">{priceDecision.margin_percent}%</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Approved By</p>
                      <p className="text-sm font-medium text-violet-300">{priceDecision.decided_by_name || 'Manager'}</p>
                    </div>
                  </div>
                </div>
              )}

              {activeReceipt ? (
                <div className="rounded-2xl border border-slate-700 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[980px]">
                      <thead className="bg-slate-800/60">
                        <tr>
                          <th className="text-left text-xs px-3 py-3">Product</th>
                          <th className="text-right text-xs px-3 py-3">Ordered</th>
                          <th className="text-right text-xs px-3 py-3">Received</th>
                          <th className="text-right text-xs px-3 py-3">Damaged</th>
                          <th className="text-right text-xs px-3 py-3">Expired</th>
                          <th className="text-right text-xs px-3 py-3">Missing</th>
                          <th className="text-left text-xs px-3 py-3">Scenario</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-700/40">
                        {lines.map((line) => (
                          <tr key={line.stock_receipt_item_id} className="bg-slate-900/40">
                            <td className="px-3 py-3 text-sm">
                              {line.product_name}
                            </td>
                            <td className="px-3 py-3 text-sm text-right">{line.expected_quantity}</td>
                            <td className="px-3 py-3 text-right">
                              <input
                                type="number"
                                min={0}
                                value={line.received_quantity}
                                onChange={(e) => updateLine(line.stock_receipt_item_id, "received_quantity", Number(e.target.value || 0))}
                                className="w-20 rounded-lg border border-slate-600 bg-slate-900/70 px-2 py-1 text-right"
                              />
                            </td>
                            <td className="px-3 py-3 text-right">
                              <input
                                type="number"
                                min={0}
                                value={line.damaged_quantity}
                                onChange={(e) => updateLine(line.stock_receipt_item_id, "damaged_quantity", Number(e.target.value || 0))}
                                className="w-20 rounded-lg border border-slate-600 bg-slate-900/70 px-2 py-1 text-right"
                              />
                            </td>
                            <td className="px-3 py-3 text-right">
                              <input
                                type="number"
                                min={0}
                                value={line.expired_quantity}
                                onChange={(e) => updateLine(line.stock_receipt_item_id, "expired_quantity", Number(e.target.value || 0))}
                                className="w-20 rounded-lg border border-slate-600 bg-slate-900/70 px-2 py-1 text-right"
                              />
                            </td>
                            <td className="px-3 py-3 text-right">
                              <input
                                type="number"
                                min={0}
                                value={line.missing_quantity}
                                onChange={(e) => updateLine(line.stock_receipt_item_id, "missing_quantity", Number(e.target.value || 0))}
                                className="w-20 rounded-lg border border-slate-600 bg-slate-900/70 px-2 py-1 text-right"
                              />
                            </td>
                            <td className="px-3 py-3 text-xs text-slate-300">
                              Ordered {line.expected_quantity}, received {line.received_quantity}, damaged {line.damaged_quantity}, expired {line.expired_quantity}, missing {line.missing_quantity}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-cyan-500/30 bg-cyan-500/5 p-5 text-sm text-slate-300">
                  Click <strong>Start Receipt</strong> to open inspection lines.
                </div>
              )}

              <textarea
                rows={3}
                value={receiptNotes}
                onChange={(e) => setReceiptNotes(e.target.value)}
                placeholder="Inspection note (damaged reason, supplier issue, warehouse issue, etc.)"
                className="w-full rounded-xl border border-slate-600 bg-slate-900/70 px-3 py-2 text-sm"
              />

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={saveInspection}
                  disabled={!activeReceipt || actionLoading}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-sm hover:bg-blue-500 disabled:opacity-60"
                >
                  Save Inspection
                </button>
                <button
                  onClick={acceptReceipt}
                  disabled={!activeReceipt || actionLoading}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm hover:bg-emerald-500 disabled:opacity-60"
                >
                  Accept & Post To Inventory
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
