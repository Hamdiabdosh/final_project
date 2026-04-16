"use client"

import { useState, useMemo, useEffect } from 'react'
import { AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import { getAuthToken } from "../../../lib/auth"
import PurchaseRequestHeader from "../../components/purchase-requests/PurchaseRequestHeader"
import PurchaseRequestStats from "../../components/purchase-requests/PurchaseRequestStats"
import PurchaseRequestFilters from "../../components/purchase-requests/PurchaseRequestFilters"
import PurchaseRequestCardGrid from "../../components/purchase-requests/PurchaseRequestCardGrid"
import RequestDetailModal from "../../components/purchase-requests/RequestDetailModal"
import VerifyBudgetModal from "../../components/purchase-requests/VerifyBudgetModal"
import ManagerActionModal from "../../components/purchase-requests/ManagerActionModal"
import {
  PurchaseRequest,
  calculateStats,
  filterRequests,
  StatusHistoryEntry,
  AuditLogEntry
} from "../../components/purchase-requests/utils"

type ManagerAction = 'approve' | 'reject' | 'discuss'

export default function PurchaseRequestsPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedStatus, setSelectedStatus] = useState<string>('all')
  const [purchaseRequests, setPurchaseRequests] = useState<PurchaseRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedRequest, setSelectedRequest] = useState<PurchaseRequest | null>(null)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [startDate, setStartDate] = useState<string>('')
  const [endDate, setEndDate] = useState<string>('')
  const [datePreset, setDatePreset] = useState<string>('all')
  const [showDatePicker, setShowDatePicker] = useState(false)
  const [currentUserRole, setCurrentUserRole] = useState<string>('')
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [statusHistory, setStatusHistory] = useState<StatusHistoryEntry[]>([])
  const [auditHistory, setAuditHistory] = useState<AuditLogEntry[]>([])

  const [showVerifyModal, setShowVerifyModal] = useState(false)
  const [verifyRequest, setVerifyRequest] = useState<PurchaseRequest | null>(null)
  const [verifyLoading, setVerifyLoading] = useState(false)

  const [showManagerActionModal, setShowManagerActionModal] = useState(false)
  const [managerAction, setManagerAction] = useState<ManagerAction | null>(null)
  const [managerLoading, setManagerLoading] = useState(false)

  useEffect(() => {
    try {
      const userJson = localStorage.getItem('user')
      const role = userJson ? JSON.parse(userJson)?.role : ''
      setCurrentUserRole(String(role || '').toLowerCase())
    } catch {
      setCurrentUserRole('')
    }
  }, [])

  const isAccountant = currentUserRole === 'accountant'
  const isManager = currentUserRole === 'admin' || currentUserRole === 'manager'
  const canVerify = isAccountant
  const canApprove = isManager
  const canOrder = currentUserRole === 'procurement' || currentUserRole === 'admin' || currentUserRole === 'manager'
  const canReadyToReceive = currentUserRole === 'accountant' || currentUserRole === 'admin' || currentUserRole === 'manager'
  const canSetDelivery = currentUserRole === 'procurement' || currentUserRole === 'admin' || currentUserRole === 'manager'
  const canMarkDelivered = currentUserRole === 'procurement' || currentUserRole === 'inventory_staff' || currentUserRole === 'admin' || currentUserRole === 'manager'
  const canReceive = currentUserRole === 'inventory_staff' || currentUserRole === 'admin' || currentUserRole === 'manager'
  const roleLabel = currentUserRole ? currentUserRole.replace('_', ' ') : 'unknown role'

  const fetchPurchaseRequests = async () => {
    const token = getAuthToken()
    if (!token) {
      setPurchaseRequests([])
      setLoading(false)
      return
    }

    try {
      const response = await fetch('/api/purchase-requests', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })
      if (response.ok) {
        const result = await response.json()
        const rows = Array.isArray(result) ? result : (result?.data || [])
        setPurchaseRequests(rows as PurchaseRequest[])
      } else {
        setPurchaseRequests([])
      }
    } catch (error) {
      console.error('Error fetching purchase requests:', error)
      setPurchaseRequests([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPurchaseRequests()
    
    const handleStatusChange = () => {
      fetchPurchaseRequests()
    }
    
    window.addEventListener('bizhub-purchase-request-updated', handleStatusChange)
    return () => {
      window.removeEventListener('bizhub-purchase-request-updated', handleStatusChange)
    }
  }, [])

  const callWorkflowAction = async (
    request: PurchaseRequest,
    endpoint: string,
    body: Record<string, unknown> = {},
    successMessage?: string
  ) => {
    const token = getAuthToken()
    if (!token) {
      toast.error('Please login again.')
      return
    }
    setActionLoadingId(request.purchase_request_id)
    try {
      const response = await fetch(`/api/purchase-requests/${request.purchase_request_id}/${endpoint}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(result?.message || 'Action failed')
      }
      if (successMessage) toast.success(successMessage)
      await fetchPurchaseRequests()
      const updated = (Array.isArray(result?.data) ? null : result?.data) as PurchaseRequest | null
      if (updated && selectedRequest && updated.purchase_request_id === selectedRequest.purchase_request_id) {
        setSelectedRequest(updated)
      }
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Action failed'
      toast.error(errorMessage)
    } finally {
      setActionLoadingId(null)
    }
  }

  const handleVerify = (request: PurchaseRequest) => {
    setVerifyRequest(request)
    setShowVerifyModal(true)
  }

  const submitVerify = async (data: {
    accountant_notes: string
    budget_max_price: number
    budget_delivery_days: number
    budget_payment_terms: string
  }) => {
    if (!verifyRequest) return
    
    const items = (verifyRequest.items || []).map((item) => ({
      purchase_request_item_id: item.purchase_request_item_id,
      requested_quantity: Number(item.requested_quantity || 0),
      unit_cost: Number(item.unit_cost || 0),
      notes: item.notes || null,
    }))
    
    setVerifyLoading(true)
    try {
      await callWorkflowAction(
        verifyRequest,
        'verify',
        { 
          items, 
          notes: verifyRequest.notes || '',
          accountant_notes: data.accountant_notes,
          budget_max_price: data.budget_max_price,
          budget_delivery_days: data.budget_delivery_days,
          budget_payment_terms: data.budget_payment_terms
        },
        `Request ${verifyRequest.request_number} verified and sent to manager for approval`
      )
      toast.success(`Request ${verifyRequest.request_number} verified and sent to manager for approval`)
      setShowVerifyModal(false)
      setVerifyRequest(null)
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Verification failed'
      toast.error(errorMessage)
    } finally {
      setVerifyLoading(false)
    }
  }

  const handleApprove = (request: PurchaseRequest) => {
    setVerifyRequest(request)
    setManagerAction('approve')
    setShowManagerActionModal(true)
  }

  const handleDeny = (request: PurchaseRequest) => {
    setVerifyRequest(request)
    setManagerAction('reject')
    setShowManagerActionModal(true)
  }

  const handleRequestDiscussion = (request: PurchaseRequest) => {
    setVerifyRequest(request)
    setManagerAction('discuss')
    setShowManagerActionModal(true)
  }

  const submitManagerAction = async (action: ManagerAction, managerNotes: string) => {
    if (!verifyRequest) return
    
    setManagerLoading(true)
    try {
      if (action === 'approve') {
        await callWorkflowAction(verifyRequest, 'approve', { manager_notes: managerNotes }, `Request ${verifyRequest.request_number} approved`)
        toast.success(`Request ${verifyRequest.request_number} approved`)
      } else if (action === 'reject') {
        await callWorkflowAction(verifyRequest, 'deny', { reason: managerNotes || 'Not approved' }, `Request ${verifyRequest.request_number} denied`)
        toast.error(`Request ${verifyRequest.request_number} denied`)
      } else if (action === 'discuss') {
        await callWorkflowAction(verifyRequest, 'request-discussion', { manager_notes: managerNotes }, `Discussion requested on ${verifyRequest.request_number}`)
        toast.info(`Discussion requested on ${verifyRequest.request_number}. Request sent back to accountant.`)
      }
      setShowManagerActionModal(false)
      setVerifyRequest(null)
      setManagerAction(null)
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Action failed'
      toast.error(errorMessage)
    } finally {
      setManagerLoading(false)
    }
  }

  const handleRecordAdvance = async (request: PurchaseRequest) => {
    const amount = prompt('Enter advance amount:', request.grand_total ? String(request.grand_total * 0.5) : '0')
    if (amount === null) return
    const ref = prompt('Enter payment reference:')
    if (ref === null) return
    await callWorkflowAction(
      request,
      'record-advance',
      { advance_amount: parseFloat(amount || '0'), payment_reference: ref || null },
      `Request ${request.request_number} advance payment recorded`
    )
  }

  const handleMarkOrdered = async (request: PurchaseRequest) => {
    await callWorkflowAction(
      request,
      'start-negotiation',
      { note: 'Negotiation opened from purchase requests page' },
      `Request ${request.request_number} moved to Negotiating`
    )
  }

  const handleReadyToReceive = async (request: PurchaseRequest) => {
    const today = new Date().toISOString().slice(0, 10)
    const items = (request.items || []).map((item) => ({
      purchase_request_item_id: item.purchase_request_item_id,
      requested_quantity: Number(item.requested_quantity || 0),
      unit_cost: Number(item.unit_cost || 0),
    }))
    await callWorkflowAction(
      request,
      'ready-to-receive',
      {
        supplier_invoice_number: `${request.request_number}-INV`,
        supplier_invoice_date: today,
        items,
        notes: request.notes || '',
      },
      `Request ${request.request_number} is ready to receive`
    )
  }

  const handleSetDeliverySchedule = async (request: PurchaseRequest) => {
    const message = prompt('Enter delivery message from supplier (when will it be delivered?):')
    if (message === null) return
    const date = prompt('Enter expected delivery date (YYYY-MM-DD):')
    if (date === null) return
    await callWorkflowAction(
      request,
      'set-delivery-schedule',
      {
        delivery_date: date || null,
        supplier_message: message || null,
      },
      `Request ${request.request_number} moved to Awaiting Delivery`
    )
  }

  const handleMarkDelivered = async (request: PurchaseRequest) => {
    const notes = prompt('Enter inspection notes from inventory staff:')
    if (notes === null) return
    await callWorkflowAction(
      request,
      'mark-delivered',
      { inspection_notes: notes || null },
      `Request ${request.request_number} marked as Delivered`
    )
  }

  const handleReceive = async (request: PurchaseRequest) => {
    const token = getAuthToken()
    if (!token) {
      toast.error('Please login again.')
      return
    }
    setActionLoadingId(request.purchase_request_id)
    try {
      const response = await fetch('/api/stock-receipts', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          purchase_request_id: request.purchase_request_id,
          branch_id: request.branch_id,
          notes: `Received from PR ${request.request_number}`,
        }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(result?.message || 'Failed to create stock receipt')
      }
      toast.success(`Request ${request.request_number} received into stock successfully!`)
      await fetchPurchaseRequests()
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to receive into stock'
      alert(errorMessage)
    } finally {
      setActionLoadingId(null)
    }
  }

  const filteredRequests = useMemo(() => {
    return filterRequests(
      purchaseRequests,
      searchTerm,
      selectedStatus,
      startDate,
      endDate,
      isAccountant,
      isManager
    )
  }, [purchaseRequests, searchTerm, selectedStatus, startDate, endDate, isAccountant, isManager])

  const stats = useMemo(() => calculateStats(purchaseRequests), [purchaseRequests])

  const handleViewDetails = async (pr: PurchaseRequest) => {
    setSelectedRequest(pr)
    setShowDetailModal(true)
    const token = getAuthToken()
    if (!token) return
    setDetailLoading(true)
    setHistoryLoading(true)
    try {
      const [detailResponse, historyResponse] = await Promise.all([
        fetch(`/api/purchase-requests/${pr.purchase_request_id}`, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }),
        fetch(`/api/purchase-requests/${pr.purchase_request_id}/history`, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }),
      ])

      if (detailResponse.ok) {
        const result = await detailResponse.json()
        if (result?.data?.purchase_request_id === pr.purchase_request_id) {
          setSelectedRequest(result.data as PurchaseRequest)
        }
      }

      if (historyResponse.ok) {
        const historyResult = await historyResponse.json()
        setStatusHistory(Array.isArray(historyResult?.data?.status_history) ? historyResult.data.status_history : [])
        setAuditHistory(Array.isArray(historyResult?.data?.audit_logs) ? historyResult.data.audit_logs : [])
      }
    } catch (error) {
      console.error('Failed to load request details:', error)
    } finally {
      setDetailLoading(false)
      setHistoryLoading(false)
    }
  }

  return (
    <div className='min-h-screen purchase-requests-page'>
      <div className='p-1 md:p-2 space-y-8'>
        <PurchaseRequestHeader
          roleLabel={roleLabel}
          canVerify={canVerify}
          canApprove={canApprove}
          canOrder={canOrder}
          canReadyToReceive={canReadyToReceive}
        />

        <PurchaseRequestStats stats={stats} />

        <PurchaseRequestFilters
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          selectedStatus={selectedStatus}
          setSelectedStatus={setSelectedStatus}
          startDate={startDate}
          setStartDate={setStartDate}
          endDate={endDate}
          setEndDate={setEndDate}
          datePreset={datePreset}
          setDatePreset={setDatePreset}
          showDatePicker={showDatePicker}
          setShowDatePicker={setShowDatePicker}
          isAccountant={isAccountant}
          isManager={isManager}
        />

        <PurchaseRequestCardGrid
          requests={filteredRequests}
          loading={loading}
          canVerify={canVerify}
          canApprove={canApprove}
          actionLoadingId={actionLoadingId}
          onViewDetails={handleViewDetails}
          onVerify={handleVerify}
          onApprove={handleApprove}
          onDeny={handleDeny}
          onRequestDiscussion={handleRequestDiscussion}
          searchTerm={searchTerm}
        />

        <RequestDetailModal
          request={selectedRequest}
          isOpen={showDetailModal}
          onClose={() => {
            console.log('Closing modal...')
            setShowDetailModal(false)
          }}
          canVerify={canVerify}
          canApprove={canApprove}
          canOrder={canOrder}
          canReadyToReceive={canReadyToReceive}
          canSetDelivery={canSetDelivery}
          canReceive={canReceive}
          canMarkDelivered={canMarkDelivered}
          actionLoadingId={actionLoadingId}
          detailLoading={detailLoading}
          historyLoading={historyLoading}
          statusHistory={statusHistory}
          auditHistory={auditHistory}
          onVerify={handleVerify}
          onDeny={handleDeny}
          onApprove={handleApprove}
          onMarkOrdered={handleMarkOrdered}
          onRecordAdvance={handleRecordAdvance}
          onReadyToReceive={handleReadyToReceive}
          onSetDeliverySchedule={handleSetDeliverySchedule}
          onMarkDelivered={handleMarkDelivered}
          onReceive={handleReceive}
        />

        <VerifyBudgetModal
          request={verifyRequest}
          isOpen={showVerifyModal}
          onClose={() => {
            setShowVerifyModal(false)
            setVerifyRequest(null)
          }}
          onSubmit={submitVerify}
          loading={verifyLoading}
        />

        <ManagerActionModal
          request={verifyRequest}
          action={managerAction}
          isOpen={showManagerActionModal}
          onClose={() => {
            setShowManagerActionModal(false)
            setVerifyRequest(null)
            setManagerAction(null)
          }}
          onSubmit={submitManagerAction}
          loading={managerLoading}
        />
      </div>
    </div>
  )
}