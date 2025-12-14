import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/store/authStore'
import { mockApi } from '@/api/mockApi'
import type { Chat, ChatType } from '@/types'
import { MessageSquare, X, Search, Plus, ChevronDown, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Avatar } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'
// Date formatting helper
function formatRelativeTime(date: string): string {
  const now = new Date()
  const messageDate = new Date(date)
  const diffMs = now.getTime() - messageDate.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return `${diffDays}d ago`
  return messageDate.toLocaleDateString()
}
import { NewChatModal } from './NewChatModal'

interface ChatSidebarProps {
  onChatSelect?: (chatId: string) => void
  selectedChatId?: string
  onNewChat?: () => void
}

export function ChatSidebar({ onChatSelect, selectedChatId, onNewChat }: ChatSidebarProps) {
  const [isExpanded, setIsExpanded] = useState(true) // Default to expanded in full page view
  const [activeTab, setActiveTab] = useState<'all' | 'direct' | 'groups' | 'threads'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [showOnlineContacts, setShowOnlineContacts] = useState(false)
  const [isNewChatModalOpen, setIsNewChatModalOpen] = useState(false)
  const { currentUser } = useAuthStore()

  const userId = currentUser ? String(currentUser.id) : ''

  // Fetch chats
  const { data: chats = [], isLoading } = useQuery({
    queryKey: ['chats', userId],
    queryFn: () => {
      if (!userId) return []
      return mockApi.chats.getAll(userId)
    },
    enabled: !!userId && !!currentUser && isExpanded,
  })

  // Fetch unread counts
  const { data: unreadCounts = {} } = useQuery({
    queryKey: ['chatNotifications', userId],
    queryFn: () => {
      if (!userId) return {}
      return mockApi.notifications.getUnread(userId)
    },
    enabled: !!userId && !!currentUser && isExpanded,
    refetchInterval: 30000, // Refetch every 30 seconds
  })

  // Fetch available contacts
  const { data: availableContacts = [] } = useQuery({
    queryKey: ['availableContacts', userId],
    queryFn: () => {
      if (!userId || !currentUser) return []
      return mockApi.chats.getAvailableContacts(userId)
    },
    enabled: !!userId && !!currentUser && isExpanded && showOnlineContacts,
  })

  // Filter chats by tab
  const filteredChats = chats.filter((chat) => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      const matchesName = chat.chat_name.toLowerCase().includes(query)
      const matchesParticipant = chat.participants.some(
        (p) => p.user_name.toLowerCase().includes(query)
      )
      if (!matchesName && !matchesParticipant) return false
    }

    switch (activeTab) {
      case 'direct':
        return chat.chat_type === 'DIRECT'
      case 'groups':
        return chat.chat_type === 'GROUP'
      case 'threads':
        return chat.chat_type === 'ACCOUNT_THREAD'
      default:
        return true
    }
  })

  // Sort by last_message_at
  const sortedChats = [...filteredChats].sort((a, b) =>
    new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime()
  )

  const totalUnread = Object.values(unreadCounts).reduce((sum, count) => sum + count, 0)

  // Don't render if no user
  if (!currentUser) {
    return null
  }

  // Collapsed state
  if (!isExpanded) {
    return (
      <div className="fixed right-4 bottom-4 z-50">
        <Button
          onClick={() => setIsExpanded(true)}
          className="h-14 w-14 rounded-full shadow-lg bg-[#1E3A5F] hover:bg-[#1E3A5F]/90"
          size="icon"
        >
          <MessageSquare className="h-6 w-6 text-white" />
          {totalUnread > 0 && (
            <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center bg-red-500 text-white text-xs">
              {totalUnread > 99 ? '99+' : totalUnread}
            </Badge>
          )}
        </Button>
      </div>
    )
  }

  // Expanded state
  return (
    <div className="fixed right-0 top-0 h-full w-80 bg-white shadow-2xl z-50 flex flex-col border-l border-gray-200">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 bg-[#1E3A5F] text-white">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Messages</h2>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsExpanded(false)}
            className="text-white hover:bg-white/20 h-8 w-8"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search chats..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-9 bg-white text-gray-900"
            />
          </div>
          <Button
            size="icon"
            className="h-9 w-9 bg-[#FFD100] hover:bg-[#FFD100]/90 text-[#1E3A5F]"
            onClick={() => setIsNewChatModalOpen(true)}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 bg-gray-50">
        {(['all', 'direct', 'groups', 'threads'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              'flex-1 px-3 py-2 text-sm font-medium capitalize transition-colors',
              activeTab === tab
                ? 'text-[#1E3A5F] border-b-2 border-[#1E3A5F] bg-white'
                : 'text-gray-600 hover:text-gray-900'
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="p-4 text-center text-gray-500">Loading chats...</div>
        ) : sortedChats.length === 0 ? (
          <div className="p-4 text-center text-gray-500">No chats found</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {sortedChats.map((chat) => (
              <ChatListItem
                key={chat.chat_id}
                chat={chat}
                currentUserId={userId}
                unreadCount={unreadCounts[chat.chat_id] || 0}
                isSelected={selectedChatId === chat.chat_id}
                onClick={() => onChatSelect?.(chat.chat_id)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Online Contacts */}
      <div className="border-t border-gray-200">
        <button
          onClick={() => setShowOnlineContacts(!showOnlineContacts)}
          className="w-full px-4 py-2 flex items-center justify-between text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          <span>Online Contacts</span>
          {showOnlineContacts ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </button>
        {showOnlineContacts && (
          <div className="max-h-48 overflow-y-auto">
            {availableContacts.length === 0 ? (
              <div className="p-4 text-center text-sm text-gray-500">No contacts available</div>
            ) : (
              <div className="divide-y divide-gray-100">
                {availableContacts.map((contact) => (
                  <button
                    key={contact.id}
                    onClick={async () => {
                      try {
                        const chat = await mockApi.chats.createDirect(userId, String(contact.id), userId)
                        onChatSelect?.(chat.chat_id)
                      } catch (error) {
                        console.error('Failed to create chat:', error)
                      }
                    }}
                    className="w-full px-4 py-2 flex items-center gap-3 hover:bg-gray-50 text-left"
                  >
                    <Avatar 
                      className="h-8 w-8"
                      name={contact.name}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-gray-900 truncate">
                        {contact.name}
                      </div>
                      <div className="text-xs text-gray-500">{contact.role}</div>
                    </div>
                    <div className="h-2 w-2 rounded-full bg-green-500" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* New Chat Modal */}
      <NewChatModal
        isOpen={isNewChatModalOpen}
        onClose={() => setIsNewChatModalOpen(false)}
        onChatCreated={(chatId) => {
          onChatSelect?.(chatId)
          setIsNewChatModalOpen(false)
        }}
      />
    </div>
  )
}

interface ChatListItemProps {
  chat: Chat
  currentUserId: string
  unreadCount: number
  isSelected: boolean
  onClick: () => void
}

function ChatListItem({
  chat,
  currentUserId,
  unreadCount,
  isSelected,
  onClick,
}: ChatListItemProps) {
  // Get other participant for direct chats
  const otherParticipant =
    chat.chat_type === 'DIRECT'
      ? chat.participants.find((p) => p.user_id !== currentUserId)
      : null

  const displayName =
    chat.chat_type === 'DIRECT' && otherParticipant
      ? otherParticipant.user_name
      : chat.chat_name

  // Get last message (would need to fetch, but for now just show placeholder)
  const lastMessageTime = formatRelativeTime(chat.last_message_at)

  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full px-4 py-3 flex items-start gap-3 hover:bg-gray-50 text-left transition-colors',
        isSelected && 'bg-blue-50 border-l-4 border-[#1E3A5F]'
      )}
    >
      <Avatar 
        className="h-10 w-10 shrink-0"
        name={chat.chat_type === 'DIRECT' && otherParticipant 
          ? otherParticipant.user_name 
          : chat.chat_name}
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <div className="text-sm font-medium text-gray-900 truncate">{displayName}</div>
          <div className="text-xs text-gray-500 shrink-0 ml-2">{lastMessageTime}</div>
        </div>
        <div className="text-xs text-gray-500 truncate">
          {chat.chat_type === 'ACCOUNT_THREAD' && chat.account_name
            ? `Account: ${chat.account_name}`
            : 'Last message preview...'}
        </div>
      </div>
      {unreadCount > 0 && (
        <Badge className="h-5 w-5 rounded-full p-0 flex items-center justify-center bg-red-500 text-white text-xs shrink-0">
          {unreadCount > 99 ? '99+' : unreadCount}
        </Badge>
      )}
      {chat.chat_type === 'DIRECT' && otherParticipant && (
        <div className="h-2 w-2 rounded-full bg-green-500 shrink-0 mt-1" />
      )}
    </button>
  )
}
