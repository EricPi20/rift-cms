import { useState, useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/store/authStore'
import { mockApi } from '@/api/mockApi'
import type { Chat, ChatMessage } from '@/types'
import {
  ArrowLeft,
  MoreVertical,
  Send,
  Paperclip,
  Search,
  Users,
  UserPlus,
  Building2,
  Archive,
  Reply,
  Copy,
  Trash2,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
// Date formatting helpers
function formatTime(date: string): string {
  return new Date(date).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

function formatDate(date: string): string {
  const d = new Date(date)
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)

  if (d.toDateString() === today.toDateString()) {
    return 'Today'
  }
  if (d.toDateString() === yesterday.toDateString()) {
    return 'Yesterday'
  }
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function isToday(date: Date): boolean {
  const today = new Date()
  return date.toDateString() === today.toDateString()
}

function isYesterday(date: Date): boolean {
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  return date.toDateString() === yesterday.toDateString()
}

interface ChatPanelProps {
  chatId: string
  onClose: () => void
  onBack?: () => void
}

export function ChatPanel({ chatId, onClose, onBack }: ChatPanelProps) {
  const [message, setMessage] = useState('')
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null)
  const [selectedMessage, setSelectedMessage] = useState<ChatMessage | null>(null)
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messagesContainerRef = useRef<HTMLDivElement>(null)
  const { currentUser } = useAuthStore()
  const queryClient = useQueryClient()

  const userId = currentUser ? String(currentUser.id) : ''

  // Fetch chat details
  const { data: chat } = useQuery({
    queryKey: ['chat', chatId],
    queryFn: () => mockApi.chats.getById(chatId),
    enabled: !!chatId,
  })

  // Fetch messages
  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['chatMessages', chatId],
    queryFn: () => mockApi.messages.getByChatId(chatId, 50),
    enabled: !!chatId,
  })

  // Mark as read mutation
  const markAsReadMutation = useMutation({
    mutationFn: () => mockApi.messages.markAsRead(chatId, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chatNotifications', userId] })
      queryClient.invalidateQueries({ queryKey: ['chats', userId] })
    },
  })

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: (content: string) =>
      mockApi.messages.send(chatId, userId, content, 'TEXT', replyTo?.message_id),
    onSuccess: () => {
      setMessage('')
      setReplyTo(null)
      queryClient.invalidateQueries({ queryKey: ['chatMessages', chatId] })
      queryClient.invalidateQueries({ queryKey: ['chats', userId] })
      queryClient.invalidateQueries({ queryKey: ['chatNotifications', userId] })
    },
  })

  // Delete message mutation
  const deleteMessageMutation = useMutation({
    mutationFn: (messageId: string) => mockApi.messages.delete(messageId, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chatMessages', chatId] })
      setSelectedMessage(null)
    },
  })

  // Mark messages as read when chat is opened
  useEffect(() => {
    if (chatId && userId) {
      markAsReadMutation.mutate()
    }
  }, [chatId, userId])

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = () => {
    if (!message.trim()) return
    sendMessageMutation.mutate(message)
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  // Get other participant for direct chats
  const otherParticipant =
    chat?.chat_type === 'DIRECT'
      ? chat.participants.find((p) => p.user_id !== userId)
      : null

  const displayName =
    chat?.chat_type === 'DIRECT' && otherParticipant
      ? otherParticipant.user_name
      : chat?.chat_name || 'Chat'

  // Group messages by date
  const groupedMessages = groupMessagesByDate(messages)

  if (!chat) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-gray-500">Chat not found</div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-200 bg-[#1E3A5F] text-white flex items-center justify-between">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {onBack && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onBack}
              className="text-white hover:bg-white/20 h-8 w-8 shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          )}
          <div className="flex items-center gap-2 flex-1 min-w-0">
            {chat.chat_type === 'GROUP' && (
              <div className="flex -space-x-2">
                {chat.participants.slice(0, 3).map((p) => (
                  <Avatar 
                    key={p.user_id} 
                    className="h-8 w-8 border-2 border-white"
                    name={p.user_name}
                  />
                ))}
              </div>
            )}
            {chat.chat_type === 'DIRECT' && otherParticipant && (
              <Avatar 
                className="h-8 w-8"
                name={otherParticipant.user_name}
              />
            )}
            <div className="flex-1 min-w-0">
              <div className="font-semibold truncate">{displayName}</div>
              <div className="text-xs text-white/80">
                {chat.chat_type === 'DIRECT' && otherParticipant
                  ? 'Online'
                  : `${chat.participants.length} participants`}
              </div>
            </div>
          </div>
        </div>
        <div className="relative">
          <Button
            variant="ghost"
            size="icon"
            className="text-white hover:bg-white/20 h-8 w-8 shrink-0"
            onClick={() => setIsMoreMenuOpen(!isMoreMenuOpen)}
          >
            <MoreVertical className="h-4 w-4" />
          </Button>
          {isMoreMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setIsMoreMenuOpen(false)}
              />
              <div className="absolute right-0 top-full mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-xl z-50">
                {chat.chat_type === 'GROUP' && (
                  <>
                    <button
                      className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 first:rounded-t-lg flex items-center gap-2"
                      onClick={() => setIsMoreMenuOpen(false)}
                    >
                      <Users className="h-4 w-4" />
                      View Participants
                    </button>
                    {chat.participants.find((p) => p.user_id === userId)?.is_admin && (
                      <button
                        className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-2"
                        onClick={() => setIsMoreMenuOpen(false)}
                      >
                        <UserPlus className="h-4 w-4" />
                        Add Participant
                      </button>
                    )}
                    <div className="border-t border-gray-200 my-1" />
                  </>
                )}
                {chat.chat_type === 'ACCOUNT_THREAD' && chat.faid && (
                  <button
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-2"
                    onClick={() => setIsMoreMenuOpen(false)}
                  >
                    <Building2 className="h-4 w-4" />
                    View Account
                  </button>
                )}
                <button
                  className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-2"
                  onClick={() => setIsMoreMenuOpen(false)}
                >
                  <Search className="h-4 w-4" />
                  Search in Chat
                </button>
                <div className="border-t border-gray-200 my-1" />
                <button
                  className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-2"
                  onClick={() => setIsMoreMenuOpen(false)}
                >
                  <Archive className="h-4 w-4" />
                  Archive Chat
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Messages Area */}
      <div
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50"
      >
        {isLoading ? (
          <div className="text-center text-gray-500 py-8">Loading messages...</div>
        ) : messages.length === 0 ? (
          <div className="text-center text-gray-500 py-8">No messages yet</div>
        ) : (
          Object.entries(groupedMessages).map(([dateLabel, dateMessages]) => (
            <div key={dateLabel}>
              <div className="text-center text-xs text-gray-500 mb-4">{dateLabel}</div>
              {dateMessages.map((msg) => (
                <MessageBubble
                  key={msg.message_id}
                  message={msg}
                  isOwn={msg.sender_id === userId}
                  chat={chat}
                  onReply={() => setReplyTo(msg)}
                  onSelect={() => setSelectedMessage(msg)}
                  onDelete={() => deleteMessageMutation.mutate(msg.message_id)}
                  canDelete={msg.sender_id === userId}
                />
              ))}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Reply Preview */}
      {replyTo && (
        <div className="px-4 py-2 bg-gray-100 border-t border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <Reply className="h-4 w-4 text-gray-500 shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium text-gray-700 truncate">
                Replying to {replyTo.sender_name}
              </div>
              <div className="text-xs text-gray-500 truncate">{replyTo.content}</div>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setReplyTo(null)}
            className="h-6 w-6 shrink-0"
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      )}

      {/* Input Area */}
      <div className="px-4 py-3 border-t border-gray-200 bg-white">
        <div className="flex items-end gap-2">
          <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0">
            <Paperclip className="h-4 w-4" />
          </Button>
          <div className="flex-1">
            <Input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type a message..."
              className="min-h-[36px]"
            />
          </div>
          <Button
            onClick={handleSend}
            disabled={!message.trim() || sendMessageMutation.isPending}
            className="bg-[#FFD100] hover:bg-[#FFD100]/90 text-[#1E3A5F] shrink-0"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Message Options Menu */}
      {selectedMessage && (
        <MessageOptionsMenu
          message={selectedMessage}
          isOwn={selectedMessage.sender_id === userId}
          onReply={() => {
            setReplyTo(selectedMessage)
            setSelectedMessage(null)
          }}
          onCopy={() => {
            navigator.clipboard.writeText(selectedMessage.content)
            setSelectedMessage(null)
          }}
          onDelete={() => {
            deleteMessageMutation.mutate(selectedMessage.message_id)
          }}
          onClose={() => setSelectedMessage(null)}
        />
      )}
    </div>
  )
}

interface MessageBubbleProps {
  message: ChatMessage
  isOwn: boolean
  chat: Chat
  onReply: () => void
  onSelect: () => void
  onDelete: () => void
  canDelete: boolean
}

function MessageBubble({
  message,
  isOwn,
  chat,
  onReply,
  onSelect,
  onDelete,
  canDelete,
}: MessageBubbleProps) {
  const isSystem = message.message_type === 'SYSTEM'

  if (isSystem) {
    return (
      <div className="text-center text-xs text-gray-500 py-2">{message.content}</div>
    )
  }

  return (
    <div
      className={cn('flex gap-2', isOwn ? 'justify-end' : 'justify-start')}
      onContextMenu={(e) => {
        e.preventDefault()
        onSelect()
      }}
    >
      {!isOwn && chat.chat_type !== 'DIRECT' && (
        <Avatar 
          className="h-8 w-8 shrink-0"
          name={message.sender_name}
        />
      )}
      <div className={cn('flex flex-col max-w-[70%]', isOwn ? 'items-end' : 'items-start')}>
        {!isOwn && chat.chat_type !== 'DIRECT' && (
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-medium text-gray-700">{message.sender_name}</span>
            <Badge variant="outline" className="text-xs">
              {message.sender_role}
            </Badge>
          </div>
        )}
        <div
          className={cn(
            'rounded-lg px-4 py-2',
            isOwn
              ? 'bg-[#1E3A5F] text-white'
              : 'bg-white border border-gray-200 text-gray-900'
          )}
        >
          {message.reply_to_message_id && (
            <div
              className={cn(
                'text-xs mb-1 pb-1 border-l-2 pl-2',
                isOwn ? 'border-white/50 text-white/80' : 'border-gray-300 text-gray-600'
              )}
            >
              Replying to a message...
            </div>
          )}
          <div className="text-sm whitespace-pre-wrap break-words">{message.content}</div>
        </div>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-xs text-gray-500">
            {formatTime(message.created_at)}
          </span>
          {isOwn && (
            <span className="text-xs text-gray-500">
              {message.status === 'READ' ? 'Read' : 'Delivered'}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

interface MessageOptionsMenuProps {
  message: ChatMessage
  isOwn: boolean
  onReply: () => void
  onCopy: () => void
  onDelete: () => void
  onClose: () => void
}

function MessageOptionsMenu({
  message,
  isOwn,
  onReply,
  onCopy,
  onDelete,
  onClose,
}: MessageOptionsMenuProps) {
  return (
    <div className="fixed inset-0 z-50" onClick={onClose}>
      <div
        className="absolute bg-white border border-gray-200 rounded-lg shadow-lg py-1 min-w-[150px]"
        style={{
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onReply}
          className="w-full px-4 py-2 text-left text-sm hover:bg-gray-100 flex items-center gap-2"
        >
          <Reply className="h-4 w-4" />
          Reply
        </button>
        <button
          onClick={onCopy}
          className="w-full px-4 py-2 text-left text-sm hover:bg-gray-100 flex items-center gap-2"
        >
          <Copy className="h-4 w-4" />
          Copy
        </button>
        {isOwn && (
          <button
            onClick={onDelete}
            className="w-full px-4 py-2 text-left text-sm hover:bg-gray-100 text-red-600 flex items-center gap-2"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        )}
      </div>
    </div>
  )
}

function groupMessagesByDate(messages: ChatMessage[]): Record<string, ChatMessage[]> {
  const grouped: Record<string, ChatMessage[]> = {}

  messages.forEach((msg) => {
    const label = formatDate(msg.created_at)

    if (!grouped[label]) {
      grouped[label] = []
    }
    grouped[label].push(msg)
  })

  return grouped
}
