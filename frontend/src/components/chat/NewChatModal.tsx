import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/store/authStore'
import { mockApi } from '@/api/mockApi'
import type { User, ChatType } from '@/types'
import { X, Search, Users, MessageSquare, Building2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Avatar } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'
interface NewChatModalProps {
  isOpen: boolean
  onClose: () => void
  onChatCreated?: (chatId: string) => void
  initialTab?: 'direct' | 'group' | 'thread'
  initialAccountId?: string
}

export function NewChatModal({
  isOpen,
  onClose,
  onChatCreated,
  initialTab = 'direct',
  initialAccountId,
}: NewChatModalProps) {
  const [activeTab, setActiveTab] = useState<'direct' | 'group' | 'thread'>(initialTab)
  const [searchQuery, setSearchQuery] = useState('')
  const { currentUser } = useAuthStore()
  const queryClient = useQueryClient()

  const userId = currentUser ? String(currentUser.id) : ''

  // Fetch available contacts
  const { data: availableContacts = [] } = useQuery({
    queryKey: ['availableContacts', userId],
    queryFn: () => mockApi.chats.getAvailableContacts(userId),
    enabled: isOpen && (activeTab === 'direct' || activeTab === 'group'),
  })

  // Fetch user's accounts for account threads
  const { data: accountsResponse } = useQuery({
    queryKey: ['accounts', userId],
    queryFn: () => {
      if (!currentUser) return { items: [], total: 0, page: 1, pageSize: 100, totalPages: 0 }
      return mockApi.accounts.getAll(currentUser, {})
    },
    enabled: isOpen && activeTab === 'thread' && !!currentUser,
  })
  const accounts = accountsResponse?.items || []

  // Create direct chat mutation
  const createDirectChatMutation = useMutation({
    mutationFn: (otherUserId: string) => mockApi.chats.createDirect(userId, otherUserId, userId),
    onSuccess: (chat) => {
      queryClient.invalidateQueries({ queryKey: ['chats', userId] })
      onChatCreated?.(chat.chat_id)
      onClose()
    },
  })

  // Create group chat mutation
  const createGroupChatMutation = useMutation({
    mutationFn: ({ name, participantIds }: { name: string; participantIds: string[] }) =>
      mockApi.chats.createGroup(name, participantIds, userId),
    onSuccess: (chat) => {
      queryClient.invalidateQueries({ queryKey: ['chats', userId] })
      onChatCreated?.(chat.chat_id)
      onClose()
    },
  })

  // Create account thread mutation
  const createAccountThreadMutation = useMutation({
    mutationFn: ({ faid, participantIds }: { faid: string; participantIds: string[] }) =>
      mockApi.chats.createAccountThread(faid, participantIds, userId),
    onSuccess: (chat) => {
      queryClient.invalidateQueries({ queryKey: ['chats', userId] })
      onChatCreated?.(chat.chat_id)
      onClose()
    },
  })

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col z-50">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">New Chat</h2>
          <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200">
          {(['direct', 'group', 'thread'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                'flex-1 px-6 py-3 text-sm font-medium capitalize transition-colors flex items-center justify-center gap-2',
                activeTab === tab
                  ? 'text-[#1E3A5F] border-b-2 border-[#1E3A5F] bg-gray-50'
                  : 'text-gray-600 hover:text-gray-900'
              )}
            >
              {tab === 'direct' && <MessageSquare className="h-4 w-4" />}
              {tab === 'group' && <Users className="h-4 w-4" />}
              {tab === 'thread' && <Building2 className="h-4 w-4" />}
              {tab === 'direct' ? 'Direct Message' : tab === 'group' ? 'Group Chat' : 'Account Thread'}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'direct' && (
            <DirectMessageTab
              contacts={availableContacts}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onSelectContact={(contactId) => createDirectChatMutation.mutate(contactId)}
              isLoading={createDirectChatMutation.isPending}
            />
          )}
          {activeTab === 'group' && (
            <GroupChatTab
              contacts={availableContacts}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onCreateGroup={(name, participantIds) =>
                createGroupChatMutation.mutate({ name, participantIds })
              }
              isLoading={createGroupChatMutation.isPending}
            />
          )}
          {activeTab === 'thread' && (
            <AccountThreadTab
              accounts={accounts}
              contacts={availableContacts}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              initialAccountId={initialAccountId}
              onCreateThread={(faid, participantIds) =>
                createAccountThreadMutation.mutate({ faid, participantIds })
              }
              isLoading={createAccountThreadMutation.isPending}
            />
          )}
        </div>
      </div>
    </div>
  )
}

interface DirectMessageTabProps {
  contacts: User[]
  searchQuery: string
  onSearchChange: (query: string) => void
  onSelectContact: (contactId: string) => void
  isLoading: boolean
}

function DirectMessageTab({
  contacts,
  searchQuery,
  onSearchChange,
  onSelectContact,
  isLoading,
}: DirectMessageTabProps) {
  const filteredContacts = contacts.filter((contact) =>
    contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    contact.email.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div>
      <div className="mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search contacts..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>
      <div className="space-y-2">
        {filteredContacts.length === 0 ? (
          <div className="text-center text-gray-500 py-8">No contacts found</div>
        ) : (
          filteredContacts.map((contact) => (
            <button
              key={contact.id}
              onClick={() => onSelectContact(String(contact.id))}
              disabled={isLoading}
              className="w-full px-4 py-3 flex items-center gap-3 hover:bg-gray-50 rounded-lg transition-colors text-left"
            >
              <Avatar 
                className="h-10 w-10"
                name={contact.name}
              />
              <div className="flex-1 min-w-0">
                <div className="font-medium text-gray-900 truncate">{contact.name}</div>
                <div className="text-sm text-gray-500">{contact.role.replace(/_/g, ' ')}</div>
              </div>
              <Badge variant="outline" className="text-xs">
                {contact.role}
              </Badge>
            </button>
          ))
        )}
      </div>
    </div>
  )
}

interface GroupChatTabProps {
  contacts: User[]
  searchQuery: string
  onSearchChange: (query: string) => void
  onCreateGroup: (name: string, participantIds: string[]) => void
  isLoading: boolean
}

function GroupChatTab({
  contacts,
  searchQuery,
  onSearchChange,
  onCreateGroup,
  isLoading,
}: GroupChatTabProps) {
  const [groupName, setGroupName] = useState('')
  const [selectedParticipants, setSelectedParticipants] = useState<Set<string>>(new Set())

  const filteredContacts = contacts.filter((contact) =>
    contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    contact.email.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const toggleParticipant = (contactId: string) => {
    const newSet = new Set(selectedParticipants)
    if (newSet.has(contactId)) {
      newSet.delete(contactId)
    } else {
      newSet.add(contactId)
    }
    setSelectedParticipants(newSet)
  }

  const handleCreate = () => {
    if (!groupName.trim() || selectedParticipants.size < 2) return
    onCreateGroup(groupName, Array.from(selectedParticipants))
  }

  return (
    <div>
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">Group Name</label>
        <Input
          placeholder="Enter group name..."
          value={groupName}
          onChange={(e) => setGroupName(e.target.value)}
        />
      </div>
      <div className="mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search contacts..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>
      {selectedParticipants.size > 0 && (
        <div className="mb-4">
          <div className="text-sm font-medium text-gray-700 mb-2">
            Selected ({selectedParticipants.size})
          </div>
          <div className="flex flex-wrap gap-2">
            {Array.from(selectedParticipants).map((contactId) => {
              const contact = contacts.find((c) => String(c.id) === contactId)
              if (!contact) return null
              return (
                <Badge
                  key={contactId}
                  variant="secondary"
                  className="flex items-center gap-1 pr-1"
                >
                  {contact.name}
                  <button
                    onClick={() => toggleParticipant(contactId)}
                    className="ml-1 hover:bg-gray-200 rounded-full p-0.5"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              )
            })}
          </div>
        </div>
      )}
      <div className="space-y-2 mb-4 max-h-64 overflow-y-auto">
        {filteredContacts.length === 0 ? (
          <div className="text-center text-gray-500 py-8">No contacts found</div>
        ) : (
          filteredContacts.map((contact) => {
            const isSelected = selectedParticipants.has(String(contact.id))
            return (
              <button
                key={contact.id}
                onClick={() => toggleParticipant(String(contact.id))}
                className={cn(
                  'w-full px-4 py-3 flex items-center gap-3 rounded-lg transition-colors text-left',
                  isSelected ? 'bg-[#1E3A5F]/10 border-2 border-[#1E3A5F]' : 'hover:bg-gray-50'
                )}
              >
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => {}}
                  className="h-4 w-4 text-[#1E3A5F] rounded"
                />
                <Avatar 
                  className="h-10 w-10"
                  name={contact.name}
                />
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-gray-900 truncate">{contact.name}</div>
                  <div className="text-sm text-gray-500">{contact.role.replace(/_/g, ' ')}</div>
                </div>
              </button>
            )
          })
        )}
      </div>
      <Button
        onClick={handleCreate}
        disabled={!groupName.trim() || selectedParticipants.size < 2 || isLoading}
        className="w-full bg-[#FFD100] hover:bg-[#FFD100]/90 text-[#1E3A5F]"
      >
        Create Group
      </Button>
    </div>
  )
}

interface AccountThreadTabProps {
  accounts: any[]
  contacts: User[]
  searchQuery: string
  onSearchChange: (query: string) => void
  initialAccountId?: string
  onCreateThread: (faid: string, participantIds: string[]) => void
  isLoading: boolean
}

function AccountThreadTab({
  accounts,
  contacts,
  searchQuery,
  onSearchChange,
  initialAccountId,
  onCreateThread,
  isLoading,
}: AccountThreadTabProps) {
  const [selectedAccount, setSelectedAccount] = useState<any | null>(
    initialAccountId ? accounts.find((a) => a.faid === initialAccountId) || null : null
  )
  const [selectedParticipants, setSelectedParticipants] = useState<Set<string>>(new Set())

  const filteredAccounts = accounts.filter((account) =>
    account.accountName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    account.faid?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const filteredContacts = contacts.filter((contact) =>
    contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    contact.email.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const toggleParticipant = (contactId: string) => {
    const newSet = new Set(selectedParticipants)
    if (newSet.has(contactId)) {
      newSet.delete(contactId)
    } else {
      newSet.add(contactId)
    }
    setSelectedParticipants(newSet)
  }

  const handleCreate = () => {
    if (!selectedAccount || selectedParticipants.size === 0) return
    onCreateThread(selectedAccount.faid, Array.from(selectedParticipants))
  }

  return (
    <div>
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">Select Account</label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search accounts..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-10"
          />
        </div>
        {selectedAccount && (
          <div className="mt-2 p-3 bg-gray-50 rounded-lg">
            <div className="font-medium text-gray-900">{selectedAccount.accountName}</div>
            <div className="text-sm text-gray-500">FAID: {selectedAccount.faid}</div>
          </div>
        )}
        <div className="mt-2 max-h-48 overflow-y-auto space-y-1">
          {filteredAccounts.map((account) => (
            <button
              key={account.faid}
              onClick={() => setSelectedAccount(account)}
              className={cn(
                'w-full px-3 py-2 text-left hover:bg-gray-50 rounded',
                selectedAccount?.faid === account.faid && 'bg-[#1E3A5F]/10'
              )}
            >
              <div className="font-medium text-sm">{account.accountName}</div>
              <div className="text-xs text-gray-500">{account.faid}</div>
            </button>
          ))}
        </div>
      </div>
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">Select Participants</label>
        {selectedParticipants.size > 0 && (
          <div className="mb-2 flex flex-wrap gap-2">
            {Array.from(selectedParticipants).map((contactId) => {
              const contact = contacts.find((c) => String(c.id) === contactId)
              if (!contact) return null
              return (
                <Badge
                  key={contactId}
                  variant="secondary"
                  className="flex items-center gap-1 pr-1"
                >
                  {contact.name}
                  <button
                    onClick={() => toggleParticipant(contactId)}
                    className="ml-1 hover:bg-gray-200 rounded-full p-0.5"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              )
            })}
          </div>
        )}
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {filteredContacts.map((contact) => {
            const isSelected = selectedParticipants.has(String(contact.id))
            return (
              <button
                key={contact.id}
                onClick={() => toggleParticipant(String(contact.id))}
                className={cn(
                  'w-full px-4 py-2 flex items-center gap-3 rounded-lg transition-colors text-left',
                  isSelected ? 'bg-[#1E3A5F]/10 border-2 border-[#1E3A5F]' : 'hover:bg-gray-50'
                )}
              >
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => {}}
                  className="h-4 w-4 text-[#1E3A5F] rounded"
                />
                <Avatar 
                  className="h-8 w-8"
                  name={contact.name}
                />
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm text-gray-900 truncate">{contact.name}</div>
                  <div className="text-xs text-gray-500">{contact.role.replace(/_/g, ' ')}</div>
                </div>
              </button>
            )
          })}
        </div>
      </div>
      <Button
        onClick={handleCreate}
        disabled={!selectedAccount || selectedParticipants.size === 0 || isLoading}
        className="w-full bg-[#FFD100] hover:bg-[#FFD100]/90 text-[#1E3A5F]"
      >
        Create Thread
      </Button>
    </div>
  )
}
