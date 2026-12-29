import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, CheckCheck } from 'lucide-react'
import { api, IS_DEMO_MODE } from '../services/api'
import { useAuth } from '../context/AuthContext'

export default function NotificationBell({ scope = 'user' }) {
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(false)

  const enabled = !IS_DEMO_MODE && isAuthenticated
  const scopeParams = scope === 'admin' ? { scope: 'admin' } : {}

  const fetchNotifications = useCallback(async () => {
    if (!enabled) return
    setLoading(true)
    try {
      const res = await api.notifications.getAll(scopeParams)
      setNotifications(res.notifications || [])
      setUnreadCount(res.unreadCount || 0)
    } catch {
      // ignore transient errors
    } finally {
      setLoading(false)
    }
  }, [enabled, scope])

  useEffect(() => {
    if (!enabled) return
    api.notifications
      .getUnreadCount(scopeParams)
      .then((res) => setUnreadCount(res.unreadCount || 0))
      .catch(() => {})
  }, [enabled, scope])

  useEffect(() => {
    if (open && enabled) {
      fetchNotifications()
    }
  }, [open, enabled, fetchNotifications])

  const handleMarkRead = async (n) => {
    if (!n.isRead && enabled) {
      try {
        await api.notifications.markAsRead(n._id)
        setNotifications((prev) =>
          prev.map((item) => (item._id === n._id ? { ...item, isRead: true } : item))
        )
        setUnreadCount((c) => Math.max(0, c - 1))
      } catch {
        // ignore
      }
    }
    if (n.link) {
      setOpen(false)
      navigate(n.link)
    }
  }

  const handleMarkAllRead = async () => {
    if (!enabled) return
    try {
      await api.notifications.markAllAsRead(scopeParams)
      setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })))
      setUnreadCount(0)
    } catch {
      // ignore
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative p-2 text-[#121211] hover:text-[#9A7C45] transition-colors cursor-pointer"
        aria-label="Notifications"
      >
        <Bell className="w-[18px] h-[18px]" strokeWidth={1.5} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#BFA065] text-[#121211] text-[9px] font-semibold flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-[#FAF8F5] border border-[#E4DDD2] shadow-xl z-50 animate-fade-in">
          <div className="px-4 py-3 border-b border-[#E4DDD2] flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-[0.22em] font-semibold text-[#121211]">
              {scope === 'admin' ? 'Admin Alerts' : 'Notifications'}
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-[#9A7C45] hover:text-[#121211] cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" /> Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[#E4DDD2]">
            {IS_DEMO_MODE ? (
              <p className="p-4 text-xs text-[#756F66]">
                Notifications activate when connected to the Express + MongoDB backend.
              </p>
            ) : loading ? (
              <p className="p-4 text-xs text-[#756F66]">Loading notifications...</p>
            ) : notifications.length === 0 ? (
              <p className="p-4 text-xs text-[#756F66]">You have no notifications yet.</p>
            ) : (
              notifications.map((n) => (
                <button
                  key={n._id}
                  type="button"
                  onClick={() => handleMarkRead(n)}
                  className={`w-full text-left px-4 py-3 hover:bg-[#F3EFE9] transition-colors cursor-pointer ${
                    n.isRead ? 'opacity-70' : 'bg-[#F4EDE0]/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-medium text-[#121211]">{n.title}</p>
                    {!n.isRead && <span className="w-2 h-2 rounded-full bg-[#BFA065] shrink-0 mt-1" />}
                  </div>
                  <p className="text-[11px] text-[#5B554C] mt-0.5 leading-snug">{n.message}</p>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
