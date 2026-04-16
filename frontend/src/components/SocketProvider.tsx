import { createContext, useContext, useEffect, useState, ReactNode } from "react"
import { initSocket, getSocket, onNewNotification, onRequestStatusChange, disconnectSocket } from "../lib/socket"
import { toast } from "sonner"

interface SocketContextType {
  isConnected: boolean
  unreadCount: number
}

const SocketContext = createContext<SocketContextType>({
  isConnected: false,
  unreadCount: 0,
})

export const useSocket = () => useContext(SocketContext)

export function SocketProvider({ children }: { children: ReactNode }) {
  const [isConnected, setIsConnected] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    const userId = localStorage.getItem("bizhub-user-id")
    const role = localStorage.getItem("bizhub-user-role")

    if (userId && role) {
      const socket = initSocket(parseInt(userId), role)
      
      socket?.on("connect", () => {
        setIsConnected(true)
        console.log("🔌 Socket connected")
      })

      socket?.on("disconnect", () => {
        setIsConnected(false)
        console.log("🔌 Socket disconnected")
      })

      onNewNotification((data) => {
        console.log("🔔 New notification:", data)
        setUnreadCount(prev => prev + 1)
        toast.info(data.title || "New Notification", {
          description: data.message,
          duration: 5000,
        })
      })

      onRequestStatusChange((data) => {
        console.log("📋 Status changed:", data)
        toast.info(data.message || "Status Updated", {
          description: `Request: ${data.request_number}`,
          duration: 5000,
        })
        // Dispatch custom event for components to refresh
        window.dispatchEvent(new CustomEvent("bizhub-purchase-request-updated"))
      })
    }

    return () => {
      disconnectSocket()
    }
  }, [])

  return (
    <SocketContext.Provider value={{ isConnected, unreadCount }}>
      {children}
    </SocketContext.Provider>
  )
}