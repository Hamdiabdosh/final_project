import { useEffect, useMemo, useState } from "react"
import { motion } from "framer-motion"
import { useNavigate } from "react-router-dom"
import { Copy, Eye, FileDown, MessageSquare, RefreshCw, ShoppingCart, X, ChevronRight, Check, Clock, Truck, ClipboardCheck, FileText, HandCoins, PackageCheck, AlertTriangle, Camera, Phone, MapPin, DollarSign, Calendar, Send, CheckCircle, XCircle, Building2, Store, CreditCard, ExternalLink } from "lucide-react"
import { toast } from "sonner"
import { getAuthToken } from "@/lib/auth"
import ModalPortal from "@/components/modal-portal"
import RequestChatter from "../../components/purchase-requests/RequestChatter"

type WorkflowStatus =
  | "approved"
  | "negotiating"
  | "po_created"
  | "advance_paid"
  | "awaiting_delivery"
  | "delivered"
  | "inspected"
  | "reconciled"
  | "purchasing"
  | "ready_to_receive"
  | string

interface Supplier {
  supplier_id: number
  name: string
  email?: string | null
  phone?: string | null
  address?: string | null
  tin?: string | null
  tax_type?: "VAT" | "TOT" | "EXEMPT" | "NONE" | string | null
}

interface RequestItem {
  purchase_request_item_id?: number
  product_name: string
  requested_quantity: number
  unit_cost: number
  total_cost: number
  variant_attributes_label?: string | null
  variant_sku?: string | null
  category_name?: string | null
  notes?: string | null
}

interface PurchaseRequest {
  purchase_request_id: number
  request_number: string
  supplier_name: string
  branch_name: string
  notes?: string | null
  status: WorkflowStatus
  total_amount: number
  tax_amount?: number | null
  tax_type?: string | null
  grand_total?: number | null
  items: RequestItem[]
  budget_approved?: boolean
  budget_target_price?: number | null
  budget_max_price?: number | null
  budget_delivery_days?: number | null
  budget_payment_terms?: string | null
  budget_set_by?: string | null
  budget_set_at?: string | null
  is_price_locked?: boolean
  locked_price?: number | null
  locked_quantity?: number | null
}

type CommunicationChannel = "email" | "whatsapp" | "sms" | "telegram" | "phone" | "meeting"

interface SupplierCommunication {
  communication_id: number
  purchase_request_id: number
  channel: CommunicationChannel
  subject?: string | null
  message: string
  supplier_contact?: string | null
  sent_by_name?: string | null
  sent_at: string
  status?: string | null
  supplier_reply?: string | null
  reply_at?: string | null
}

interface SupplierOffer {
  id?: number
  supplier_id: number
  supplier_name: string
  offered_price: number
  price?: number
  delivery_days: number
  payment_terms: string
  delivery_location?: string
  transport?: string
  valid_until?: string
  status: "pending" | "accepted" | "rejected" | "counter_offered"
  notes?: string
  created_at?: string
  has_bulk_pricing?: boolean
  tiered_pricing?: Array<{ quantity: number; unit_price: number }>
}

const money = (v: number | null | undefined) => `$${Number(v || 0).toFixed(2)}`
const moneyETB = (v: number | null | undefined) => `ETB ${Number(v || 0).toLocaleString()}`

const flowSteps = [
  { key: "approved", label: "Approved", icon: Check },
  { key: "negotiating", label: "Negotiating", icon: HandCoins },
  { key: "po_created", label: "PO Created", icon: FileText },
  { key: "advance_paid", label: "Advance Paid", icon: ClipboardCheck },
  { key: "awaiting_delivery", label: "Awaiting Delivery", icon: Clock },
  { key: "delivered", label: "Delivered", icon: Truck },
  { key: "inspected", label: "Inspected", icon: PackageCheck },
  { key: "damage_resolution", label: "Damage Resolution", icon: AlertTriangle },
  { key: "reconciled", label: "Reconciled", icon: Check },
  { key: "final_payment", label: "Final Payment", icon: CreditCard },
  { key: "selling_price_pending", label: "Price Decision", icon: DollarSign },
  { key: "ready_to_receive", label: "Ready to Receive", icon: Store },
]

const statusColors: Record<string, string> = {
  approved: "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
  negotiating: "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
  po_created: "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
  advance_paid: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  awaiting_delivery: "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300",
  delivered: "bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300",
  inspected: "bg-cyan-100 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-300",
  damage_resolution: "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300",
  reconciled: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  final_payment: "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
  selling_price_pending: "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
  ready_to_receive: "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300",
}

const offerStatusColors: Record<string, string> = {
  pending: "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
  accepted: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  rejected: "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300",
  counter_offered: "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
}

export default function ProcurementOrdersPage() {
  const navigate = useNavigate()
  const [requests, setRequests] = useState<PurchaseRequest[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [selected, setSelected] = useState<PurchaseRequest | null>(null)
  const [selectedItemIndex, setSelectedItemIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null)
  const [selectedSupplierId, setSelectedSupplierId] = useState<number | "">("")
  const [supplierEmail, setSupplierEmail] = useState("")
  const [supplierPhone, setSupplierPhone] = useState("")
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")
  const [showFullDetails, setShowFullDetails] = useState(false)
  const [inspectionData, setInspectionData] = useState<any>(null)
  const [loadingInspection, setLoadingInspection] = useState(false)
  const [communications, setCommunications] = useState<SupplierCommunication[]>([])
  const [loadingCommunications, setLoadingCommunications] = useState(false)
  const [showContactModal, setShowContactModal] = useState(false)
  const [sendingContact, setSendingContact] = useState(false)
  const [contactChannel, setContactChannel] = useState<CommunicationChannel>("email")
  const [contactRecipient, setContactRecipient] = useState("")
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({})
  const [replySubmittingId, setReplySubmittingId] = useState<number | null>(null)
  const [showChatter, setShowChatter] = useState(false)
  
  // Negotiation state
  const [supplierOffers, setSupplierOffers] = useState<SupplierOffer[]>([])
  const [showOfferModal, setShowOfferModal] = useState(false)
  const [showAcceptModal, setShowAcceptModal] = useState(false)
  const [selectedOffer, setSelectedOffer] = useState<SupplierOffer | null>(null)
  const [finalDeliveryLocation, setFinalDeliveryLocation] = useState<string>("")
  const [finalTransport, setFinalTransport] = useState<string>("supplier")
  const [showDeliveryConfirm, setShowDeliveryConfirm] = useState(false)
  
  // Bulk pricing state
  const [enableBulkPricing, setEnableBulkPricing] = useState(false)
  const [bulkTiers, setBulkTiers] = useState<Array<{ quantity: number; unit_price: number }>>([
    { quantity: 1, unit_price: 0 }
  ])

  // RFQ State
  const [rfqData, setRfqData] = useState<any>(null)
  const [showRfqModal, setShowRfqModal] = useState(false)
  const [rfqForm, setRfqForm] = useState({
    delivery_location: "",
    required_date: "",
    payment_terms: "30% advance",
    additional_notes: "",
  })

  // Price Review State
  const [priceReviewRequests, setPriceReviewRequests] = useState<any[]>([])
  const [showPriceReviewModal, setShowPriceReviewModal] = useState(false)
  const [priceReviewForm, setPriceReviewForm] = useState({
    proposed_price: 0,
    proposed_quantity: 0,
    procurement_notes: "",
  })
  
  // Payment evidence state
  const [paymentEvidence, setPaymentEvidence] = useState<Array<{
    payment_evidence_id: number
    payment_type: string
    evidence_url: string
    description: string
    uploaded_at?: string
  }>>([])
  const [loadingEvidence, setLoadingEvidence] = useState(false)

  // Price decision state
  const [priceDecision, setPriceDecision] = useState<any>(null)
  const [loadingPriceDecision, setLoadingPriceDecision] = useState(false)
  const [showPricePanel, setShowPricePanel] = useState(false)
  const [priceForm, setPriceForm] = useState({
    oldCost: 0,
    newCost: 0,
    oldRetail: 0,
    suggestedRetail: 0,
    marginPercent: 20,
    finalRetail: 0,
    manualOverride: false,
  })

  const selectedLine = selected?.items?.[selectedItemIndex] || null
  const activeStepIndex = selected ? Math.max(flowSteps.findIndex(s => s.key === selected.status), 0) : -1
  const isNegotiating = selected?.status === "negotiating"
  const hasBudget = selected?.budget_max_price != null && selected?.budget_max_price > 0

  const totalQuantity = selected?.items?.reduce((sum, item) => sum + item.requested_quantity, 0) || 0

  const fetchData = async () => {
    const token = getAuthToken()
    if (!token) return
    try {
      setLoading(true)
      const [requestResp, supplierResp] = await Promise.all([
        fetch("/api/purchase-requests", { headers: { Authorization: `Bearer ${token}` } }),
        fetch("/api/suppliers", { headers: { Authorization: `Bearer ${token}` } }),
      ])
      const requestJson = await requestResp.json()
      const supplierJson = await supplierResp.json()
      const requestRows = Array.isArray(requestJson) ? requestJson : (requestJson?.data || [])
      const supplierRows = Array.isArray(supplierJson) ? supplierJson : (supplierJson?.data || [])
      const filtered = (requestRows as PurchaseRequest[]).filter((r) =>
        ["approved", "negotiating", "po_created", "advance_paid", "awaiting_delivery", "delivered", "inspected", "damage_resolution", "reconciled", "final_payment", "selling_price_pending", "ready_to_receive"].includes(r.status)
      )
      setRequests(filtered)
      setSuppliers(supplierRows as Supplier[])
      if (!selected && filtered.length > 0) setSelected(filtered[0])
    } catch (error) {
      console.error("Failed to load procurement data:", error)
    } finally {
      setLoading(false)
    }
  }

  const loadRequestDetails = async (requestId: number) => {
    const token = getAuthToken()
    if (!token) return
    try {
      const response = await fetch(`/api/purchase-requests/${requestId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) return
      const result = await response.json()
      if (result?.data?.purchase_request_id) {
        const data = result.data as PurchaseRequest
        setSelected(data)
      }
    } catch (error) {
      console.error("Failed to load request details:", error)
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

  const normalizePhone = (value: string) => value.replace(/[^\d]/g, "")

  const fetchCommunications = async (requestId: number) => {
    const token = getAuthToken()
    if (!token) return
    try {
      setLoadingCommunications(true)
      const response = await fetch(`/api/purchase-requests/${requestId}/communications`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) return
      const result = await response.json()
      setCommunications(Array.isArray(result?.data) ? result.data : [])
    } catch (error) {
      console.error("Failed to load communications:", error)
    } finally {
      setLoadingCommunications(false)
    }
  }

  const fetchPaymentEvidence = async (requestId: number) => {
    const token = getAuthToken()
    if (!token) return
    try {
      setLoadingEvidence(true)
      const response = await fetch(`/api/purchase-requests/${requestId}/inspection`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) return
      const result = await response.json()
      setPaymentEvidence(result?.payment_evidence || [])
    } catch (error) {
      console.error("Failed to load payment evidence:", error)
    } finally {
      setLoadingEvidence(false)
    }
  }

  const fetchPriceDecision = async (requestId: number) => {
    const token = getAuthToken()
    if (!token) return
    try {
      setLoadingPriceDecision(true)
      const response = await fetch(`/api/purchase-requests/${requestId}/price-decision`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) return
      const result = await response.json()
      setPriceDecision(result?.data || null)
    } catch (error) {
      console.error("Failed to load price decision:", error)
    } finally {
      setLoadingPriceDecision(false)
    }
  }

  const suggestPrice = async () => {
    if (!selected) return
    const token = getAuthToken()
    if (!token) return
    try {
      const response = await fetch(`/api/purchase-requests/${selected.purchase_request_id}/price-decision/suggest`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          old_cost: priceForm.oldCost,
          new_cost: priceForm.newCost,
          old_retail: priceForm.oldRetail,
          suggested_retail: priceForm.manualOverride ? priceForm.suggestedRetail : (priceForm.newCost * (1 + priceForm.marginPercent / 100)),
          margin_percent: priceForm.marginPercent,
        }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result?.message || "Failed to suggest price")
      toast.success("Price suggestion sent to manager for approval")
      await fetchPriceDecision(selected.purchase_request_id)
    } catch (error: any) {
      toast.error(error?.message || "Failed to suggest price")
    }
  }

  const approvePrice = async () => {
    if (!selected) return
    const token = getAuthToken()
    if (!token) return
    try {
      const response = await fetch(`/api/purchase-requests/${selected.purchase_request_id}/price-decision/approve`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          final_retail: priceForm.finalRetail || priceForm.suggestedRetail,
        }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result?.message || "Failed to approve price")
      toast.success("Price approved")
      await fetchPriceDecision(selected.purchase_request_id)
    } catch (error: any) {
      toast.error(error?.message || "Failed to approve price")
    }
  }

  const rejectPrice = async () => {
    if (!selected) return
    const token = getAuthToken()
    if (!token) return
    try {
      const response = await fetch(`/api/purchase-requests/${selected.purchase_request_id}/price-decision/reject`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ notes: "Price rejected - please review" }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result?.message || "Failed to reject price")
      toast.success("Price rejected")
      await fetchPriceDecision(selected.purchase_request_id)
    } catch (error: any) {
      toast.error(error?.message || "Failed to reject price")
    }
  }

  const reopenPrice = async () => {
    if (!selected) return
    const token = getAuthToken()
    if (!token) return
    try {
      const response = await fetch(`/api/purchase-requests/${selected.purchase_request_id}/price-decision/reopen`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ notes: "Reopened for revision" }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result?.message || "Failed to reopen price")
      toast.success("Price reopened for revision")
      await fetchPriceDecision(selected.purchase_request_id)
    } catch (error: any) {
      toast.error(error?.message || "Failed to reopen price")
    }
  }

  useEffect(() => { fetchData() }, [])

  useEffect(() => {
    if (!selected) return
    const foundSupplier = suppliers.find((s) => s.name?.toLowerCase() === selected.supplier_name?.toLowerCase())
    setSelectedSupplierId(foundSupplier?.supplier_id ?? "")
    setSupplierEmail(foundSupplier?.email || "")
    setSupplierPhone(foundSupplier?.phone || "")
    setSelectedItemIndex(0)
    setContactRecipient(foundSupplier?.email || foundSupplier?.phone || "")
    void fetchInspectionData(selected.purchase_request_id)
    void fetchCommunications(selected.purchase_request_id)
    void fetchPaymentEvidence(selected.purchase_request_id)
    void fetchPriceDecision(selected.purchase_request_id)
    void fetchSupplierOffers(selected.purchase_request_id)
    void fetchRFQ(selected.purchase_request_id)
    void fetchPriceReviewRequests(selected.purchase_request_id)
  }, [selected, suppliers])

  useEffect(() => {
    if (!selected) return
    const supplierName = suppliers.find((s) => s.supplier_id === selectedSupplierId)?.name || selected.supplier_name
    const lines = (selected.items || [])
      .map((item, i) => `${i + 1}. ${item.product_name} | Attr: ${item.variant_attributes_label || "Simple"} | SKU: ${item.variant_sku || "-"} | Qty: ${item.requested_quantity} | Unit: ${moneyETB(item.unit_cost)}`)
      .join("\n")
    setSubject(`Purchase Order ${selected.request_number} - ${supplierName}`)
    setMessage(`Hello ${supplierName},\n\nPlease quote and confirm the following items:\n${lines}\nDelivery branch: ${selected.branch_name}\nReference: ${selected.request_number}\n\nRegards,\nProcurement Team`)
  }, [selected, selectedSupplierId, suppliers])

  useEffect(() => {
    if (contactChannel === "email") {
      setContactRecipient(supplierEmail || "")
      return
    }
    setContactRecipient(supplierPhone || "")
  }, [contactChannel, supplierEmail, supplierPhone])

  const totals = useMemo(() => {
    if (!selected) return { subTotal: 0, tax: 0, grand: 0 }
    const subTotal = Number(selected.total_amount || 0)
    const tax = Number(selected.tax_amount || 0)
    const grand = Number(selected.grand_total || subTotal + tax)
    return { subTotal, tax, grand }
  }, [selected])

const generateNegotiationMessage = () => {
    if (!selected) return ""
    const itemsList = (selected.items || [])
      .map((item, i) => `${i + 1}. ${item.product_name} - Qty: ${item.requested_quantity}`)
      .join("\n")
    
    return `Dear Supplier,

We would like to request a quotation for the following item:

- Product: ${itemsList}
- Delivery Location: ${selected.branch_name}

Please provide your best offer including:

- Unit price
- Delivery time
- Payment terms
- Any available discounts (especially for larger quantities)
- Any additional conditions or notes

If possible, you may also include price variations for different quantities.

We look forward to your response.

Best regards,  
Procurement Team`
  }

  const runWorkflowAction = async (endpoint: string, body: Record<string, unknown>, successText: string) => {
    if (!selected) return
    const token = getAuthToken()
    if (!token) return
    setActionLoadingId(selected.purchase_request_id)
    try {
      const response = await fetch(`/api/purchase-requests/${selected.purchase_request_id}/${endpoint}`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result?.message || "Workflow action failed")
      await fetchData()
      await loadRequestDetails(selected.purchase_request_id)
      toast.success(successText)
    } catch (error: any) {
      toast.error(error?.message || "Action failed")
    } finally {
      setActionLoadingId(null)
    }
  }

  const moveToNextProcurementStage = async () => {
    if (!selected) return
    const note = `Procurement step by ${subject}`
    
    if (selected.status === "po_created") {
      toast.error("Cannot proceed: Accountant must record advance payment first before delivery scheduling.")
      return
    }
    
    if (selected.status === "approved") {
      if (!hasBudget) {
        toast.error("Please set budget first before moving to negotiating.")
        return
      }
      return runWorkflowAction("start-negotiation", { note }, "Moved to negotiating.")
    }
    if (selected.status === "negotiating") return runWorkflowAction("create-po", { note, negotiated_price: selected.total_amount }, "PO created.")
    if (selected.status === "advance_paid") {
      if (!paymentEvidence || paymentEvidence.length === 0) {
        toast.error("Cannot proceed: Waiting for Accountant to upload advance payment evidence.")
        return
      }
      return runWorkflowAction("set-delivery-schedule", { delivery_note: note }, "Delivery schedule set.")
    }
    if (selected.status === "awaiting_delivery") return runWorkflowAction("mark-delivered", { note }, "Marked as delivered.")
    if (selected.status === "delivered") return runWorkflowAction("start-inspection", { note }, "Inspection started.")
    if (selected.status === "inspected") return runWorkflowAction("propose-damage-resolution", { note }, "Moved to damage resolution.")
    if (selected.status === "damage_resolution") return runWorkflowAction("approve-damage-resolution", { note, approved: true }, "Damage resolution approved.")
    if (selected.status === "reconciled") return runWorkflowAction("final-payment", { note }, "Final payment posted - awaiting price decision.")
    if (selected.status === "selling_price_pending") return runWorkflowAction("propose-selling-price", { note }, "Selling price proposed.")
    toast.error("This request is not in a valid procurement transition state.")
    return
  }

  const canMoveToNextStage = selected && ["approved", "negotiating", "advance_paid", "awaiting_delivery", "delivered", "inspected", "damage_resolution", "reconciled", "selling_price_pending"].includes(selected.status)

  const openChannelDeepLink = (channel: CommunicationChannel, recipient: string, draftSubject: string, draftMessage: string) => {
    if (channel === "email") {
      window.open(`mailto:${recipient}?subject=${encodeURIComponent(draftSubject)}&body=${encodeURIComponent(draftMessage)}`, "_blank")
      return
    }
    if (channel === "whatsapp") {
      const phone = normalizePhone(recipient)
      window.open(`https://wa.me/${phone}?text=${encodeURIComponent(`${draftSubject}\n\n${draftMessage}`)}`, "_blank")
      return
    }
    if (channel === "sms") {
      const phone = normalizePhone(recipient)
      window.open(`sms:${phone}?body=${encodeURIComponent(`${draftSubject}\n\n${draftMessage}`)}`, "_blank")
      return
    }
    if (channel === "telegram") {
      window.open(`https://t.me/share/url?url=&text=${encodeURIComponent(`${draftSubject}\n\n${draftMessage}`)}`, "_blank")
      return
    }
  }

  const copyEmailDraft = async () => {
    try {
      await navigator.clipboard.writeText(`To: ${supplierEmail || "(set supplier email)"}\nSubject: ${subject}\n\n${message}`)
      toast.success("Email draft copied.")
    } catch { toast.error("Could not copy email draft.") }
  }

  const sendSupplierContact = async () => {
    if (!selected) return
    const token = getAuthToken()
    if (!token) return

    const cleanedRecipient = contactRecipient.trim()
    if (!cleanedRecipient && contactChannel !== "telegram" && contactChannel !== "phone" && contactChannel !== "meeting") {
      toast.error("Recipient is required for this channel.")
      return
    }
    if ((contactChannel === "sms" || contactChannel === "whatsapp") && normalizePhone(cleanedRecipient).length < 8) {
      toast.error("Enter a valid phone number for SMS/WhatsApp.")
      return
    }
    if (contactChannel === "email" && !cleanedRecipient.includes("@")) {
      toast.error("Enter a valid supplier email.")
      return
    }

    setSendingContact(true)
    try {
      const payload = {
        channel: contactChannel,
        subject: contactChannel === "phone" || contactChannel === "meeting" ? "Phone Call / Meeting Notes" : subject,
        message: contactChannel === "phone" || contactChannel === "meeting" ? message : generateNegotiationMessage(),
        supplier_contact: cleanedRecipient || null,
        status: "sent",
        metadata: {
          source: "procurement_orders_ui",
          request_number: selected.request_number,
        },
      }
      const response = await fetch(`/api/purchase-requests/${selected.purchase_request_id}/communications/send`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result?.message || "Failed to log supplier communication")

      if (contactChannel !== "phone" && contactChannel !== "meeting") {
        openChannelDeepLink(contactChannel, cleanedRecipient, subject, generateNegotiationMessage())
      }
      await fetchCommunications(selected.purchase_request_id)
      setShowContactModal(false)
      toast.success(`Logged via ${contactChannel}.`)
    } catch (error: any) {
      toast.error(error?.message || "Could not send supplier contact")
    } finally {
      setSendingContact(false)
    }
  }

  const saveSupplierReply = async (communicationId: number) => {
    if (!selected) return
    const token = getAuthToken()
    if (!token) return
    const reply = (replyDrafts[communicationId] || "").trim()
    if (!reply) {
      toast.error("Write supplier reply text first.")
      return
    }
    setReplySubmittingId(communicationId)
    try {
      const response = await fetch(`/api/purchase-requests/${selected.purchase_request_id}/communications/${communicationId}/reply`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ supplier_reply: reply }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result?.message || "Could not save supplier reply")
      setReplyDrafts((prev) => ({ ...prev, [communicationId]: "" }))
      await fetchCommunications(selected.purchase_request_id)
      toast.success("Supplier reply logged.")
    } catch (error: any) {
      toast.error(error?.message || "Could not save supplier reply")
    } finally {
      setReplySubmittingId(null)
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

  const fetchRFQ = async (requestId: number) => {
    const token = getAuthToken()
    if (!token) return
    try {
      const response = await fetch(`/api/purchase-requests/${requestId}/rfq`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) return
      const result = await response.json()
      setRfqData(result?.data || null)
    } catch (error) {
      console.error("Failed to load RFQ:", error)
    }
  }

  const fetchPriceReviewRequests = async (requestId: number) => {
    const token = getAuthToken()
    if (!token) return
    try {
      const response = await fetch(`/api/purchase-requests/${requestId}/price-review`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) return
      const result = await response.json()
      setPriceReviewRequests(result?.data || [])
    } catch (error) {
      console.error("Failed to load price review requests:", error)
    }
  }

  const createRFQ = async () => {
    if (!selected) return
    const token = getAuthToken()
    if (!token) return
    try {
      const response = await fetch(`/api/purchase-requests/${selected.purchase_request_id}/rfq`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(rfqForm),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result?.message || "Failed to create RFQ")
      toast.success("RFQ created successfully")
      await fetchRFQ(selected.purchase_request_id)
      setShowRfqModal(false)
    } catch (error: any) {
      toast.error(error?.message || "Failed to create RFQ")
    }
  }

  const sendRFQ = async (via: string) => {
    if (!selected || !rfqData) return
    const token = getAuthToken()
    if (!token) return
    try {
      const response = await fetch(`/api/purchase-requests/${selected.purchase_request_id}/rfq/send`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ sent_via: via }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result?.message || "Failed to send RFQ")
      toast.success(`RFQ sent via ${via}`)
      await fetchRFQ(selected.purchase_request_id)
    } catch (error: any) {
      toast.error(error?.message || "Failed to send RFQ")
    }
  }

  const submitPriceReview = async () => {
    if (!selected) return
    const token = getAuthToken()
    if (!token) return
    try {
      const response = await fetch(`/api/purchase-requests/${selected.purchase_request_id}/price-review`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(priceReviewForm),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result?.message || "Failed to submit price review")
      toast.success("Price review requested - waiting for accountant review")
      await fetchPriceReviewRequests(selected.purchase_request_id)
      setShowPriceReviewModal(false)
    } catch (error: any) {
      toast.error(error?.message || "Failed to submit price review")
    }
  }

  const addSupplierOffer = async (offer: SupplierOffer) => {
    if (!selected) return
    const token = getAuthToken()
    if (!token) return
    try {
      const response = await fetch(`/api/purchase-requests/${selected.purchase_request_id}/offers`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          supplier_id: offer.supplier_id,
          offered_price: offer.offered_price,
          delivery_days: offer.delivery_days,
          payment_terms: offer.payment_terms,
          notes: offer.notes,
        }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result?.message || "Failed to record offer")
      toast.success("Supplier offer recorded")
      await fetchSupplierOffers(selected.purchase_request_id)
      setShowOfferModal(false)
    } catch (error: any) {
      toast.error(error?.message || "Failed to record offer")
    }
  }

  const acceptOffer = async (offer: SupplierOffer) => {
    if (!selected) return
    const token = getAuthToken()
    if (!token) return
    try {
      const response = await fetch(`/api/purchase-requests/${selected.purchase_request_id}/offers/${offer.id}/accept`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result?.message || "Failed to accept offer")
      toast.success(`Offer from supplier accepted! Supplier will be notified.`)
      await fetchSupplierOffers(selected.purchase_request_id)
      setShowAcceptModal(true)
    } catch (error: any) {
      toast.error(error?.message || "Failed to accept offer")
    }
  }

  const confirmAcceptOffer = async () => {
    // The actual accept is handled by acceptOffer function
    // This just closes the modal
    setShowAcceptModal(false)
    setShowDeliveryConfirm(false)
  }

  const openPrintablePO = () => {
    if (!selected) return
    const supplier = suppliers.find((s) => s.supplier_id === selectedSupplierId)
    const items = selected.items || []
    const subTotal = Number(selected.total_amount || 0)
    const tax = Number(selected.tax_amount || 0)
    const grandTotal = Number(selected.grand_total || subTotal + tax)
    
    const formatMoney = (v: number) => `ETB ${Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    
    const itemsHtml = items.map((item, i) => `
      <tr>
        <td style="padding: 8px; border: 1px solid #ddd;">${i + 1}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">
          ${item.product_name}
          ${item.variant_attributes_label ? `<br><small style="color:#666">${item.variant_attributes_label}</small>` : ''}
          ${item.variant_sku ? `<br><small style="color:#888">SKU: ${item.variant_sku}</small>` : ''}
        </td>
        <td style="padding: 8px; border: 1px solid #ddd; text-align: right;">${item.requested_quantity}</td>
        <td style="padding: 8px; border: 1px solid #ddd; text-align: right;">${formatMoney(item.unit_cost)}</td>
        <td style="padding: 8px; border: 1px solid #ddd; text-align: right;">${formatMoney(item.total_cost)}</td>
      </tr>
    `).join('')
    
    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Purchase Order ${selected.request_number}</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 20px; color: #333; }
    .header { display: flex; justify-content: space-between; margin-bottom: 20px; }
    .company-info { font-size: 24px; font-weight: bold; color: #1a1a2e; }
    .po-info { text-align: right; }
    .po-number { font-size: 18px; font-weight: bold; color: #4f46e5; }
    .supplier-section, .items-section, .totals-section { margin: 20px 0; }
    table { width: 100%; border-collapse: collapse; }
    th { background: #4f46e5; color: white; padding: 10px; text-align: left; }
    .totals { margin-left: auto; width: 300px; }
    .totals table { margin-left: auto; }
    .totals td { padding: 8px; }
    .grand-total { font-size: 18px; font-weight: bold; background: #f3f4f6; }
    .footer { margin-top: 30px; padding-top: 20px; border-top: 2px solid #e5e7eb; font-size: 12px; color: #666; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <div class="header">
    <div class="company-info">BizHub Procurement</div>
    <div class="po-info">
      <div class="po-number">PO: ${selected.request_number}</div>
      <div>Date: ${new Date().toLocaleDateString()}</div>
      <div>Status: ${selected.status}</div>
    </div>
  </div>
  
  <div class="supplier-section">
    <h3>Supplier Information</h3>
    <table style="width: 50%;">
      <tr><td style="padding: 5px; font-weight: bold;">Supplier:</td><td style="padding: 5px;">${supplier?.name || selected.supplier_name}</td></tr>
      <tr><td style="padding: 5px; font-weight: bold;">Address:</td><td style="padding: 5px;">${supplier?.address || '-'}</td></tr>
      <tr><td style="padding: 5px; font-weight: bold;">Phone:</td><td style="padding: 5px;">${supplier?.phone || '-'}</td></tr>
      <tr><td style="padding: 5px; font-weight: bold;">Email:</td><td style="padding: 5px;">${supplier?.email || '-'}</td></tr>
      <tr><td style="padding: 5px; font-weight: bold;">TIN:</td><td style="padding: 5px;">${supplier?.tin || '-'}</td></tr>
    </table>
  </div>
  
  <div class="supplier-section">
    <h3>Delivery Details</h3>
    <table style="width: 50%;">
      <tr><td style="padding: 5px; font-weight: bold;">Branch:</td><td style="padding: 5px;">${selected.branch_name}</td></tr>
      <tr><td style="padding: 5px; font-weight: bold;">Notes:</td><td style="padding: 5px;">${selected.notes || '-'}</td></tr>
    </table>
  </div>
  
  <div class="items-section">
    <h3>Order Items</h3>
    <table>
      <thead>
        <tr>
          <th style="width: 40px;">#</th>
          <th>Product</th>
          <th style="width: 80px;">Qty</th>
          <th style="width: 100px;">Unit Price</th>
          <th style="width: 100px;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${itemsHtml}
      </tbody>
    </table>
  </div>
  
  <div class="totals-section">
    <div class="totals">
      <table>
        <tr><td>Subtotal:</td><td style="text-align: right;">${formatMoney(subTotal)}</td></tr>
        <tr><td>Tax (${selected.tax_type || 'N/A'}):</td><td style="text-align: right;">${formatMoney(tax)}</td></tr>
        <tr class="grand-total"><td>Grand Total:</td><td style="text-align: right;">${formatMoney(grandTotal)}</td></tr>
      </table>
    </div>
  </div>
  
  <div class="footer">
    <p>This is a computer-generated document. No signature required.</p>
    <p>BizHub ERP System - Procurement Module</p>
  </div>
</body>
</html>`
    const win = window.open("", "_blank")
    if (!win) { toast.error("Popup blocked. Please allow popups."); return }
    win.document.write(html)
    win.document.close()
    win.focus()
    win.print()
  }

  return (
    <>
      <div className="font-sans min-h-[calc(100vh-120px)]">
        <div className="mb-4">
          <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 mb-2">
            <span className="hover:text-violet-600 dark:hover:text-violet-400 cursor-pointer">Purchases</span>
            <ChevronRight className="w-3 h-3" />
            <span className="text-gray-900 dark:text-gray-100 font-medium">Procurement Orders</span>
          </div>
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Procurement Orders</h1>
              <span className="inline-flex items-center rounded-md bg-violet-50 dark:bg-violet-500/10 px-2 py-0.5 text-xs font-medium text-violet-700 dark:text-violet-300 ring-1 ring-inset ring-violet-600/20 dark:ring-violet-400/30">
                {requests.length} orders
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={fetchData}
                className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh
              </button>
              <button
                onClick={moveToNextProcurementStage}
                disabled={!selected || actionLoadingId === selected?.purchase_request_id || !canMoveToNextStage || (selected?.status === "advance_paid" && (!paymentEvidence || paymentEvidence.length === 0))}
                title={selected?.status === "po_created" ? "Waiting for accountant to record advance payment" : selected?.status === "approved" && !hasBudget ? "Set budget first" : selected?.status === "advance_paid" && (!paymentEvidence || paymentEvidence.length === 0) ? "Waiting for payment evidence" : ""}
                className="inline-flex items-center gap-1.5 rounded-md bg-violet-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ShoppingCart className="w-3.5 h-3.5" /> 
                {selected?.status === "approved" ? "Start Negotiating" : 
                 selected?.status === "delivered" ? "Start Inspection" : 
                 selected?.status === "inspected" ? "Propose Resolution" : 
                 selected?.status === "damage_resolution" ? "Submit for Approval" :
                 selected?.status === "reconciled" ? "Post Final Payment" :
                 selected?.status === "selling_price_pending" ? "Propose Selling Price" :
                 "Next Stage"}
              </button>
            </div>
          </div>
        </div>

        {selected && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-4"
          >
            <div className="flex items-center gap-1 overflow-x-auto">
              {flowSteps.map((step, idx) => {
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
                    {idx < flowSteps.length - 1 && (
                      <ChevronRight className={`w-3.5 h-3.5 mx-0.5 flex-shrink-0 ${isCompleted ? "text-emerald-400" : "text-gray-300 dark:text-gray-600"}`} />
                    )}
                  </div>
                )
              })}
            </div>
          </motion.div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-3">
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700 bg-gradient-to-r from-slate-50 to-white dark:from-slate-800/50 dark:to-slate-800/30">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">Order Queue</h2>
                  <span className="px-2.5 py-1 rounded-full bg-violet-100 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300 text-xs font-semibold">
                    {requests.length}
                  </span>
                </div>
              </div>
              {loading ? (
                <div className="p-6 text-center">
                  <div className="animate-pulse flex flex-col items-center">
                    <div className="h-10 w-10 bg-slate-200 dark:bg-slate-700 rounded-full mb-3"></div>
                    <div className="h-3 w-24 bg-slate-200 dark:bg-slate-700 rounded"></div>
                  </div>
                </div>
              ) : requests.length === 0 ? (
                <div className="p-8 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-700/50 flex items-center justify-center mx-auto mb-3">
                    <ShoppingCart className="w-6 h-6 text-slate-400" />
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">No orders in queue</p>
                </div>
              ) : (
                <div className="max-h-[70vh] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700/50">
                  {requests.map((request, index) => (
                    <motion.button
                      key={request.purchase_request_id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      onClick={() => { setSelected(request); void loadRequestDetails(request.purchase_request_id) }}
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.99 }}
                      className={`w-full text-left px-4 py-3.5 transition-all duration-200 ${
                        selected?.purchase_request_id === request.purchase_request_id
                          ? "bg-gradient-to-r from-violet-50 to-violet-100/50 dark:from-violet-500/10 dark:to-violet-500/5 border-l-3 border-l-violet-500"
                          : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">{request.request_number}</span>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${statusColors[request.status] || "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"}`}>
                          {request.status.replace("_", " ")}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-2 truncate">{request.supplier_name}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-slate-400 dark:text-slate-500">{request.branch_name}</span>
                        <span className="text-sm font-bold text-violet-600 dark:text-violet-400">{money(request.grand_total ?? request.total_amount)}</span>
                      </div>
                    </motion.button>
                  ))}
</div>
                )}

                {/* Price Decision Panel - Show after final payment when selling price must be decided */}
                {(selected?.status === "final_payment" || selected?.status === "selling_price_pending" || selected?.status === "ready_to_receive") && (
                  <div className="mt-6 border-t border-gray-200 dark:border-gray-700 pt-6">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                        Selling Price Decision
                      </h4>
                      <button
                        onClick={() => {
                          if (!inspectionData?.receipt?.summary?.inspectedAmount) {
                            toast.error("No inspection data available to calculate prices")
                            return
                          }
                          const inspectedAmount = inspectionData.receipt.summary.inspectedAmount
                          const margin = priceForm.marginPercent
                          const suggested = inspectedAmount * (1 + margin / 100)
                          setPriceForm(prev => ({
                            ...prev,
                            newCost: inspectedAmount,
                            suggestedRetail: Math.round(suggested * 100) / 100,
                            oldCost: selected.total_amount || 0,
                          }))
                          setShowPricePanel(true)
                        }}
                        className="text-xs px-3 py-1.5 bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300 rounded-md hover:bg-violet-200 dark:hover:bg-violet-500/30"
                      >
                        Calculate Prices
                      </button>
                    </div>

                    {/* Price Decision Status */}
                    {priceDecision && (
                      <div className={`rounded-lg p-4 mb-4 ${
                        priceDecision.decision_status === 'approved' 
                          ? 'bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-700' 
                          : priceDecision.decision_status === 'suggested'
                          ? 'bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-700'
                          : 'bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700'
                      }`}>
                        <div className="flex items-center justify-between">
                          <div>
                            <span className={`inline-flex items-center rounded px-2 py-1 text-xs font-medium ${
                              priceDecision.decision_status === 'approved' 
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/30 dark:text-emerald-300'
                                : priceDecision.decision_status === 'suggested'
                                ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/30 dark:text-amber-300'
                                : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                            }`}>
                              {priceDecision.decision_status?.toUpperCase()}
                            </span>
                            {priceDecision.decided_by_name && (
                              <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">
                                by {priceDecision.decided_by_name}
                              </span>
                            )}
                          </div>
                          {priceDecision.final_retail && (
                            <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                              Final Retail: {moneyETB(priceDecision.final_retail)}
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Price Panel Form */}
                    {showPricePanel && (
                      <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                          <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Old Cost</label>
                            <input
                              type="number"
                              value={priceForm.oldCost}
                              onChange={(e) => setPriceForm(p => ({ ...p, oldCost: Number(e.target.value) }))}
                              disabled={priceDecision?.decision_status === 'approved'}
                              className="w-full px-2 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-900 disabled:opacity-50"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">New Cost (Inspected)</label>
                            <input
                              type="number"
                              value={priceForm.newCost}
                              onChange={(e) => {
                                const nc = Number(e.target.value)
                                setPriceForm(p => ({
                                  ...p,
                                  newCost: nc,
                                  suggestedRetail: p.manualOverride ? p.suggestedRetail : Math.round(nc * (1 + p.marginPercent / 100) * 100) / 100
                                }))
                              }}
                              disabled={priceDecision?.decision_status === 'approved'}
                              className="w-full px-2 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-900 disabled:opacity-50"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Old Retail</label>
                            <input
                              type="number"
                              value={priceForm.oldRetail}
                              onChange={(e) => setPriceForm(p => ({ ...p, oldRetail: Number(e.target.value) }))}
                              disabled={priceDecision?.decision_status === 'approved'}
                              className="w-full px-2 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-900 disabled:opacity-50"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Margin %</label>
                            <input
                              type="number"
                              value={priceForm.marginPercent}
                              onChange={(e) => {
                                const mp = Number(e.target.value)
                                setPriceForm(p => ({
                                  ...p,
                                  marginPercent: mp,
                                  suggestedRetail: p.manualOverride ? p.suggestedRetail : Math.round(p.newCost * (1 + mp / 100) * 100) / 100
                                }))
                              }}
                              disabled={priceDecision?.decision_status === 'approved'}
                              className="w-full px-2 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-900 disabled:opacity-50"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
                          <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Suggested Retail</label>
                            <input
                              type="number"
                              value={priceForm.suggestedRetail}
                              onChange={(e) => setPriceForm(p => ({ ...p, suggestedRetail: Number(e.target.value), manualOverride: true }))}
                              disabled={priceDecision?.decision_status === 'approved'}
                              className="w-full px-2 py-1.5 text-sm border border-violet-300 dark:border-violet-600 rounded bg-violet-50 dark:bg-violet-900/20 font-medium disabled:opacity-50"
                            />
                            {priceDecision?.decision_status !== 'approved' && (
                              <label className="flex items-center gap-1 mt-1">
                                <input
                                  type="checkbox"
                                  checked={priceForm.manualOverride}
                                  onChange={(e) => setPriceForm(p => ({ ...p, manualOverride: e.target.checked }))}
                                  className="w-3 h-3"
                                />
                                <span className="text-[10px] text-gray-500">Manual override</span>
                              </label>
                            )}
                          </div>
                          {priceDecision?.decision_status === 'suggested' && (
                            <div>
                              <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Final Retail (Manager)</label>
                              <input
                                type="number"
                                value={priceForm.finalRetail || priceDecision.final_retail || 0}
                                onChange={(e) => setPriceForm(p => ({ ...p, finalRetail: Number(e.target.value) }))}
                                className="w-full px-2 py-1.5 text-sm border border-emerald-300 dark:border-emerald-600 rounded bg-emerald-50 dark:bg-emerald-900/20 font-medium"
                              />
                            </div>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {!priceDecision || priceDecision.decision_status === 'rejected' ? (
                            <button
                              onClick={suggestPrice}
                              className="px-3 py-1.5 text-xs bg-violet-600 text-white rounded-md hover:bg-violet-700"
                            >
                              Send to Manager
                            </button>
                          ) : priceDecision.decision_status === 'suggested' ? (
                            <>
                              <button
                                onClick={approvePrice}
                                className="px-3 py-1.5 text-xs bg-emerald-600 text-white rounded-md hover:bg-emerald-700"
                              >
                                Approve Price
                              </button>
                              <button
                                onClick={rejectPrice}
                                className="px-3 py-1.5 text-xs bg-red-600 text-white rounded-md hover:bg-red-700"
                              >
                                Reject
                              </button>
                            </>
                          ) : priceDecision.decision_status === 'approved' ? (
                            <button
                              onClick={reopenPrice}
                              className="px-3 py-1.5 text-xs bg-amber-600 text-white rounded-md hover:bg-amber-700"
                            >
                              Reopen (Manager)
                            </button>
                          ) : null}
                          <button
                            onClick={() => setShowPricePanel(false)}
                            className="px-3 py-1.5 text-xs bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600"
                          >
                            Close
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
            </motion.div>
          </div>

          <div className="xl:col-span-9">
            {!selected ? (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center justify-center h-[60vh] bg-white dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700"
              >
                <div className="text-center">
                  <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-700/50 dark:to-slate-800/50 flex items-center justify-center mx-auto mb-4">
                    <FileText className="w-8 h-8 text-slate-400" />
                  </div>
                  <p className="text-slate-500 dark:text-slate-400">Select an order from the list to view details</p>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden"
              >
                <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-700 bg-gradient-to-r from-white to-slate-50 dark:from-slate-800/50 dark:to-slate-800/30">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">{selected.request_number}</h3>
                      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        <span className="inline-flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-violet-500"></span>
                          {selected.branch_name}
                        </span>
                        <span className="mx-2">•</span>
                        <span className="inline-flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                          {selected.supplier_name}
                        </span>
                      </p>
                    </div>
                    <span className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-bold ${statusColors[selected.status] || "bg-slate-100 text-slate-600"}`}>
                      {selected.status.replace(/_/g, " ")}
                    </span>
                  </div>
                </div>

                <div className="p-6">
                  {selected.status === "approved" && !hasBudget && (
                    <div className="mb-6 p-4 rounded-xl border-2 border-red-200 dark:border-red-700 bg-red-50 dark:bg-red-500/10">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-500/20 flex items-center justify-center">
                          <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
                        </div>
                        <div>
                          <h4 className="text-sm font-semibold text-red-800 dark:text-red-200">Budget Not Set</h4>
                          <p className="text-xs text-red-600 dark:text-red-300">Accountant must set budget in Accountant Payments page before procurement can negotiate.</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Payment Evidence Panel - Show when in advance_paid stage */}
                  {selected?.status === "advance_paid" && (
                    <div className="mb-6 p-4 rounded-xl border-2 border-emerald-200 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-500/10">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                          <ClipboardCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <h4 className="text-sm font-semibold text-emerald-800 dark:text-emerald-200">Advance Payment Evidence</h4>
                      </div>
                      
                      {loadingEvidence ? (
                        <p className="text-xs text-emerald-600 dark:text-emerald-400">Loading evidence...</p>
                      ) : paymentEvidence && paymentEvidence.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {paymentEvidence.map((evidence, index) => (
                            <div key={evidence.payment_evidence_id || index} className="relative rounded-lg overflow-hidden border border-emerald-300 dark:border-emerald-600">
                              <img 
                                src={evidence.evidence_url} 
                                alt={evidence.description || "Payment evidence"} 
                                className="w-full h-32 object-cover"
                              />
                              <div className="absolute bottom-0 left-0 right-0 bg-black/50 px-2 py-1">
                                <p className="text-xs text-white truncate">{evidence.description || "Payment evidence"}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                          <AlertTriangle className="w-4 h-4" />
                          <p className="text-xs">Waiting for Accountant to upload payment evidence. You cannot proceed to Awaiting Delivery until evidence is uploaded.</p>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-4 mb-6">
                    <motion.div 
                      whileHover={{ y: -2 }}
                      className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-4"
                    >
                      <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-slate-200/20 to-transparent rounded-bl-full"></div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Sub-total</p>
                      <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{money(totals.subTotal)}</p>
                    </motion.div>
                    <motion.div 
                      whileHover={{ y: -2 }}
                      className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-4"
                    >
                      <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-slate-200/20 to-transparent rounded-bl-full"></div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Tax</p>
                      <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{money(totals.tax)}</p>
                    </motion.div>
                    <motion.div 
                      whileHover={{ y: -2 }}
                      className="relative overflow-hidden rounded-xl border-2 border-emerald-200 dark:border-emerald-700 bg-gradient-to-br from-emerald-50 to-white dark:from-emerald-500/10 dark:to-emerald-500/5 p-4"
                    >
                      <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-emerald-200/30 to-transparent rounded-bl-full"></div>
                      <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mb-1">Grand Total</p>
                      <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">{money(totals.grand)}</p>
                    </motion.div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">Supplier</label>
                      <select
                        value={selectedSupplierId}
                        onChange={(e) => {
                          const next = e.target.value ? Number(e.target.value) : ""
                          setSelectedSupplierId(next)
                          const found = suppliers.find((s) => s.supplier_id === Number(next))
                          setSupplierEmail(found?.email || "")
                        }}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm text-slate-800 dark:text-slate-100 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 outline-none transition-all"
                      >
                        <option value="">Select supplier</option>
                        {suppliers.map((s) => (
                          <option key={s.supplier_id} value={s.supplier_id}>{s.name} ({s.tax_type || "NONE"})</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">Supplier Email</label>
                      <input
                        value={supplierEmail}
                        onChange={(e) => setSupplierEmail(e.target.value)}
                        placeholder="supplier@email.com"
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm text-slate-800 dark:text-slate-100 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 outline-none transition-all placeholder:text-slate-400"
                      />
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden mb-6">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-gradient-to-r from-slate-100 to-slate-50 dark:from-slate-800 dark:to-slate-800/50 border-b border-slate-200 dark:border-slate-700">
                          <th className="text-left px-4 py-3 text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Product</th>
                          <th className="text-left px-4 py-3 text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Attributes</th>
                          <th className="text-right px-4 py-3 text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Qty</th>
                          <th className="text-right px-4 py-3 text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Unit Cost</th>
                          <th className="text-right px-4 py-3 text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                        {selected.items?.map((item, index) => (
                          <motion.tr
                            key={index}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: index * 0.03 }}
                            onClick={() => setSelectedItemIndex(index)}
                            className={`cursor-pointer transition-all duration-200 ${
                              selectedItemIndex === index
                                ? "bg-violet-50/50 dark:bg-violet-500/10"
                                : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                            }`}
                          >
                            <td className="px-4 py-3.5 font-medium text-slate-800 dark:text-slate-200">{item.product_name}</td>
                            <td className="px-4 py-3.5 text-slate-500 dark:text-slate-400 text-xs">{item.variant_attributes_label || "Simple"}</td>
                            <td className="px-4 py-3.5 text-right text-slate-700 dark:text-slate-300 font-medium">{item.requested_quantity}</td>
                            <td className="px-4 py-3.5 text-right text-slate-700 dark:text-slate-300">{money(item.unit_cost)}</td>
                            <td className="px-4 py-3.5 text-right font-bold text-violet-600 dark:text-violet-400">{money(item.total_cost)}</td>
                          </motion.tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-gradient-to-r from-slate-100 to-slate-50 dark:from-slate-800/50 dark:to-slate-800/30 border-t border-slate-200 dark:border-slate-700">
                        <tr>
                          <td colSpan={4} className="px-4 py-3 text-right text-xs font-bold text-slate-600 dark:text-slate-300 uppercase">Total</td>
                          <td className="px-4 py-3 text-right text-sm font-bold text-violet-600 dark:text-violet-400">{money(totals.subTotal)}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  {isNegotiating && (
                    <>
                      {hasBudget && (
                        <div className="mb-6 p-4 rounded-xl border border-blue-200 dark:border-blue-700 bg-blue-50 dark:bg-blue-500/10">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <DollarSign className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                              <h4 className="text-sm font-semibold text-blue-800 dark:text-blue-200">Budget (Set by Accountant)</h4>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            <div>
                              <p className="text-[10px] text-blue-600 dark:text-blue-400">Max Price/Item</p>
                              <p className="text-sm font-bold text-blue-800 dark:text-blue-200">{moneyETB(selected.budget_max_price || 0)}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-blue-600 dark:text-blue-400">Max Delivery</p>
                              <p className="text-sm font-bold text-blue-800 dark:text-blue-200">{selected.budget_delivery_days || 0} days</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-blue-600 dark:text-blue-400">Payment Terms</p>
                              <p className="text-sm font-bold text-blue-800 dark:text-blue-200">{selected.budget_payment_terms || "N/A"}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-blue-600 dark:text-blue-400">Set By</p>
                              <p className="text-sm font-bold text-blue-800 dark:text-blue-200">{selected.budget_set_by || "Accountant"}</p>
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="mb-6 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                        <div className="flex flex-wrap gap-2">
                          <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => setShowContactModal(true)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
                          >
                            <Send className="w-4 h-4" /> Contact Supplier
                          </motion.button>
                          <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => setShowOfferModal(true)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                          >
                            <CheckCircle className="w-4 h-4" /> Record Supplier Offer
                          </motion.button>
                          {!rfqData && (
                            <motion.button
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                              onClick={() => setShowRfqModal(true)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 text-sm font-medium text-white hover:bg-violet-700"
                            >
                              <FileText className="w-4 h-4" /> Create RFQ
                            </motion.button>
                          )}
                          {selected?.is_price_locked && (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 dark:bg-emerald-500/20 px-3 py-2 text-sm font-medium text-emerald-700 dark:text-emerald-300">
                              <Check className="w-4 h-4" /> Price Locked: {moneyETB(selected.locked_price)}
                            </span>
                          )}
                        </div>
                      </div>

                      {supplierOffers.length > 0 && (
                        <div className="mb-6">
                          <div className="flex items-center justify-between mb-3">
                            <div>
                              <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200">Supplier Offers</h4>
                              <p className="text-xs text-slate-500 dark:text-slate-400">Manually recorded from external supplier communication</p>
                            </div>
                          </div>
                          <div className="rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                                  <th className="text-left px-3 py-2 text-xs font-semibold">Supplier</th>
                                  <th className="text-right px-3 py-2 text-xs font-semibold">Unit Price</th>
                                  {supplierOffers.some(o => o.has_bulk_pricing) && (
                                    <th className="text-left px-3 py-2 text-xs font-semibold">Bulk Pricing</th>
                                  )}
                                  <th className="text-right px-3 py-2 text-xs font-semibold">Total</th>
                                  <th className="text-center px-3 py-2 text-xs font-semibold">Delivery</th>
                                  <th className="text-left px-3 py-2 text-xs font-semibold">Payment</th>
                                  <th className="text-center px-3 py-2 text-xs font-semibold">Status</th>
                                  <th className="text-center px-3 py-2 text-xs font-semibold">Action</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                                {supplierOffers.map((offer, idx) => (
                                  <tr key={idx} className={`bg-white dark:bg-slate-800/50 ${offer.has_bulk_pricing ? 'bg-amber-50/50 dark:bg-amber-500/5' : ''}`}>
                                    <td className="px-3 py-2 font-medium">
                                      {offer.supplier_name}
                                      {offer.has_bulk_pricing && (
                                        <span className="ml-2 px-1.5 py-0.5 text-[10px] bg-amber-100 dark:bg-amber-500/30 text-amber-700 dark:text-amber-300 rounded">
                                          Bulk
                                        </span>
                                      )}
                                    </td>
                                    <td className="px-3 py-2 text-right">{moneyETB(offer.price)}</td>
                                    {supplierOffers.some(o => o.has_bulk_pricing) && (
                                      <td className="px-3 py-2 text-left">
                                        {offer.has_bulk_pricing && offer.tiered_pricing ? (
                                          <span className="text-xs text-amber-600 dark:text-amber-400">
                                            {offer.tiered_pricing.length} tiers
                                          </span>
                                        ) : '-'}
                                      </td>
                                    )}
                                    <td className="px-3 py-2 text-right font-medium text-violet-600">{moneyETB(offer.price * totalQuantity)}</td>
                                    <td className="px-3 py-2 text-center">{offer.delivery_days} days</td>
                                    <td className="px-3 py-2 text-left">{offer.payment_terms}</td>
                                    <td className="px-3 py-2 text-center">
                                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium ${offerStatusColors[offer.status]}`}>
                                        {offer.status}
                                      </span>
                                    </td>
                                    <td className="px-3 py-2 text-center">
                                      {offer.status === "pending" && (
                                        <button
                                          onClick={() => acceptOffer(offer)}
                                          className="px-2 py-1 text-xs font-medium text-white bg-emerald-600 rounded hover:bg-emerald-700"
                                        >
                                          Accept
                                        </button>
                                      )}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {communications.length > 0 && (
                        <div className="mb-6">
                          <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-3">Communication History</h4>
                          <div className="space-y-2 max-h-64 overflow-y-auto">
                            {communications.map((comm) => (
                              <div key={comm.communication_id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                                <div className="flex items-center justify-between mb-1">
                                  <span className="text-[10px] font-medium text-slate-500 uppercase">{comm.channel}</span>
                                  <span className="text-[10px] text-gray-400">{new Date(comm.sent_at).toLocaleString()}</span>
                                </div>
                                <p className="text-xs font-medium text-slate-700 dark:text-slate-300">{comm.subject}</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{comm.message}</p>
                                {comm.supplier_reply && (
                                  <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-600">
                                    <p className="text-[10px] font-medium text-emerald-600">Supplier Reply:</p>
                                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{comm.supplier_reply}</p>
                                  </div>
                                )}
                                {!comm.supplier_reply && (
                                  <div className="mt-2">
                                    <textarea
                                      value={replyDrafts[comm.communication_id] || ""}
                                      onChange={(e) => setReplyDrafts(prev => ({ ...prev, [comm.communication_id]: e.target.value }))}
                                      placeholder="Record supplier reply..."
                                      rows={2}
                                      className="w-full rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-2 py-1.5 text-xs"
                                    />
                                    <button
                                      onClick={() => saveSupplierReply(comm.communication_id)}
                                      disabled={replySubmittingId === comm.communication_id || !replyDrafts[comm.communication_id]}
                                      className="mt-1 px-2 py-1 text-xs font-medium text-white bg-emerald-600 rounded hover:bg-emerald-700 disabled:opacity-50"
                                    >
                                      {replySubmittingId === comm.communication_id ? "Saving..." : "Save Reply"}
                                    </button>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setShowFullDetails(true)}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-violet-600 dark:text-violet-400 hover:text-violet-700 dark:hover:text-violet-300 transition-colors"
                  >
                    <Eye className="w-4 h-4" /> View Full Request Details
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => navigate(`/dashboard/purchase-orders/${selected.purchase_request_id}/lifecycle`)}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 transition-colors ml-4"
                  >
                    <ExternalLink className="w-4 h-4" /> View Lifecycle
                  </motion.button>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>

      {showContactModal && selected && (
        <ModalPortal>
          <div className="fixed inset-0 z-[9999998] bg-black/50 flex items-center justify-center p-4" onClick={() => setShowContactModal(false)}>
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6 max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Contact Supplier</h3>
                <button onClick={() => setShowContactModal(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">Channel</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { value: "email", label: "Email", icon: MessageSquare },
                      { value: "telegram", label: "Telegram", icon: Send },
                      { value: "whatsapp", label: "WhatsApp", icon: Phone },
                      { value: "phone", label: "Phone Call", icon: Phone },
                      { value: "meeting", label: "Meeting", icon: Building2 },
                      { value: "sms", label: "SMS", icon: MessageSquare },
                    ].map((ch) => (
                      <button
                        key={ch.value}
                        onClick={() => setContactChannel(ch.value as CommunicationChannel)}
                        className={`p-2 rounded-lg border text-xs font-medium transition-colors ${
                          contactChannel === ch.value
                            ? "bg-violet-100 dark:bg-violet-500/20 border-violet-500 text-violet-700 dark:text-violet-300"
                            : "border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-50"
                        }`}
                      >
                        {ch.label}
                      </button>
                    ))}
                  </div>
                </div>

                {contactChannel !== "phone" && contactChannel !== "meeting" && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">Recipient</label>
                    <input
                      value={contactRecipient}
                      onChange={(e) => setContactRecipient(e.target.value)}
                      placeholder={contactChannel === "email" ? "supplier@email.com" : "+2519XXXXXXXX"}
                      className="w-full rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-2.5 py-2 text-sm"
                    />
                  </div>
                )}

                {contactChannel !== "phone" && contactChannel !== "meeting" && (
                  <div>
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">Subject</label>
                    <input
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-2.5 py-2 text-sm"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                    {contactChannel === "phone" || contactChannel === "meeting" ? "Notes / Discussion Summary" : "Message (Editable)"}
                  </label>
                  <textarea
                    value={contactChannel === "phone" || contactChannel === "meeting" ? message : generateNegotiationMessage()}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={10}
                    className="w-full rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-2.5 py-2 text-sm font-mono"
                  />
                </div>
              </div>

              <div className="mt-4 flex justify-end gap-2">
                <button
                  onClick={() => setShowContactModal(false)}
                  className="rounded border border-gray-300 dark:border-gray-600 px-3 py-1.5 text-sm text-gray-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                {contactChannel !== "phone" && contactChannel !== "meeting" && (
                  <button
                    onClick={copyEmailDraft}
                    className="rounded border border-gray-300 dark:border-gray-600 px-3 py-1.5 text-sm text-gray-700 dark:text-gray-300"
                  >
                    <Copy className="w-4 h-4 inline mr-1" /> Copy
                  </button>
                )}
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={sendSupplierContact}
                  disabled={sendingContact}
                  className="rounded-lg bg-gradient-to-r from-violet-600 to-violet-700 px-4 py-2.5 text-sm font-semibold text-white"
                >
                  {sendingContact ? "Sending..." : contactChannel === "phone" || contactChannel === "meeting" ? "Log Call/Meeting" : "Send & Log"}
                </motion.button>
              </div>
            </motion.div>
          </div>
        </ModalPortal>
      )}

      {showOfferModal && (
        <ModalPortal>
          <div className="fixed inset-0 z-[9999998] bg-black/50 flex items-center justify-center p-4" onClick={() => setShowOfferModal(false)}>
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Record Supplier Offer</h3>
                <button onClick={() => setShowOfferModal(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <SupplierOfferForm
                suppliers={suppliers}
                selectedSupplierId={selectedSupplierId}
                onSubmit={(offer) => addSupplierOffer(offer)}
                onCancel={() => setShowOfferModal(false)}
              />
            </motion.div>
          </div>
        </ModalPortal>
      )}

      {showAcceptModal && selectedOffer && (
        <ModalPortal>
          <div className="fixed inset-0 z-[9999998] bg-black/50 flex items-center justify-center p-4" onClick={() => setShowAcceptModal(false)}>
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full max-w-md rounded-2xl border border-emerald-200 dark:border-emerald-700 bg-white dark:bg-slate-800 p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-lg font-bold text-emerald-800 dark:text-emerald-200">Accept Offer - Confirm</h3>
                <button onClick={() => setShowAcceptModal(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 mb-6">
                <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-700">
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div><span className="text-emerald-600 dark:text-emerald-400">Supplier:</span></div>
                    <div className="font-medium">{selectedOffer.supplier_name}</div>
                    <div><span className="text-emerald-600 dark:text-emerald-400">Unit Price:</span></div>
                    <div className="font-medium">{moneyETB(selectedOffer.price)}</div>
                    <div><span className="text-emerald-600 dark:text-emerald-400">Total:</span></div>
                    <div className="font-medium">{moneyETB(selectedOffer.price * totalQuantity)}</div>
                    <div><span className="text-emerald-600 dark:text-emerald-400">Delivery:</span></div>
                    <div className="font-medium">{selectedOffer.delivery_days} days</div>
                    <div><span className="text-emerald-600 dark:text-emerald-400">Payment:</span></div>
                    <div className="font-medium">{selectedOffer.payment_terms}</div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">Delivery Location</label>
                  <input
                    value={finalDeliveryLocation}
                    onChange={(e) => setFinalDeliveryLocation(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">Transport</label>
                  <select
                    value={finalTransport}
                    onChange={(e) => setFinalTransport(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm"
                  >
                    <option value="supplier">Supplier arranges transport</option>
                    <option value="buyer">Buyer arranges transport</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowAcceptModal(false)}
                  className="rounded border border-gray-300 dark:border-gray-600 px-4 py-2 text-sm text-gray-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={confirmAcceptOffer}
                  className="rounded-lg bg-gradient-to-r from-emerald-600 to-emerald-700 px-4 py-2 text-sm font-semibold text-white"
                >
                  <CheckCircle className="w-4 h-4 inline mr-1" /> Confirm & Create PO
                </motion.button>
              </div>
            </motion.div>
          </div>
</ModalPortal>
      )}

      {showFullDetails && selected && (
        <ModalPortal>
          <div className="fixed inset-0 z-[9999999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowFullDetails(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="w-full max-w-5xl max-h-[85vh] overflow-auto bg-white dark:bg-gray-900 rounded-lg shadow-2xl border border-gray-200 dark:border-gray-700"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-6 py-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Request {selected.request_number}</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {selected.supplier_name} &middot; {selected.branch_name} &middot;
                    <span className={`ml-1 inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium ${statusColors[selected.status] || "bg-gray-100 text-gray-600"}`}>
                      {selected.status.replace(/_/g, " ")}
                    </span>
                  </p>
                </div>
                <button onClick={() => setShowFullDetails(false)} className="rounded-md p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                  <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 p-3">
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Sub-total</p>
                    <p className="text-base font-semibold text-gray-900 dark:text-gray-100 mt-0.5">{money(selected.total_amount)}</p>
                  </div>
                  <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 p-3">
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Tax</p>
                    <p className="text-base font-semibold text-gray-900 dark:text-gray-100 mt-0.5">{money(selected.tax_amount)}</p>
                  </div>
                  <div className="rounded-lg border border-emerald-200 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-500/10 p-3">
                    <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Grand Total</p>
                    <p className="text-base font-semibold text-emerald-700 dark:text-emerald-300 mt-0.5">{money(selected.grand_total ?? selected.total_amount)}</p>
                  </div>
                  <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 p-3">
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Line Items</p>
                    <p className="text-base font-semibold text-gray-900 dark:text-gray-100 mt-0.5">{selected.items?.length || 0}</p>
                  </div>
                </div>

                <div className="rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                        <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">Product</th>
                        <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">Attributes</th>
                        <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">SKU</th>
                        <th className="px-3 py-2.5 text-right text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">Qty</th>
                        <th className="px-3 py-2.5 text-right text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">Unit</th>
                        <th className="px-3 py-2.5 text-right text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {selected.items?.map((item, index) => (
                        <tr key={index} className={index % 2 === 0 ? "bg-white dark:bg-gray-900" : "bg-gray-50/50 dark:bg-gray-800/30"}>
                          <td className="px-3 py-2.5 text-gray-900 dark:text-gray-100">{item.product_name}</td>
                          <td className="px-3 py-2.5 text-gray-500 dark:text-gray-400">{item.variant_attributes_label || "Simple"}</td>
                          <td className="px-3 py-2.5 text-gray-500 dark:text-gray-400 font-mono text-xs">{item.variant_sku || "-"}</td>
                          <td className="px-3 py-2.5 text-right text-gray-700 dark:text-gray-300">{item.requested_quantity}</td>
                          <td className="px-3 py-2.5 text-right text-gray-700 dark:text-gray-300">{money(item.unit_cost)}</td>
                          <td className="px-3 py-2.5 text-right text-gray-900 dark:text-gray-100 font-medium">{money(item.total_cost)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {inspectionData?.receipt && (
                  <div className="mt-6">
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                      <ClipboardCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      Inspection Report ({inspectionData.receipt.receipt_number})
                    </h4>

                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
                      <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 p-2.5 text-center">
                        <p className="text-[10px] font-medium text-gray-500 dark:text-gray-400">Expected</p>
                        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{inspectionData.receipt.summary?.totalExpected || 0}</p>
                      </div>
                      <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 p-2.5 text-center">
                        <p className="text-[10px] font-medium text-gray-500 dark:text-gray-400">Received</p>
                        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{inspectionData.receipt.summary?.totalReceived || 0}</p>
                      </div>
                      <div className="rounded-lg border border-emerald-200 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-500/10 p-2.5 text-center">
                        <p className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">Good</p>
                        <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">{inspectionData.receipt.summary?.totalGoodQuantity || 0}</p>
                      </div>
                      <div className="rounded-lg border border-red-200 dark:border-red-700 bg-red-50 dark:bg-red-500/10 p-2.5 text-center">
                        <p className="text-[10px] font-medium text-red-600 dark:text-red-400">Damaged</p>
                        <p className="text-sm font-semibold text-red-700 dark:text-red-300">{inspectionData.receipt.summary?.totalDamaged || 0}</p>
                      </div>
                      <div className="rounded-lg border border-amber-200 dark:border-amber-700 bg-amber-50 dark:bg-amber-500/10 p-2.5 text-center">
                        <p className="text-[10px] font-medium text-amber-600 dark:text-amber-400">Missing</p>
                        <p className="text-sm font-semibold text-amber-700 dark:text-amber-300">{inspectionData.receipt.summary?.totalMissing || 0}</p>
                      </div>
                    </div>
                  </div>
                )}

                {loadingInspection && (
                  <div className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400 animate-pulse">
                    Loading inspection data...
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </ModalPortal>
)}
      
      {/* RFQ Modal */}
      {showRfqModal && selected && (
        <ModalPortal>
          <div className="fixed inset-0 z-[9999998] bg-black/50 flex items-center justify-center p-4" onClick={() => setShowRfqModal(false)}>
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-4">Create RFQ (Request for Quote)</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">Delivery Location</label>
                  <input
                    type="text"
                    value={rfqForm.delivery_location}
                    onChange={(e) => setRfqForm(p => ({ ...p, delivery_location: e.target.value }))}
                    placeholder={selected.branch_name || "Enter delivery location"}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm"
                  />
                </div>
                
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">Required Delivery Date</label>
                  <input
                    type="date"
                    value={rfqForm.required_date}
                    onChange={(e) => setRfqForm(p => ({ ...p, required_date: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm"
                  />
                </div>
                
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">Payment Terms</label>
                  <select
                    value={rfqForm.payment_terms}
                    onChange={(e) => setRfqForm(p => ({ ...p, payment_terms: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm"
                  >
                    <option value="30% advance">30% Advance</option>
                    <option value="50% advance">50% Advance</option>
                    <option value="100% advance">100% Advance</option>
                    <option value="Net 30">Net 30</option>
                    <option value="Net 60">Net 60</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">Additional Notes</label>
                  <textarea
                    value={rfqForm.additional_notes}
                    onChange={(e) => setRfqForm(p => ({ ...p, additional_notes: e.target.value }))}
                    rows={3}
                    placeholder="Any special requirements..."
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm"
                  />
                </div>

                {rfqData && (
                  <div className="rounded-lg bg-slate-100 dark:bg-slate-700 p-4">
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">RFQ Status: {rfqData.status}</p>
                    <div className="flex gap-2">
                      <button onClick={() => sendRFQ("email")} className="px-3 py-1.5 text-xs bg-blue-600 text-white rounded">Email</button>
                      <button onClick={() => sendRFQ("whatsapp")} className="px-3 py-1.5 text-xs bg-green-600 text-white rounded">WhatsApp</button>
                      <button onClick={() => sendRFQ("manual")} className="px-3 py-1.5 text-xs bg-gray-600 text-white rounded">Manual</button>
                    </div>
                  </div>
                )}
              </div>
              
              <div className="flex justify-end gap-2 mt-6">
                <button onClick={() => setShowRfqModal(false)} className="rounded border border-gray-300 dark:border-gray-600 px-4 py-2 text-sm">Cancel</button>
                {!rfqData && (
                  <motion.button whileHover={{ scale: 1.02 }} onClick={createRFQ} className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white">
                    Create RFQ
                  </motion.button>
                )}
              </div>
            </motion.div>
          </div>
        </ModalPortal>
      )}

      {/* Price Review Modal */}
      {showPriceReviewModal && (
        <ModalPortal>
          <div className="fixed inset-0 z-[9999998] bg-black/50 flex items-center justify-center p-4" onClick={() => setShowPriceReviewModal(false)}>
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-4">Request Price Review</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Submit your proposed price for accountant and manager approval.</p>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">Proposed Unit Price (ETB)</label>
                  <input
                    type="number"
                    value={priceReviewForm.proposed_price}
                    onChange={(e) => setPriceReviewForm(p => ({ ...p, proposed_price: Number(e.target.value) }))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm"
                  />
                </div>
                
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">Proposed Quantity</label>
                  <input
                    type="number"
                    value={priceReviewForm.proposed_quantity}
                    onChange={(e) => setPriceReviewForm(p => ({ ...p, proposed_quantity: Number(e.target.value) }))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm"
                  />
                </div>
                
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">Notes for Reviewer</label>
                  <textarea
                    value={priceReviewForm.procurement_notes}
                    onChange={(e) => setPriceReviewForm(p => ({ ...p, procurement_notes: e.target.value }))}
                    rows={3}
                    placeholder="Explain why this price..."
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm"
                  />
                </div>
              </div>
              
              <div className="flex justify-end gap-2 mt-6">
                <button onClick={() => setShowPriceReviewModal(false)} className="rounded border border-gray-300 dark:border-gray-600 px-4 py-2 text-sm">Cancel</button>
                <motion.button whileHover={{ scale: 1.02 }} onClick={submitPriceReview} className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white">
                  Submit for Review
                </motion.button>
              </div>
            </motion.div>
          </div>
        </ModalPortal>
      )}

      <RequestChatter
        purchaseRequestId={selected?.purchase_request_id || null}
        purchaseRequestNumber={selected?.request_number}
        currentStage={selected?.status || 'negotiation'}
        isOpen={showChatter}
        onClose={() => setShowChatter(false)}
        onOpen={() => setShowChatter(true)}
      />
    </>
  )
}

function SupplierOfferForm({ suppliers, selectedSupplierId, onSubmit, onCancel }: {
  suppliers: Supplier[]
  selectedSupplierId: number | ""
  onSubmit: (offer: SupplierOffer) => void
  onCancel: () => void
}) {
  const [supplierId, setSupplierId] = useState<number | "">(selectedSupplierId || "")
  const [price, setPrice] = useState<number>(0)
  const [deliveryDays, setDeliveryDays] = useState<number>(3)
  const [paymentTerms, setPaymentTerms] = useState<string>("30% advance")
  const [notes, setNotes] = useState<string>("")
  const [enableBulkPricing, setEnableBulkPricing] = useState(false)
  const [bulkTiers, setBulkTiers] = useState<Array<{ quantity: number; unit_price: number }>>([
    { quantity: 1, unit_price: 0 }
  ])

  const selectedSupplier = suppliers.find(s => s.supplier_id === Number(supplierId))

  const addBulkTier = () => {
    const lastTier = bulkTiers[bulkTiers.length - 1]
    setBulkTiers([...bulkTiers, { quantity: (lastTier?.quantity || 0) + 10, unit_price: 0 }])
  }

  const updateBulkTier = (index: number, field: 'quantity' | 'unit_price', value: number) => {
    const updated = [...bulkTiers]
    updated[index] = { ...updated[index], [field]: value }
    setBulkTiers(updated)
  }

  const removeBulkTier = (index: number) => {
    if (bulkTiers.length > 1) {
      setBulkTiers(bulkTiers.filter((_, i) => i !== index))
    }
  }

  const handleSubmit = () => {
    if (!supplierId || price <= 0) {
      toast.error("Please select supplier and enter unit price")
      return
    }
    onSubmit({
      supplier_id: Number(supplierId),
      supplier_name: selectedSupplier?.name || "",
      offered_price: price,
      delivery_days: deliveryDays,
      payment_terms: paymentTerms,
      status: "pending",
      notes,
      has_bulk_pricing: enableBulkPricing,
      tiered_pricing: enableBulkPricing ? bulkTiers.filter(t => t.quantity > 0 && t.unit_price > 0) : undefined,
    })
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">Supplier</label>
        <select
          value={supplierId}
          onChange={(e) => setSupplierId(e.target.value ? Number(e.target.value) : "")}
          className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm"
        >
          <option value="">Select supplier</option>
          {suppliers.map((s) => (
            <option key={s.supplier_id} value={s.supplier_id}>{s.name}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">Unit Price (ETB)</label>
        <input
          type="number"
          value={price}
          onChange={(e) => setPrice(Number(e.target.value))}
          className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm"
        />
      </div>

      <div>
        <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={enableBulkPricing}
            onChange={(e) => setEnableBulkPricing(e.target.checked)}
            className="w-4 h-4 rounded border-gray-300"
          />
          Enable Bulk Pricing
        </label>
      </div>

      {enableBulkPricing && (
        <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-700">
          <div className="text-xs font-semibold text-amber-700 dark:text-amber-300 mb-2">Bulk Pricing Tiers</div>
          <div className="space-y-2">
            {bulkTiers.map((tier, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <div className="flex-1">
                  <input
                    type="number"
                    value={tier.quantity}
                    onChange={(e) => updateBulkTier(idx, 'quantity', Number(e.target.value))}
                    placeholder="Qty"
                    className="w-full rounded border border-amber-300 dark:border-amber-600 bg-white dark:bg-slate-800 px-2 py-1.5 text-sm"
                  />
                </div>
                <div className="flex-1">
                  <input
                    type="number"
                    value={tier.unit_price}
                    onChange={(e) => updateBulkTier(idx, 'unit_price', Number(e.target.value))}
                    placeholder="Unit Price"
                    className="w-full rounded border border-amber-300 dark:border-amber-600 bg-white dark:bg-slate-800 px-2 py-1.5 text-sm"
                  />
                </div>
                {bulkTiers.length > 1 && (
                  <button
                    onClick={() => removeBulkTier(idx)}
                    className="p-1.5 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/30 rounded"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
          <button
            onClick={addBulkTier}
            className="mt-2 text-xs font-medium text-amber-600 dark:text-amber-400 hover:text-amber-700"
          >
            + Add Tier
          </button>
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">Delivery Days</label>
        <input
          type="number"
          value={deliveryDays}
          onChange={(e) => setDeliveryDays(Number(e.target.value))}
          className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">Payment Terms</label>
        <select
          value={paymentTerms}
          onChange={(e) => setPaymentTerms(e.target.value)}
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

      <div>
        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">Notes</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="Additional notes..."
          className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm"
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button onClick={onCancel} className="rounded border border-gray-300 dark:border-gray-600 px-4 py-2 text-sm">Cancel</button>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleSubmit}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
        >
          Add Offer
        </motion.button>
      </div>
    </div>
  )
}
