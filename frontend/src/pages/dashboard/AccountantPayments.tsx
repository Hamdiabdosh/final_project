import { useEffect, useMemo, useState } from "react"
import { motion } from "framer-motion"
import { CreditCard, FileDown, RefreshCw, Send, ChevronRight, Check, FileText, Wallet, PackageCheck, X, Upload, Camera, AlertTriangle, ClipboardCheck, DollarSign, ArrowRight, CheckCircle } from "lucide-react"
import { toast } from "sonner"
import { getAuthToken } from "@/lib/auth"
import ModalPortal from "@/components/modal-portal"
import RequestChatter from "../../components/purchase-requests/RequestChatter"

type WorkflowStatus = "po_created" | "advance_paid" | "reconciled" | "delivered" | "inspected" | "final_payment" | "purchasing" | "ready_to_receive" | string

interface RequestItem {
  purchase_request_item_id?: number
  product_name: string
  requested_quantity: number
  unit_cost: number
  total_cost: number
  variant_attributes_label?: string | null
  variant_sku?: string | null
  notes?: string | null
}

interface PurchaseRequest {
  purchase_request_id: number
  request_number: string
  supplier_name: string
  branch_name: string
  status: WorkflowStatus
  total_amount: number
  tax_type?: string | null
  tax_amount?: number | null
  grand_total?: number | null
  advance_amount?: number | null
  items: RequestItem[]
  budget_approved?: boolean
  budget_max_price?: number | null
  budget_delivery_days?: number | null
  budget_payment_terms?: string | null
  budget_set_by?: string | null
}

interface InspectionItem {
  product_name: string
  expected_quantity: number
  received_quantity: number
  damaged_quantity: number
  missing_quantity: number
  unit_cost: number
  condition_status: string
}

interface InspectionData {
  receipt: {
    receipt_number: string
    status: string
    received_by_name: string
    items: InspectionItem[]
    summary: {
      totalExpected: number
      totalReceived: number
      totalDamaged: number
      totalMissing: number
      totalGoodQuantity: number
      inspectedAmount: number
      hasDiscrepancies: boolean
    }
  } | null
  payment_evidence: Array<{
    payment_evidence_id: number
    payment_type: string
    evidence_url: string
    description: string
  }>
}

const money = (v: number | null | undefined) => `$${Number(v || 0).toFixed(2)}`

const financeSteps = [
  { key: "po_created", label: "PO Created", icon: FileText },
  { key: "advance_paid", label: "Advance Paid", icon: Wallet },
  { key: "reconciled", label: "Reconciled", icon: Check },
  { key: "final_payment", label: "Final Payment", icon: CreditCard },
  { key: "ready_to_receive", label: "Ready to Receive", icon: PackageCheck },
]

const statusColors: Record<string, string> = {
  po_created: "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
  advance_paid: "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
  reconciled: "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
  delivered: "bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300",
  inspected: "bg-cyan-100 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-300",
  final_payment: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  purchasing: "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300",
  ready_to_receive: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
}

export default function AccountantPaymentsPage() {
  const [requests, setRequests] = useState<PurchaseRequest[]>([])
  const [selected, setSelected] = useState<PurchaseRequest | null>(null)
  const [selectedItemIndex, setSelectedItemIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [paymentReference, setPaymentReference] = useState("")
  const [invoiceNumber, setInvoiceNumber] = useState("")
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().slice(0, 10))
  const [paymentNotes, setPaymentNotes] = useState("")
  const [inspectionData, setInspectionData] = useState<InspectionData | null>(null)
  const [loadingInspection, setLoadingInspection] = useState(false)

  // Chatter state
  const [showChatter, setShowChatter] = useState(false)
  const [chatterRefresh, setChatterRefresh] = useState(0)

  // Price decision state
  const [priceDecision, setPriceDecision] = useState<any>(null)

  // Supplier offers state
  const [supplierOffers, setSupplierOffers] = useState<any[]>([])

  // Price review state
  const [priceReviewRequests, setPriceReviewRequests] = useState<any[]>([])
  const [showPriceReviewDetail, setShowPriceReviewDetail] = useState<any>(null)
  const [accountantReviewNotes, setAccountantReviewNotes] = useState("")

  // Payment modal state
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [paymentModalType, setPaymentModalType] = useState<"advance" | "final">("advance")
  const [modalAdvanceAmount, setModalAdvanceAmount] = useState("")
  const [modalPaymentRef, setModalPaymentRef] = useState("")
  const [modalInvoiceQty, setModalInvoiceQty] = useState("")
  const [modalNotes, setModalNotes] = useState("")

  // Enhanced payment fields
  const [proformaNumber, setProformaNumber] = useState("")
  const [proformaDate, setProformaDate] = useState("")
  const [supplierTin, setSupplierTin] = useState("")
  const [taxType, setTaxType] = useState<"VAT" | "TOT" | "EXEMPT">("VAT")
  const [withholdingPercent, setWithholdingPercent] = useState("0")
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<"bank_transfer" | "telebirr" | "cbe_birr" | "cheque" | "cash">("bank_transfer")
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10))
  const [proformaFile, setProformaFile] = useState<File | null>(null)
  const [proformaPreview, setProformaPreview] = useState<string | null>(null)
  const [advancePercentage, setAdvancePercentage] = useState("30")

  // Evidence upload state
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null)
  const [evidencePreview, setEvidencePreview] = useState<string | null>(null)
  const [evidenceDescription, setEvidenceDescription] = useState("")
  const [uploadingEvidence, setUploadingEvidence] = useState(false)

  const selectedLine = selected?.items?.[selectedItemIndex] || null
  const activeStepIndex = selected ? Math.max(financeSteps.findIndex(s => s.key === selected.status), 0) : -1

  const fetchRequests = async () => {
    const token = getAuthToken()
    if (!token) return
    try {
      setLoading(true)
      const response = await fetch("/api/purchase-requests", {
        headers: { Authorization: `Bearer ${token}` },
      })
      const result = await response.json()
      const rows = Array.isArray(result) ? result : (result?.data || [])
      const filtered = (rows as PurchaseRequest[]).filter((r) =>
        ["po_created", "advance_paid", "reconciled", "delivered", "inspected", "final_payment", "purchasing", "ready_to_receive"].includes(r.status)
      )
      setRequests(filtered)
      if (!selected && filtered.length > 0) setSelected(filtered[0])
    } catch (error) {
      console.error("Failed to load accountant queue:", error)
    } finally {
      setLoading(false)
    }
  }

  const fetchInspectionData = async (requestId: number) => {
    const token = getAuthToken()
    if (!token) return
    try {
      setLoadingInspection(true)
      const response = await fetch(`/api/purchase-requests/${requestId}/inspection`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) return
      const result = await response.json()
      setInspectionData(result?.data || null)
    } catch (error) {
      console.error("Failed to load inspection data:", error)
    } finally {
      setLoadingInspection(false)
    }
  }

  const fetchPriceDecision = async (requestId: number) => {
    const token = getAuthToken()
    if (!token) return
    try {
      const response = await fetch(`/api/purchase-requests/${requestId}/price-decision`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) return
      const result = await response.json()
      setPriceDecision(result?.data || null)
    } catch (error) {
      console.error("Failed to load price decision:", error)
    }
  }

  const fetchSupplierOffers = async (requestId: number) => {
    const token = getAuthToken()
    if (!token) return
    try {
      const response = await fetch(`/api/purchase-requests/${requestId}/offers`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) return
      const result = await response.json()
      setSupplierOffers(result?.data || [])
    } catch (error) {
      console.error("Failed to load supplier offers:", error)
    }
  }

  const fetchPriceReviewRequests = async () => {
    const token = getAuthToken()
    if (!token) return
    try {
      const response = await fetch(`/api/purchase-requests/price-reviews/pending`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) return
      const result = await response.json()
      setPriceReviewRequests(result?.data || [])
    } catch (error) {
      console.error("Failed to load price review requests:", error)
    }
  }

  const submitAccountantReview = async () => {
    if (!showPriceReviewDetail) return
    const token = getAuthToken()
    if (!token) return
    try {
      const response = await fetch(`/api/purchase-requests/${showPriceReviewDetail.purchase_request_id}/price-review/${showPriceReviewDetail.id}/accountant-review`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ 
          accountant_notes: accountantReviewNotes,
          approved_price: showPriceReviewDetail.proposed_price,
          approved_quantity: showPriceReviewDetail.proposed_quantity
        }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result?.message || "Failed to submit review")
      toast.success("Price reviewed - sent to manager for approval")
      setShowPriceReviewDetail(null)
      setAccountantReviewNotes("")
      await fetchPriceReviewRequests()
    } catch (error: any) {
      toast.error(error?.message || "Failed to submit review")
    }
  }

  const postSystemMessage = async (requestId: number, message: string, stage: string) => {
    const token = getAuthToken()
    if (!token) return
    try {
      await fetch(`/api/purchase-requests/${requestId}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message,
          message_type: 'system',
          stage,
          is_system_message: true,
        }),
      })
    } catch (error) {
      console.error('Failed to post system message:', error)
    }
  }

  useEffect(() => { fetchRequests() }, [])
  useEffect(() => { 
    void fetchPriceReviewRequests() 
  }, [])

  useEffect(() => {
    if (!selected) return
    setInvoiceNumber(`${selected.request_number}-INV`)
    setPaymentReference(`${selected.request_number}-PAY`)
    setSelectedItemIndex(0)
    void fetchInspectionData(selected.purchase_request_id)
    void fetchPriceDecision(selected.purchase_request_id)
    void fetchSupplierOffers(selected.purchase_request_id)
  }, [selected])

  const totals = useMemo(() => {
    if (!selected) return { subTotal: 0, tax: 0, grand: 0 }
    const subTotal = Number(selected.total_amount || 0)
    const tax = Number(selected.tax_amount || 0)
    const grand = Number(selected.grand_total || subTotal + tax)
    return { subTotal, tax, grand }
  }, [selected])

  // Auto-calculate inspected amount for final payment
  const inspectedAmount = useMemo(() => {
    if (!inspectionData?.receipt?.summary) return null
    return inspectionData.receipt.summary.inspectedAmount
  }, [inspectionData])

  const openPaymentModal = (type: "advance" | "final") => {
    setPaymentModalType(type)
    // Reset all payment fields
    setProformaNumber(`${selected?.request_number || ''}-PRO-${Date.now().toString().slice(-4)}`)
    setProformaDate(new Date().toISOString().slice(0, 10))
    setSupplierTin("")
    setTaxType("VAT")
    setWithholdingPercent("0")
    setSelectedPaymentMethod("bank_transfer")
    setPaymentDate(new Date().toISOString().slice(0, 10))
    setProformaFile(null)
    setProformaPreview(null)
    setAdvancePercentage("30")
    
    if (type === "advance") {
      const percent = Number(advancePercentage) || 30
      setModalAdvanceAmount(totals.subTotal > 0 ? String(Math.round(totals.subTotal * percent / 100)) : "")
      setModalInvoiceQty("")
    } else {
      // Auto-fill with inspected amount if available
      if (inspectedAmount !== null) {
        setModalAdvanceAmount(String(inspectedAmount))
      } else {
        setModalAdvanceAmount(String(totals.subTotal))
      }
      const suggestedQty = inspectionData?.receipt?.summary?.totalGoodQuantity ?? (selected?.items || []).reduce((sum, item) => sum + Number(item.requested_quantity || 0), 0)
      setModalInvoiceQty(String(suggestedQty || 0))
    }
    setModalPaymentRef(`${selected?.request_number}-${type === "advance" ? "ADV" : "FIN"}-${Date.now().toString().slice(-4)}`)
    setModalNotes("")
    setShowPaymentModal(true)
  }

  const submitPayment = async () => {
    if (!selected) return
    const token = getAuthToken()
    if (!token) return
    setSaving(true)
    try {
      const endpoint = paymentModalType === "advance" ? "record-advance" : "final-payment"
      const body: Record<string, unknown> = {
        payment_reference: modalPaymentRef,
        note: modalNotes || `${paymentModalType === "advance" ? "Advance" : "Final"} payment recorded`,
        // Enhanced payment fields
        proforma_number: proformaNumber,
        proforma_date: proformaDate,
        supplier_tin: supplierTin,
        tax_type: taxType,
        withholding_percent: Number(withholdingPercent) || 0,
        payment_method: selectedPaymentMethod,
        payment_date: paymentDate,
        advance_percentage: Number(advancePercentage) || 30,
      }

      if (paymentModalType === "advance") {
        body.advance_amount = Number(modalAdvanceAmount)
        body.advance_percentage = Number(advancePercentage) || 30
      } else {
        // 3-Way Matching Validation for Final Payment
        const poQuantity = (selected?.items || []).reduce((sum, item) => sum + Number(item.requested_quantity || 0), 0)
        const invoiceQuantity = Number(modalInvoiceQty || 0)
        const receivedQuantity = inspectionData?.receipt?.summary?.totalReceived || 0
        
        // Check for significant mismatches (>5% difference)
        const poVsInvoiceDiff = Math.abs(poQuantity - invoiceQuantity) / poQuantity * 100
        const poVsReceivedDiff = Math.abs(poQuantity - receivedQuantity) / poQuantity * 100
        
        if (poVsInvoiceDiff > 5 || poVsReceivedDiff > 5) {
          const mismatchWarning = `⚠️ Quantity Mismatch Detected:\n• PO Quantity: ${poQuantity}\n• Invoice Quantity: ${invoiceQuantity}\n• Received Quantity: ${receivedQuantity}\n\nThis will be flagged for review. Continue anyway?`
          if (!window.confirm(mismatchWarning)) {
            setSaving(false)
            return
          }
        }
        
        // Calculate final payment: Received Value - Advance Paid - Withholding - Damages
        const receivedValue = inspectionData?.receipt?.summary?.inspectedAmount || Number(modalAdvanceAmount)
        const advancePaid = selected?.advance_amount || 0
        const withholdingAmount = (receivedValue - advancePaid) * (Number(withholdingPercent) || 0) / 100
        const damagedAmount = (inspectionData?.receipt?.summary?.totalDamaged || 0) * 
          ((selected?.items || []).reduce((sum, item) => sum + Number(item.unit_cost || 0), 0) / (selected?.items || []).length || 0)
        const finalPaymentAmount = receivedValue - advancePaid - withholdingAmount - damagedAmount
        
        body.final_invoice_number = invoiceNumber
        body.final_invoice_date = invoiceDate
        body.invoice_total_quantity = Number(modalInvoiceQty || 0)
        body.final_payment_calculation = {
          received_value: receivedValue,
          advance_paid: advancePaid,
          withholding_amount: withholdingAmount,
          damaged_amount: damagedAmount,
          final_payment: Math.max(0, finalPaymentAmount)
        }
      }

      const response = await fetch(`/api/purchase-requests/${selected.purchase_request_id}/${endpoint}`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result?.message || `Failed to record ${paymentModalType} payment`)

      // Upload proforma invoice if attached
      if (proformaFile) {
        const formData = new FormData()
        formData.append("image", proformaFile)
        formData.append("payment_type", paymentModalType === "advance" ? "advance_proforma" : "final_proforma")
        formData.append("description", `Proforma Invoice ${proformaNumber}`)
        await fetch(`/api/purchase-requests/${selected.purchase_request_id}/payment-evidence`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        })
      }

      // If final payment, also send to ready-to-receive
      if (paymentModalType === "final") {
        const payloadItems = (selected.items || []).map((item) => ({
          purchase_request_item_id: item.purchase_request_item_id,
          requested_quantity: Number(item.requested_quantity || 0),
          unit_cost: Number(item.unit_cost || 0),
        }))
        const readyResponse = await fetch(`/api/purchase-requests/${selected.purchase_request_id}/ready-to-receive`, {
          method: "PUT",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            supplier_invoice_number: invoiceNumber,
            supplier_invoice_date: invoiceDate,
            items: payloadItems,
            notes: `Final payment. Ref: ${modalPaymentRef}. ${modalNotes}`.trim(),
          }),
        })
        if (!readyResponse.ok) {
          const readyResult = await readyResponse.json().catch(() => ({}))
          throw new Error(readyResult?.message || "Failed to send to receive")
        }
      }

      toast.success(`${paymentModalType === "advance" ? "Advance" : "Final"} payment recorded successfully`)
      setShowPaymentModal(false)
      await fetchRequests()
    } catch (error: any) {
      toast.error(error?.message || "Action failed")
    } finally {
      setSaving(false)
    }
  }

  const handleProformaSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith("image/") && !file.type.includes("pdf")) {
      toast.error("Please select an image or PDF file")
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File must be under 10MB")
      return
    }
    setProformaFile(file)
    if (file.type.startsWith("image/")) {
      const reader = new FileReader()
      reader.onloadend = () => setProformaPreview(reader.result as string)
      reader.readAsDataURL(file)
    } else {
      setProformaPreview(null)
    }
  }

  const handleEvidenceSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file")
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File must be under 5MB")
      return
    }
    setEvidenceFile(file)
    const reader = new FileReader()
    reader.onloadend = () => setEvidencePreview(reader.result as string)
    reader.readAsDataURL(file)
  }

  const uploadEvidence = async () => {
    if (!selected || !evidenceFile) return
    const token = getAuthToken()
    if (!token) return
    setUploadingEvidence(true)
    try {
      const formData = new FormData()
      formData.append("image", evidenceFile)
      formData.append("payment_type", paymentModalType === "advance" ? "advance" : "final")
      formData.append("description", evidenceDescription || `${paymentModalType === "advance" ? "Advance" : "Final"} payment screenshot`)

      const response = await fetch(`/api/purchase-requests/${selected.purchase_request_id}/payment-evidence`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      })

      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result?.message || "Failed to upload evidence")
      
      await fetchInspectionData(selected.purchase_request_id)
      setEvidenceFile(null)
      setEvidencePreview(null)
      setEvidenceDescription("")
      toast.success("Evidence uploaded successfully")

      const paymentTypeLabel = paymentModalType === "advance" ? "Advance" : "Final"
      const systemMsg = `💰 ${paymentTypeLabel} payment evidence uploaded by Accountant`
      await postSystemMessage(selected.purchase_request_id, systemMsg, "advance_paid")
      setChatterRefresh(r => r + 1)
    } catch (error: any) {
      toast.error(error?.message || "Failed to upload evidence")
    } finally {
      setUploadingEvidence(false)
    }
  }

  const openPrintableVoucher = () => {
    if (!selected) return
    const html = `<html><head><title>Voucher ${selected.request_number}</title></head><body><h2>Payment Voucher ${selected.request_number}</h2><p>Supplier: ${selected.supplier_name}</p></body></html>`
    const win = window.open("", "_blank")
    if (!win) { toast.error("Popup blocked. Please allow popups."); return }
    win.document.write(html)
    win.document.close()
    win.focus()
    win.print()
  }

  // Determine which payment action is available based on status
  const canRecordAdvance = selected && ["po_created"].includes(selected.status)
  const canRecordFinal = selected && ["reconciled"].includes(selected.status)

  return (
    <div className="font-sans min-h-[calc(100vh-120px)]">
      {/* Odoo-style Control Panel */}
      <div className="mb-4">
        <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 mb-2">
          <span className="hover:text-violet-600 dark:hover:text-violet-400 cursor-pointer">Accounting</span>
          <ChevronRight className="w-3 h-3" />
          <span className="text-gray-900 dark:text-gray-100 font-medium">Payment Desk</span>
        </div>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Accountant Payment Desk</h1>
            <span className="inline-flex items-center rounded-md bg-violet-50 dark:bg-violet-500/10 px-2 py-0.5 text-xs font-medium text-violet-700 dark:text-violet-300 ring-1 ring-inset ring-violet-600/20 dark:ring-violet-400/30">
              {requests.length} pending
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchRequests}
              className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
            <button
              onClick={openPrintableVoucher}
              disabled={!selected}
              className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <FileDown className="w-3.5 h-3.5" /> Voucher PDF
            </button>
            {canRecordAdvance && (
              <button
                onClick={() => openPaymentModal("advance")}
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
              >
                <Wallet className="w-3.5 h-3.5" /> Record Advance</button>
            )}
            {canRecordFinal && (
              <button
                onClick={() => openPaymentModal("final")}
                className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 transition-colors"
              >
                <DollarSign className="w-3.5 h-3.5" /> Record Final Payment</button>
            )}
            {selected?.status === "ready_to_receive" && (
              <button
                onClick={() => {
                  const approvedPrice = priceDecision?.decision_status === 'approved'
                  if (!approvedPrice) {
                    toast.error("Cannot add to stock: Price decision must be approved first")
                    return
                  }
                  window.location.href = "/dashboard/inventory/receive"
                }}
                className="inline-flex items-center gap-1.5 rounded-md bg-violet-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-violet-700 transition-colors"
              >
                <PackageCheck className="w-3.5 h-3.5" /> Go to Receive Stock <ArrowRight className="w-3.5 h-3.5" /></button>
            )}
          </div>
        </div>
      </div>

      {/* Odoo-style Status Bar */}
      {selected && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-4"
        >
          <div className="flex items-center gap-1 overflow-x-auto">
            {financeSteps.map((step, idx) => {
              const StepIcon = step.icon
              const isCompleted = idx < activeStepIndex
              const isCurrent = idx === activeStepIndex
              return (
                <div key={step.key} className="flex items-center">
                  <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                    isCurrent
                      ? "bg-violet-100 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300 font-semibold"
                      : isCompleted
                        ? "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                        : "bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500"
                  }`}>
                    <StepIcon className="w-3.5 h-3.5" />
                    {step.label}
                    {isCompleted && <Check className="w-3 h-3" />}
                  </div>
                  {idx < financeSteps.length - 1 && (
                    <ChevronRight className={`w-3.5 h-3.5 mx-0.5 flex-shrink-0 ${isCompleted ? "text-emerald-400" : "text-gray-300 dark:text-gray-600"}`} />
                  )}
                </div>
              )
            })}
          </div>
        </motion.div>
      )}

      {/* Odoo-style List + Form View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
        {/* List View - Left Panel */}
        <div className="lg:col-span-4 xl:col-span-3 border-r border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
          <div className="border-b border-gray-200 dark:border-gray-700 px-4 py-2.5 bg-gray-50 dark:bg-gray-800/50">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Payment Queue</h2>
          </div>
          {loading ? (
            <div className="p-6 text-center text-sm text-gray-500 dark:text-gray-400">
              <div className="animate-pulse">Loading payments...</div>
            </div>
          ) : requests.length === 0 ? (
            <div className="p-6 text-center text-sm text-gray-400 dark:text-gray-500">No payments in queue</div>
          ) : (
            <div className="max-h-[60vh] overflow-y-auto">
              {requests.map((request, index) => (
                <button
                  key={request.purchase_request_id}
                  onClick={() => setSelected(request)}
                  className={`w-full text-left px-4 py-3 border-b border-gray-100 dark:border-gray-800 transition-colors ${
                    selected?.purchase_request_id === request.purchase_request_id
                      ? "bg-violet-50 dark:bg-violet-500/10 border-l-2 border-l-violet-600"
                      : index % 2 === 0
                        ? "bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800/70"
                        : "bg-gray-50/50 dark:bg-gray-800/30 hover:bg-gray-100 dark:hover:bg-gray-800/70"
                  }`}
                >
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{request.request_number}</span>
                    <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium ${statusColors[request.status] || "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300"}`}>
                      {request.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-400 truncate">{request.supplier_name}</p>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-[11px] text-gray-500 dark:text-gray-500">{request.branch_name}</span>
                    <span className="text-xs font-medium text-gray-700 dark:text-gray-300">{money(request.grand_total ?? request.total_amount)}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Form View - Center Panel */}
        <div className="lg:col-span-5 xl:col-span-6 bg-white dark:bg-gray-900 min-h-[50vh]">
          {!selected ? (
            <div className="flex items-center justify-center h-full min-h-[400px] text-gray-400 dark:text-gray-500">
              <div className="text-center">
                <CreditCard className="w-12 h-12 mx-auto mb-3 text-gray-300 dark:text-gray-600" />
                <p className="text-sm">Select a payment from the list to view details</p>
              </div>
            </div>
          ) : (
            <div className="p-4 md:p-6">
              {/* Form Header */}
              <div className="flex items-center justify-between mb-5 pb-4 border-b border-gray-200 dark:border-gray-700">
                <div>
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100">{selected.request_number}</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                    {selected.supplier_name} &middot; {selected.branch_name}
                  </p>
                </div>
                <span className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-medium ${statusColors[selected.status] || "bg-gray-100 text-gray-600"}`}>
                  {selected.status.replace(/_/g, " ")}
                </span>
              </div>

              {/* Totals Row */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
                <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 p-3">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-0.5">Sub-total</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{money(totals.subTotal)}</p>
                </div>
                <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 p-3">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-0.5">Tax</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{money(totals.tax)}</p>
                </div>
                <div className="rounded-lg border border-emerald-200 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-500/10 p-3">
                  <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 mb-0.5">Grand Total</p>
                  <p className="text-lg font-semibold text-emerald-700 dark:text-emerald-300">{money(totals.grand)}</p>
                </div>
                <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 p-3">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-0.5">Tax Type</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{selected.tax_type || "NONE"}</p>
                </div>
              </div>

              {/* Inspection Report from Inventory Staff */}
              {inspectionData?.receipt && (
                <div className="mb-5">
                  <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                    <ClipboardCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    Inspection Report ({inspectionData.receipt.receipt_number})
                    <span className={`ml-2 inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium ${
                      inspectionData.receipt.status === 'inspected' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300' :
                      inspectionData.receipt.status === 'accepted' ? 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300' :
                      'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                    }`}>
                      {inspectionData.receipt.status}
                    </span>
                  </h4>

                  {/* Inspection Summary */}
                  <div className="grid grid-cols-5 gap-2 mb-3">
                    <div className="rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 p-2 text-center">
                      <p className="text-[10px] font-medium text-gray-500 dark:text-gray-400">Expected</p>
                      <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{inspectionData.receipt.summary?.totalExpected || 0}</p>
                    </div>
                    <div className="rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 p-2 text-center">
                      <p className="text-[10px] font-medium text-gray-500 dark:text-gray-400">Received</p>
                      <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{inspectionData.receipt.summary?.totalReceived || 0}</p>
                    </div>
                    <div className="rounded-md border border-emerald-200 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-500/10 p-2 text-center">
                      <p className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">Good</p>
                      <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">{inspectionData.receipt.summary?.totalGoodQuantity || 0}</p>
                    </div>
                    <div className="rounded-md border border-red-200 dark:border-red-700 bg-red-50 dark:bg-red-500/10 p-2 text-center">
                      <p className="text-[10px] font-medium text-red-600 dark:text-red-400">Damaged</p>
                      <p className="text-sm font-semibold text-red-700 dark:text-red-300">{inspectionData.receipt.summary?.totalDamaged || 0}</p>
                    </div>
                    <div className="rounded-md border border-amber-200 dark:border-amber-700 bg-amber-50 dark:bg-amber-500/10 p-2 text-center">
                      <p className="text-[10px] font-medium text-amber-600 dark:text-amber-400">Missing</p>
                      <p className="text-sm font-semibold text-amber-700 dark:text-amber-300">{inspectionData.receipt.summary?.totalMissing || 0}</p>
                    </div>
                  </div>

                  {/* Auto-calculated inspected amount */}
                  {inspectionData.receipt.summary?.hasDiscrepancies && (
                    <div className="rounded-md border border-amber-200 dark:border-amber-700/50 bg-amber-50 dark:bg-amber-500/10 px-4 py-2.5 mb-3 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                      <span>Inspected amount for final payment: <strong>{money(inspectionData.receipt.summary.inspectedAmount)}</strong> (good items only, damaged excluded)</span>
                    </div>
                  )}

                  {/* Inspection Items */}
                  <div className="rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                          <th className="px-3 py-1.5 text-left font-semibold text-gray-600 dark:text-gray-300">Product</th>
                          <th className="px-3 py-1.5 text-right font-semibold text-gray-600 dark:text-gray-300">Expected</th>
                          <th className="px-3 py-1.5 text-right font-semibold text-gray-600 dark:text-gray-300">Received</th>
                          <th className="px-3 py-1.5 text-right font-semibold text-gray-600 dark:text-gray-300">Good</th>
                          <th className="px-3 py-1.5 text-right font-semibold text-gray-600 dark:text-gray-300">Damaged</th>
                          <th className="px-3 py-1.5 text-right font-semibold text-gray-600 dark:text-gray-300">Missing</th>
                          <th className="px-3 py-1.5 text-left font-semibold text-gray-600 dark:text-gray-300">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                        {inspectionData.receipt.items?.map((item, index) => (
                          <tr key={index} className={index % 2 === 0 ? "bg-white dark:bg-gray-900" : "bg-gray-50/50 dark:bg-gray-800/30"}>
                            <td className="px-3 py-1.5 text-gray-900 dark:text-gray-100">{item.product_name}</td>
                            <td className="px-3 py-1.5 text-right text-gray-700 dark:text-gray-300">{item.expected_quantity}</td>
                            <td className="px-3 py-1.5 text-right text-gray-700 dark:text-gray-300">{item.received_quantity}</td>
                            <td className="px-3 py-1.5 text-right text-emerald-700 dark:text-emerald-300 font-medium">{item.received_quantity - item.damaged_quantity}</td>
                            <td className="px-3 py-1.5 text-right text-red-600 dark:text-red-400">{item.damaged_quantity}</td>
                            <td className="px-3 py-1.5 text-right text-amber-600 dark:text-amber-400">{item.missing_quantity}</td>
                            <td className="px-3 py-1.5">
                              <span className={`inline-flex items-center rounded px-1 py-0.5 text-[10px] font-medium ${
                                item.condition_status === 'good' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300' :
                                item.condition_status === 'damaged' ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300' :
                                'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                              }`}>
                                {item.condition_status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {loadingInspection && (
                <div className="mb-5 text-center text-sm text-gray-500 dark:text-gray-400 animate-pulse">Loading inspection data...</div>
              )}

              {/* Supplier Offers from Procurement Negotiation */}
              {supplierOffers.length > 0 && (
                <div className="mb-5">
                  <div className="mb-3">
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                      Supplier Offers
                    </h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Manually recorded from external supplier communication</p>
                  </div>
                  <div className="rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                          <th className="text-left px-3 py-2 font-semibold text-gray-600 dark:text-gray-300">Supplier</th>
                          <th className="text-right px-3 py-2 font-semibold text-gray-600 dark:text-gray-300">Price</th>
                          <th className="text-right px-3 py-2 font-semibold text-gray-600 dark:text-gray-300">Delivery</th>
                          <th className="text-left px-3 py-2 font-semibold text-gray-600 dark:text-gray-300">Payment Terms</th>
                          <th className="text-center px-3 py-2 font-semibold text-gray-600 dark:text-gray-300">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                        {supplierOffers.map((offer, idx) => (
                          <tr key={idx} className={idx % 2 === 0 ? "bg-white dark:bg-gray-900" : "bg-gray-50/50 dark:bg-gray-800/30"}>
                            <td className="px-3 py-2 text-gray-900 dark:text-gray-100">{offer.supplier_name}</td>
                            <td className="px-3 py-2 text-right text-gray-900 dark:text-gray-100 font-medium">{money(offer.offered_price)}</td>
                            <td className="px-3 py-2 text-right text-gray-700 dark:text-gray-300">{offer.delivery_days} days</td>
                            <td className="px-3 py-2 text-gray-700 dark:text-gray-300">{offer.payment_terms || "-"}</td>
                            <td className="px-3 py-2 text-center">
                              <span className={`inline-flex items-center rounded px-2 py-0.5 text-[10px] font-medium ${
                                offer.status === 'accepted' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300' :
                                offer.status === 'rejected' ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300' :
                                'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                              }`}>
                                {offer.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Pending Price Review Requests */}
              {priceReviewRequests.length > 0 && (
                <div className="mb-5">
                  <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    Pending Price Reviews
                    <span className="ml-2 bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300 text-[10px] px-2 py-0.5 rounded-full">
                      {priceReviewRequests.length} pending
                    </span>
                  </h4>
                  <div className="space-y-2">
                    {priceReviewRequests.map((review, idx) => (
                      <div
                        key={idx}
                        onClick={() => setShowPriceReviewDetail(review)}
                        className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                          showPriceReviewDetail?.id === review.id
                            ? 'border-amber-500 bg-amber-50 dark:bg-amber-500/10'
                            : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-amber-300 dark:hover:border-amber-600'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                              {review.request_number || `PR #${review.purchase_request_id}`}
                            </span>
                            <span className={`ml-2 inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium ${
                              review.status === 'pending' ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300' :
                              review.status === 'accountant_review' ? 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300' :
                              'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
                            }`}>
                              {review.status}
                            </span>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                              {money(review.proposed_price)}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              Qty: {review.proposed_quantity}
                            </p>
                          </div>
                        </div>
                        {review.procurement_notes && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-1">
                            Note: {review.procurement_notes}
                          </p>
                        )}
                        <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">
                          Requested by {review.requested_by_name} on {review.created_at?.slice(0, 10)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Ordered Items Table */}
              <div className="rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden mb-5">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left px-3 py-2 text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Product</th>
                      <th className="text-left px-3 py-2 text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Attributes</th>
                      <th className="text-right px-3 py-2 text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Qty</th>
                      <th className="text-right px-3 py-2 text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Unit Cost</th>
                      <th className="text-right px-3 py-2 text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {selected.items?.map((item, index) => (
                      <tr
                        key={index}
                        onClick={() => setSelectedItemIndex(index)}
                        className={`cursor-pointer transition-colors ${
                          index === selectedItemIndex
                            ? "bg-violet-50 dark:bg-violet-500/10"
                            : index % 2 === 0
                              ? "bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800/70"
                              : "bg-gray-50/50 dark:bg-gray-800/30 hover:bg-gray-100 dark:hover:bg-gray-800/70"
                        }`}
                      >
                        <td className="px-3 py-2.5 text-gray-900 dark:text-gray-100 font-medium">{item.product_name}</td>
                        <td className="px-3 py-2.5 text-gray-500 dark:text-gray-400 text-xs">{item.variant_attributes_label || "Simple"}</td>
                        <td className="px-3 py-2.5 text-right text-gray-700 dark:text-gray-300">{item.requested_quantity}</td>
                        <td className="px-3 py-2.5 text-right text-gray-700 dark:text-gray-300">{money(item.unit_cost)}</td>
                        <td className="px-3 py-2.5 text-right text-gray-900 dark:text-gray-100 font-medium">{money(item.total_cost)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-gray-50 dark:bg-gray-800/50 border-t border-gray-200 dark:border-gray-700">
                    <tr>
                      <td colSpan={4} className="px-3 py-2 text-right text-xs font-semibold text-gray-600 dark:text-gray-300">Total</td>
                      <td className="px-3 py-2 text-right text-sm font-bold text-gray-900 dark:text-gray-100">{money(totals.subTotal)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Payment Evidence Upload */}
              <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-4 mb-4">
                <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                  <Camera className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                  Upload Payment Evidence
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Screenshot / Photo</label>
                    <div className="relative">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleEvidenceSelect}
                        className="hidden"
                        id="evidence-upload"
                      />
                      <label
                        htmlFor="evidence-upload"
                        className="flex items-center justify-center gap-2 w-full rounded-md border border-dashed border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800/50 px-3 py-4 text-sm text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer transition-colors"
                      >
                        <Upload className="w-4 h-4" />
                        {evidenceFile ? evidenceFile.name : "Click to upload screenshot"}
                      </label>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
                    <input
                      value={evidenceDescription}
                      onChange={(e) => setEvidenceDescription(e.target.value)}
                      placeholder="e.g., Bank transfer receipt, Mobile money confirmation..."
                      className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 outline-none transition-colors placeholder:text-gray-400 mb-2"
                    />
                    <button
                      onClick={uploadEvidence}
                      disabled={!evidenceFile || uploadingEvidence}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-violet-600 px-3 py-2 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingEvidence ? "Uploading..." : "Upload Evidence"}
                    </button>
                  </div>
                </div>
                {evidencePreview && (
                  <div className="mt-3">
                    <img src={evidencePreview} alt="Preview" className="max-h-32 rounded-md border border-gray-200 dark:border-gray-700" />
                  </div>
                )}

                {/* Existing Evidence */}
                {inspectionData?.payment_evidence?.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-gray-200 dark:border-gray-700">
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">Uploaded Evidence</p>
                    <div className="grid grid-cols-3 gap-2">
                      {inspectionData.payment_evidence.map((ev, index) => (
                        <div key={index} className="rounded-md border border-gray-200 dark:border-gray-700 overflow-hidden">
                          <img src={ev.evidence_url} alt={ev.description} className="w-full h-20 object-cover" />
                          <div className="p-1.5">
                            <span className={`inline-flex items-center rounded px-1 py-0.5 text-[9px] font-medium ${
                              ev.payment_type === 'advance' ? 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                            }`}>
                              {ev.payment_type}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Payment Notes */}
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Payment Notes</label>
                <textarea
                  rows={2}
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  placeholder="Budget code, approval remark, receipt memo..."
                  className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 outline-none transition-colors placeholder:text-gray-400"
                />
              </div>
            </div>
          )}
        </div>

        {/* Right Panel - Line Inspector & Summary */}
        <div className="lg:col-span-3 border-l border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
          <div className="border-b border-gray-200 dark:border-gray-700 px-4 py-2.5 bg-gray-50 dark:bg-gray-800/50">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Inspector</h2>
          </div>
          <div className="p-4 space-y-4">
            {/* Line Inspector */}
            {selectedLine ? (
              <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 p-3">
                <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">Line Details</h4>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between"><span className="text-gray-500 dark:text-gray-400">Product</span><span className="font-medium text-gray-900 dark:text-gray-100">{selectedLine.product_name}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500 dark:text-gray-400">Attributes</span><span className="text-gray-700 dark:text-gray-300">{selectedLine.variant_attributes_label || "Simple"}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500 dark:text-gray-400">SKU</span><span className="text-gray-700 dark:text-gray-300">{selectedLine.variant_sku || "-"}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500 dark:text-gray-400">Qty</span><span className="font-medium text-gray-900 dark:text-gray-100">{selectedLine.requested_quantity}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500 dark:text-gray-400">Unit Cost</span><span className="text-gray-700 dark:text-gray-300">{money(selectedLine.unit_cost)}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500 dark:text-gray-400">Total</span><span className="font-medium text-gray-900 dark:text-gray-100">{money(selectedLine.total_cost)}</span></div>
                  {selectedLine.notes && <div className="pt-1 border-t border-gray-200 dark:border-gray-600"><span className="text-gray-500 dark:text-gray-400">Note:</span> <span className="text-gray-700 dark:text-gray-300">{selectedLine.notes}</span></div>}
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-gray-300 dark:border-gray-600 p-4 text-center text-xs text-gray-400 dark:text-gray-500">
                Select a line to inspect details
              </div>
            )}

            {/* Payment Summary */}
            {selected && (
              <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 p-3">
                <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">Payment Summary</h4>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between"><span className="text-gray-500 dark:text-gray-400">Invoice</span><span className="font-medium text-gray-900 dark:text-gray-100 font-mono">{invoiceNumber || "-"}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500 dark:text-gray-400">Method</span><span className="text-gray-700 dark:text-gray-300 capitalize">{selectedPaymentMethod.replace(/_/g, " ")}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500 dark:text-gray-400">Reference</span><span className="font-medium text-gray-900 dark:text-gray-100 font-mono">{paymentReference || "-"}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500 dark:text-gray-400">Date</span><span className="text-gray-700 dark:text-gray-300">{invoiceDate}</span></div>
                  {inspectedAmount !== null && (
                    <div className="flex justify-between pt-1 border-t border-gray-200 dark:border-gray-600">
                      <span className="text-emerald-600 dark:text-emerald-400 font-medium">Inspected Amt</span>
                      <span className="font-medium text-emerald-700 dark:text-emerald-300">{money(inspectedAmount)}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Workflow Notice */}
            <div className="rounded-md border border-violet-200 dark:border-violet-700/50 bg-violet-50 dark:bg-violet-500/10 px-4 py-3 text-xs text-violet-800 dark:text-violet-200 leading-relaxed">
              <strong>Process:</strong> Record advance &rarr; procurement reconciles &rarr; review inspection &rarr; final payment &rarr; ready to receive.
            </div>

            <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
              <CreditCard className="w-3.5 h-3.5" />
              Finance-first flow for audit safety
            </div>
          </div>
        </div>
      </div>

      {/* Payment Modal */}
      {showPaymentModal && (
        <ModalPortal>
          <div className="fixed inset-0 z-[9999999] bg-black/50 flex items-center justify-center p-4" onClick={() => setShowPaymentModal(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-2xl bg-white dark:bg-gray-900 rounded-lg shadow-2xl border border-gray-200 dark:border-gray-700"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 px-6 py-4">
                <div className="flex items-center gap-2">
                  {paymentModalType === "advance" ? (
                    <Wallet className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  ) : (
                    <DollarSign className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  )}
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    {paymentModalType === "advance" ? "Record Advance Payment" : "Record Final Payment"}
                  </h3>
                </div>
                <button onClick={() => setShowPaymentModal(false)} className="rounded-md p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                {/* Section: Supplier & Document */}
                <div className="border-b border-gray-200 dark:border-gray-700 pb-4">
                  <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                    <FileText className="w-4 h-4" /> Supplier & Document
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Proforma Invoice #</label>
                      <input
                        type="text"
                        value={proformaNumber}
                        onChange={(e) => setProformaNumber(e.target.value)}
                        placeholder="PRO-001"
                        className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Proforma Date</label>
                      <input
                        type="date"
                        value={proformaDate}
                        onChange={(e) => setProformaDate(e.target.value)}
                        className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 outline-none"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Supplier TIN</label>
                      <input
                        type="text"
                        value={supplierTin}
                        onChange={(e) => setSupplierTin(e.target.value)}
                        placeholder="Tax Identification Number"
                        className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Section: Tax Setup */}
                <div className="border-b border-gray-200 dark:border-gray-700 pb-4">
                  <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                    <DollarSign className="w-4 h-4" /> Tax Setup
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Tax Type</label>
                      <select
                        value={taxType}
                        onChange={(e) => setTaxType(e.target.value as "VAT" | "TOT" | "EXEMPT")}
                        className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 outline-none"
                      >
                        <option value="VAT">VAT (15%)</option>
                        <option value="TOT">TOT (2%)</option>
                        <option value="EXEMPT">Exempt</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Withholding %</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={withholdingPercent}
                        onChange={(e) => setWithholdingPercent(e.target.value)}
                        placeholder="0"
                        className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Section: Payment Details */}
                <div className="border-b border-gray-200 dark:border-gray-700 pb-4">
                  <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                    <CreditCard className="w-4 h-4" /> Payment Details
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Payment Method</label>
                      <select
                        value={selectedPaymentMethod}
                        onChange={(e) => setSelectedPaymentMethod(e.target.value as typeof selectedPaymentMethod)}
                        className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 outline-none"
                      >
                        <option value="bank_transfer">Bank Transfer</option>
                        <option value="telebirr">Telebirr</option>
                        <option value="cbe_birr">CBE Birr</option>
                        <option value="cheque">Cheque</option>
                        <option value="cash">Cash</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Payment Date</label>
                      <input
                        type="date"
                        value={paymentDate}
                        onChange={(e) => setPaymentDate(e.target.value)}
                        className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 outline-none"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Payment Reference</label>
                      <input
                        value={modalPaymentRef}
                        onChange={(e) => setModalPaymentRef(e.target.value)}
                        placeholder="Transaction ID, cheque number..."
                        className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 outline-none placeholder:text-gray-400"
                      />
                    </div>
                  </div>
                </div>

                {/* Section: Amount */}
                <div>
                  <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                    <Wallet className="w-4 h-4" /> Payment Amount
                  </h4>
                  <div className="space-y-3">
                    {paymentModalType === "advance" && (
                      <div>
                        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Advance Percentage</label>
                        <div className="flex gap-2">
                          <select
                            value={advancePercentage}
                            onChange={(e) => {
                              setAdvancePercentage(e.target.value)
                              const percent = Number(e.target.value) || 30
                              setModalAdvanceAmount(totals.subTotal > 0 ? String(Math.round(totals.subTotal * percent / 100)) : "")
                            }}
                            className="rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 outline-none"
                          >
                            <option value="10">10%</option>
                            <option value="20">20%</option>
                            <option value="30">30%</option>
                            <option value="40">40%</option>
                            <option value="50">50%</option>
                            <option value="75">75%</option>
                            <option value="100">100% Full</option>
                          </select>
                          <span className="text-sm text-gray-500 dark:text-gray-400 self-center">
                            = {money(totals.subTotal > 0 ? Math.round(totals.subTotal * Number(advancePercentage || 30) / 100) : 0)}
                          </span>
                        </div>
                      </div>
                    )}
                    
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {paymentModalType === "advance" ? "Advance Amount (ETB)" : "Final Payment Amount (ETB)"}
                      </label>
                      <input
                        type="number"
                        value={modalAdvanceAmount}
                        onChange={(e) => setModalAdvanceAmount(e.target.value)}
                        placeholder="0.00"
                        className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 outline-none"
                      />
                      {paymentModalType === "advance" && (
                        <div className="flex gap-3 mt-1 text-[10px] text-gray-500 dark:text-gray-400">
                          <span>30%: {money(Math.round(totals.subTotal * 0.3))}</span>
                          <span>50%: {money(Math.round(totals.subTotal * 0.5))}</span>
                          <span>100%: {money(totals.subTotal)}</span>
                        </div>
                      )}
                      {paymentModalType === "final" && inspectedAmount !== null && (
                        <p className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1">
                          From inspection (good items): {money(inspectedAmount)}
                        </p>
                      )}
                    </div>

                    {paymentModalType === "final" && (
                      <div>
                        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Invoice Total Quantity (3-Way Match)</label>
                        <input
                          type="number"
                          min={1}
                          value={modalInvoiceQty}
                          onChange={(e) => setModalInvoiceQty(e.target.value)}
                          placeholder="Enter invoiced total quantity"
                          className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 outline-none"
                        />
                        {inspectionData?.receipt?.summary && (() => {
                          const poQty = (selected?.items || []).reduce((s, i) => s + (i.requested_quantity || 0), 0)
                          const invoiceQty = Number(modalInvoiceQty) || 0
                          const receivedQty = inspectionData.receipt.summary.totalReceived
                          const diff = invoiceQty > 0 ? Math.abs((invoiceQty - poQty) / poQty * 100) : 0
                          const receivedDiff = receivedQty > 0 ? Math.abs((invoiceQty - receivedQty) / receivedQty * 100) : 0
                          const hasMismatch = diff > 5 || receivedDiff > 5
                          
                          return (
                            <div className={`mt-2 p-2 rounded text-[10px] ${hasMismatch ? 'bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-200' : 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-800 dark:text-emerald-200'}`}>
                              <div className="font-semibold mb-1">3-Way Match Validation:</div>
                              <div className="flex gap-2 flex-wrap">
                                <span className={poQty === invoiceQty ? 'text-emerald-600' : 'text-amber-600'}>PO: {poQty}</span>
                                <span className={invoiceQty === 0 ? 'text-gray-400' : (invoiceQty === poQty ? 'text-emerald-600' : 'text-red-600')}>| Invoice: {invoiceQty || '?'}</span>
                                <span className={receivedQty === invoiceQty ? 'text-emerald-600' : 'text-amber-600'}>| Received: {receivedQty}</span>
                              </div>
                              {hasMismatch && invoiceQty > 0 && (
                                <div className="mt-1 font-medium flex items-center gap-1">
                                  <AlertTriangle className="w-3 h-3" /> 
                                  Mismatch detected: {diff > 5 ? `${Math.round(diff)}% from PO` : ''} {receivedDiff > 5 ? `${Math.round(receivedDiff)}% from Received` : ''}
                                </div>
                              )}
                              {!hasMismatch && invoiceQty > 0 && (
                                <div className="mt-1 font-medium flex items-center gap-1">
                                  <Check className="w-3 h-3" /> All quantities match!
                                </div>
                              )}
                            </div>
                          )
                        })()}
                      </div>
                    )}
                  </div>
                </div>

                {/* Section: Attachments */}
                <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                  <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                    <Upload className="w-4 h-4" /> Attachments
                  </h4>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Upload Proforma Invoice / Bank Slip</label>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={handleProformaSelect}
                        className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-violet-50 file:text-violet-700 hover:file:bg-violet-100 dark:file:bg-violet-500/20 dark:file:text-violet-300"
                      />
                      {proformaPreview && (
                        <div className="mt-2 relative inline-block">
                          <img src={proformaPreview} alt="Preview" className="h-20 rounded-md border" />
                          <button onClick={() => { setProformaFile(null); setProformaPreview(null) }} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1">
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                      {proformaFile && !proformaPreview && (
                        <p className="text-xs text-gray-500 mt-1">{proformaFile.name}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Section: Notes */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
                  <textarea
                    rows={2}
                    value={modalNotes}
                    onChange={(e) => setModalNotes(e.target.value)}
                    placeholder="Payment notes..."
                    className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 outline-none placeholder:text-gray-400"
                  />
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-2">
                  <button
                    onClick={() => setShowPaymentModal(false)}
                    className="flex-1 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={submitPayment}
                    disabled={saving || !modalAdvanceAmount || (paymentModalType === "final" && !modalInvoiceQty)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                      paymentModalType === "advance"
                        ? "bg-blue-600 hover:bg-blue-700"
                        : "bg-emerald-600 hover:bg-emerald-700"
                    }`}
                  >
                    {saving ? "Saving..." : paymentModalType === "advance" ? "Record Advance" : "Post Final Payment"}
                  </button>
                </div>
                </div>
              </motion.div>
            </div>
          </ModalPortal>
)}

      {/* Price Review Detail Modal */}
      {showPriceReviewDetail && (
        <ModalPortal>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowPriceReviewDetail(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-5 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    Price Review Details
                  </h3>
                  <button
                    onClick={() => setShowPriceReviewDetail(null)}
                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  {showPriceReviewDetail.request_number || `PR #${showPriceReviewDetail.purchase_request_id}`}
                </p>
              </div>

              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-3">
                    <p className="text-xs text-gray-500 dark:text-gray-400">Proposed Price</p>
                    <p className="text-xl font-bold text-gray-900 dark:text-gray-100">
                      {money(showPriceReviewDetail.proposed_price)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-3">
                    <p className="text-xs text-gray-500 dark:text-gray-400">Quantity</p>
                    <p className="text-xl font-bold text-gray-900 dark:text-gray-100">
                      {showPriceReviewDetail.proposed_quantity}
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                    Procurement Notes
                  </label>
                  <div className="p-2 rounded bg-gray-50 dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-300 min-h-[60px]">
                    {showPriceReviewDetail.procurement_notes || "No notes provided"}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                    Accountant Notes
                  </label>
                  <textarea
                    value={accountantReviewNotes}
                    onChange={(e) => setAccountantReviewNotes(e.target.value)}
                    placeholder="Add notes for this review..."
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-violet-500 focus:border-transparent resize-none"
                    rows={3}
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    onClick={submitAccountantReview}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-medium transition-colors"
                  >
                    <Check className="w-4 h-4" />
                    Review & Send to Manager
                  </button>
                  <button
                    onClick={() => setShowPriceReviewDetail(null)}
                    className="px-4 py-2.5 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </ModalPortal>
      )}

    <RequestChatter
      purchaseRequestId={selected?.purchase_request_id || null}
      purchaseRequestNumber={selected?.request_number}
      currentStage={selected?.status || 'advance_paid'}
      isOpen={showChatter}
      onClose={() => setShowChatter(false)}
      onOpen={() => setShowChatter(true)}
      refreshTrigger={chatterRefresh}
    />

    </div>
  );
}
