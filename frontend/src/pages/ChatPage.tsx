import { useState, Suspense } from 'react'
import { useAuthStore } from '@/store/authStore'
import { ChatSidebar } from '@/components/chat/ChatSidebar'
import { ChatPanel } from '@/components/chat/ChatPanel'
import { NewChatModal } from '@/components/chat/NewChatModal'

function ChatContent() {
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null)
  const [isNewChatModalOpen, setIsNewChatModalOpen] = useState(false)
  const { currentUser } = useAuthStore()

  if (!currentUser) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <p className="text-gray-600">Please log in to use the chat system.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Chat List Sidebar */}
      <div className="w-80 border-r border-gray-200 bg-white shrink-0">
        <ChatSidebar
          onChatSelect={setSelectedChatId}
          selectedChatId={selectedChatId || undefined}
        />
      </div>

      {/* Chat Panel */}
      <div className="flex-1 flex flex-col min-w-0">
        {selectedChatId ? (
          <ChatPanel
            chatId={selectedChatId}
            onClose={() => setSelectedChatId(null)}
            onBack={() => setSelectedChatId(null)}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center bg-gray-50">
            <div className="text-center">
              <div className="text-gray-400 mb-2">Select a chat to start messaging</div>
              <button
                onClick={() => setIsNewChatModalOpen(true)}
                className="text-[#1E3A5F] hover:underline"
              >
                Start a new conversation
              </button>
            </div>
          </div>
        )}
      </div>

      {/* New Chat Modal */}
      <NewChatModal
        isOpen={isNewChatModalOpen}
        onClose={() => setIsNewChatModalOpen(false)}
        onChatCreated={(chatId) => {
          setSelectedChatId(chatId)
          setIsNewChatModalOpen(false)
        }}
      />
    </div>
  )
}

export default function ChatPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <p className="text-gray-600">Loading chat...</p>
        </div>
      </div>
    }>
      <ChatContent />
    </Suspense>
  )
}
