import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { MessageCircle, X, Send, User, Clock, Paperclip, Loader2, Filter } from 'lucide-react'
import { getAuthToken } from '@/lib/auth'

type MessageStage = 
  | 'negotiation' 
  | 'po_created' 
  | 'advance_paid' 
  | 'awaiting_delivery' 
  | 'delivered' 
  | 'inspected' 
  | 'reconciled' 
  | 'final_payment' 
  | 'completed'
  | 'all'
  | 'payment'

interface PRMessage {
  message_id: number
  purchase_request_id: number
  user_id: number
  message: string
  attachment_url: string | null
  is_system_message: boolean
  parent_message_id: number | null
  message_type: string
  stage?: string
  created_at: string
  username?: string
  role?: string
  email?: string
}

interface RequestChatterProps {
  purchaseRequestId: number | null
  purchaseRequestNumber?: string
  currentStage?: string
  isOpen: boolean
  onClose: () => void
  onOpen?: () => void
  refreshTrigger?: number
}

const STAGE_LABELS: Record<string, string> = {
  negotiation: '💬 Negotiation',
  po_created: '📄 PO Created',
  advance_paid: '💰 Advance Paid',
  awaiting_delivery: '🚚 Awaiting Delivery',
  delivered: '📦 Delivered',
  inspected: '🔍 Inspected',
  reconciled: '⚖️ Reconciled',
  final_payment: '💳 Final Payment',
  completed: '✅ Completed',
}

const STAGE_FILTERS: { value: MessageStage; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'negotiation', label: 'Negotiation' },
  { value: 'advance_paid', label: 'Payment' },
  { value: 'awaiting_delivery', label: 'Delivery' },
  { value: 'inspected', label: 'Inspection' },
  { value: 'reconciled', label: 'Reconciliation' },
]

export default function RequestChatter({ 
  purchaseRequestId, 
  purchaseRequestNumber,
  currentStage,
  isOpen, 
  onClose,
  onOpen,
  refreshTrigger
}: RequestChatterProps) {
  const [messages, setMessages] = useState<PRMessage[]>([])
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [newMessage, setNewMessage] = useState('')
  const [stageFilter, setStageFilter] = useState<MessageStage>('all')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (isOpen && purchaseRequestId) {
      fetchMessages()
    }
  }, [isOpen, purchaseRequestId])

  useEffect(() => {
    if (isOpen && purchaseRequestId && refreshTrigger) {
      fetchMessages()
    }
  }, [isOpen, purchaseRequestId, refreshTrigger])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const fetchMessages = async () => {
    if (!purchaseRequestId) return
    setLoading(true)
    const token = getAuthToken()
    try {
      const response = await fetch(`/api/purchase-requests/${purchaseRequestId}/messages`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })
      if (response.ok) {
        const result = await response.json()
        setMessages(result.data || [])
      }
    } catch (error) {
      console.error('Failed to fetch messages:', error)
    } finally {
      setLoading(false)
    }
  }

  const sendMessage = async () => {
    if (!newMessage.trim() || !purchaseRequestId || sending) return
    setSending(true)
    const token = getAuthToken()
    try {
      const response = await fetch(`/api/purchase-requests/${purchaseRequestId}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: newMessage.trim(),
          message_type: 'comment',
          stage: currentStage || 'negotiation',
        }),
      })
      if (response.ok) {
        const result = await response.json()
        if (result.data) {
          setMessages([...messages, result.data])
        }
        setNewMessage('')
      }
    } catch (error) {
      console.error('Failed to send message:', error)
    } finally {
      setSending(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getRoleColor = (role?: string) => {
    switch (role?.toLowerCase()) {
      case 'accountant':
        return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
      case 'manager':
      case 'admin':
        return 'bg-purple-500/20 text-purple-400 border-purple-500/30'
      case 'procurement':
        return 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30'
      case 'inventory_staff':
        return 'bg-amber-500/20 text-amber-400 border-amber-500/30'
      default:
        return 'bg-slate-500/20 text-slate-400 border-slate-500/30'
    }
  }

  const getStageColor = (stage?: string) => {
    switch (stage) {
      case 'negotiation':
        return { bg: 'bg-amber-500/20', text: 'text-amber-400', border: 'border-amber-500/30' }
      case 'advance_paid':
      case 'final_payment':
        return { bg: 'bg-green-500/20', text: 'text-green-400', border: 'border-green-500/30' }
      case 'awaiting_delivery':
        return { bg: 'bg-blue-500/20', text: 'text-blue-400', border: 'border-blue-500/30' }
      case 'inspected':
        return { bg: 'bg-orange-500/20', text: 'text-orange-400', border: 'border-orange-500/30' }
      case 'reconciled':
        return { bg: 'bg-purple-500/20', text: 'text-purple-400', border: 'border-purple-500/30' }
      case 'delivered':
        return { bg: 'bg-cyan-500/20', text: 'text-cyan-400', border: 'border-cyan-500/30' }
      case 'completed':
        return { bg: 'bg-emerald-500/20', text: 'text-emerald-400', border: 'border-emerald-500/30' }
      default:
        return { bg: 'bg-slate-500/20', text: 'text-slate-400', border: 'border-slate-500/30' }
    }
  }

  // Filter messages by stage
  const filteredMessages = stageFilter === 'all' 
    ? messages 
    : messages.filter(msg => {
        if (stageFilter === 'payment') {
          return msg.stage === 'advance_paid' || msg.stage === 'final_payment'
        }
        return msg.stage === stageFilter
      })

  // Current stage label
  const currentStageLabel = currentStage ? STAGE_LABELS[currentStage] || currentStage : 'General'

  // Chat button
  const chatButton = purchaseRequestId ? (
    <motion.button
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      onClick={() => onOpen?.()}
      style={{ zIndex: 999999 }}
      className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 shadow-lg shadow-indigo-500/30 flex items-center justify-center text-white"
      title="Open discussion"
    >
      <MessageCircle size={24} />
      {messages.length > 0 && (
        <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full text-xs flex items-center justify-center">
          {messages.length}
        </span>
      )}
    </motion.button>
  ) : null

  // Chat drawer content
  const chatDrawer = (
    <div style={{ position: 'fixed', top: 0, right: 0, width: '100%', maxWidth: 420, height: '100%', background: 'linear-gradient(to bottom, #0f172a, #1e293b)', zIndex: 999998, display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ padding: 16, borderBottom: '1px solid #334155' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div>
            <h3 style={{ color: 'white', fontSize: 18, fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 8 }}>
              <MessageCircle size={20} style={{ color: '#a78bfa' }} />
              Discussion
            </h3>
            {purchaseRequestNumber && (
              <p style={{ color: '#94a3b8', fontSize: 14 }}>PR: {purchaseRequestNumber}</p>
            )}
          </div>
          <button
            onClick={onClose}
            style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(51, 65, 85, 0.5)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            <X size={20} style={{ color: '#cbd5e1' }} />
          </button>
        </div>
        
        {/* Stage Filter */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {STAGE_FILTERS.map(filter => (
            <button
              key={filter.value}
              onClick={() => setStageFilter(filter.value)}
              style={{
                padding: '4px 10px',
                borderRadius: 12,
                fontSize: 12,
                border: 'none',
                cursor: 'pointer',
                background: stageFilter === filter.value ? '#7c3aed' : 'rgba(51, 65, 85, 0.5)',
                color: stageFilter === filter.value ? 'white' : '#94a3b8',
              }}
            >
              {filter.label}
            </button>
          ))}
        </div>
        
        {/* Current Stage Indicator */}
        <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 11, color: '#64748b' }}>Current:</span>
          <span style={{ 
            fontSize: 11, 
            padding: '2px 8px', 
            borderRadius: 4, 
            background: getStageColor(currentStage).bg, 
            color: getStageColor(currentStage).text,
            border: `1px solid ${getStageColor(currentStage).border}`
          }}>
            {currentStageLabel}
          </span>
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 128 }}>
            <Loader2 size={24} style={{ color: '#a78bfa', animation: 'spin 1s linear infinite' }} />
          </div>
        ) : filteredMessages.length === 0 ? (
          <div style={{ textAlign: 'center', paddingTop: 32 }}>
            <MessageCircle size={48} style={{ color: '#475569', margin: '0 auto 12px' }} />
            <p style={{ color: '#94a3b8', fontSize: 14 }}>No messages in this stage</p>
            <p style={{ color: '#64748b', fontSize: 12, marginTop: 4 }}>Start the conversation below</p>
          </div>
        ) : (
          filteredMessages.map((msg) => {
            const stageColors = getStageColor(msg.stage)
            return (
              <div key={msg.message_id} style={{ marginBottom: 16 }}>
                {/* Stage Label for system messages */}
                {msg.is_system_message && msg.stage && (
                  <div style={{ 
                    textAlign: 'center', 
                    marginBottom: 8,
                    padding: '4px 12px',
                    borderRadius: 12,
                    display: 'inline-block',
                    background: stageColors.bg,
                    color: stageColors.text,
                    fontSize: 11,
                    border: `1px solid ${stageColors.border}`,
                    width: '100%',
                  }}>
                    {STAGE_LABELS[msg.stage] || msg.stage}
                  </div>
                )}
                
                <div style={{ display: 'flex', gap: 12 }}>
                  {msg.is_system_message ? (
                    <div style={{ 
                      width: 24, 
                      height: 24, 
                      borderRadius: '50%', 
                      background: '#334155', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center',
                      flexShrink: 0,
                      fontSize: 10,
                    }}>
                      ℹ️
                    </div>
                  ) : (
                    <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#334155', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <User size={14} style={{ color: '#cbd5e1' }} />
                    </div>
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {!msg.is_system_message && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span style={{ color: 'white', fontSize: 14, fontWeight: 500 }}>{msg.username || 'User'}</span>
                        {msg.role && (
                          <span style={{ fontSize: 10, padding: '2px 6px', borderRadius: 4, background: '#334155', color: '#94a3b8' }}>{msg.role.replace('_', ' ')}</span>
                        )}
                        <span style={{ fontSize: 12, color: '#64748b' }}>{formatTime(msg.created_at)}</span>
                      </div>
                    )}
                    <div style={{ 
                      background: msg.is_system_message ? 'rgba(51, 65, 85, 0.3)' : 'rgba(51, 65, 85, 0.5)', 
                      borderRadius: 8, 
                      padding: '8px 12px', 
                      border: '1px solid #334155' 
                    }}>
                      <p style={{ color: msg.is_system_message ? '#94a3b8' : '#e2e8f0', fontSize: 14, whiteSpace: 'pre-wrap' }}>{msg.message}</p>
                    </div>
                  </div>
                </div>
              </div>
            )
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div style={{ padding: 16, borderTop: '1px solid #334155' }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <textarea
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Message (${currentStageLabel})...`}
            rows={2}
            style={{ 
              flex: 1, 
              background: 'rgba(51, 65, 85, 0.5)', 
              border: '1px solid #334155', 
              borderRadius: 8, 
              padding: '8px 12px', 
              color: 'white', 
              fontSize: 14, 
              resize: 'none', 
              outline: 'none',
              fontFamily: 'inherit',
            }}
          />
          <button
            onClick={sendMessage}
            disabled={!newMessage.trim() || sending}
            style={{ 
              padding: '0 16px', 
              background: newMessage.trim() && !sending ? '#7c3aed' : '#334155', 
              borderRadius: 8, 
              border: 'none', 
              cursor: newMessage.trim() && !sending ? 'pointer' : 'not-allowed', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              minWidth: 44,
            }}
          >
            {sending ? (
              <Loader2 size={18} style={{ color: 'white', animation: 'spin 1s linear infinite' }} />
            ) : (
              <Send size={18} style={{ color: 'white' }} />
            )}
          </button>
        </div>
        <p style={{ fontSize: 12, color: '#64748b', marginTop: 8 }}>Press Enter to send • Shift+Enter for new line</p>
      </div>
    </div>
  )

  // If no PR selected, only show button (if PR selected)
  if (!purchaseRequestId) {
    return null
  }

  // Return button + portal drawer when open
  return (
    <>
      {chatButton}
      {isOpen && createPortal(
        <>
          {/* Backdrop */}
          <div 
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 999997 }}
            onClick={onClose}
          />
          {/* Drawer */}
          {chatDrawer}
        </>,
        document.body
      )}
    </>
  )
}