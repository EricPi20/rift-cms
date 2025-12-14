import type {
  Account,
  AccountFilters,
  CollectionActivity,
  Corporation,
  ListResponse,
  PaymentArrangement,
  PromiseToPay,
  Request,
  RequestComment,
  RequestStatus,
  Scorecard,
  User,
  UserRole,
  PromiseToPayStatus,
  CollectorTarget,
  TargetFilters,
  TargetStatus,
  TargetAchievement,
  UserManagement,
  UserCreateInput,
  UserUpdateInput,
  TeamManagement,
  TeamCreateInput,
  TeamUpdateInput,
  ClusterManagement,
  ClusterMember,
  ClusterCreateInput,
  ClusterUpdateInput,
  ClusterType,
  Segment,
  PaginationParams,
  SortParams,
  PTP,
  PTPStatus,
  ArrangementType,
  ArrangementStatus,
  Installment,
  InstallmentStatus,
  AccountStatistics,
  MonthlyData,
  AccountAging,
  CollectionAssistantAssignment,
  AccountAssignment,
  AccountAssignmentUpload,
  TimeLogEntry,
  TimeLogActivity,
  DailyTimeSummary,
  WeeklyTimeSummary,
  MonthlyTimeSummary,
  AnalystAccountManagerAssignment,
  Chat,
  ChatParticipant,
  ChatMessage,
  ChatNotification,
  ChatType,
  ChatStatus,
  MessageType,
  MessageStatus,
  BillingRequest,
  BillingRequestType,
  BillingRequestStatus,
  BillingRequestPriority,
  BillingRequestFilters,
  BillingRequestStats,
  RequestAttachment,
  BillingRequestNotification,
} from '@/types'

// Import mock data
import { accounts } from './mock/accounts'
import { activities } from './mock/activities'
import { arrangements, arrangementInstallments } from './mock/arrangements'
import { corporations } from './mock/corporations'
import { ptps } from './mock/ptps'
import { requests, requestComments } from './mock/requests'
import { scorecards } from './mock/scorecards'
import { users } from './mock/users'
import { targets } from './mock/targets'
import { auditLogs, type AuditLog, type AuditActionType, type EntityType } from './mock/auditLogs'
import { timeLogEntries } from './mock/timeLogs'

// ============================================================================
// MOCK DATA STORAGE (New Arrangement Structure)
// ============================================================================

// Mock data storage for arrangements (new structure)
let mockArrangementsData: PaymentArrangement[] = [
  {
    arrangement_id: 'ARR-001',
    faid: 'FAID-001',
    arrangement_type: 'INSTALLMENT',
    total_amount: 450000,
    down_payment: 50000,
    monthly_amount: 133333.33,
    num_installments: 3,
    start_date: '2024-01-15',
    end_date: '2024-04-15',
    status: 'ACTIVE',
    approved_by: 'user-7',
    approved_at: '2024-01-12T14:00:00Z',
    approval_notes: 'Payment arrangement approved for 3 monthly installments.',
    created_by: 'user-13',
    created_at: '2024-01-10T10:00:00Z',
  },
  {
    arrangement_id: 'ARR-002',
    faid: 'FAID-002',
    arrangement_type: 'RESTRUCTURE',
    total_amount: 1200000,
    down_payment: 100000,
    monthly_amount: 183333.33,
    num_installments: 6,
    start_date: '2024-02-01',
    end_date: '2024-08-01',
    status: 'ACTIVE',
    approved_by: 'user-8',
    approved_at: '2024-01-10T15:00:00Z',
    approval_notes: '6-month payment plan approved.',
    created_by: 'user-14',
    created_at: '2024-01-08T11:00:00Z',
  },
  {
    arrangement_id: 'ARR-003',
    faid: 'FAID-003',
    arrangement_type: 'SETTLEMENT',
    total_amount: 1800000,
    discount_amount: 200000, // 10% discount applied
    down_payment: 200000,
    monthly_amount: 400000,
    num_installments: 4,
    start_date: '2024-02-15',
    end_date: '2024-06-15',
    status: 'PENDING_APPROVAL',
    created_by: 'user-12',
    created_at: '2024-01-14T09:00:00Z',
  },
  {
    arrangement_id: 'ARR-004',
    faid: 'FAID-004',
    arrangement_type: 'INSTALLMENT',
    total_amount: 600000,
    down_payment: 60000,
    monthly_amount: 180000,
    num_installments: 3,
    start_date: '2024-03-01',
    end_date: '2024-06-01',
    status: 'PENDING_APPROVAL',
    created_by: 'user-13',
    created_at: '2024-01-12T10:00:00Z',
  },
  {
    arrangement_id: 'ARR-005',
    faid: 'FAID-005',
    arrangement_type: 'DISCOUNT',
    total_amount: 450000,
    original_amount: 500000,
    discount_percentage: 10,
    discount_amount: 50000,
    discount_tier: '10%',
    down_payment: 0,
    monthly_amount: 450000,
    num_installments: 1,
    start_date: '2024-01-20',
    end_date: '2024-02-20',
    payment_due_date: '2024-02-20',
    status: 'PENDING_ENDORSEMENT',
    created_by: 'user-12', // Analyst (Ramon Villanueva) in team 1
    created_at: '2024-01-18T10:00:00Z',
  },
  {
    arrangement_id: 'ARR-006',
    faid: 'FAID-006',
    arrangement_type: 'DISCOUNT',
    total_amount: 720000,
    original_amount: 800000,
    discount_percentage: 10,
    discount_amount: 80000,
    discount_tier: '10%',
    down_payment: 0,
    monthly_amount: 720000,
    num_installments: 1,
    start_date: '2024-01-21',
    end_date: '2024-02-21',
    payment_due_date: '2024-02-21',
    status: 'PENDING_ENDORSEMENT',
    created_by: 'user-13', // Analyst (Liza Fernandez) in team 1
    created_at: '2024-01-19T11:00:00Z',
  },
  {
    arrangement_id: 'ARR-007',
    faid: 'FAID-007',
    arrangement_type: 'DISCOUNT',
    total_amount: 1350000,
    original_amount: 1500000,
    discount_percentage: 10,
    discount_amount: 150000,
    discount_tier: '10%',
    down_payment: 0,
    monthly_amount: 1350000,
    num_installments: 1,
    start_date: '2024-01-22',
    end_date: '2024-02-22',
    payment_due_date: '2024-02-22',
    status: 'PENDING_ENDORSEMENT',
    created_by: 'user-14', // Analyst (Jose Torres) in team 2
    created_at: '2024-01-20T09:00:00Z',
  },
]

// Mock data storage for installments
let mockInstallmentsData: Installment[] = [
  {
    installment_id: 'INST-001',
    arrangement_id: 'ARR-001',
    installment_number: 1,
    due_date: '2024-01-15',
    amount_due: 133333.33,
    amount_paid: 133333.33,
    paid_date: '2024-01-15',
    status: 'PAID',
  },
  {
    installment_id: 'INST-002',
    arrangement_id: 'ARR-001',
    installment_number: 2,
    due_date: '2024-02-15',
    amount_due: 133333.33,
    amount_paid: 0,
    status: 'PENDING',
  },
  {
    installment_id: 'INST-003',
    arrangement_id: 'ARR-001',
    installment_number: 3,
    due_date: '2024-03-15',
    amount_due: 133333.34,
    amount_paid: 0,
    status: 'PENDING',
  },
  {
    installment_id: 'INST-004',
    arrangement_id: 'ARR-002',
    installment_number: 1,
    due_date: '2024-02-01',
    amount_due: 183333.33,
    amount_paid: 0,
    status: 'PENDING',
  },
  {
    installment_id: 'INST-005',
    arrangement_id: 'ARR-002',
    installment_number: 2,
    due_date: '2024-03-01',
    amount_due: 183333.33,
    amount_paid: 0,
    status: 'PENDING',
  },
]

// ============================================================================
// MOCK DATA STORAGE FOR CHAT SYSTEM
// ============================================================================

// Mock Analyst-Account Manager Assignments
// Ramon Villanueva (Analyst, id: 12) is assigned to support 5 Account Managers
let mockAnalystAssignments: AnalystAccountManagerAssignment[] = [
  {
    assignment_id: 'ASSIGN-001',
    analyst_id: '12', // Ramon Villanueva
    analyst_name: 'Ramon Villanueva',
    account_manager_id: '9', // Patricia Tan
    account_manager_name: 'Patricia Tan',
    assignment_month: '2025-12',
    status: 'ACTIVE',
    created_by: '7', // Ana Martinez (Lead)
    created_at: '2025-11-15T10:00:00Z',
  },
  {
    assignment_id: 'ASSIGN-002',
    analyst_id: '12', // Ramon Villanueva
    analyst_name: 'Ramon Villanueva',
    account_manager_id: '10', // Michael Ong
    account_manager_name: 'Michael Ong',
    assignment_month: '2025-12',
    status: 'ACTIVE',
    created_by: '7',
    created_at: '2025-11-15T10:05:00Z',
  },
  {
    assignment_id: 'ASSIGN-003',
    analyst_id: '12', // Ramon Villanueva
    analyst_name: 'Ramon Villanueva',
    account_manager_id: '11', // Jennifer Lim
    account_manager_name: 'Jennifer Lim',
    assignment_month: '2025-12',
    status: 'ACTIVE',
    created_by: '7',
    created_at: '2025-11-15T10:10:00Z',
  },
  {
    assignment_id: 'ASSIGN-004',
    analyst_id: '12', // Ramon Villanueva
    analyst_name: 'Ramon Villanueva',
    account_manager_id: '5', // Roberto Garcia (Industry Head, but can be AM too for demo)
    account_manager_name: 'Roberto Garcia',
    assignment_month: '2025-12',
    status: 'ACTIVE',
    created_by: '7',
    created_at: '2025-11-15T10:15:00Z',
  },
  {
    assignment_id: 'ASSIGN-005',
    analyst_id: '12', // Ramon Villanueva
    analyst_name: 'Ramon Villanueva',
    account_manager_id: '6', // Carmen Reyes (Industry Head, but can be AM too for demo)
    account_manager_name: 'Carmen Reyes',
    assignment_month: '2025-12',
    status: 'ACTIVE',
    created_by: '7',
    created_at: '2025-11-15T10:20:00Z',
  },
]

// Mock Chats - Initialize with sample data
let mockChats: Chat[] = (() => {
  const now = new Date().toISOString()
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()

  // Direct Chat 1: Ramon Villanueva (Analyst) and Patricia Tan (Account Manager)
  const directChat1: Chat = {
    chat_id: 'CHAT-001',
    chat_type: 'DIRECT',
    chat_name: 'Ramon Villanueva & Patricia Tan',
    participants: [
      {
        user_id: '12',
        user_name: 'Ramon Villanueva',
        role: 'ANALYST',
        joined_at: twoDaysAgo,
        last_read_at: now,
        is_admin: false,
      },
      {
        user_id: '9',
        user_name: 'Patricia Tan',
        role: 'ACCOUNT_MANAGER',
        joined_at: twoDaysAgo,
        last_read_at: yesterday,
        is_admin: false,
      },
    ],
    created_by: '12',
    created_at: twoDaysAgo,
    updated_at: now,
    last_message_at: now,
    status: 'ACTIVE',
  }

  // Direct Chat 2: Ramon Villanueva and Michael Ong
  const directChat2: Chat = {
    chat_id: 'CHAT-002',
    chat_type: 'DIRECT',
    chat_name: 'Ramon Villanueva & Michael Ong',
    participants: [
      {
        user_id: '12',
        user_name: 'Ramon Villanueva',
        role: 'ANALYST',
        joined_at: yesterday,
        last_read_at: now,
        is_admin: false,
      },
      {
        user_id: '10',
        user_name: 'Michael Ong',
        role: 'ACCOUNT_MANAGER',
        joined_at: yesterday,
        last_read_at: now,
        is_admin: false,
      },
    ],
    created_by: '12',
    created_at: yesterday,
    updated_at: now,
    last_message_at: now,
    status: 'ACTIVE',
  }

  // Group Chat: Collection-Sales Sync
  const groupChat1: Chat = {
    chat_id: 'CHAT-003',
    chat_type: 'GROUP',
    chat_name: 'Collection-Sales Sync: Key Accounts',
    participants: [
      {
        user_id: '12',
        user_name: 'Ramon Villanueva',
        role: 'ANALYST',
        joined_at: twoDaysAgo,
        last_read_at: now,
        is_admin: true,
      },
      {
        user_id: '9',
        user_name: 'Patricia Tan',
        role: 'ACCOUNT_MANAGER',
        joined_at: twoDaysAgo,
        last_read_at: yesterday,
        is_admin: false,
      },
      {
        user_id: '10',
        user_name: 'Michael Ong',
        role: 'ACCOUNT_MANAGER',
        joined_at: twoDaysAgo,
        last_read_at: now,
        is_admin: false,
      },
      {
        user_id: '11',
        user_name: 'Jennifer Lim',
        role: 'ACCOUNT_MANAGER',
        joined_at: twoDaysAgo,
        last_read_at: yesterday,
        is_admin: false,
      },
      {
        user_id: '5',
        user_name: 'Roberto Garcia',
        role: 'INDUSTRY_HEAD',
        joined_at: twoDaysAgo,
        last_read_at: now,
        is_admin: false,
      },
    ],
    created_by: '12',
    created_at: twoDaysAgo,
    updated_at: now,
    last_message_at: now,
    status: 'ACTIVE',
  }

  // Account Thread: Ayala Land Inc
  const accountThread1: Chat = {
    chat_id: 'CHAT-004',
    chat_type: 'ACCOUNT_THREAD',
    chat_name: 'Thread: Ayala Land Inc',
    participants: [
      {
        user_id: '12',
        user_name: 'Ramon Villanueva',
        role: 'ANALYST',
        joined_at: yesterday,
        last_read_at: now,
        is_admin: true,
      },
      {
        user_id: '9',
        user_name: 'Patricia Tan',
        role: 'ACCOUNT_MANAGER',
        joined_at: yesterday,
        last_read_at: yesterday,
        is_admin: false,
      },
      {
        user_id: '5',
        user_name: 'Roberto Garcia',
        role: 'INDUSTRY_HEAD',
        joined_at: yesterday,
        last_read_at: now,
        is_admin: false,
      },
    ],
    faid: 'FAID-001',
    account_name: 'Ayala Land Inc',
    created_by: '12',
    created_at: yesterday,
    updated_at: now,
    last_message_at: now,
    status: 'ACTIVE',
  }

  return [directChat1, directChat2, groupChat1, accountThread1]
})()

// Mock Messages - Initialize with sample conversations
let mockMessages: ChatMessage[] = (() => {
  const now = new Date().toISOString()
  const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000).toISOString()
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()

  const messages: ChatMessage[] = []

  // Direct Chat 1 messages (Ramon & Patricia)
  messages.push(
    {
      message_id: 'MSG-001',
      chat_id: 'CHAT-001',
      sender_id: '12',
      sender_name: 'Ramon Villanueva',
      sender_role: 'ANALYST',
      content: "Hi Patricia, do you have updates on SM Prime's payment dispute?",
      message_type: 'TEXT',
      status: 'READ',
      read_by: ['12', '9'],
      created_at: twoDaysAgo,
    },
    {
      message_id: 'MSG-002',
      chat_id: 'CHAT-001',
      sender_id: '9',
      sender_name: 'Patricia Tan',
      sender_role: 'ACCOUNT_MANAGER',
      content: "Yes, I spoke with their CFO yesterday. They're waiting for credit note approval.",
      message_type: 'TEXT',
      status: 'READ',
      read_by: ['12', '9'],
      created_at: new Date(new Date(twoDaysAgo).getTime() + 5 * 60 * 1000).toISOString(),
    },
    {
      message_id: 'MSG-003',
      chat_id: 'CHAT-001',
      sender_id: '12',
      sender_name: 'Ramon Villanueva',
      sender_role: 'ANALYST',
      content: 'Got it. Can you CC me on the email thread? I need to update my records.',
      message_type: 'TEXT',
      status: 'READ',
      read_by: ['12', '9'],
      created_at: new Date(new Date(twoDaysAgo).getTime() + 10 * 60 * 1000).toISOString(),
    },
    {
      message_id: 'MSG-004',
      chat_id: 'CHAT-001',
      sender_id: '9',
      sender_name: 'Patricia Tan',
      sender_role: 'ACCOUNT_MANAGER',
      content: 'Sure, sending now. Also, there are 3 other accounts I need to discuss with you.',
      message_type: 'TEXT',
      status: 'READ',
      read_by: ['12', '9'],
      created_at: new Date(new Date(twoDaysAgo).getTime() + 15 * 60 * 1000).toISOString(),
    },
    {
      message_id: 'MSG-005',
      chat_id: 'CHAT-001',
      sender_id: '12',
      sender_name: 'Ramon Villanueva',
      sender_role: 'ANALYST',
      content: "Let's schedule a call? I handle 5 of your accounts.",
      message_type: 'TEXT',
      status: 'READ',
      read_by: ['12', '9'],
      created_at: yesterday,
    },
    {
      message_id: 'MSG-006',
      chat_id: 'CHAT-001',
      sender_id: '9',
      sender_name: 'Patricia Tan',
      sender_role: 'ACCOUNT_MANAGER',
      content: 'Perfect. How about 2pm today?',
      message_type: 'TEXT',
      status: 'READ',
      read_by: ['12'],
      created_at: oneHourAgo,
    }
  )

  // Direct Chat 2 messages (Ramon & Michael)
  messages.push(
    {
      message_id: 'MSG-007',
      chat_id: 'CHAT-002',
      sender_id: '12',
      sender_name: 'Ramon Villanueva',
      sender_role: 'ANALYST',
      content: 'Michael, I received payment from Ayala Corp. Can you confirm the invoice numbers?',
      message_type: 'TEXT',
      status: 'READ',
      read_by: ['12', '10'],
      created_at: yesterday,
    },
    {
      message_id: 'MSG-008',
      chat_id: 'CHAT-002',
      sender_id: '10',
      sender_name: 'Michael Ong',
      sender_role: 'ACCOUNT_MANAGER',
      content: 'Checking now... Yes, it\'s for INV-2025-1234 and INV-2025-1235.',
      message_type: 'TEXT',
      status: 'READ',
      read_by: ['12', '10'],
      created_at: new Date(new Date(yesterday).getTime() + 3 * 60 * 1000).toISOString(),
    },
    {
      message_id: 'MSG-009',
      chat_id: 'CHAT-002',
      sender_id: '12',
      sender_name: 'Ramon Villanueva',
      sender_role: 'ANALYST',
      content: 'Great, I\'ll post it today. Any other payments expected this week?',
      message_type: 'TEXT',
      status: 'READ',
      read_by: ['12', '10'],
      created_at: new Date(new Date(yesterday).getTime() + 5 * 60 * 1000).toISOString(),
    },
    {
      message_id: 'MSG-010',
      chat_id: 'CHAT-002',
      sender_id: '10',
      sender_name: 'Michael Ong',
      sender_role: 'ACCOUNT_MANAGER',
      content: 'Jollibee should be releasing payment by Friday.',
      message_type: 'TEXT',
      status: 'READ',
      read_by: ['12', '10'],
      created_at: twoMinutesAgo,
    }
  )

  // Group Chat messages
  messages.push(
    {
      message_id: 'MSG-011',
      chat_id: 'CHAT-003',
      sender_id: '12',
      sender_name: 'Ramon Villanueva',
      sender_role: 'ANALYST',
      content: "Good morning team! Here's this week's collection update for our shared accounts...",
      message_type: 'TEXT',
      status: 'READ',
      read_by: ['12', '5', '10'],
      created_at: twoDaysAgo,
    },
    {
      message_id: 'MSG-012',
      chat_id: 'CHAT-003',
      sender_id: '5',
      sender_name: 'Roberto Garcia',
      sender_role: 'INDUSTRY_HEAD',
      content: 'Thanks Ramon. Patricia, any update on the SM escalation?',
      message_type: 'TEXT',
      reply_to_message_id: 'MSG-011',
      status: 'READ',
      read_by: ['12', '5', '10'],
      created_at: new Date(new Date(twoDaysAgo).getTime() + 10 * 60 * 1000).toISOString(),
    },
    {
      message_id: 'MSG-013',
      chat_id: 'CHAT-003',
      sender_id: '9',
      sender_name: 'Patricia Tan',
      sender_role: 'ACCOUNT_MANAGER',
      content: 'Meeting scheduled for tomorrow with their Treasury team.',
      message_type: 'TEXT',
      reply_to_message_id: 'MSG-012',
      status: 'READ',
      read_by: ['12', '5', '9'],
      created_at: new Date(new Date(twoDaysAgo).getTime() + 15 * 60 * 1000).toISOString(),
    },
    {
      message_id: 'MSG-014',
      chat_id: 'CHAT-003',
      sender_id: '5',
      sender_name: 'Roberto Garcia',
      sender_role: 'INDUSTRY_HEAD',
      content: "I'll join that call. Lisa, how about Ayala?",
      message_type: 'TEXT',
      status: 'READ',
      read_by: ['12', '5'],
      created_at: oneHourAgo,
    },
    {
      message_id: 'MSG-015',
      chat_id: 'CHAT-003',
      sender_id: '10',
      sender_name: 'Michael Ong',
      sender_role: 'ACCOUNT_MANAGER',
      content: 'Payment confirmed for Wednesday.',
      message_type: 'TEXT',
      reply_to_message_id: 'MSG-014',
      status: 'READ',
      read_by: ['12', '5', '10'],
      created_at: twoMinutesAgo,
    }
  )

  // Account Thread messages
  messages.push(
    {
      message_id: 'MSG-016',
      chat_id: 'CHAT-004',
      sender_id: '9',
      sender_name: 'Patricia Tan',
      sender_role: 'ACCOUNT_MANAGER',
      content: 'The client is requesting a discount arrangement for the Q3 balance.',
      message_type: 'TEXT',
      status: 'READ',
      read_by: ['12', '9', '5'],
      created_at: yesterday,
    },
    {
      message_id: 'MSG-017',
      chat_id: 'CHAT-004',
      sender_id: '5',
      sender_name: 'Roberto Garcia',
      sender_role: 'INDUSTRY_HEAD',
      content: 'What percentage are they asking for?',
      message_type: 'TEXT',
      reply_to_message_id: 'MSG-016',
      status: 'READ',
      read_by: ['12', '9', '5'],
      created_at: new Date(new Date(yesterday).getTime() + 5 * 60 * 1000).toISOString(),
    },
    {
      message_id: 'MSG-018',
      chat_id: 'CHAT-004',
      sender_id: '9',
      sender_name: 'Patricia Tan',
      sender_role: 'ACCOUNT_MANAGER',
      content: '20% discount if they pay within 15 days.',
      message_type: 'TEXT',
      reply_to_message_id: 'MSG-017',
      status: 'READ',
      read_by: ['12', '9', '5'],
      created_at: new Date(new Date(yesterday).getTime() + 8 * 60 * 1000).toISOString(),
    },
    {
      message_id: 'MSG-019',
      chat_id: 'CHAT-004',
      sender_id: '5',
      sender_name: 'Roberto Garcia',
      sender_role: 'INDUSTRY_HEAD',
      content: "That's within our threshold. Ramon, can you prepare the documentation?",
      message_type: 'TEXT',
      reply_to_message_id: 'MSG-018',
      status: 'READ',
      read_by: ['12', '5'],
      created_at: new Date(new Date(yesterday).getTime() + 10 * 60 * 1000).toISOString(),
    },
    {
      message_id: 'MSG-020',
      chat_id: 'CHAT-004',
      sender_id: '12',
      sender_name: 'Ramon Villanueva',
      sender_role: 'ANALYST',
      content: "On it. I'll submit for approval today.",
      message_type: 'TEXT',
      reply_to_message_id: 'MSG-019',
      status: 'READ',
      read_by: ['12'],
      created_at: oneHourAgo,
    }
  )

  return messages
})()

// Mock Notifications
let mockNotifications: ChatNotification[] = []

// ============================================================================
// MOCK DATA STORAGE FOR BILLING REQUESTS
// ============================================================================

/**
 * Safely create a date by subtracting days from today
 * If the resulting date is invalid, returns current date's ISO string
 * @param daysAgo - Number of days to subtract (default: 0)
 * @returns ISO string of the date
 */
function createSafeDate(daysAgo: number = 0): string {
  const now = new Date()
  const date = new Date(now)
  date.setDate(date.getDate() - (daysAgo || 0))
  
  // Check if date is valid
  if (isNaN(date.getTime())) {
    return now.toISOString()
  }
  
  return date.toISOString()
}

/**
 * Safely create a date from a year-month string and day
 * If the resulting date is invalid, returns current date's ISO string
 * @param yearMonth - Year and month in format 'YYYY-MM'
 * @param day - Day of month (1-31)
 * @param hour - Hour of day (0-23)
 * @returns ISO string of the date
 */
function createSafeDateFromParts(yearMonth: string, day: number, hour: number = 9): string {
  // Ensure day and hour are valid numbers
  const safeDay = Math.max(1, Math.min(31, Math.floor(day || 1)))
  const safeHour = Math.max(0, Math.min(23, Math.floor(hour || 9)))
  
  try {
    const dateStr = `${yearMonth}-${String(safeDay).padStart(2, '0')}T${String(safeHour).padStart(2, '0')}:00:00Z`
    const date = new Date(dateStr)
    
    // Check if date is valid and matches the intended month
    if (isNaN(date.getTime())) {
      return new Date().toISOString()
    }
    
    // Verify the date is in the correct month (handles day overflow)
    const dateMonth = date.toISOString().substring(0, 7) // 'YYYY-MM'
    if (dateMonth !== yearMonth) {
      // Day overflow occurred, use last day of month
      const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
      const correctedDay = Math.min(safeDay, lastDay)
      const correctedDateStr = `${yearMonth}-${String(correctedDay).padStart(2, '0')}T${String(safeHour).padStart(2, '0')}:00:00Z`
      const correctedDate = new Date(correctedDateStr)
      if (isNaN(correctedDate.getTime())) {
        return new Date().toISOString()
      }
      return correctedDate.toISOString()
    }
    
    return date.toISOString()
  } catch (error) {
    return new Date().toISOString()
  }
}

/**
 * Safely add days to a date
 * @param date - Base date
 * @param daysToAdd - Number of days to add (default: 0)
 * @returns ISO string of the new date, or current date if invalid
 */
function addDaysSafely(date: Date, daysToAdd: number = 0): string {
  if (isNaN(date.getTime())) {
    return new Date().toISOString()
  }
  
  const newDate = new Date(date)
  newDate.setDate(newDate.getDate() + Math.floor(daysToAdd || 0))
  
  if (isNaN(newDate.getTime())) {
    return date.toISOString() // Return original if addition fails
  }
  
  return newDate.toISOString()
}

/**
 * Safely add hours to a date
 * @param date - Base date
 * @param hoursToAdd - Number of hours to add (default: 0)
 * @returns ISO string of the new date, or current date if invalid
 */
function addHoursSafely(date: Date, hoursToAdd: number = 0): string {
  if (isNaN(date.getTime())) {
    return new Date().toISOString()
  }
  
  const newDate = new Date(date)
  newDate.setHours(newDate.getHours() + (hoursToAdd || 0))
  
  if (isNaN(newDate.getTime())) {
    return date.toISOString() // Return original if addition fails
  }
  
  return newDate.toISOString()
}

// Helper function to generate billing requests
function generateBillingRequests(): BillingRequest[] {
  const requests: BillingRequest[] = []
  
  // December 2025 - Resend Invoice (28 requests)
  for (let i = 0; i < 28; i++) {
    const requestNum = 200 + i
    const day = Math.floor(i / 4) + 1
    const hour = 9 + (i % 4)
    const createdDateStr = createSafeDateFromParts('2025-12', day, hour)
    const createdDate = new Date(createdDateStr)
    
    // Skip if date is invalid
    if (isNaN(createdDate.getTime())) {
      continue
    }
    
    const resolvedDateStr = addHoursSafely(createdDate, 3.5) // 3.5 hours average
    
    requests.push({
      request_id: `REQ-${requestNum}`,
      request_type: 'RESEND_INVOICE',
      faid: `FAID-${String((i % 10) + 1).padStart(3, '0')}`,
      account_name: `Account ${i + 1}`,
      corp_id: 'CORP-001',
      corp_name: 'Test Corporation',
      requested_by: '12',
      requested_by_name: 'Ramon Villanueva',
      requested_by_role: 'ANALYST',
      assigned_to: '16',
      assigned_to_name: 'Susan Lee',
      priority: i % 4 === 0 ? 'URGENT' : i % 4 === 1 ? 'HIGH' : 'MEDIUM',
      status: 'COMPLETED',
      request_data: {
        billing_period: '2025-12',
        delivery_method: 'EMAIL',
        recipient_email: `account${i}@test.com`,
        reason: `Resend invoice request ${i + 1}`,
      },
      attachments: [],
      resolution_notes: 'Invoice resent successfully',
      resolved_by: '16',
      resolved_at: resolvedDateStr,
      created_at: createdDateStr,
      updated_at: resolvedDateStr,
    })
  }
  
  // December 2025 - Post Payment (20 requests)
  for (let i = 0; i < 20; i++) {
    const requestNum = 228 + i
    const day = Math.floor(i / 3) + 1
    const hour = 10 + (i % 3)
    const createdDateStr = createSafeDateFromParts('2025-12', day, hour)
    const createdDate = new Date(createdDateStr)
    
    // Skip if date is invalid
    if (isNaN(createdDate.getTime())) {
      continue
    }
    
    const resolvedDateStr = addHoursSafely(createdDate, 6.2) // 6.2 hours average
    
    requests.push({
      request_id: `REQ-${requestNum}`,
      request_type: 'POST_PAYMENT',
      faid: `FAID-${String((i % 10) + 1).padStart(3, '0')}`,
      account_name: `Account ${i + 1}`,
      corp_id: 'CORP-001',
      corp_name: 'Test Corporation',
      requested_by: i < 8 ? '12' : i < 14 ? '9' : '13',
      requested_by_name: i < 8 ? 'Ramon Villanueva' : i < 14 ? 'Patricia Tan' : 'Liza Fernandez',
      requested_by_role: (i < 8 ? 'ANALYST' : i < 14 ? 'ACCOUNT_MANAGER' : 'ANALYST') as any,
      assigned_to: '16',
      assigned_to_name: 'Susan Lee',
      priority: i % 3 === 0 ? 'HIGH' : 'MEDIUM',
      status: 'COMPLETED',
      request_data: {
        payment_amount: 100000 + (i * 50000),
        payment_date: createdDateStr.split('T')[0],
        payment_reference: `POST-202512${String(i + 1).padStart(2, '0')}-001`,
        payment_method: 'BANK_TRANSFER',
        bank_name: 'BDO',
        invoice_numbers: [`INV-2025-${String(i + 1).padStart(4, '0')}`],
        reason: `Post payment request ${i + 1}`,
      },
      attachments: [],
      resolution_notes: 'Payment posted successfully',
      resolved_by: '16',
      resolved_at: resolvedDateStr,
      created_at: createdDateStr,
      updated_at: resolvedDateStr,
    })
  }
  
  // December 2025 - Update Billing Email (12 requests)
  for (let i = 0; i < 12; i++) {
    const requestNum = 248 + i
    const day = Math.floor(i / 2) + 1
    const hour = 11 + (i % 2)
    const createdDateStr = createSafeDateFromParts('2025-12', day, hour)
    const createdDate = new Date(createdDateStr)
    
    // Skip if date is invalid
    if (isNaN(createdDate.getTime())) {
      continue
    }
    
    const resolvedDateStr = addHoursSafely(createdDate, 1.8) // 1.8 hours average
    
    requests.push({
      request_id: `REQ-${requestNum}`,
      request_type: 'UPDATE_BILLING_EMAIL',
      faid: `FAID-${String((i % 10) + 1).padStart(3, '0')}`,
      account_name: `Account ${i + 1}`,
      corp_id: 'CORP-001',
      corp_name: 'Test Corporation',
      requested_by: i < 6 ? '9' : '5',
      requested_by_name: i < 6 ? 'Patricia Tan' : 'Roberto Garcia',
      requested_by_role: (i < 6 ? 'ACCOUNT_MANAGER' : 'INDUSTRY_HEAD') as any,
      assigned_to: '16',
      assigned_to_name: 'Susan Lee',
      priority: 'MEDIUM',
      status: 'COMPLETED',
      request_data: {
        current_email: `old${i}@test.com`,
        new_email: `new${i}@test.com`,
        reason: `Update billing email request ${i + 1}`,
      },
      attachments: [],
      resolution_notes: 'Billing email updated successfully',
      resolved_by: '16',
      resolved_at: resolvedDateStr,
      created_at: createdDateStr,
      updated_at: resolvedDateStr,
    })
  }
  
  // December 2025 - Adjust Payment (10 requests)
  for (let i = 0; i < 10; i++) {
    const requestNum = 260 + i
    const day = Math.floor(i / 2) + 5
    const hour = 9 + (i % 2)
    const createdDateStr = createSafeDateFromParts('2025-12', day, hour)
    const createdDate = new Date(createdDateStr)
    
    // Skip if date is invalid
    if (isNaN(createdDate.getTime())) {
      continue
    }
    
    const resolvedDateStr = addHoursSafely(createdDate, 20) // 20 hours average
    
    requests.push({
      request_id: `REQ-${requestNum}`,
      request_type: 'ADJUST_PAYMENT',
      faid: `FAID-${String((i % 10) + 1).padStart(3, '0')}`,
      account_name: `Account ${i + 1}`,
      corp_id: 'CORP-001',
      corp_name: 'Test Corporation',
      requested_by: i < 5 ? '12' : '7',
      requested_by_name: i < 5 ? 'Ramon Villanueva' : 'Ana Martinez',
      requested_by_role: (i < 5 ? 'ANALYST' : 'LEAD') as any,
      assigned_to: '16',
      assigned_to_name: 'Susan Lee',
      priority: i % 2 === 0 ? 'MEDIUM' : 'HIGH',
      status: 'COMPLETED',
      request_data: {
        original_payment_reference: `PAY-202512${String(i + 1).padStart(2, '0')}-001`,
        original_amount: 500000,
        adjusted_amount: 450000,
        adjustment_type: 'DECREASE',
        affected_invoices: [`INV-2025-${String(i + 1).padStart(4, '0')}`],
        reason: `Adjust payment request ${i + 1}`,
      },
      attachments: [],
      resolution_notes: 'Payment adjusted successfully',
      resolved_by: '16',
      resolved_at: resolvedDateStr,
      created_at: createdDateStr,
      updated_at: resolvedDateStr,
    })
  }
  
  // December 2025 - Update Billing SPOC (6 requests)
  for (let i = 0; i < 6; i++) {
    const requestNum = 270 + i
    const day = i + 10
    const hour = 10 + (i % 2)
    const createdDateStr = createSafeDateFromParts('2025-12', day, hour)
    const createdDate = new Date(createdDateStr)
    
    // Skip if date is invalid
    if (isNaN(createdDate.getTime())) {
      continue
    }
    
    const resolvedDateStr = addHoursSafely(createdDate, 3.8) // 3.8 hours average (near SLA)
    
    requests.push({
      request_id: `REQ-${requestNum}`,
      request_type: 'UPDATE_BILLING_SPOC',
      faid: `FAID-${String((i % 10) + 1).padStart(3, '0')}`,
      account_name: `Account ${i + 1}`,
      corp_id: 'CORP-001',
      corp_name: 'Test Corporation',
      requested_by: i < 3 ? '9' : '5',
      requested_by_name: i < 3 ? 'Patricia Tan' : 'Roberto Garcia',
      requested_by_role: (i < 3 ? 'ACCOUNT_MANAGER' : 'INDUSTRY_HEAD') as any,
      assigned_to: '16',
      assigned_to_name: 'Susan Lee',
      priority: 'MEDIUM',
      status: 'COMPLETED',
      request_data: {
        current_spoc_name: `Old Contact ${i}`,
        current_spoc_email: `oldcontact${i}@test.com`,
        current_spoc_phone: `+63${9000000000 + i}`,
        new_spoc_name: `New Contact ${i}`,
        new_spoc_email: `contact${i}@test.com`,
        new_spoc_phone: `+63${9000000001 + i}`,
        reason: `Update billing SPOC request ${i + 1}`,
      },
      attachments: [],
      resolution_notes: 'Billing SPOC updated successfully',
      resolved_by: '16',
      resolved_at: resolvedDateStr,
      created_at: createdDateStr,
      updated_at: resolvedDateStr,
    })
  }
  
  // December 2025 - Include FAID to Billing (4 requests)
  for (let i = 0; i < 4; i++) {
    const requestNum = 276 + i
    const day = i + 12
    const hour = 9 + i
    const createdDateStr = createSafeDateFromParts('2025-12', day, hour)
    const createdDate = new Date(createdDateStr)
    
    // Skip if date is invalid
    if (isNaN(createdDate.getTime())) {
      continue
    }
    
    const resolvedDateStr = addHoursSafely(createdDate, 18) // 18 hours average
    
    requests.push({
      request_id: `REQ-${requestNum}`,
      request_type: 'INCLUDE_FAID_TO_BILLING',
      faid: `FAID-${String((i % 10) + 1).padStart(3, '0')}`,
      account_name: `Account ${i + 1}`,
      corp_id: 'CORP-001',
      corp_name: 'Test Corporation',
      requested_by: '5',
      requested_by_name: 'Roberto Garcia',
      requested_by_role: 'INDUSTRY_HEAD',
      assigned_to: '16',
      assigned_to_name: 'Susan Lee',
      priority: 'MEDIUM',
      status: 'COMPLETED',
      request_data: {
        parent_billing_account: `FAID-${String(i + 100).padStart(3, '0')}`,
        faids_to_include: [`FAID-${String(i + 1).padStart(3, '0')}`],
        billing_arrangement: 'CONSOLIDATED',
        reason: `Include FAID to billing request ${i + 1}`,
      },
      attachments: [],
      resolution_notes: 'FAID included successfully',
      resolved_by: '16',
      resolved_at: resolvedDateStr,
      created_at: createdDateStr,
      updated_at: resolvedDateStr,
    })
  }
  
  // Weekly data - Dec 9-14, 2025
  const weeklyDays = [
    { date: '2025-12-09', received: 8, completed: 7, rejected: 1 }, // Monday
    { date: '2025-12-10', received: 12, completed: 10, rejected: 1 }, // Tuesday
    { date: '2025-12-11', received: 6, completed: 8, rejected: 0 }, // Wednesday
    { date: '2025-12-12', received: 10, completed: 9, rejected: 2 }, // Thursday
    { date: '2025-12-13', received: 14, completed: 11, rejected: 1 }, // Friday
    { date: '2025-12-14', received: 4, completed: 6, rejected: 0 }, // Saturday
  ]
  
  let requestNum = 280
  weeklyDays.forEach((day, dayIdx) => {
    // Received requests
    for (let i = 0; i < day.received; i++) {
      const hour = 9 + (i % 8)
      const createdDateStr = `${day.date}T${String(hour).padStart(2, '0')}:00:00Z`
      const createdDate = new Date(createdDateStr)
      
      // Skip if date is invalid
      if (isNaN(createdDate.getTime())) {
        continue
      }
      
      let status: 'COMPLETED' | 'REJECTED' | 'PENDING' = 'COMPLETED'
      let resolvedDateStr: string | null = null
      
      if (i < day.completed) {
        status = 'COMPLETED'
        resolvedDateStr = addHoursSafely(createdDate, 4)
      } else if (i < day.completed + day.rejected) {
        status = 'REJECTED'
        resolvedDateStr = addHoursSafely(createdDate, 2)
      } else {
        status = 'PENDING'
      }
      
      requests.push({
        request_id: `REQ-${requestNum++}`,
        request_type: (['RESEND_INVOICE', 'POST_PAYMENT', 'UPDATE_BILLING_EMAIL', 'ADJUST_PAYMENT'][i % 4]) as any,
        faid: `FAID-${String((i % 10) + 1).padStart(3, '0')}`,
        account_name: `Account ${i + 1}`,
        corp_id: 'CORP-001',
        corp_name: 'Test Corporation',
        requested_by: i < Math.floor(day.received / 2) ? '12' : '9',
        requested_by_name: i < Math.floor(day.received / 2) ? 'Ramon Villanueva' : 'Patricia Tan',
        requested_by_role: (i < Math.floor(day.received / 2) ? 'ANALYST' : 'ACCOUNT_MANAGER') as any,
        assigned_to: '16',
        assigned_to_name: 'Susan Lee',
        priority: 'MEDIUM',
        status: status as any,
        request_data: (() => {
          const type = (['RESEND_INVOICE', 'POST_PAYMENT', 'UPDATE_BILLING_EMAIL', 'ADJUST_PAYMENT'][i % 4]) as BillingRequestType
          if (type === 'RESEND_INVOICE') {
            return {
              billing_period: '2025-12',
              delivery_method: 'EMAIL' as const,
              recipient_email: `account${i}@test.com`,
              reason: `Request ${i + 1}`,
            }
          } else if (type === 'POST_PAYMENT') {
            return {
              payment_amount: 100000,
              payment_date: createdDateStr.split('T')[0],
              payment_reference: `POST-${i}`,
              payment_method: 'BANK_TRANSFER' as const,
              bank_name: 'BDO',
              reason: `Request ${i + 1}`,
            }
          } else if (type === 'UPDATE_BILLING_EMAIL') {
            return {
              current_email: `old${i}@test.com`,
              new_email: `new${i}@test.com`,
              reason: `Request ${i + 1}`,
            }
          } else {
            return {
              original_payment_reference: `PAY-${i}`,
              original_amount: 500000,
              adjusted_amount: 450000,
              adjustment_type: 'DECREASE' as const,
              affected_invoices: [],
              reason: `Request ${i + 1}`,
            }
          }
        })(),
        attachments: [],
        resolution_notes: status === 'COMPLETED' ? 'Completed' : status === 'REJECTED' ? 'Rejected' : undefined,
        resolved_by: status !== 'PENDING' ? '16' : undefined,
        resolved_at: resolvedDateStr || undefined,
        created_at: createdDateStr,
        updated_at: resolvedDateStr || createdDateStr,
      })
    }
  })
  
  // Monthly trend data - July to November 2025
  const monthlyData = [
    { month: '2025-07', received: 180, completed: 165, rejected: 12 },
    { month: '2025-08', received: 195, completed: 178, rejected: 14 },
    { month: '2025-09', received: 210, completed: 192, rejected: 15 },
    { month: '2025-10', received: 188, completed: 175, rejected: 10 },
    { month: '2025-11', received: 205, completed: 188, rejected: 13 },
  ]
  
  monthlyData.forEach((monthData) => {
    for (let i = 0; i < monthData.received; i++) {
      const day = Math.floor(i / 6) + 1
      const hour = 9 + (i % 6)
      const createdDateStr = createSafeDateFromParts(monthData.month, day, hour)
      const createdDate = new Date(createdDateStr)
      
      // Validate createdDate
      if (isNaN(createdDate.getTime())) {
        // Skip this iteration if date is invalid
        continue
      }
      
      let status: 'COMPLETED' | 'REJECTED' = 'COMPLETED'
      let resolvedDateStr: string | null = null
      
      if (i < monthData.completed) {
        status = 'COMPLETED'
        const daysToAdd = Math.floor(Math.random() * 2) || 0
        resolvedDateStr = addDaysSafely(createdDate, daysToAdd)
      } else if (i < monthData.completed + monthData.rejected) {
        status = 'REJECTED'
        resolvedDateStr = addDaysSafely(createdDate, 1)
      }
      
      requests.push({
        request_id: `REQ-${requestNum++}`,
        request_type: (['RESEND_INVOICE', 'POST_PAYMENT', 'UPDATE_BILLING_EMAIL', 'ADJUST_PAYMENT', 'UPDATE_BILLING_SPOC', 'INCLUDE_FAID_TO_BILLING'][i % 6]) as any,
        faid: `FAID-${String((i % 20) + 1).padStart(3, '0')}`,
        account_name: `Account ${i + 1}`,
        corp_id: 'CORP-001',
        corp_name: 'Test Corporation',
        requested_by: String(12 + (i % 5)),
        requested_by_name: `User ${i % 5}`,
        requested_by_role: (i % 3 === 0 ? 'ANALYST' : i % 3 === 1 ? 'ACCOUNT_MANAGER' : 'LEAD') as any,
        assigned_to: '16',
        assigned_to_name: 'Susan Lee',
        priority: (i % 4 === 0 ? 'URGENT' : i % 4 === 1 ? 'HIGH' : 'MEDIUM') as any,
        status: status,
        request_data: (() => {
          const type = (['RESEND_INVOICE', 'POST_PAYMENT', 'UPDATE_BILLING_EMAIL', 'ADJUST_PAYMENT', 'UPDATE_BILLING_SPOC', 'INCLUDE_FAID_TO_BILLING'][i % 6]) as BillingRequestType
          if (type === 'RESEND_INVOICE') {
            return {
              billing_period: monthData.month,
              delivery_method: 'EMAIL' as const,
              recipient_email: `account${i}@test.com`,
              reason: `Request ${i + 1}`,
            }
          } else if (type === 'POST_PAYMENT') {
            return {
              payment_amount: 100000,
              payment_date: createdDateStr.split('T')[0],
              payment_reference: `POST-${i}`,
              payment_method: 'BANK_TRANSFER' as const,
              bank_name: 'BDO',
              reason: `Request ${i + 1}`,
            }
          } else if (type === 'UPDATE_BILLING_EMAIL') {
            return {
              current_email: `old${i}@test.com`,
              new_email: `new${i}@test.com`,
              reason: `Request ${i + 1}`,
            }
          } else if (type === 'ADJUST_PAYMENT') {
            return {
              original_payment_reference: `PAY-${i}`,
              original_amount: 500000,
              adjusted_amount: 450000,
              adjustment_type: 'DECREASE' as const,
              affected_invoices: [],
              reason: `Request ${i + 1}`,
            }
          } else if (type === 'UPDATE_BILLING_SPOC') {
            return {
              current_spoc_name: `Old Contact ${i}`,
              current_spoc_email: `oldcontact${i}@test.com`,
              current_spoc_phone: `+63${9000000000 + i}`,
              new_spoc_name: `New Contact ${i}`,
              new_spoc_email: `contact${i}@test.com`,
              new_spoc_phone: `+63${9000000001 + i}`,
              reason: `Request ${i + 1}`,
            }
          } else {
            return {
              parent_billing_account: `FAID-${i + 100}`,
              faids_to_include: [`FAID-${i + 1}`],
              billing_arrangement: 'CONSOLIDATED' as const,
              reason: `Request ${i + 1}`,
            }
          }
        })(),
        attachments: [],
        resolution_notes: status === 'COMPLETED' ? 'Completed' : 'Rejected',
        resolved_by: '16',
        resolved_at: resolvedDateStr || undefined,
        created_at: createdDateStr,
        updated_at: resolvedDateStr || createdDateStr,
      })
    }
  })
  
  return requests
}

let mockBillingRequests: BillingRequest[] = [
  {
    request_id: 'REQ-001',
    request_type: 'RESEND_INVOICE',
    faid: 'FAID-001',
    account_name: 'Ayala Land Inc',
    corp_id: 'CORP-001',
    corp_name: 'Ayala Corporation',
    requested_by: '12', // Ramon Villanueva
    requested_by_name: 'Ramon Villanueva',
    requested_by_role: 'ANALYST',
    priority: 'MEDIUM',
    status: 'PENDING',
    request_data: {
      billing_period: '2024-01',
      delivery_method: 'EMAIL',
      recipient_email: 'ap@ayalaland.com.ph',
      reason: 'Account requests resend of invoice for billing period Jan 2024. Original email bounced.',
    },
    attachments: [],
    created_at: '2024-01-15T09:00:00Z',
    updated_at: '2024-01-15T09:00:00Z',
  },
  {
    request_id: 'REQ-002',
    request_type: 'UPDATE_BILLING_EMAIL',
    faid: 'FAID-002',
    account_name: 'Ayala Malls',
    corp_id: 'CORP-001',
    corp_name: 'Ayala Corporation',
    requested_by: '9', // Patricia Tan
    requested_by_name: 'Patricia Tan',
    requested_by_role: 'ACCOUNT_MANAGER',
    assigned_to: '16', // Susan Lee
    assigned_to_name: 'Susan Lee',
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    request_data: {
      current_email: 'oldcontact@ayala.com.ph',
      new_email: 'newcontact@ayala.com.ph',
      reason: 'Account contact email changed. Please update billing email to newcontact@ayala.com.ph',
    },
    attachments: [
      {
        attachment_id: 'ATT-001',
        file_name: 'email_change_request.pdf',
        file_type: 'PDF',
        file_size: 245000,
        file_url: '/attachments/ATT-001.pdf',
        uploaded_by: '9',
        uploaded_at: '2024-01-14T14:30:00Z',
      },
    ],
    created_at: '2024-01-14T14:30:00Z',
    updated_at: '2024-01-14T15:00:00Z',
  },
  {
    request_id: 'REQ-003',
    request_type: 'POST_PAYMENT',
    faid: 'FAID-003',
    account_name: 'AC Energy',
    corp_id: 'CORP-001',
    corp_name: 'Ayala Corporation',
    requested_by: '12', // Ramon Villanueva
    requested_by_name: 'Ramon Villanueva',
    requested_by_role: 'ANALYST',
    priority: 'HIGH',
    status: 'PENDING',
    request_data: {
      payment_amount: 200000,
      payment_date: '2024-01-10',
      payment_reference: 'BDO-TRF-20240110-001',
      payment_method: 'BANK_TRANSFER',
      bank_name: 'BDO',
      invoice_numbers: ['INV-2024-0001', 'INV-2024-0002'],
      reason: 'Account made payment of ₱200,000 on Jan 10, 2024. Please post to account.',
    },
    attachments: [
      {
        attachment_id: 'ATT-002',
        file_name: 'bank_deposit_slip.jpg',
        file_type: 'IMAGE',
        file_size: 1500000,
        file_url: '/attachments/ATT-002.jpg',
        uploaded_by: '12',
        uploaded_at: '2024-01-10T16:00:00Z',
      },
      {
        attachment_id: 'ATT-003',
        file_name: 'payment_confirmation.pdf',
        file_type: 'PDF',
        file_size: 350000,
        file_url: '/attachments/ATT-003.pdf',
        uploaded_by: '12',
        uploaded_at: '2024-01-10T16:00:00Z',
      },
    ],
    created_at: '2024-01-10T16:00:00Z',
    updated_at: '2024-01-10T16:00:00Z',
  },
  {
    request_id: 'REQ-004',
    request_type: 'ADJUST_PAYMENT',
    faid: 'FAID-004',
    account_name: 'SM Prime Holdings',
    corp_id: 'CORP-002',
    corp_name: 'SM Investments',
    requested_by: '7', // Ana Martinez
    requested_by_name: 'Ana Martinez',
    requested_by_role: 'LEAD',
    priority: 'URGENT',
    status: 'PENDING',
    request_data: {
      original_payment_reference: 'CHK-20231215-001',
      original_amount: 500000,
      adjusted_amount: 450000,
      adjustment_type: 'DECREASE',
      affected_invoices: ['INV-2023-1201'],
      reason: 'Payment was overstated. Actual check amount was ₱450,000. Please adjust.',
    },
    attachments: [
      {
        attachment_id: 'ATT-004',
        file_name: 'check_copy.jpg',
        file_type: 'IMAGE',
        file_size: 2000000,
        file_url: '/attachments/ATT-004.jpg',
        uploaded_by: '7',
        uploaded_at: '2024-01-16T08:00:00Z',
      },
    ],
    created_at: '2024-01-16T08:00:00Z',
    updated_at: '2024-01-16T08:00:00Z',
  },
  {
    request_id: 'REQ-005',
    request_type: 'INCLUDE_FAID_TO_BILLING',
    faid: 'FAID-005',
    account_name: 'Globe Tower',
    corp_id: 'CORP-001',
    corp_name: 'Ayala Corporation',
    requested_by: '5', // Roberto Garcia
    requested_by_name: 'Roberto Garcia',
    requested_by_role: 'INDUSTRY_HEAD',
    assigned_to: '16', // Susan Lee
    assigned_to_name: 'Susan Lee',
    priority: 'MEDIUM',
    status: 'COMPLETED',
    request_data: {
      parent_billing_account: 'FAID-001',
      faids_to_include: ['FAID-005', 'FAID-006'],
      billing_arrangement: 'CONSOLIDATED',
      reason: 'Client requested to consolidate billing for all Ayala properties under one account.',
    },
    attachments: [
      {
        attachment_id: 'ATT-005',
        file_name: 'client_request_letter.pdf',
        file_type: 'PDF',
        file_size: 500000,
        file_url: '/attachments/ATT-005.pdf',
        uploaded_by: '5',
        uploaded_at: '2024-01-10T09:00:00Z',
      },
    ],
    resolution_notes: 'FAIDs successfully consolidated under FAID-001. Next billing cycle will reflect changes.',
    resolved_by: '16',
    resolved_at: '2024-01-12T11:00:00Z',
    created_at: '2024-01-10T09:00:00Z',
    updated_at: '2024-01-12T11:00:00Z',
  },
  {
    request_id: 'REQ-010',
    request_type: 'RESEND_INVOICE',
    faid: 'FAID-001',
    account_name: 'Ayala Land Inc',
    corp_id: 'CORP-001',
    corp_name: 'Ayala Corporation',
    requested_by: '12', // Ramon Villanueva
    requested_by_name: 'Ramon Villanueva',
    requested_by_role: 'ANALYST',
    assigned_to: '16', // Susan Lee
    assigned_to_name: 'Susan Lee',
    priority: 'MEDIUM',
    status: 'COMPLETED',
    request_data: {
      billing_period: '2023-12',
      delivery_method: 'EMAIL',
      recipient_email: 'ap@ayalaland.com.ph',
      reason: 'Client did not receive invoice for December 2023 billing period.',
    },
    attachments: [],
    resolution_notes: 'Invoice resent to updated email address. Confirmed receipt with client.',
    resolved_by: '16',
    resolved_at: '2024-01-10T15:00:00Z',
    created_at: '2024-01-08T10:00:00Z',
    updated_at: '2024-01-10T15:00:00Z',
  },
  {
    request_id: 'REQ-011',
    request_type: 'POST_PAYMENT',
    faid: 'FAID-002',
    account_name: 'Ayala Malls',
    corp_id: 'CORP-001',
    corp_name: 'Ayala Corporation',
    requested_by: '9', // Patricia Tan
    requested_by_name: 'Patricia Tan',
    requested_by_role: 'ACCOUNT_MANAGER',
    assigned_to: '16', // Susan Lee
    assigned_to_name: 'Susan Lee',
    priority: 'HIGH',
    status: 'COMPLETED',
    request_data: {
      payment_amount: 500000,
      payment_date: '2024-01-08',
      payment_reference: 'POST-20240109-001',
      payment_method: 'BANK_TRANSFER',
      bank_name: 'BDO',
      invoice_numbers: ['INV-2024-0003'],
      reason: 'Payment of ₱500,000 received on Jan 8, 2024. Please post to account.',
    },
    attachments: [
      {
        attachment_id: 'ATT-006',
        file_name: 'payment_slip.jpg',
        file_type: 'IMAGE',
        file_size: 1800000,
        file_url: '/attachments/ATT-006.jpg',
        uploaded_by: '9',
        uploaded_at: '2024-01-08T14:00:00Z',
      },
    ],
    resolution_notes: 'Payment of ₱500,000 posted to account. Reference: POST-20240109-001',
    resolved_by: '16',
    resolved_at: '2024-01-09T11:30:00Z',
    created_at: '2024-01-08T14:00:00Z',
    updated_at: '2024-01-09T11:30:00Z',
  },
  {
    request_id: 'REQ-012',
    request_type: 'ADJUST_PAYMENT',
    faid: 'FAID-003',
    account_name: 'AC Energy',
    corp_id: 'CORP-001',
    corp_name: 'Ayala Corporation',
    requested_by: '12', // Ramon Villanueva
    requested_by_name: 'Ramon Villanueva',
    requested_by_role: 'ANALYST',
    assigned_to: '16', // Susan Lee
    assigned_to_name: 'Susan Lee',
    priority: 'MEDIUM',
    status: 'REJECTED',
    request_data: {
      original_payment_reference: 'PAY-20231220-001',
      original_amount: 300000,
      adjusted_amount: 250000,
      adjustment_type: 'DECREASE',
      affected_invoices: ['INV-2023-1201'],
      reason: 'Payment was incorrectly posted. Actual amount was ₱250,000, not ₱300,000.',
    },
    attachments: [
      {
        attachment_id: 'ATT-007',
        file_name: 'payment_document.pdf',
        file_type: 'PDF',
        file_size: 400000,
        file_url: '/attachments/ATT-007.pdf',
        uploaded_by: '12',
        uploaded_at: '2024-01-07T09:00:00Z',
      },
    ],
    resolution_notes: 'Cannot process adjustment. Original payment reference not found in system. Please verify the reference number and resubmit.',
    resolved_by: '16',
    resolved_at: '2024-01-08T14:00:00Z',
    created_at: '2024-01-07T09:00:00Z',
    updated_at: '2024-01-08T14:00:00Z',
  },
  {
    request_id: 'REQ-101',
    request_type: 'RESEND_INVOICE',
    faid: 'FAID-001',
    account_name: 'Ayala Land Inc',
    corp_id: 'CORP-001',
    corp_name: 'Ayala Corporation',
    requested_by: '12', // Ramon Villanueva
    requested_by_name: 'Ramon Villanueva',
    requested_by_role: 'ANALYST',
    assigned_to: '16', // Susan Lee
    assigned_to_name: 'Susan Lee',
    priority: 'MEDIUM',
    status: 'COMPLETED',
    request_data: {
      billing_period: '2025-12',
      delivery_method: 'EMAIL',
      recipient_email: 'ap@ayalaland.com.ph',
      reason: 'Client did not receive invoice for December 2025 billing period.',
    },
    attachments: [],
    resolution_notes: 'Invoice resent to ap@ayalaland.com.ph. Delivery confirmed.',
    resolved_by: '16',
    resolved_at: '2025-12-10T14:30:00Z',
    created_at: '2025-12-10T09:00:00Z',
    updated_at: '2025-12-10T14:30:00Z',
  },
  {
    request_id: 'REQ-102',
    request_type: 'POST_PAYMENT',
    faid: 'FAID-003',
    account_name: 'AC Energy',
    corp_id: 'CORP-001',
    corp_name: 'Ayala Corporation',
    requested_by: '9', // Patricia Tan
    requested_by_name: 'Patricia Tan',
    requested_by_role: 'ACCOUNT_MANAGER',
    assigned_to: '16', // Susan Lee
    assigned_to_name: 'Susan Lee',
    priority: 'HIGH',
    status: 'COMPLETED',
    request_data: {
      payment_amount: 500000,
      payment_date: '2025-12-11',
      payment_reference: 'POST-20251212-001',
      payment_method: 'BANK_TRANSFER',
      bank_name: 'BDO',
      invoice_numbers: ['INV-2025-001'],
      reason: 'Payment of ₱500,000 received on Dec 11, 2025. Please post to account.',
    },
    attachments: [],
    resolution_notes: 'Payment of P500,000 posted. Reference: POST-20251212-001',
    resolved_by: '16',
    resolved_at: '2025-12-12T11:00:00Z',
    created_at: '2025-12-11T16:00:00Z',
    updated_at: '2025-12-12T11:00:00Z',
  },
  {
    request_id: 'REQ-103',
    request_type: 'ADJUST_PAYMENT',
    faid: 'FAID-004',
    account_name: 'SM Prime Holdings',
    corp_id: 'CORP-002',
    corp_name: 'SM Investments',
    requested_by: '7', // Ana Martinez
    requested_by_name: 'Ana Martinez',
    requested_by_role: 'LEAD',
    assigned_to: '16', // Susan Lee
    assigned_to_name: 'Susan Lee',
    priority: 'MEDIUM',
    status: 'REJECTED',
    request_data: {
      original_payment_reference: 'CHK-20251212-001',
      original_amount: 450000,
      adjusted_amount: 400000,
      adjustment_type: 'DECREASE',
      affected_invoices: ['INV-2025-1201'],
      reason: 'Payment was overstated. Actual check amount was ₱400,000. Please adjust.',
    },
    attachments: [],
    resolution_notes: 'Cannot process. Original payment reference not found in system. Please verify and resubmit.',
    resolved_by: '16',
    resolved_at: '2025-12-13T10:00:00Z',
    created_at: '2025-12-12T14:00:00Z',
    updated_at: '2025-12-13T10:00:00Z',
  },
  {
    request_id: 'REQ-104',
    request_type: 'UPDATE_BILLING_EMAIL',
    faid: 'FAID-002',
    account_name: 'Ayala Malls',
    corp_id: 'CORP-001',
    corp_name: 'Ayala Corporation',
    requested_by: '5', // Roberto Garcia
    requested_by_name: 'Roberto Garcia',
    requested_by_role: 'INDUSTRY_HEAD',
    assigned_to: '16', // Susan Lee
    assigned_to_name: 'Susan Lee',
    priority: 'MEDIUM',
    status: 'COMPLETED',
    request_data: {
      current_email: 'old@ayala.com.ph',
      new_email: 'new@ayala.com.ph',
      reason: 'Account contact email changed. Please update billing email to new@ayala.com.ph',
    },
    attachments: [],
    resolution_notes: 'Billing email updated from old@ayala.com.ph to new@ayala.com.ph',
    resolved_by: '16',
    resolved_at: '2025-12-13T15:00:00Z',
    created_at: '2025-12-13T10:00:00Z',
    updated_at: '2025-12-13T15:00:00Z',
  },
  // Add generated mock data for dashboard
  ...generateBillingRequests(),
]

/**
 * Get available contacts for a user based on permissions
 */
function getAvailableContactsForUser(
  user: User,
  allUsers: User[],
  analystAssignments: AnalystAccountManagerAssignment[]
): User[] {
  const currentMonth = new Date().toISOString().slice(0, 7) // YYYY-MM format
  const userId = String(user.id)

  return allUsers.filter((otherUser) => {
    if (otherUser.id === user.id || !otherUser.isActive) {
      return false
    }

    return canChat(
      user.role,
      otherUser.role,
      userId,
      String(otherUser.id),
      analystAssignments,
      currentMonth
    )
  })
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Simulates network delay between 200-500ms
 */
const simulateDelay = (): Promise<void> => {
  const delay = Math.random() * 300 + 200 // 200-500ms
  return new Promise((resolve) => setTimeout(resolve, delay))
}

/**
 * Filters accounts based on user role visibility rules
 */
const filterAccountsByVisibility = (
  allAccounts: Account[],
  currentUser: User
): Account[] => {
  switch (currentUser.role) {
    case 'ADMIN':
    case 'MANAGEMENT':
      // See all accounts
      return allAccounts

    case 'SALES_CLUSTER_HEAD':
      // See accounts under Industry Heads → AMs in their cluster
      // For mock: return accounts where AM is in the same cluster
      return allAccounts.filter(
        (acc) =>
          acc.assignedAccountManagerId &&
          users.find(
            (u) =>
              u.id === acc.assignedAccountManagerId &&
              u.clusterId === currentUser.clusterId &&
              (u.role === 'ACCOUNT_MANAGER' || u.role === 'INDUSTRY_HEAD')
          )
      )

    case 'COLLECTION_CLUSTER_HEAD':
      // See accounts under Leads → Analysts in their cluster
      // For mock: return accounts where Analyst is in the same cluster
      return allAccounts.filter(
        (acc) =>
          acc.assignedAnalystId &&
          users.find(
            (u) =>
              u.id === acc.assignedAnalystId &&
              u.clusterId === currentUser.clusterId &&
              (u.role === 'ANALYST' || u.role === 'LEAD')
          )
      )

    case 'INDUSTRY_HEAD':
      // See accounts of their AMs (AMs in same cluster)
      // For mock: return accounts where AM is in the same cluster
      return allAccounts.filter(
        (acc) =>
          acc.assignedAccountManagerId &&
          users.find(
            (u) =>
              u.id === acc.assignedAccountManagerId &&
              u.clusterId === currentUser.clusterId &&
              u.role === 'ACCOUNT_MANAGER'
          )
      )

    case 'COLLECTION_STRATEGIST':
      // Cannot view account details, only collectors
      return []

    case 'LEAD':
      // See team's assigned accounts
      // For mock: return accounts where Analyst is in the same team
      return allAccounts.filter(
        (acc) =>
          acc.assignedAnalystId &&
          users.find(
            (u) =>
              u.id === acc.assignedAnalystId &&
              u.teamId === currentUser.teamId &&
              u.role === 'ANALYST'
          )
      )

    case 'ACCOUNT_MANAGER':
      // See own accounts
      return allAccounts.filter(
        (acc) => acc.assignedAccountManagerId === currentUser.id
      )

    case 'ANALYST':
      // See assigned accounts only
      const analystAccounts = allAccounts.filter(
        (acc) => acc.assignedAnalystId === currentUser.id
      )
      console.log('filterAccountsByVisibility ANALYST:', {
        totalAccounts: allAccounts.length,
        visibleAccounts: analystAccounts.length,
        currentUserId: currentUser.id,
        sampleAssignedIds: allAccounts.slice(0, 5).map(acc => acc.assignedAnalystId)
      })
      return analystAccounts

    case 'BILLING_ANALYST':
      // See requests only, not accounts
      return []

    case 'COLLECTION_ASSISTANT':
      // See assigned accounts only (via account assignments)
      // For mock: return empty array initially - will be populated via account assignments API
      // In real implementation, this would query account_assignments table
      return []

    default:
      return []
  }
}

/**
 * Filters corporations based on user role visibility
 */
const filterCorporationsByVisibility = (
  allCorporations: Corporation[],
  currentUser: User,
  visibleAccounts: Account[]
): Corporation[] => {
  if (currentUser.role === 'ADMIN' || currentUser.role === 'MANAGEMENT') {
    return allCorporations
  }

  // For other roles, only show corporations that have visible accounts
  const visibleCorpIds = new Set(
    visibleAccounts.map((acc) => acc.corporationId)
  )
  return allCorporations.filter((corp) => visibleCorpIds.has(corp.id))
}

/**
 * Applies filters to accounts
 */
const applyAccountFilters = (
  accounts: Account[],
  filters: AccountFilters
): Account[] => {
  let filtered = [...accounts]

  // Search filter
  if (filters.search) {
    const searchLower = filters.search.toLowerCase()
    filtered = filtered.filter(
      (acc) =>
        acc.accountName.toLowerCase().includes(searchLower) ||
        acc.faid.toLowerCase().includes(searchLower) ||
        acc.accountNumber?.toLowerCase().includes(searchLower)
    )
  }

  // Segment filter
  if (filters.segment) {
    filtered = filtered.filter(
      (acc) => acc.corporation?.segment === filters.segment
    )
  }

  // Risk tier filter
  if (filters.riskTier) {
    filtered = filtered.filter((acc) => acc.riskTier === filters.riskTier)
  }

  // LOAR category filter
  if (filters.loarCategory) {
    filtered = filtered.filter(
      (acc) => acc.loarCategory === filters.loarCategory
    )
  }

  // Status filter
  if (filters.status) {
    filtered = filtered.filter((acc) => acc.status === filters.status)
  }

  // Assigned analyst filter
  if (filters.assignedAnalystId) {
    filtered = filtered.filter(
      (acc) => acc.assignedAnalystId === filters.assignedAnalystId
    )
  }

  // Assigned account manager filter
  if (filters.assignedAccountManagerId) {
    filtered = filtered.filter(
      (acc) => acc.assignedAccountManagerId === filters.assignedAccountManagerId
    )
  }

  // Team filter - filter accounts by analysts in the specified team
  if (filters.teamId) {
    const teamAnalysts = users.filter(
      (u) => u.teamId === filters.teamId && u.role === 'ANALYST'
    )
    const teamAnalystIds = new Set(teamAnalysts.map((a) => a.id))
    filtered = filtered.filter(
      (acc) => acc.assignedAnalystId && teamAnalystIds.has(acc.assignedAnalystId)
    )
  }

  // Corporation filter
  if (filters.corporationId) {
    filtered = filtered.filter(
      (acc) => acc.corporationId === filters.corporationId
    )
  }

  // Priority score range filter
  if (filters.minPriorityScore !== undefined) {
    filtered = filtered.filter(
      (acc) => acc.priorityScore >= filters.minPriorityScore!
    )
  }
  if (filters.maxPriorityScore !== undefined) {
    filtered = filtered.filter(
      (acc) => acc.priorityScore <= filters.maxPriorityScore!
    )
  }

  // Overdue amount range filter
  if (filters.minOverdueAmount !== undefined) {
    filtered = filtered.filter(
      (acc) => acc.overdueAmount >= filters.minOverdueAmount!
    )
  }
  if (filters.maxOverdueAmount !== undefined) {
    filtered = filtered.filter(
      (acc) => acc.overdueAmount <= filters.maxOverdueAmount!
    )
  }

  // Sorting
  if (filters.sortBy) {
    filtered.sort((a, b) => {
      const aVal = (a as Record<string, unknown>)[filters.sortBy!]
      const bVal = (b as Record<string, unknown>)[filters.sortBy!]
      const order = filters.sortOrder === 'desc' ? -1 : 1

      if (aVal === bVal) return 0
      if (aVal < bVal) return -1 * order
      return 1 * order
    })
  }

  return filtered
}

/**
 * Paginates results
 */
const paginate = <T>(
  items: T[],
  page: number = 1,
  pageSize: number = 20
): ListResponse<T> => {
  const start = (page - 1) * pageSize
  const end = start + pageSize
  const paginatedItems = items.slice(start, end)
  const totalPages = Math.ceil(items.length / pageSize)

  return {
    items: paginatedItems,
    total: items.length,
    page,
    pageSize,
    totalPages,
  }
}

/**
 * Get top accounts paid for the current month
 * Aggregates payments from arrangements, PTPs, and account lastPaymentDate
 */
const getTopAccountsPaidThisMonth = (
  visibleAccounts: Account[],
  limit: number = 10
): Array<{
  companyName: string
  faid: string
  payment: number
  paymentDate: string
}> => {
  const today = new Date()
  const currentMonth = today.getMonth()
  const currentYear = today.getFullYear()
  const monthStart = new Date(currentYear, currentMonth, 1)
  monthStart.setHours(0, 0, 0, 0)
  const monthEnd = new Date(currentYear, currentMonth + 1, 0, 23, 59, 59, 999)

  // Map to aggregate payments by account (FAID)
  const accountPayments = new Map<string, {
    companyName: string
    faid: string
    totalPayment: number
    latestPaymentDate: string
  }>()

  // Process payments from arrangements
  mockArrangementsData.forEach((arr) => {
    if (arr.payment_date && arr.payment_amount && arr.payment_amount > 0) {
      const paymentDate = new Date(arr.payment_date)
      paymentDate.setHours(0, 0, 0, 0)
      if (paymentDate >= monthStart && paymentDate <= monthEnd) {
        const account = visibleAccounts.find((acc) => acc.faid === arr.faid)
        if (account) {
          const existing = accountPayments.get(arr.faid)
          if (existing) {
            existing.totalPayment += arr.payment_amount
            if (paymentDate > new Date(existing.latestPaymentDate)) {
              existing.latestPaymentDate = arr.payment_date
            }
          } else {
            accountPayments.set(arr.faid, {
              companyName: account.corporation?.name || account.accountName,
              faid: arr.faid,
              totalPayment: arr.payment_amount,
              latestPaymentDate: arr.payment_date,
            })
          }
        }
      }
    }
  })

  // Process payments from PTPs (actual payments)
  ptps.forEach((ptp) => {
    if (ptp.actualPaymentDate && ptp.actualPaymentAmount && ptp.actualPaymentAmount > 0) {
      const paymentDate = new Date(ptp.actualPaymentDate)
      paymentDate.setHours(0, 0, 0, 0)
      if (paymentDate >= monthStart && paymentDate <= monthEnd) {
        // Find account by accountId
        const account = visibleAccounts.find((acc) => acc.id === ptp.accountId)
        if (account) {
          const existing = accountPayments.get(account.faid)
          if (existing) {
            existing.totalPayment += ptp.actualPaymentAmount
            if (paymentDate > new Date(existing.latestPaymentDate)) {
              existing.latestPaymentDate = ptp.actualPaymentDate
            }
          } else {
            accountPayments.set(account.faid, {
              companyName: account.corporation?.name || account.accountName,
              faid: account.faid,
              totalPayment: ptp.actualPaymentAmount,
              latestPaymentDate: ptp.actualPaymentDate,
            })
          }
        }
      }
    }
  })

  // Process payments from account lastPaymentDate (if within current month)
  visibleAccounts.forEach((account) => {
    if (account.lastPaymentDate && account.lastPaymentAmount && account.lastPaymentAmount > 0) {
      const paymentDate = new Date(account.lastPaymentDate)
      paymentDate.setHours(0, 0, 0, 0)
      if (paymentDate >= monthStart && paymentDate <= monthEnd) {
        const existing = accountPayments.get(account.faid)
        if (existing) {
          existing.totalPayment += account.lastPaymentAmount
          if (paymentDate > new Date(existing.latestPaymentDate)) {
            existing.latestPaymentDate = account.lastPaymentDate
          }
        } else {
          accountPayments.set(account.faid, {
            companyName: account.corporation?.name || account.accountName,
            faid: account.faid,
            totalPayment: account.lastPaymentAmount,
            latestPaymentDate: account.lastPaymentDate,
          })
        }
      }
    }
  })
  
  // For demo purposes: If no payments found in current month, use account lastPaymentDate
  // from any visible account to show at least some data (if it exists)
  if (accountPayments.size === 0) {
    visibleAccounts.forEach((account) => {
      if (account.lastPaymentDate && account.lastPaymentAmount && account.lastPaymentAmount > 0) {
        // Use the most recent payment from any visible account
        const existing = accountPayments.get(account.faid)
        if (!existing) {
          accountPayments.set(account.faid, {
            companyName: account.corporation?.name || account.accountName,
            faid: account.faid,
            totalPayment: account.lastPaymentAmount,
            latestPaymentDate: account.lastPaymentDate,
          })
        }
      }
    })
  }

  // Convert to array, sort by total payment (descending), and limit
  return Array.from(accountPayments.values())
    .sort((a, b) => b.totalPayment - a.totalPayment)
    .slice(0, limit)
    .map((item) => ({
      companyName: item.companyName,
      faid: item.faid,
      payment: item.totalPayment,
      paymentDate: item.latestPaymentDate,
    }))
}

// ============================================================================
// MOCK API
// ============================================================================

/**
 * Helper function to convert PromiseToPay to PTP format
 */
const convertToPTP = (ptp: PromiseToPay, account: Account, activity?: CollectionActivity, createdByOverride?: string): PTP => {
  // Map status: FULFILLED -> KEPT, others stay the same
  let status: PTPStatus = 'PENDING'
  if (ptp.status === 'FULFILLED') {
    status = 'KEPT'
  } else if (ptp.status === 'BROKEN') {
    status = 'BROKEN'
  } else if (ptp.status === 'PENDING') {
    status = 'PENDING'
  } else {
    status = 'PENDING' // CANCELLED -> PENDING for now
  }

  // Check if partial payment (actual amount < promised amount)
  if (ptp.actualPaymentAmount && ptp.actualPaymentAmount > 0 && ptp.actualPaymentAmount < ptp.promisedAmount) {
    status = 'PARTIAL'
  }

  // Calculate break probability (mock AI prediction)
  // Higher probability if overdue, has broken PTPs, or high DPD
  let breakProbability = 30 // Base probability
  if (ptp.status === 'BROKEN') {
    breakProbability = 100
  } else if (ptp.status === 'FULFILLED' || status === 'KEPT') {
    breakProbability = 0
  } else {
    const today = new Date()
    const promisedDate = new Date(ptp.promisedDate)
    const daysUntilDue = Math.ceil((promisedDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
    
    if (daysUntilDue < 0) {
      breakProbability = 80 // Overdue
    } else if (daysUntilDue < 3) {
      breakProbability = 50 // Due soon
    }

    // Increase probability based on account risk
    if (account.riskTier === 'CRITICAL') breakProbability += 20
    else if (account.riskTier === 'HIGH') breakProbability += 10

    // Increase if account has broken PTPs
    const brokenPtps = ptps.filter(
      (p) => p.accountId === account.id && p.status === 'BROKEN'
    ).length
    breakProbability += brokenPtps * 5

    breakProbability = Math.min(100, Math.max(0, breakProbability))
  }

  // Get created_by from override, activity, or default to analyst
  let createdBy = '12' // Default analyst ID
  if (createdByOverride) {
    createdBy = createdByOverride
  } else if (activity && activity.performedById) {
    createdBy = String(activity.performedById)
  } else if (ptp.activityId) {
    const ptpActivity = activities.find((a) => a.id === ptp.activityId)
    if (ptpActivity && ptpActivity.performedById) {
      createdBy = String(ptpActivity.performedById)
    }
  }

  return {
    ptp_id: String(ptp.id),
    faid: account.faid,
    activity_id: ptp.activityId ? String(ptp.activityId) : undefined,
    promised_amount: ptp.promisedAmount,
    promised_date: ptp.promisedDate,
    status,
    actual_amount: ptp.actualPaymentAmount,
    actual_date: ptp.actualPaymentDate,
    break_probability: breakProbability,
    created_by: createdBy,
    created_at: ptp.createdAt,
    updated_at: ptp.updatedAt,
  }
}

export const mockApi = {
  // ==========================================================================
  // ACCOUNTS
  // ==========================================================================

  accounts: {
    /**
     * Get all accounts with visibility filtering and filters
     */
    async getAll(
      currentUser: User,
      filters: AccountFilters = {}
    ): Promise<ListResponse<Account>> {
      await simulateDelay()

      // If filtering by specific analyst or team, we need to adjust visibility logic
      // For MANAGEMENT and COLLECTION_CLUSTER_HEAD, they should see accounts from any analyst/team in their cluster
      let visibleAccounts: Account[]
      
      if (filters.assignedAnalystId || filters.teamId) {
        // When filtering by analyst or team, allow viewing those specific accounts
        // if the current user has permission to see accounts in that analyst's/team's cluster
        if (currentUser.role === 'MANAGEMENT' || currentUser.role === 'ADMIN') {
          // Management and Admin can see all accounts
          visibleAccounts = accounts
        } else if (currentUser.role === 'COLLECTION_CLUSTER_HEAD') {
          // Collection Cluster Head can see accounts from analysts/leads in their cluster
          if (filters.assignedAnalystId) {
            // Check if the analyst is in the same cluster
            const analyst = users.find(u => u.id === filters.assignedAnalystId)
            if (analyst && analyst.clusterId === currentUser.clusterId) {
              visibleAccounts = accounts.filter(acc => acc.assignedAnalystId === filters.assignedAnalystId)
            } else {
              visibleAccounts = []
            }
          } else if (filters.teamId) {
            // Check if any analyst in the team is in the same cluster
            const teamAnalysts = users.filter(u => u.teamId === filters.teamId && u.role === 'ANALYST')
            const teamAnalystIds = new Set(teamAnalysts.map(a => a.id))
            const clusterAnalystIds = new Set(
              users.filter(u => u.clusterId === currentUser.clusterId && u.role === 'ANALYST').map(u => u.id)
            )
            // Only show accounts if team analysts are in the same cluster
            if (teamAnalysts.some(a => a.clusterId === currentUser.clusterId)) {
              visibleAccounts = accounts.filter(acc => acc.assignedAnalystId && teamAnalystIds.has(acc.assignedAnalystId))
            } else {
              visibleAccounts = []
            }
          } else {
            visibleAccounts = filterAccountsByVisibility(accounts, currentUser)
          }
        } else if (currentUser.role === 'LEAD') {
          // LEAD can see accounts from analysts in their team
          if (filters.assignedAnalystId) {
            // Check if the analyst is in the LEAD's team
            const analyst = users.find(u => u.id === filters.assignedAnalystId)
            if (analyst && analyst.teamId === currentUser.teamId && analyst.role === 'ANALYST') {
              visibleAccounts = accounts.filter(acc => acc.assignedAnalystId === filters.assignedAnalystId)
            } else {
              visibleAccounts = []
            }
          } else if (filters.teamId) {
            // Check if the team is the LEAD's team
            if (filters.teamId === currentUser.teamId) {
              // Get all analysts in the LEAD's team
              const teamAnalysts = users.filter(u => u.teamId === filters.teamId && u.role === 'ANALYST')
              const teamAnalystIds = new Set(teamAnalysts.map(a => a.id))
              visibleAccounts = accounts.filter(acc => acc.assignedAnalystId && teamAnalystIds.has(acc.assignedAnalystId))
            } else {
              visibleAccounts = []
            }
          } else {
            visibleAccounts = filterAccountsByVisibility(accounts, currentUser)
          }
        } else {
          // For other roles, use normal visibility filtering
          visibleAccounts = filterAccountsByVisibility(accounts, currentUser)
        }
      } else {
        // Apply normal visibility filtering
        visibleAccounts = filterAccountsByVisibility(accounts, currentUser)
      }

      // Enrich with corporation data - ensure corporation is always attached
      visibleAccounts = visibleAccounts.map((acc) => {
        const corporation = corporations.find((c) => c.id === acc.corporationId)
        return {
          ...acc,
          corporation: corporation || undefined,
        }
      })

      // Apply filters
      visibleAccounts = applyAccountFilters(visibleAccounts, filters)

      // Paginate
      const page = filters.page || 1
      const pageSize = filters.pageSize || 20
      return paginate(visibleAccounts, page, pageSize)
    },

    /**
     * Get account by FAID with visibility filtering
     */
    async getById(faid: string, currentUser?: User): Promise<Account | null> {
      await simulateDelay()

      const account = accounts.find((acc) => acc.faid === faid)
      if (!account) {
        console.log('getById: Account not found by FAID', { faid })
        return null
      }

      console.log('getById: Found account', { 
        faid, 
        accountName: account.accountName,
        assignedAnalystId: account.assignedAnalystId,
        currentUser: currentUser ? { id: currentUser.id, role: currentUser.role } : null
      })

      // Apply visibility filtering if currentUser is provided
      if (currentUser) {
        const visibleAccounts = filterAccountsByVisibility([account], currentUser)
        if (visibleAccounts.length === 0) {
          console.warn('getById: Account filtered out by visibility', {
            faid,
            accountName: account.accountName,
            assignedAnalystId: account.assignedAnalystId,
            currentUser: { id: currentUser.id, role: currentUser.role }
          })
          return null // Account is not visible to this user
        }
      }

      // Enrich with related data
      const enrichedAccount: Account = {
        ...account,
        corporation: corporations.find((c) => c.id === account.corporationId),
        activities: activities.filter((a) => a.accountId === account.id),
        promisesToPay: ptps.filter((p) => p.accountId === account.id),
        // Use new arrangement structure (mockArrangementsData) filtered by faid
        paymentArrangements: mockArrangementsData.filter(
          (arr) => arr.faid === faid
        ),
        scorecard: scorecards.find((s) => s.accountId === account.id),
      }

      return enrichedAccount
    },

    /**
     * Get accounts by corporation ID with visibility filtering
     */
    async getByCorpId(corpId: number, currentUser?: User): Promise<Account[]> {
      await simulateDelay()

      let corpAccounts = accounts.filter((acc) => acc.corporationId === corpId)

      // Apply visibility filtering if currentUser is provided
      if (currentUser) {
        corpAccounts = filterAccountsByVisibility(corpAccounts, currentUser)
      }

      // Enrich with corporation data
      return corpAccounts.map((acc) => {
        const corporation = corporations.find((c) => c.id === acc.corporationId)
        return {
          ...acc,
          corporation: corporation || undefined,
        }
      })
    },

    /**
     * Get account statistics for a specific account
     */
    async getStatistics(faid: string): Promise<AccountStatistics> {
      await simulateDelay()

      const account = accounts.find((acc) => acc.faid === faid)
      if (!account) {
        throw new Error(`Account with FAID ${faid} not found`)
      }

      // Get all accounts for the same corporation
      const corporationAccounts = accounts.filter(
        (acc) => acc.corporationId === account.corporationId
      )

      // Generate last 12 months of data
      const months: MonthlyData[] = []
      const now = new Date()
      for (let i = 11; i >= 0; i--) {
        const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
        const monthStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
        months.push({ month: monthStr, value: 0 })
      }

      // Historical AR (Accounts Receivable) - mock data based on account's outstanding
      const historicalAR: MonthlyData[] = months.map((m, idx) => ({
        ...m,
        value: account.totalOutstanding * (0.7 + Math.random() * 0.6), // Vary between 70% and 130%
      }))

      // Historical billed amount - mock data
      const historicalBilled: MonthlyData[] = months.map((m, idx) => ({
        ...m,
        value: account.totalOutstanding * 0.15 * (0.8 + Math.random() * 0.4), // Monthly billing ~15% of total
      }))

      // Historical payments - mock data with some months having payments
      const historicalPayments: MonthlyData[] = months.map((m, idx) => {
        // Higher probability of payment in recent months
        const hasPayment = idx >= 6 ? Math.random() > 0.3 : Math.random() > 0.7
        return {
          ...m,
          value: hasPayment
            ? account.totalOutstanding * 0.1 * (0.5 + Math.random() * 1.0)
            : 0,
        }
      })

      // Active vs Historic accounts
      const activeAccounts = corporationAccounts.filter(
        (acc) => acc.status === 'ACTIVE'
      )
      const historicAccounts = corporationAccounts.filter(
        (acc) => acc.status === 'CLOSED' || acc.status === 'INACTIVE'
      )

      const activeAccountsCount = activeAccounts.length
      const historicAccountsCount = historicAccounts.length
      const totalActiveAccountsAmount = activeAccounts.reduce(
        (sum, acc) => sum + acc.totalOutstanding,
        0
      )
      const totalHistoricAccountsAmount = historicAccounts.reduce(
        (sum, acc) => sum + acc.totalOutstanding,
        0
      )

      // Total DQ (Delinquent) account amount - sum of overdue amounts
      const totalDQAccount = corporationAccounts.reduce(
        (sum, acc) => sum + acc.overdueAmount,
        0
      )

      // Aging of AR buckets
      const aging: AccountAging = {
        currentTo89DPD: corporationAccounts
          .filter((acc) => acc.daysPastDue >= 0 && acc.daysPastDue < 90)
          .reduce((sum, acc) => sum + acc.overdueAmount, 0),
        dpd90To180: corporationAccounts
          .filter((acc) => acc.daysPastDue >= 90 && acc.daysPastDue < 180)
          .reduce((sum, acc) => sum + acc.overdueAmount, 0),
        dpd180To360: corporationAccounts
          .filter((acc) => acc.daysPastDue >= 180 && acc.daysPastDue < 360)
          .reduce((sum, acc) => sum + acc.overdueAmount, 0),
        loar1Year: corporationAccounts
          .filter(
            (acc) =>
              acc.loarCategory === 'LOAR_1_YEAR' ||
              (acc.daysPastDue >= 180 && acc.daysPastDue < 365)
          )
          .reduce((sum, acc) => sum + acc.overdueAmount, 0),
        loar2Year: corporationAccounts
          .filter(
            (acc) =>
              acc.loarCategory === 'LOAR_2_YEAR' || acc.daysPastDue >= 365
          )
          .reduce((sum, acc) => sum + acc.overdueAmount, 0),
      }

      return {
        historicalAR,
        historicalBilled,
        historicalPayments,
        activeAccountsCount,
        historicAccountsCount,
        totalActiveAccountsAmount,
        totalHistoricAccountsAmount,
        totalDQAccount,
        aging,
      }
    },

    /**
     * Prioritize accounts for collection analysts (boost priority score)
     * This is called by Collection Leads to mark accounts as high priority
     */
    async prioritizeAccounts(faids: string[], userId: number): Promise<{ success: boolean; faids: string[] }> {
      await simulateDelay()

      // Validate user is a LEAD
      const user = users.find((u) => u.id === userId)
      if (!user || user.role !== 'LEAD') {
        throw new Error('Only Collection Leads can prioritize accounts')
      }

      // Boost priority score by 10 points (capped at 100) for each account
      for (const faid of faids) {
        const account = accounts.find((acc) => acc.faid === faid)
        if (account) {
          // Check if account is assigned to an analyst in the lead's team
          if (account.assignedAnalystId) {
            const analyst = users.find((u) => u.id === account.assignedAnalystId)
            if (analyst && analyst.teamId === user.teamId) {
              // Boost priority score (in a real implementation, this would be stored in the database)
              // For now, we'll just return success - the actual boost would be handled by backend
              account.priorityScore = Math.min(100, account.priorityScore + 10)
            }
          }
        }
      }

      return { success: true, faids }
    },
  },

  // ==========================================================================
  // CORPORATIONS
  // ==========================================================================

  corporations: {
    /**
     * Get all corporations with visibility filtering
     */
    async getAll(currentUser: User): Promise<Corporation[]> {
      await simulateDelay()

      // Get visible accounts first
      const visibleAccounts = filterAccountsByVisibility(accounts, currentUser)

      // Filter corporations based on visible accounts
      return filterCorporationsByVisibility(
        corporations,
        currentUser,
        visibleAccounts
      )
    },

    /**
     * Get corporation by ID
     */
    async getById(corpId: number): Promise<Corporation | null> {
      await simulateDelay()

      return corporations.find((c) => c.id === corpId) || null
    },
  },

  // ==========================================================================
  // ACTIVITIES
  // ==========================================================================

  activities: {
    /**
     * Get activities by account FAID
     */
    async getByAccount(faid: string): Promise<CollectionActivity[]> {
      await simulateDelay()

      const account = accounts.find((acc) => acc.faid === faid)
      if (!account) return []

      return activities.filter((a) => a.accountId === account.id)
    },

    /**
     * Get activities for dashboard with date filtering
     */
    async getForDashboard(
      userId: number,
      userRole: UserRole,
      dateFrom?: string,
      dateTo?: string
    ): Promise<CollectionActivity[]> {
      await simulateDelay()

      let filteredActivities = [...activities]

      // Filter by visibility based on user role
      if (userRole === 'ANALYST') {
        // Analyst sees only their own activities
        filteredActivities = filteredActivities.filter((a) => a.performedById === userId)
      } else if (userRole === 'LEAD') {
        // Lead sees activities from their team analysts
        const user = users.find((u) => u.id === userId)
        if (user?.teamId) {
          const teamAnalysts = users.filter((u) => u.teamId === user.teamId && u.role === 'ANALYST')
          const analystIds = teamAnalysts.map((u) => u.id)
          filteredActivities = filteredActivities.filter((a) => analystIds.includes(a.performedById))
        }
      } else {
        // For other roles, show all activities (or implement specific visibility rules)
        filteredActivities = filteredActivities
      }

      // Filter by date range if provided
      if (dateFrom) {
        const fromDate = new Date(dateFrom)
        fromDate.setHours(0, 0, 0, 0)
        filteredActivities = filteredActivities.filter(
          (a) => new Date(a.performedDate) >= fromDate
        )
      }

      if (dateTo) {
        const toDate = new Date(dateTo)
        toDate.setHours(23, 59, 59, 999)
        filteredActivities = filteredActivities.filter(
          (a) => new Date(a.performedDate) <= toDate
        )
      }

      // Sort by date descending (most recent first)
      return filteredActivities.sort(
        (a, b) => new Date(b.performedDate).getTime() - new Date(a.performedDate).getTime()
      )
    },

    /**
     * Create a new activity
     */
    async create(activity: Omit<CollectionActivity, 'id' | 'createdAt' | 'updatedAt'>): Promise<CollectionActivity> {
      await simulateDelay()

      const newActivity: CollectionActivity = {
        ...activity,
        id: Math.max(...activities.map((a) => a.id), 0) + 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }

      activities.push(newActivity)
      return newActivity
    },
  },

  // ==========================================================================
  // PROMISES TO PAY (PTPs)
  // ==========================================================================

  ptps: {
    /**
     * Get PTPs by account FAID
     */
    async getByAccount(faid: string): Promise<PTP[]> {
      await simulateDelay()

      const account = accounts.find((acc) => acc.faid === faid)
      if (!account) return []

      const accountPtps = ptps.filter((p) => p.accountId === account.id)
      return accountPtps.map((ptp) => {
        const activity = ptp.activityId
          ? activities.find((a) => a.id === ptp.activityId)
          : undefined
        return convertToPTP(ptp, account, activity)
      })
    },

    /**
     * Get PTPs created by a collector (user)
     */
    async getByCollector(userId: string): Promise<PTP[]> {
      await simulateDelay()

      const userIdNum = parseInt(userId)
      const result: PTP[] = []

      for (const ptp of ptps) {
        // Find the account for this PTP
        const account = accounts.find((acc) => acc.id === ptp.accountId)
        if (!account) continue

        // Check if this PTP was created by the user
        // First check if there's an associated activity performed by this user
        if (ptp.activityId) {
          const activity = activities.find((a) => a.id === ptp.activityId)
          if (activity && activity.performedById === userIdNum) {
            result.push(convertToPTP(ptp, account, activity))
            continue
          }
        }

        // If no activity or activity not by this user, check if account is assigned to this user
        // and the PTP was likely created by them (heuristic: if account is assigned to user)
        if (account.assignedAnalystId === userIdNum) {
          const activity = ptp.activityId
            ? activities.find((a) => a.id === ptp.activityId)
            : undefined
          result.push(convertToPTP(ptp, account, activity))
        }
      }

      return result
    },

    /**
     * Get all pending PTPs
     */
    async getPending(): Promise<PTP[]> {
      await simulateDelay()

      const pendingPtps = ptps.filter((p) => p.status === 'PENDING')
      const result: PTP[] = []

      for (const ptp of pendingPtps) {
        const account = accounts.find((acc) => acc.id === ptp.accountId)
        if (!account) continue

        const activity = ptp.activityId
          ? activities.find((a) => a.id === ptp.activityId)
          : undefined
        result.push(convertToPTP(ptp, account, activity))
      }

      return result
    },

    /**
     * Get PTPs due today
     */
    async getDueToday(): Promise<PTP[]> {
      await simulateDelay()

      const today = new Date().toISOString().split('T')[0]
      const dueTodayPtps = ptps.filter(
        (p) => p.promisedDate === today && p.status === 'PENDING'
      )
      const result: PTP[] = []

      for (const ptp of dueTodayPtps) {
        const account = accounts.find((acc) => acc.id === ptp.accountId)
        if (!account) continue

        const activity = ptp.activityId
          ? activities.find((a) => a.id === ptp.activityId)
          : undefined
        result.push(convertToPTP(ptp, account, activity))
      }

      return result
    },

    /**
     * Create a new PTP
     */
    async create(ptpInput: Omit<PTP, 'ptp_id' | 'created_at' | 'updated_at' | 'break_probability'> & { created_by?: string; notes?: string }): Promise<PTP> {
      await simulateDelay()

      // Role check: Only ANALYST can create PTPs
      if (ptpInput.created_by) {
        const creator = users.find((u) => String(u.id) === ptpInput.created_by)
        if (creator && creator.role !== 'ANALYST') {
          throw new Error('Only Collection Analysts can create Promise to Pay records')
        }
      }

      const account = accounts.find((acc) => acc.faid === ptpInput.faid)
      if (!account) {
        throw new Error(`Account with FAID ${ptpInput.faid} not found`)
      }

      // Create new PromiseToPay entry
      const newPtp: PromiseToPay = {
        id: Math.max(...ptps.map((p) => p.id), 0) + 1,
        accountId: account.id,
        activityId: ptpInput.activity_id ? parseInt(ptpInput.activity_id) : undefined,
        promisedAmount: ptpInput.promised_amount,
        promisedDate: ptpInput.promised_date,
        status: ptpInput.status === 'KEPT' ? 'FULFILLED' : ptpInput.status === 'PARTIAL' ? 'PENDING' : ptpInput.status,
        actualPaymentDate: ptpInput.actual_date,
        actualPaymentAmount: ptpInput.actual_amount,
        notes: ptpInput.notes,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }

      ptps.push(newPtp)

      // Convert to PTP format and return
      const activity = ptpInput.activity_id
        ? activities.find((a) => a.id === parseInt(ptpInput.activity_id!))
        : undefined
      return convertToPTP(newPtp, account, activity, ptpInput.created_by)
    },

    /**
     * Update PTP status
     */
    async updateStatus(
      ptpId: string,
      status: PTPStatus,
      actualAmount?: number,
      actualDate?: string
    ): Promise<PTP> {
      await simulateDelay()

      const ptpIdNum = parseInt(ptpId)
      const ptp = ptps.find((p) => p.id === ptpIdNum)
      if (!ptp) {
        throw new Error(`PTP with id ${ptpId} not found`)
      }

      const account = accounts.find((acc) => acc.id === ptp.accountId)
      if (!account) {
        throw new Error(`Account not found for PTP ${ptpId}`)
      }

      // Map PTPStatus to PromiseToPayStatus
      if (status === 'KEPT') {
        ptp.status = 'FULFILLED'
      } else if (status === 'PARTIAL') {
        ptp.status = 'PENDING' // Keep as pending for partial
      } else {
        ptp.status = status
      }

      ptp.updatedAt = new Date().toISOString()

      // Update actual payment info if provided
      if (actualAmount !== undefined) {
        ptp.actualPaymentAmount = actualAmount
      }
      if (actualDate !== undefined) {
        ptp.actualPaymentDate = actualDate
      }

      // If status is KEPT and no actual amount provided, set to promised amount
      if (status === 'KEPT' && !ptp.actualPaymentAmount) {
        ptp.actualPaymentAmount = ptp.promisedAmount
      }
      if (status === 'KEPT' && !ptp.actualPaymentDate) {
        ptp.actualPaymentDate = new Date().toISOString().split('T')[0]
      }

      // Convert to PTP format and return
      const activity = ptp.activityId
        ? activities.find((a) => a.id === ptp.activityId)
        : undefined
      return convertToPTP(ptp, account, activity)
    },

    /**
     * Delete a PTP
     */
    async delete(
      ptpId: string,
      reason: string,
      notes: string,
      userId?: string
    ): Promise<void> {
      await simulateDelay()

      const ptpIdNum = parseInt(ptpId)
      const ptpIndex = ptps.findIndex((p) => p.id === ptpIdNum)
      if (ptpIndex === -1) {
        throw new Error(`PTP with id ${ptpId} not found`)
      }

      const ptp = ptps[ptpIndex]
      const account = accounts.find((acc) => acc.id === ptp.accountId)

      // Create a collection activity to log the PTP deletion
      if (account && userId) {
        const userIdNum = parseInt(userId)
        const reasonLabels: Record<string, string> = {
          'DUPLICATE_ENTRY': 'Duplicate Entry',
          'INCORRECT_AMOUNT': 'Incorrect Amount',
          'INCORRECT_DATE': 'Incorrect Date',
          'WRONG_ACCOUNT': 'Wrong Account',
          'CANCELLED_BY_CUSTOMER': 'Cancelled by Customer',
          'DATA_ERROR': 'Data Error',
          'OTHER': 'Other',
        }
        const reasonLabel = reasonLabels[reason] || reason

        const deletionActivity: CollectionActivity = {
          id: Math.max(...activities.map((a) => a.id), 0) + 1,
          accountId: account.id,
          performedById: userIdNum,
          activityType: 'NOTE',
          outcome: 'OTHER',
          subject: `PTP #${ptpId} Deleted`,
          description: `PTP #${ptpId} was deleted. Reason: ${reasonLabel}. Notes: ${notes}`,
          performedDate: new Date().toISOString(),
          isCompleted: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }

        activities.push(deletionActivity)
      }

      // Remove PTP from array
      ptps.splice(ptpIndex, 1)

      // In a real implementation, you would log the deletion with reason and notes
      console.log(`PTP ${ptpId} deleted. Reason: ${reason}. Notes: ${notes}`)
    },
  },

  // ==========================================================================
  // PAYMENT ARRANGEMENTS (New Structure)
  // ==========================================================================

  arrangements: {
    /**
     * Get all arrangements with optional filters
     */
    async getAll(filters?: { faid?: string; status?: ArrangementStatus }): Promise<PaymentArrangement[]> {
      await simulateDelay()

      let filtered = [...mockArrangementsData]

      if (filters?.faid) {
        filtered = filtered.filter((arr) => {
          // Check if the filter FAID matches the primary faid or is in the faids array
          return arr.faid === filters.faid || 
                 (arr.faids && arr.faids.includes(filters.faid))
        })
      }

      if (filters?.status) {
        filtered = filtered.filter((arr) => arr.status === filters.status)
      }

      return filtered
    },

    /**
     * Get arrangements by account FAID
     */
    async getByAccount(faid: string): Promise<PaymentArrangement[]> {
      await simulateDelay()

      return mockArrangementsData.filter((arr) => {
        // Check if the FAID matches the primary faid or is in the faids array
        return arr.faid === faid || 
               (arr.faids && arr.faids.includes(faid))
      })
    },

    /**
     * Get single arrangement by ID
     */
    async getById(arrangementId: string): Promise<PaymentArrangement | null> {
      await simulateDelay()

      return mockArrangementsData.find((arr) => arr.arrangement_id === arrangementId) || null
    },

    /**
     * Get pending approvals based on approver role
     * LEAD sees PENDING_ENDORSEMENT, CLUSTER_HEAD sees PENDING_APPROVAL (endorsed by LEAD)
     */
    async getPendingApproval(approverId: string): Promise<PaymentArrangement[]> {
      await simulateDelay()

      // Convert approverId to number for comparison
      const approverIdNum = typeof approverId === 'string' ? parseInt(approverId, 10) : approverId
      
      const approver = users.find((u) => u.id === approverIdNum || String(u.id) === String(approverId))
      if (!approver) {
        console.warn('getPendingApproval: Approver not found for ID:', approverId, 'Available IDs:', users.map(u => u.id))
        return []
      }

      if (approver.role === 'LEAD') {
        // LEAD sees:
        // 1. Arrangements pending endorsement from their team's analysts (PENDING_ENDORSEMENT)
        // 2. Arrangements they have endorsed that are pending approval (PENDING_APPROVAL) - for monitoring
        // 3. Arrangements they have endorsed that have been approved (ACTIVE) - to see approved status
        if (!approver.teamId) {
          console.warn('LEAD user has no teamId:', approver)
          return []
        }
        
        const teamAnalysts = users.filter(
          (u) => u.teamId === approver.teamId && u.role === 'ANALYST'
        )
        
        if (teamAnalysts.length === 0) {
          console.warn('No analysts found for LEAD team:', approver.teamId, 'All users:', users.filter(u => u.role === 'ANALYST').map(u => ({ id: u.id, teamId: u.teamId })))
          return []
        }
        
        // Match both 'user-X' format and 'X' format for created_by and endorsed_by
        const analystIds = teamAnalysts.map((a) => String(a.id))
        const analystIdStrings = teamAnalysts.map((a) => `user-${a.id}`)
        const allAnalystIds = [...analystIds, ...analystIdStrings]
        
        const leadId = String(approver.id)
        const leadIdString = `user-${approver.id}`
        const allLeadIds = [leadId, leadIdString]
        
        // Get arrangements pending endorsement (PENDING_ENDORSEMENT)
        const pendingEndorsement = mockArrangementsData.filter(
          (arr) => arr.status === 'PENDING_ENDORSEMENT'
        )
        
        // Filter by team analysts - check if created_by matches any analyst ID format
        const filteredPending = pendingEndorsement.filter((arr) => {
          const createdBy = String(arr.created_by || '')
          return allAnalystIds.some(id => createdBy === id)
        })
        
        // Get arrangements already endorsed by this LEAD (PENDING_APPROVAL)
        // These should remain visible so LEAD can monitor the approval process
        const pendingApproval = mockArrangementsData.filter(
          (arr) => arr.status === 'PENDING_APPROVAL' && arr.endorsed_by
        )
        
        // Filter: endorsed by this LEAD AND created by team analysts
        const filteredEndorsed = pendingApproval.filter((arr) => {
          const endorsedBy = String(arr.endorsed_by || '')
          const createdBy = String(arr.created_by || '')
          const endorsedByMatches = allLeadIds.some(id => endorsedBy === id)
          const createdByMatches = allAnalystIds.some(id => createdBy === id)
          return endorsedByMatches && createdByMatches
        })
        
        // Get arrangements that have been approved (ACTIVE) - endorsed by this LEAD
        // These should remain visible so LEAD can see approved status
        const activeApproved = mockArrangementsData.filter(
          (arr) => arr.status === 'ACTIVE' && arr.endorsed_by && arr.approved_by
        )
        
        // Filter: endorsed by this LEAD AND created by team analysts
        const filteredApproved = activeApproved.filter((arr) => {
          const endorsedBy = String(arr.endorsed_by || '')
          const createdBy = String(arr.created_by || '')
          const endorsedByMatches = allLeadIds.some(id => endorsedBy === id)
          const createdByMatches = allAnalystIds.some(id => createdBy === id)
          return endorsedByMatches && createdByMatches
        })
        
        // Combine all three lists
        const filtered = [...filteredPending, ...filteredEndorsed, ...filteredApproved]
        
        // Debug logging
        console.log('LEAD getPendingApproval result:', {
          approverId,
          approverIdNum,
          approverName: approver.name,
          approverRole: approver.role,
          teamId: approver.teamId,
          teamAnalysts: teamAnalysts.map(a => ({ id: a.id, name: a.name, teamId: a.teamId })),
          allAnalystIds,
          allLeadIds,
          pendingEndorsementCount: filteredPending.length,
          pendingApprovalCount: filteredEndorsed.length,
          approvedCount: filteredApproved.length,
          totalCount: filtered.length,
          filteredIds: filtered.map(a => a.arrangement_id),
        })
        
        return filtered
      } else if (approver.role === 'COLLECTION_CLUSTER_HEAD') {
        // CLUSTER_HEAD sees:
        // 1. Arrangements that have been endorsed by LEAD (PENDING_APPROVAL) - for approval
        // 2. Arrangements they have approved (ACTIVE) - to see their approved arrangements
        // Show arrangements where:
        // For PENDING_APPROVAL: endorser is a LEAD in their cluster, creator is in cluster
        // For ACTIVE: approved_by is this Cluster Head
        
        const clusterLeads = users.filter(
          (u) => u.clusterId === approver.clusterId && u.role === 'LEAD'
        )
        const clusterAnalysts = users.filter(
          (u) => u.clusterId === approver.clusterId && u.role === 'ANALYST'
        )
        
        // Match both 'user-X' format and 'X' format
        const clusterLeadIds = clusterLeads.map((u) => String(u.id))
        const clusterLeadIdStrings = clusterLeads.map((u) => `user-${u.id}`)
        const allClusterLeadIds = [...clusterLeadIds, ...clusterLeadIdStrings]
        
        const clusterAnalystIds = clusterAnalysts.map((u) => String(u.id))
        const clusterAnalystIdStrings = clusterAnalysts.map((u) => `user-${u.id}`)
        const allClusterAnalystIds = [...clusterAnalystIds, ...clusterAnalystIdStrings]
        
        const allClusterUserIds = [...allClusterLeadIds, ...allClusterAnalystIds]
        
        // Get Cluster Head IDs for matching approved_by
        const clusterHeadId = String(approver.id)
        const clusterHeadIdString = `user-${approver.id}`
        const allClusterHeadIds = [clusterHeadId, clusterHeadIdString]
        
        // Get all PENDING_APPROVAL arrangements (pending approval)
        const allPending = mockArrangementsData.filter(
          (arr) => arr.status === 'PENDING_APPROVAL' && arr.endorsed_by
        )
        
        // Filter: endorser must be a LEAD in cluster, creator must be in cluster
        const filteredPending = allPending.filter((arr) => {
          const endorsedByMatches = allClusterLeadIds.some(id => String(arr.endorsed_by) === id)
          const createdByMatches = allClusterUserIds.some(id => String(arr.created_by) === id)
          
          return endorsedByMatches && createdByMatches
        })
        
        // Get all ACTIVE arrangements approved by this Cluster Head (to show approved arrangements)
        const allApproved = mockArrangementsData.filter(
          (arr) => arr.status === 'ACTIVE' && arr.approved_by
        )
        
        // Filter: approved_by must be this Cluster Head
        const filteredApproved = allApproved.filter((arr) => {
          const approvedBy = String(arr.approved_by || '')
          return allClusterHeadIds.some(id => approvedBy === id)
        })
        
        // Combine both lists: pending approvals and approved arrangements
        const filtered = [...filteredPending, ...filteredApproved]
        
        console.log('COLLECTION_CLUSTER_HEAD getPendingApproval result:', {
          approverId,
          approverName: approver.name,
          clusterId: approver.clusterId,
          clusterLeads: clusterLeads.map(l => ({ id: l.id, name: l.name })),
          allClusterLeadIds,
          allClusterUserIds,
          allClusterHeadIds,
          totalPending: allPending.length,
          filteredPendingCount: filteredPending.length,
          totalApproved: allApproved.length,
          filteredApprovedCount: filteredApproved.length,
          totalCount: filtered.length,
          filteredIds: filtered.map(a => a.arrangement_id),
        })
        
        return filtered
      }

      return []
    },

    /**
     * Create a new arrangement
     */
    async create(
      arrangement: Omit<PaymentArrangement, 'arrangement_id' | 'created_at'>
    ): Promise<PaymentArrangement> {
      await simulateDelay()

      // Role check: Only ANALYST can create payment arrangements
      if (arrangement.created_by) {
        const creator = users.find((u) => String(u.id) === arrangement.created_by)
        if (creator && creator.role !== 'ANALYST') {
          throw new Error('Only Collection Analysts can create Payment Arrangements')
        }
      }

      const newArrangement: PaymentArrangement = {
        ...arrangement,
        arrangement_id: `ARR-${String(Date.now()).slice(-6)}`,
        created_at: new Date().toISOString(),
      }

      mockArrangementsData.push(newArrangement)
      return newArrangement
    },

    /**
     * Update an existing arrangement (only if DRAFT, PENDING_ENDORSEMENT, or PENDING_APPROVAL)
     */
    async update(
      arrangementId: string,
      updates: Partial<Omit<PaymentArrangement, 'arrangement_id' | 'created_at' | 'created_by'>>
    ): Promise<PaymentArrangement> {
      await simulateDelay()

      const arrangement = mockArrangementsData.find((arr) => arr.arrangement_id === arrangementId)
      if (!arrangement) {
        throw new Error(`Arrangement with id ${arrangementId} not found`)
      }

      if (arrangement.status !== 'DRAFT' && 
          arrangement.status !== 'PENDING_ENDORSEMENT' && 
          arrangement.status !== 'PENDING_APPROVAL') {
        throw new Error(`Arrangement must be in DRAFT, PENDING_ENDORSEMENT, or PENDING_APPROVAL status to update`)
      }

      // Update arrangement fields
      Object.assign(arrangement, updates)

      return arrangement
    },

    /**
     * Submit arrangement for approval (change status to PENDING_ENDORSEMENT for LEAD to endorse)
     */
    async submit(arrangementId: string): Promise<PaymentArrangement> {
      await simulateDelay()

      const arrangement = mockArrangementsData.find((arr) => arr.arrangement_id === arrangementId)
      if (!arrangement) {
        throw new Error(`Arrangement with id ${arrangementId} not found`)
      }

      if (arrangement.status !== 'DRAFT' && arrangement.status !== 'PENDING_ENDORSEMENT') {
        throw new Error(`Arrangement must be in DRAFT or PENDING_ENDORSEMENT status to submit`)
      }

      // Submit for LEAD endorsement first
      arrangement.status = 'PENDING_ENDORSEMENT'
      return arrangement
    },

    /**
     * Endorse arrangement (LEAD endorses, moves to PENDING_APPROVAL for CLUSTER_HEAD)
     */
    async endorse(
      arrangementId: string,
      endorserId: string,
      notes?: string
    ): Promise<PaymentArrangement> {
      await simulateDelay()

      const arrangement = mockArrangementsData.find((arr) => arr.arrangement_id === arrangementId)
      if (!arrangement) {
        throw new Error(`Arrangement with id ${arrangementId} not found`)
      }

      if (arrangement.status !== 'PENDING_ENDORSEMENT') {
        throw new Error(`Arrangement must be in PENDING_ENDORSEMENT status to endorse`)
      }

      arrangement.status = 'PENDING_APPROVAL'
      // Store endorsed_by in 'user-X' format for consistency
      arrangement.endorsed_by = endorserId.startsWith('user-') ? endorserId : `user-${endorserId}`
      arrangement.endorsed_at = new Date().toISOString()
      if (notes) {
        arrangement.endorsement_notes = notes
      }

      console.log('Arrangement endorsed:', {
        arrangement_id: arrangement.arrangement_id,
        endorsed_by: arrangement.endorsed_by,
        status: arrangement.status,
        created_by: arrangement.created_by
      })

      return arrangement
    },

    /**
     * Approve arrangement (CLUSTER_HEAD approves after LEAD endorsement)
     */
    async approve(
      arrangementId: string,
      approverId: string,
      notes?: string
    ): Promise<PaymentArrangement> {
      await simulateDelay()

      const arrangement = mockArrangementsData.find((arr) => arr.arrangement_id === arrangementId)
      if (!arrangement) {
        throw new Error(`Arrangement with id ${arrangementId} not found`)
      }

      if (arrangement.status !== 'PENDING_APPROVAL') {
        throw new Error(`Arrangement must be in PENDING_APPROVAL status to approve`)
      }

      arrangement.status = 'ACTIVE'
      arrangement.approved_by = approverId
      arrangement.approved_at = new Date().toISOString()
      if (notes) {
        arrangement.approval_notes = notes
      }

      return arrangement
    },

    /**
     * Reject arrangement (can be rejected by LEAD or CLUSTER_HEAD)
     */
    async reject(
      arrangementId: string,
      rejectorId: string,
      notes?: string
    ): Promise<PaymentArrangement> {
      await simulateDelay()

      const arrangement = mockArrangementsData.find((arr) => arr.arrangement_id === arrangementId)
      if (!arrangement) {
        throw new Error(`Arrangement with id ${arrangementId} not found`)
      }

      if (arrangement.status !== 'PENDING_ENDORSEMENT' && arrangement.status !== 'PENDING_APPROVAL') {
        throw new Error(`Arrangement must be in PENDING_ENDORSEMENT or PENDING_APPROVAL status to reject`)
      }

      const currentStatus = arrangement.status
      arrangement.status = 'CANCELLED'
      
      // If rejecting at endorsement stage, set endorsed_by; if at approval stage, set approved_by
      if (currentStatus === 'PENDING_ENDORSEMENT') {
        arrangement.endorsed_by = rejectorId
        arrangement.endorsed_at = new Date().toISOString()
        if (notes) {
          arrangement.endorsement_notes = notes
        }
      } else {
        arrangement.approved_by = rejectorId
        arrangement.approved_at = new Date().toISOString()
        if (notes) {
          arrangement.approval_notes = notes
        }
      }

      return arrangement
    },

    /**
     * Cancel arrangement (can cancel DRAFT, PENDING_ENDORSEMENT, or PENDING_APPROVAL)
     */
    async cancel(arrangementId: string): Promise<PaymentArrangement> {
      await simulateDelay()

      const arrangement = mockArrangementsData.find((arr) => arr.arrangement_id === arrangementId)
      if (!arrangement) {
        throw new Error(`Arrangement with id ${arrangementId} not found`)
      }

      if (arrangement.status !== 'DRAFT' && 
          arrangement.status !== 'PENDING_ENDORSEMENT' && 
          arrangement.status !== 'PENDING_APPROVAL') {
        throw new Error(`Arrangement must be in DRAFT, PENDING_ENDORSEMENT, or PENDING_APPROVAL status to cancel`)
      }

      arrangement.status = 'CANCELLED'
      return arrangement
    },

    /**
     * Get installment schedule for an arrangement
     */
    async getInstallments(arrangementId: string): Promise<Installment[]> {
      await simulateDelay()

      return mockInstallmentsData.filter((inst) => inst.arrangement_id === arrangementId)
    },

    /**
     * Update installment payment
     */
    async updateInstallment(
      installmentId: string,
      amountPaid: number,
      paidDate: string
    ): Promise<Installment> {
      await simulateDelay()

      const installment = mockInstallmentsData.find((inst) => inst.installment_id === installmentId)
      if (!installment) {
        throw new Error(`Installment with id ${installmentId} not found`)
      }

      installment.amount_paid = amountPaid
      installment.paid_date = paidDate

      // Update status based on payment
      if (amountPaid >= installment.amount_due) {
        installment.status = 'PAID'
      } else if (amountPaid > 0) {
        installment.status = 'PARTIAL'
      } else {
        // Check if overdue
        const dueDate = new Date(installment.due_date)
        const today = new Date()
        if (today > dueDate) {
          installment.status = 'OVERDUE'
        } else {
          installment.status = 'PENDING'
        }
      }

      return installment
    },
  },

  // ==========================================================================
  // SCORECARDS
  // ==========================================================================

  scorecards: {
    /**
     * Get scorecard by account FAID
     */
    async getByAccount(faid: string): Promise<Scorecard | null> {
      await simulateDelay()

      const account = accounts.find((acc) => acc.faid === faid)
      if (!account) return null

      return scorecards.find((s) => s.accountId === account.id) || null
    },

    /**
     * Update scorecard for an account
     */
    async update(faid: string, scores: Partial<Scorecard>): Promise<Scorecard> {
      await simulateDelay()

      const account = accounts.find((acc) => acc.faid === faid)
      if (!account) {
        throw new Error(`Account with FAID ${faid} not found`)
      }

      let scorecard = scorecards.find((s) => s.accountId === account.id)

      if (!scorecard) {
        // Create new scorecard
        scorecard = {
          id: Math.max(...scorecards.map((s) => s.id), 0) + 1,
          accountId: account.id,
          priorityScore: scores.priorityScore || 0,
          overdueAmount: scores.overdueAmount || 0,
          daysPastDue: scores.daysPastDue || 0,
          riskTier: scores.riskTier || 'LOW',
          loarCategory: scores.loarCategory || 'CURRENT',
          brokenPtpCount: scores.brokenPtpCount || 0,
          activeArrangementCount: scores.activeArrangementCount || 0,
          calculatedAt: new Date().toISOString(),
        }
        scorecards.push(scorecard)
      } else {
        // Update existing scorecard
        Object.assign(scorecard, scores)
        scorecard.calculatedAt = new Date().toISOString()
      }

      return scorecard
    },

    /**
     * Bulk update scorecards
     */
    async bulkUpdate(
      records: Array<{ faid: string; scores: Partial<Scorecard> }>
    ): Promise<Scorecard[]> {
      await simulateDelay()

      const updated: Scorecard[] = []

      for (const record of records) {
        const account = accounts.find((acc) => acc.faid === record.faid)
        if (!account) continue

        let scorecard = scorecards.find((s) => s.accountId === account.id)

        if (!scorecard) {
          scorecard = {
            id: Math.max(...scorecards.map((s) => s.id), 0) + 1,
            accountId: account.id,
            priorityScore: record.scores.priorityScore || 0,
            overdueAmount: record.scores.overdueAmount || 0,
            daysPastDue: record.scores.daysPastDue || 0,
            riskTier: record.scores.riskTier || 'LOW',
            loarCategory: record.scores.loarCategory || 'CURRENT',
            brokenPtpCount: record.scores.brokenPtpCount || 0,
            activeArrangementCount: record.scores.activeArrangementCount || 0,
            calculatedAt: new Date().toISOString(),
          }
          scorecards.push(scorecard)
        } else {
          Object.assign(scorecard, record.scores)
          scorecard.calculatedAt = new Date().toISOString()
        }

        updated.push(scorecard)
      }

      return updated
    },
  },

  // ==========================================================================
  // REQUESTS
  // ==========================================================================

  requests: {
    /**
     * Get incoming requests for a user
     */
    async getIncoming(userId: number): Promise<Request[]> {
      await simulateDelay()

      const userRequests = requests.filter((r) => r.assignedToId === userId)

      // Enrich with comments, account, and corporation
      return userRequests.map((req) => {
        const account = req.accountId ? accounts.find((a) => a.id === req.accountId) : undefined
        const corporation = account?.corporationId ? corporations.find((c) => c.id === account.corporationId) : undefined
        
        // Enrich comments with user data
        const enrichedComments = requestComments
          .filter((c) => c.requestId === req.id)
          .map((comment) => {
            const user = users.find((u) => u.id === comment.userId)
            return {
              ...comment,
              user: user || undefined,
            }
          })
        
        return {
          ...req,
          comments: enrichedComments,
          account: account ? {
            ...account,
            corporation: corporation || undefined,
          } : undefined,
        }
      })
    },

    /**
     * Get outgoing requests from a user
     */
    async getOutgoing(userId: number): Promise<Request[]> {
      await simulateDelay()

      const userRequests = requests.filter((r) => r.requestedById === userId)

      // Enrich with comments, account, and corporation
      return userRequests.map((req) => {
        const account = req.accountId ? accounts.find((a) => a.id === req.accountId) : undefined
        const corporation = account?.corporationId ? corporations.find((c) => c.id === account.corporationId) : undefined
        
        // Enrich comments with user data
        const enrichedComments = requestComments
          .filter((c) => c.requestId === req.id)
          .map((comment) => {
            const user = users.find((u) => u.id === comment.userId)
            return {
              ...comment,
              user: user || undefined,
            }
          })
        
        return {
          ...req,
          comments: enrichedComments,
          account: account ? {
            ...account,
            corporation: corporation || undefined,
          } : undefined,
        }
      })
    },

    /**
     * Create a new request
     */
    async create(
      request: Omit<Request, 'id' | 'createdAt' | 'updatedAt'>
    ): Promise<Request> {
      await simulateDelay()

      const newRequest: Request = {
        ...request,
        id: Math.max(...requests.map((r) => r.id), 0) + 1,
        status: 'PENDING',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }

      requests.push(newRequest)
      return newRequest
    },

    /**
     * Update request status
     */
    async updateStatus(
      requestId: number,
      status: RequestStatus
    ): Promise<Request> {
      await simulateDelay()

      const request = requests.find((r) => r.id === requestId)
      if (!request) {
        throw new Error(`Request with id ${requestId} not found`)
      }

      request.status = status
      request.updatedAt = new Date().toISOString()

      // If resolved, set resolvedAt
      if (status === 'RESOLVED' && !request.resolvedAt) {
        request.resolvedAt = new Date().toISOString()
      }

      return request
    },

    /**
     * Add a comment to a request
     */
    async addComment(
      requestId: number,
      userId: number,
      comment: string
    ): Promise<RequestComment> {
      await simulateDelay()

      const request = requests.find((r) => r.id === requestId)
      if (!request) {
        throw new Error(`Request with id ${requestId} not found`)
      }

      const newComment: RequestComment = {
        id: Math.max(...requestComments.map((c) => c.id), 0) + 1,
        requestId,
        userId,
        comment,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }

      requestComments.push(newComment)
      request.updatedAt = new Date().toISOString()

      return newComment
    },
  },

  // ==========================================================================
  // DASHBOARDS
  // ==========================================================================

  dashboard: {
    /**
     * Get analyst dashboard data
     */
    async getAnalystDashboard(userId: number): Promise<{
      collectionMTD: number
      monthTarget: number
      achievementPercent: number
      dsoActual: number
      dsoTarget: number
      targetGap: number
      requiredDaily: number
      priorityAccounts: Account[]
      loarSummary: {
        oneYearCount: number
        oneYearAmount: number
        twoYearCount: number
        twoYearAmount: number
      }
      todaysFollowUps: {
        ptpsDue: PromiseToPay[]
        callbacks: CollectionActivity[]
      }
      performanceMetrics: {
        contactRate: number
        ptpRate: number
        ptpKeptRate: number
      }
      topAccountsPaid: Array<{
        companyName: string
        faid: string
        payment: number
        paymentDate: string
      }>
    }> {
      await simulateDelay()

      // Validate user
      const analyst = users.find((u) => u.id === userId)
      if (!analyst || analyst.role !== 'ANALYST') {
        throw new Error('User is not an Analyst')
      }

      // Get analyst's assigned accounts
      const analystAccounts = accounts.filter(
        (acc) => acc.assignedAnalystId === userId
      )

      // Calculate collection MTD (mock data)
      const collectionMTD = analystAccounts.reduce(
        (sum, acc) => sum + (acc.lastPaymentAmount || 0),
        0
      )
      const monthTarget = 5000000 // Mock target
      const achievementPercent = monthTarget > 0 ? (collectionMTD / monthTarget) * 100 : 0

      // DSO metrics (mock)
      const dsoActual = 45
      const dsoTarget = 30
      const targetGap = monthTarget - collectionMTD
      const daysRemaining = 15 // Mock
      const requiredDaily = daysRemaining > 0 ? targetGap / daysRemaining : 0

      // Priority accounts (top 5 by priority score) - enriched with corporation data
      const priorityAccounts = analystAccounts
        .sort((a, b) => b.priorityScore - a.priorityScore)
        .slice(0, 5)
        .map((acc) => ({
          ...acc,
          corporation: corporations.find((c) => c.id === acc.corporationId),
        }))

      // LOAR summary
      const loarOneYear = analystAccounts.filter(
        (acc) => acc.loarCategory === 'LOAR_1_YEAR'
      )
      const loarTwoYear = analystAccounts.filter(
        (acc) => acc.loarCategory === 'LOAR_2_YEAR'
      )

      const loarSummary = {
        oneYearCount: loarOneYear.length,
        oneYearAmount: loarOneYear.reduce((sum, acc) => sum + acc.overdueAmount, 0),
        twoYearCount: loarTwoYear.length,
        twoYearAmount: loarTwoYear.reduce((sum, acc) => sum + acc.overdueAmount, 0),
      }

      // Today's follow-ups
      const today = new Date().toISOString().split('T')[0]
      const ptpsDue = ptps.filter(
        (ptp) =>
          ptp.accountId &&
          analystAccounts.some((acc) => acc.id === ptp.accountId) &&
          ptp.promisedDate === today &&
          ptp.status === 'PENDING'
      )

      const callbacks = activities.filter(
        (act) =>
          act.accountId &&
          analystAccounts.some((acc) => acc.id === act.accountId) &&
          act.nextFollowUpDate === today &&
          !act.isCompleted
      )

      // Performance metrics (mock calculations)
      const totalActivities = activities.filter(
        (act) =>
          act.accountId &&
          analystAccounts.some((acc) => acc.id === act.accountId)
      ).length
      const contactActivities = activities.filter(
        (act) =>
          act.accountId &&
          analystAccounts.some((acc) => acc.id === act.accountId) &&
          ['CALL', 'EMAIL', 'VISIT', 'MEETING'].includes(act.activityType)
      ).length
      const contactRate = totalActivities > 0 ? (contactActivities / totalActivities) * 100 : 0

      const analystPtps = ptps.filter(
        (ptp) =>
          ptp.accountId &&
          analystAccounts.some((acc) => acc.id === ptp.accountId)
      )
      const ptpRate = analystAccounts.length > 0 ? (analystPtps.length / analystAccounts.length) * 100 : 0

      const fulfilledPtps = analystPtps.filter((ptp) => ptp.status === 'FULFILLED').length
      const ptpKeptRate = analystPtps.length > 0 ? (fulfilledPtps / analystPtps.length) * 100 : 0

      // Get top accounts paid this month
      const topAccountsPaid = getTopAccountsPaidThisMonth(analystAccounts, 10)

      return {
        collectionMTD,
        monthTarget,
        achievementPercent,
        dsoActual,
        dsoTarget,
        targetGap,
        requiredDaily,
        priorityAccounts,
        loarSummary,
        todaysFollowUps: {
          ptpsDue,
          callbacks,
        },
        performanceMetrics: {
          contactRate,
          ptpRate,
          ptpKeptRate,
        },
        topAccountsPaid,
      }
    },

    /**
     * Get lead dashboard data
     */
    async getLeadDashboard(userId: number): Promise<{
      teamCollectionMTD: number
      teamMonthTarget: number
      teamAchievementPercent: number
      teamDSO: number
      teamPerformance: {
        analystId: number
        analystName: string
        collectionMTD: number
        accountCount: number
        achievementPercent: number
      }[]
      pendingApprovals: PaymentArrangement[]
      teamLoarSummary: {
        oneYearCount: number
        oneYearAmount: number
        twoYearCount: number
        twoYearAmount: number
      }
      topAccountsPaid: Array<{
        companyName: string
        faid: string
        payment: number
        paymentDate: string
      }>
      agingBreakdown: Array<{
        bucket: string
        accountCount: number
        totalAR: number
        percentageOfTotal: number
      }>
    }> {
      await simulateDelay()

      const lead = users.find((u) => u.id === userId)
      if (!lead || lead.role !== 'LEAD') {
        throw new Error('User is not a Lead')
      }

      // Get team analysts
      const teamAnalysts = users.filter(
        (u) => u.teamId === lead.teamId && u.role === 'ANALYST'
      )

      // If no team analysts, return empty dashboard data
      if (teamAnalysts.length === 0) {
        return {
          teamCollectionMTD: 0,
          teamMonthTarget: 20000000,
          teamAchievementPercent: 0,
          teamDSO: 42,
          teamPerformance: [],
          pendingApprovals: [],
          teamLoarSummary: {
            oneYearCount: 0,
            oneYearAmount: 0,
            twoYearCount: 0,
            twoYearAmount: 0,
          },
          topAccountsPaid: [],
          agingBreakdown: [],
        }
      }

      // Get team accounts
      const teamAccounts = accounts.filter(
        (acc) =>
          acc.assignedAnalystId &&
          teamAnalysts.some((analyst) => analyst.id === acc.assignedAnalystId)
      )

      // Team collection MTD
      const teamCollectionMTD = teamAccounts.reduce(
        (sum, acc) => sum + (acc.lastPaymentAmount || 0),
        0
      )
      const teamMonthTarget = 20000000 // Mock target
      const teamAchievementPercent =
        (teamCollectionMTD / teamMonthTarget) * 100

      // Team DSO (mock)
      const teamDSO = 42

      // Team performance by analyst
      const teamPerformance = teamAnalysts.map((analyst) => {
        const analystAccounts = teamAccounts.filter(
          (acc) => acc.assignedAnalystId === analyst.id
        )
        const analystCollectionMTD = analystAccounts.reduce(
          (sum, acc) => sum + (acc.lastPaymentAmount || 0),
          0
        )
        // Calculate analyst target: distribute team target proportionally by account count
        const analystTarget = teamAnalysts.length > 0 && teamAccounts.length > 0
          ? (teamMonthTarget / teamAnalysts.length) * (analystAccounts.length / teamAccounts.length)
          : teamMonthTarget / Math.max(teamAnalysts.length, 1)
        const achievementPercent = analystTarget > 0 ? (analystCollectionMTD / analystTarget) * 100 : 0

        return {
          analystId: analyst.id,
          analystName: analyst.name,
          collectionMTD: analystCollectionMTD,
          accountCount: analystAccounts.length,
          achievementPercent,
        }
      })

      // Pending approvals (arrangements ≤₱500K that need LEAD endorsement)
      // LEAD sees arrangements in PENDING_ENDORSEMENT status created by team analysts
      const pendingApprovals = mockArrangementsData.filter(
        (arr) => {
          // Must be in PENDING_ENDORSEMENT status (waiting for LEAD endorsement)
          if (arr.status !== 'PENDING_ENDORSEMENT') return false
          
          // Must be ≤₱500K (LEAD can approve up to 500K)
          if (arr.total_amount > 500000) return false
          
          // Must be created by a team analyst
          const creator = users.find((u) => String(u.id) === arr.created_by || `user-${u.id}` === arr.created_by)
          if (!creator || creator.role !== 'ANALYST' || creator.teamId !== lead.teamId) return false
          
          // Must be for a team account
          const account = accounts.find((acc) => acc.faid === arr.faid)
          if (!account || !account.assignedAnalystId) return false
          if (!teamAnalysts.some((analyst) => analyst.id === account.assignedAnalystId)) return false
          
          return true
        }
      )

      // Team LOAR summary
      const loarOneYear = teamAccounts.filter(
        (acc) => acc.loarCategory === 'LOAR_1_YEAR'
      )
      const loarTwoYear = teamAccounts.filter(
        (acc) => acc.loarCategory === 'LOAR_2_YEAR'
      )

      const teamLoarSummary = {
        oneYearCount: loarOneYear.length,
        oneYearAmount: loarOneYear.reduce((sum, acc) => sum + acc.overdueAmount, 0),
        twoYearCount: loarTwoYear.length,
        twoYearAmount: loarTwoYear.reduce((sum, acc) => sum + acc.overdueAmount, 0),
      }

      // Get top accounts paid this month (from team accounts)
      const topAccountsPaid = getTopAccountsPaidThisMonth(teamAccounts, 10)

      // Calculate aging breakdown for team accounts
      const currentTo89 = teamAccounts.filter(
        (acc) => (acc.daysPastDue || 0) >= 0 && (acc.daysPastDue || 0) < 90
      )
      const dpd90To180 = teamAccounts.filter(
        (acc) => (acc.daysPastDue || 0) >= 90 && (acc.daysPastDue || 0) < 180
      )
      const dpd180To360 = teamAccounts.filter(
        (acc) => (acc.daysPastDue || 0) >= 180 && (acc.daysPastDue || 0) < 360
      )
      const loar1Year = teamAccounts.filter(
        (acc) => acc.loarCategory === 'LOAR_1_YEAR' || ((acc.daysPastDue || 0) >= 361 && (acc.daysPastDue || 0) < 730)
      )
      const loar2Year = teamAccounts.filter(
        (acc) => acc.loarCategory === 'LOAR_2_YEAR' || (acc.daysPastDue || 0) >= 731
      )

      const totalARForAging = teamAccounts.reduce((sum, acc) => sum + (acc.totalOutstanding || 0), 0)

      const agingBreakdown = [
        {
          bucket: 'Current (0-89 DPD)',
          accountCount: currentTo89.length,
          totalAR: currentTo89.reduce((sum, acc) => sum + (acc.totalOutstanding || 0), 0),
          percentageOfTotal: totalARForAging > 0 ? (currentTo89.reduce((sum, acc) => sum + (acc.totalOutstanding || 0), 0) / totalARForAging) * 100 : 0,
        },
        {
          bucket: '90-180 DPD',
          accountCount: dpd90To180.length,
          totalAR: dpd90To180.reduce((sum, acc) => sum + (acc.overdueAmount || 0), 0),
          percentageOfTotal: totalARForAging > 0 ? (dpd90To180.reduce((sum, acc) => sum + (acc.overdueAmount || 0), 0) / totalARForAging) * 100 : 0,
        },
        {
          bucket: '180-360 DPD',
          accountCount: dpd180To360.length,
          totalAR: dpd180To360.reduce((sum, acc) => sum + (acc.overdueAmount || 0), 0),
          percentageOfTotal: totalARForAging > 0 ? (dpd180To360.reduce((sum, acc) => sum + (acc.overdueAmount || 0), 0) / totalARForAging) * 100 : 0,
        },
        {
          bucket: 'LOAR 1-Year (361-730 DPD)',
          accountCount: loar1Year.length,
          totalAR: loar1Year.reduce((sum, acc) => sum + (acc.overdueAmount || 0), 0),
          percentageOfTotal: totalARForAging > 0 ? (loar1Year.reduce((sum, acc) => sum + (acc.overdueAmount || 0), 0) / totalARForAging) * 100 : 0,
        },
        {
          bucket: 'LOAR 2-Year (731+ DPD)',
          accountCount: loar2Year.length,
          totalAR: loar2Year.reduce((sum, acc) => sum + (acc.overdueAmount || 0), 0),
          percentageOfTotal: totalARForAging > 0 ? (loar2Year.reduce((sum, acc) => sum + (acc.overdueAmount || 0), 0) / totalARForAging) * 100 : 0,
        },
      ]

      return {
        teamCollectionMTD,
        teamMonthTarget,
        teamAchievementPercent,
        teamDSO,
        teamPerformance,
        pendingApprovals,
        teamLoarSummary,
        topAccountsPaid,
        agingBreakdown,
      }
    },

    /**
     * Get industry head (sales head) dashboard data
     */
    async getIndustryHeadDashboard(userId: number): Promise<{
      teamCollectionMTD: number
      teamMonthTarget: number
      teamAchievementPercent: number
      teamDSO: number
      teamPerformance: {
        accountManagerId: number
        accountManagerName: string
        collectionMTD: number
        accountCount: number
        achievementPercent: number
      }[]
      topAccountsPaid: Array<{
        companyName: string
        faid: string
        payment: number
        paymentDate: string
      }>
    }> {
      await simulateDelay()

      const industryHead = users.find((u) => u.id === userId)
      if (!industryHead || industryHead.role !== 'INDUSTRY_HEAD') {
        throw new Error('User is not an Industry Head')
      }

      // Get account managers in the same cluster
      const accountManagers = users.filter(
        (u) => u.clusterId === industryHead.clusterId && u.role === 'ACCOUNT_MANAGER'
      )

      // If no account managers, return empty dashboard data
      if (accountManagers.length === 0) {
        return {
          teamCollectionMTD: 0,
          teamMonthTarget: 20000000,
          teamAchievementPercent: 0,
          teamDSO: 42,
          teamPerformance: [],
          topAccountsPaid: [],
        }
      }

      // Get accounts managed by these account managers
      const teamAccounts = accounts.filter(
        (acc) =>
          acc.assignedAccountManagerId &&
          accountManagers.some((am) => am.id === acc.assignedAccountManagerId)
      )

      // Team collection MTD
      const teamCollectionMTD = teamAccounts.reduce(
        (sum, acc) => sum + (acc.lastPaymentAmount || 0),
        0
      )
      const teamMonthTarget = 20000000 // Mock target
      const teamAchievementPercent =
        (teamCollectionMTD / teamMonthTarget) * 100

      // Team DSO (mock)
      const teamDSO = 42

      // Team performance by account manager
      const teamPerformance = accountManagers.map((am) => {
        const amAccounts = teamAccounts.filter(
          (acc) => acc.assignedAccountManagerId === am.id
        )
        const amCollectionMTD = amAccounts.reduce(
          (sum, acc) => sum + (acc.lastPaymentAmount || 0),
          0
        )
        const amTarget = accountManagers.length > 0 && teamAccounts.length > 0
          ? (teamMonthTarget / accountManagers.length) * (amAccounts.length / teamAccounts.length)
          : teamMonthTarget / Math.max(accountManagers.length, 1)
        const achievementPercent = amTarget > 0 ? (amCollectionMTD / amTarget) * 100 : 0

        return {
          accountManagerId: am.id,
          accountManagerName: am.name,
          collectionMTD: amCollectionMTD,
          accountCount: amAccounts.length,
          achievementPercent,
        }
      })

      // Get top accounts paid this month (from team accounts)
      const topAccountsPaid = getTopAccountsPaidThisMonth(teamAccounts, 10)

      return {
        teamCollectionMTD,
        teamMonthTarget,
        teamAchievementPercent,
        teamDSO,
        teamPerformance,
        topAccountsPaid,
      }
    },

    /**
     * Get executive dashboard data
     */
    async getExecutiveDashboard(): Promise<{
      totalOutstanding: number
      totalOverdue: number
      collectionMTD: number
      monthTarget: number
      achievementPercent: number
      dsoActual: number
      dsoTarget: number
      accountDistribution: {
        byRiskTier: Record<string, number>
        byLoarCategory: Record<string, number>
        bySegment: Record<string, number>
      }
      loarSummary: {
        oneYearCount: number
        oneYearAmount: number
        twoYearCount: number
        twoYearAmount: number
      }
      topAccounts: Account[]
      performanceTrends: {
        date: string
        collection: number
        overdue: number
      }[]
    }> {
      await simulateDelay()

      // Total outstanding and overdue
      const totalOutstanding = accounts.reduce(
        (sum, acc) => sum + acc.totalOutstanding,
        0
      )
      const totalOverdue = accounts.reduce(
        (sum, acc) => sum + acc.overdueAmount,
        0
      )

      // Collection MTD
      const collectionMTD = accounts.reduce(
        (sum, acc) => sum + (acc.lastPaymentAmount || 0),
        0
      )
      const monthTarget = 100000000 // Mock target
      const achievementPercent = (collectionMTD / monthTarget) * 100

      // DSO metrics (mock)
      const dsoActual = 48
      const dsoTarget = 35

      // Account distribution
      const byRiskTier: Record<string, number> = {}
      const byLoarCategory: Record<string, number> = {}
      const bySegment: Record<string, number> = {}

      accounts.forEach((acc) => {
        byRiskTier[acc.riskTier] = (byRiskTier[acc.riskTier] || 0) + 1
        byLoarCategory[acc.loarCategory] =
          (byLoarCategory[acc.loarCategory] || 0) + 1
        const segment = acc.corporation?.segment || 'UNKNOWN'
        bySegment[segment] = (bySegment[segment] || 0) + 1
      })

      // LOAR summary
      const loarOneYear = accounts.filter(
        (acc) => acc.loarCategory === 'LOAR_1_YEAR'
      )
      const loarTwoYear = accounts.filter(
        (acc) => acc.loarCategory === 'LOAR_2_YEAR'
      )

      const loarSummary = {
        oneYearCount: loarOneYear.length,
        oneYearAmount: loarOneYear.reduce((sum, acc) => sum + acc.overdueAmount, 0),
        twoYearCount: loarTwoYear.length,
        twoYearAmount: loarTwoYear.reduce((sum, acc) => sum + acc.overdueAmount, 0),
      }

      // Top accounts by overdue amount
      const topAccounts = accounts
        .sort((a, b) => b.overdueAmount - a.overdueAmount)
        .slice(0, 10)

      // Performance trends (mock data for last 7 days)
      const performanceTrends = Array.from({ length: 7 }, (_, i) => {
        const date = new Date()
        date.setDate(date.getDate() - (6 - i))
        return {
          date: date.toISOString().split('T')[0],
          collection: Math.random() * 5000000 + 2000000,
          overdue: Math.random() * 3000000 + 1000000,
        }
      })

      return {
        totalOutstanding,
        totalOverdue,
        collectionMTD,
        monthTarget,
        achievementPercent,
        dsoActual,
        dsoTarget,
        accountDistribution: {
          byRiskTier,
          byLoarCategory,
          bySegment,
        },
        loarSummary,
        topAccounts,
        performanceTrends,
      }
    },

    /**
     * Get account manager dashboard data
     */
    async getAccountManagerDashboard(userId: number): Promise<{
      kpis: {
        dso: number
        dsoTarget: number
        dsoTrend: number // Percentage change vs last month
        dqRate: number // Percentage of accounts past 90 days due
        dqRateTrend: number // Percentage change vs last month
        arDqRate: number // Percentage of AR that is delinquent
        arDqRateTrend: number // Percentage change vs last month
      }
      historicalAR: Array<{ month: string; value: number }>
      historicalBilled: Array<{ month: string; value: number }>
      historicalPayment: Array<{ month: string; value: number }>
      portfolioSummary: {
        active: { count: number; balance: number }
        historic: { count: number; balance: number }
        delinquent: { count: number; balance: number }
      }
      agingBreakdown: Array<{
        bucket: string
        accountCount: number
        totalAR: number
        percentageOfTotal: number
      }>
      topDelinquentAccounts: Array<{
        rank: number
        faid: string
        accountName: string
        corporationName: string
        segment: string
        totalAR: number
        delinquentAR: number
        dpd: number
        agingBucket: string
        assignedCollectorName: string
      }>
      topAccountsPaid: Array<{
        companyName: string
        faid: string
        payment: number
        paymentDate: string
      }>
      churnData: {
        monthlyTrend: Array<{ month: string; churn: number; termination: number; disconnection: number }>
        churn: {
          count: number
          arValue: number
          momChange: number
          topAccounts: Array<{ accountName: string; tribe: string; ar: number }>
        }
        termination: {
          count: number
          arValue: number
          momChange: number
          topAccounts: Array<{ accountName: string; tribe: string; ar: number }>
        }
        disconnection: {
          count: number
          arValue: number
          momChange: number
          topAccounts: Array<{ accountName: string; tribe: string; ar: number; daysDisconnected: number }>
        }
      }
    }> {
      await simulateDelay()

      // Validate user
      const accountManager = users.find((u) => u.id === userId)
      if (!accountManager || accountManager.role !== 'ACCOUNT_MANAGER') {
        throw new Error('User is not an Account Manager')
      }

      // Get account manager's assigned accounts
      const managerAccounts = accounts.filter(
        (acc) => acc.assignedAccountManagerId === userId
      )

      // If no accounts assigned, return empty but valid structure
      if (managerAccounts.length === 0) {
        console.warn(`No accounts found for Account Manager ${userId}`)
      }

      // Calculate DSO (Days Sales Outstanding) - mock calculation
      const totalAR = managerAccounts.reduce((sum, acc) => sum + (acc.totalOutstanding || 0), 0)
      const monthlyBilling = totalAR * 0.15 // Assume monthly billing is ~15% of total AR
      const dsoActual = monthlyBilling > 0 ? (totalAR / monthlyBilling) * 30 : 0
      const dsoTarget = 45 // Target DSO
      const dsoTrend = -2.5 // Mock: 2.5% improvement vs last month

      // Calculate DQ Rate (90DPD) - percentage of accounts past 90 days due
      const activeAccounts = managerAccounts.filter((acc) => acc.status === 'ACTIVE')
      const accounts90DPD = activeAccounts.filter((acc) => (acc.daysPastDue || 0) >= 90)
      const dqRate = activeAccounts.length > 0 ? (accounts90DPD.length / activeAccounts.length) * 100 : 0
      const dqRateTrend = 1.2 // Mock: 1.2% increase vs last month

      // Calculate AR DQ Rate - percentage of AR that is delinquent
      const totalDelinquentAR = managerAccounts.reduce((sum, acc) => sum + (acc.overdueAmount || 0), 0)
      const arDqRate = totalAR > 0 ? (totalDelinquentAR / totalAR) * 100 : 0
      const arDqRateTrend = -0.8 // Mock: 0.8% improvement vs last month

      // Generate last 12 months of historical data
      const months: Array<{ month: string; value: number }> = []
      const now = new Date()
      for (let i = 11; i >= 0; i--) {
        const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
        const monthStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
        months.push({ month: monthStr, value: 0 })
      }

      // Historical AR - aggregate from all accounts
      const historicalAR = months.map((m, idx) => {
        // Use deterministic variation based on month for consistency
        const seed = (userId * 1000 + idx) % 1000
        const variation = 0.7 + (seed / 1000) * 0.6 // 70% to 130%
        return {
          ...m,
          value: totalAR * variation,
        }
      })

      // Historical Billed - mock monthly billing data
      const historicalBilled = months.map((m, idx) => {
        const seed = (userId * 2000 + idx) % 1000
        const variation = 0.8 + (seed / 1000) * 0.4 // 80% to 120%
        return {
          ...m,
          value: totalAR * 0.15 * variation, // Monthly billing ~15% of total AR
        }
      })

      // Historical Payment - mock payment data
      // Ensure payments always occur with realistic variation
      // Use a minimum base amount to ensure payments are never 0
      const basePaymentAmount = totalAR > 0 ? totalAR : 10000000 // Fallback to 10M if no AR
      const historicalPayment = months.map((m, idx) => {
        const seed = (userId * 3000 + idx) % 1000
        // Use different base rates for older vs recent months, but always have payments
        // Recent months (last 6) have higher payment rates
        const baseRate = idx >= 6 ? 0.12 : 0.08 // 12% for recent, 8% for older months
        const variation = 0.6 + (seed / 1000) * 0.8 // 60% to 140% variation
        const calculatedValue = basePaymentAmount * baseRate * variation
        // Ensure value is never 0 - add minimum floor
        const minPayment = 100000 // Minimum 100K per month
        return {
          ...m,
          value: Math.max(calculatedValue, minPayment), // Always have payments, with variation, minimum floor
        }
      })

      // Portfolio Summary
      const activeAccountsList = managerAccounts.filter((acc) => acc.status === 'ACTIVE')
      const historicAccountsList = managerAccounts.filter(
        (acc) => acc.status === 'CLOSED' || acc.status === 'INACTIVE'
      )
      const delinquentAccountsList = activeAccountsList.filter((acc) => (acc.daysPastDue || 0) >= 90)

      const portfolioSummary = {
        active: {
          count: activeAccountsList.length,
          balance: activeAccountsList.reduce((sum, acc) => sum + (acc.totalOutstanding || 0), 0),
        },
        historic: {
          count: historicAccountsList.length,
          balance: historicAccountsList.reduce((sum, acc) => sum + (acc.totalOutstanding || 0), 0),
        },
        delinquent: {
          count: delinquentAccountsList.length,
          balance: delinquentAccountsList.reduce((sum, acc) => sum + (acc.overdueAmount || 0), 0),
        },
      }

      // Aging Breakdown
      const currentTo89 = activeAccountsList.filter((acc) => (acc.daysPastDue || 0) >= 0 && (acc.daysPastDue || 0) < 90)
      const dpd90To180 = activeAccountsList.filter((acc) => (acc.daysPastDue || 0) >= 90 && (acc.daysPastDue || 0) < 180)
      const dpd180To360 = activeAccountsList.filter((acc) => (acc.daysPastDue || 0) >= 180 && (acc.daysPastDue || 0) < 360)
      const loar1Year = activeAccountsList.filter(
        (acc) => acc.loarCategory === 'LOAR_1_YEAR' || ((acc.daysPastDue || 0) >= 361 && (acc.daysPastDue || 0) < 730)
      )
      const loar2Year = activeAccountsList.filter(
        (acc) => acc.loarCategory === 'LOAR_2_YEAR' || (acc.daysPastDue || 0) >= 731
      )

      const totalARForAging = activeAccountsList.reduce((sum, acc) => sum + (acc.totalOutstanding || 0), 0)

      const agingBreakdown = [
        {
          bucket: 'Current (0-89 DPD)',
          accountCount: currentTo89.length,
          totalAR: currentTo89.reduce((sum, acc) => sum + (acc.totalOutstanding || 0), 0),
          percentageOfTotal: totalARForAging > 0 ? (currentTo89.reduce((sum, acc) => sum + (acc.totalOutstanding || 0), 0) / totalARForAging) * 100 : 0,
        },
        {
          bucket: '90-180 DPD',
          accountCount: dpd90To180.length,
          totalAR: dpd90To180.reduce((sum, acc) => sum + (acc.overdueAmount || 0), 0),
          percentageOfTotal: totalARForAging > 0 ? (dpd90To180.reduce((sum, acc) => sum + (acc.overdueAmount || 0), 0) / totalARForAging) * 100 : 0,
        },
        {
          bucket: '180-360 DPD',
          accountCount: dpd180To360.length,
          totalAR: dpd180To360.reduce((sum, acc) => sum + (acc.overdueAmount || 0), 0),
          percentageOfTotal: totalARForAging > 0 ? (dpd180To360.reduce((sum, acc) => sum + (acc.overdueAmount || 0), 0) / totalARForAging) * 100 : 0,
        },
        {
          bucket: 'LOAR 1-Year (361-730 DPD)',
          accountCount: loar1Year.length,
          totalAR: loar1Year.reduce((sum, acc) => sum + (acc.overdueAmount || 0), 0),
          percentageOfTotal: totalARForAging > 0 ? (loar1Year.reduce((sum, acc) => sum + (acc.overdueAmount || 0), 0) / totalARForAging) * 100 : 0,
        },
        {
          bucket: 'LOAR 2-Year (731+ DPD)',
          accountCount: loar2Year.length,
          totalAR: loar2Year.reduce((sum, acc) => sum + (acc.overdueAmount || 0), 0),
          percentageOfTotal: totalARForAging > 0 ? (loar2Year.reduce((sum, acc) => sum + (acc.overdueAmount || 0), 0) / totalARForAging) * 100 : 0,
        },
      ]

      // Top 10 Delinquent Accounts
      const delinquentAccounts = activeAccountsList
        .filter((acc) => (acc.overdueAmount || 0) > 0)
        .sort((a, b) => (b.overdueAmount || 0) - (a.overdueAmount || 0))
        .slice(0, 10)
        .map((acc, idx) => {
          const collector = acc.assignedAnalystId
            ? users.find((u) => u.id === acc.assignedAnalystId)
            : null

          // Determine aging bucket
          const dpd = acc.daysPastDue || 0
          let agingBucket = 'Current'
          if (dpd >= 731) {
            agingBucket = 'LOAR 2-Year'
          } else if (dpd >= 361) {
            agingBucket = 'LOAR 1-Year'
          } else if (dpd >= 180) {
            agingBucket = '180-360 DPD'
          } else if (dpd >= 90) {
            agingBucket = '90-180 DPD'
          } else if (dpd >= 0) {
            agingBucket = 'Current'
          }

          return {
            rank: idx + 1,
            faid: acc.faid || 'UNKNOWN',
            accountName: acc.accountName || 'Unknown Account',
            corporationName: acc.corporation?.name || 'Unknown',
            segment: acc.corporation?.segment || 'UNKNOWN',
            totalAR: acc.totalOutstanding || 0,
            delinquentAR: acc.overdueAmount || 0,
            dpd: dpd,
            agingBucket,
            assignedCollectorName: collector?.name || 'Unassigned',
          }
        })

      // Generate Churn, Termination, and Disconnection data
      // Last 6 months of monthly trend data
      const nowForChurn = new Date()
      const last6Months: Array<{ month: string; churn: number; termination: number; disconnection: number }> = []
      for (let i = 5; i >= 0; i--) {
        const date = new Date(nowForChurn.getFullYear(), nowForChurn.getMonth() - i, 1)
        const monthStr = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
        const seed = (userId * 4000 + i) % 1000
        
        // Churn: Jul: 15M, Aug: 18M, Sep: 12M, Oct: 14M, Nov: 16M, Dec: 20M
        const churnValues = [15000000, 18000000, 12000000, 14000000, 16000000, 20000000]
        const churn = churnValues[i] || (15000000 + seed * 1000)
        
        // Termination: Jul: 8M, Aug: 10M, Sep: 7M, Oct: 9M, Nov: 11M, Dec: 12M
        const terminationValues = [8000000, 10000000, 7000000, 9000000, 11000000, 12000000]
        const termination = terminationValues[i] || (8000000 + seed * 500)
        
        // Disconnection: Jul: 25M, Aug: 22M, Sep: 28M, Oct: 20M, Nov: 24M, Dec: 30M
        const disconnectionValues = [25000000, 22000000, 28000000, 20000000, 24000000, 30000000]
        const disconnection = disconnectionValues[i] || (25000000 + seed * 2000)
        
        last6Months.push({ month: monthStr, churn, termination, disconnection })
      }
      
      // Calculate totals and MOM changes
      const currentMonthChurn = last6Months[last6Months.length - 1]?.churn || 0
      const previousMonthChurn = last6Months[last6Months.length - 2]?.churn || 0
      const churnMomChange = previousMonthChurn > 0 ? ((currentMonthChurn - previousMonthChurn) / previousMonthChurn) * 100 : 0
      
      const currentMonthTermination = last6Months[last6Months.length - 1]?.termination || 0
      const previousMonthTermination = last6Months[last6Months.length - 2]?.termination || 0
      const terminationMomChange = previousMonthTermination > 0 ? ((currentMonthTermination - previousMonthTermination) / previousMonthTermination) * 100 : 0
      
      const currentMonthDisconnection = last6Months[last6Months.length - 1]?.disconnection || 0
      const previousMonthDisconnection = last6Months[last6Months.length - 2]?.disconnection || 0
      const disconnectionMomChange = previousMonthDisconnection > 0 ? ((currentMonthDisconnection - previousMonthDisconnection) / previousMonthDisconnection) * 100 : 0
      
      // Top Churn Accounts
      const topChurnAccounts = [
        { accountName: 'Globe Fintech Inc', tribe: 'KA', ar: 4200000 },
        { accountName: 'Tech Solutions Corp', tribe: 'SV', ar: 3800000 },
        { accountName: 'Manila Industries', tribe: 'KA', ar: 3100000 },
        { accountName: 'Pacific Trading', tribe: 'OMNI', ar: 2500000 },
        { accountName: 'Metro Services', tribe: 'EV & LGU', ar: 2000000 },
      ]
      
      // Top Terminations
      const topTerminations = [
        { accountName: 'Delinquent Corp', tribe: 'KA', ar: 5500000 },
        { accountName: 'Non-Payer Inc', tribe: 'SV', ar: 4200000 },
        { accountName: 'Default Holdings', tribe: 'KA', ar: 3800000 },
        { accountName: 'Overdue LLC', tribe: 'OMNI', ar: 2900000 },
        { accountName: 'Suspended Co', tribe: 'GOV', ar: 2100000 },
      ]
      
      // Top Disconnections
      const topDisconnections = [
        { accountName: 'Pending Payment Corp', tribe: 'KA', ar: 8200000, daysDisconnected: 45 },
        { accountName: 'Under Review Inc', tribe: 'SV', ar: 6500000, daysDisconnected: 30 },
        { accountName: 'Dispute Holdings', tribe: 'KA', ar: 5100000, daysDisconnected: 60 },
        { accountName: 'Temp Suspend LLC', tribe: 'EV & LGU', ar: 4200000, daysDisconnected: 15 },
        { accountName: 'Payment Delay Co', tribe: 'OMNI', ar: 3800000, daysDisconnected: 22 },
      ]
      
      const churnData = {
        monthlyTrend: last6Months,
        churn: {
          count: 45, // Mock count
          arValue: topChurnAccounts.reduce((sum, acc) => sum + acc.ar, 0),
          momChange: churnMomChange,
          topAccounts: topChurnAccounts,
        },
        termination: {
          count: 28, // Mock count
          arValue: topTerminations.reduce((sum, acc) => sum + acc.ar, 0),
          momChange: terminationMomChange,
          topAccounts: topTerminations,
        },
        disconnection: {
          count: 62, // Mock count
          arValue: topDisconnections.reduce((sum, acc) => sum + acc.ar, 0),
          momChange: disconnectionMomChange,
          topAccounts: topDisconnections,
        },
      }

      // Ensure all values are valid numbers (not NaN or undefined)
      const result = {
        kpis: {
          dso: isNaN(dsoActual) ? 0 : dsoActual,
          dsoTarget: dsoTarget,
          dsoTrend: isNaN(dsoTrend) ? 0 : dsoTrend,
          dqRate: isNaN(dqRate) ? 0 : dqRate,
          dqRateTrend: isNaN(dqRateTrend) ? 0 : dqRateTrend,
          arDqRate: isNaN(arDqRate) ? 0 : arDqRate,
          arDqRateTrend: isNaN(arDqRateTrend) ? 0 : arDqRateTrend,
        },
        historicalAR: historicalAR || [],
        historicalBilled: historicalBilled || [],
        historicalPayment: historicalPayment || [],
        portfolioSummary: portfolioSummary || {
          active: { count: 0, balance: 0 },
          historic: { count: 0, balance: 0 },
          delinquent: { count: 0, balance: 0 },
        },
        agingBreakdown: agingBreakdown || [],
        topDelinquentAccounts: delinquentAccounts || [],
        topAccountsPaid: getTopAccountsPaidThisMonth(managerAccounts, 10),
        churnData: churnData,
      }

      console.log('Account Manager Dashboard result:', {
        userId,
        managerAccountsCount: managerAccounts.length,
        totalAR,
        hasKpis: !!result.kpis,
        hasHistoricalAR: result.historicalAR.length > 0,
        hasHistoricalPayment: result.historicalPayment.length > 0,
        historicalPaymentSample: result.historicalPayment.slice(0, 3).map(p => ({ month: p.month, value: p.value })),
        hasPortfolioSummary: !!result.portfolioSummary,
        hasAgingBreakdown: result.agingBreakdown.length > 0,
        topDelinquentCount: result.topDelinquentAccounts.length,
      })

      return result
    },
  },

  // ==========================================================================
  // TARGETS
  // ==========================================================================

  targets: {
    /**
     * Get all targets, optionally filtered by month
     */
    async getAll(month?: string): Promise<CollectorTarget[]> {
      await simulateDelay()

      let filtered = [...targets]

      if (month) {
        filtered = filtered.filter((t) => t.target_month === month)
      }

      return filtered
    },

    /**
     * Get targets for a specific collector
     */
    async getByCollector(collectorId: string): Promise<CollectorTarget[]> {
      await simulateDelay()

      return targets.filter((t) => t.collector_id === collectorId)
    },

    /**
     * Get targets for a specific team
     */
    async getByTeam(teamId: string): Promise<CollectorTarget[]> {
      await simulateDelay()

      return targets.filter((t) => t.team_id === teamId)
    },

    /**
     * Create a new target
     */
    async create(
      target: Omit<CollectorTarget, 'target_id' | 'created_at' | 'updated_at'>
    ): Promise<CollectorTarget> {
      await simulateDelay()

      const newTarget: CollectorTarget = {
        ...target,
        target_id: String(Math.max(...targets.map((t) => parseInt(t.target_id)), 0) + 1),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }

      targets.push(newTarget)
      return newTarget
    },

    /**
     * Update an existing target
     */
    async update(
      targetId: string,
      data: Partial<Omit<CollectorTarget, 'target_id' | 'created_at' | 'created_by'>>
    ): Promise<CollectorTarget> {
      await simulateDelay()

      const target = targets.find((t) => t.target_id === targetId)
      if (!target) {
        throw new Error(`Target with id ${targetId} not found`)
      }

      if (target.status === 'LOCKED') {
        throw new Error('Cannot update locked target')
      }

      Object.assign(target, data, {
        updated_at: new Date().toISOString(),
      })

      return target
    },

    /**
     * Delete a draft target
     */
    async delete(targetId: string): Promise<void> {
      await simulateDelay()

      const target = targets.find((t) => t.target_id === targetId)
      if (!target) {
        throw new Error(`Target with id ${targetId} not found`)
      }

      if (target.status !== 'DRAFT') {
        throw new Error('Can only delete draft targets')
      }

      const index = targets.indexOf(target)
      targets.splice(index, 1)
    },

    /**
     * Bulk upload targets from CSV records
     */
    async bulkUpload(
      records: Array<{
        collector_email: string
        target_month: string
        collection_target: number
        dso_target: number
        contact_rate_target: number
        ptp_rate_target: number
        ptp_kept_rate_target: number
      }>,
      createdBy: string
    ): Promise<{ created: number; errors: Array<{ row: number; message: string }> }> {
      await simulateDelay()

      const errors: Array<{ row: number; message: string }> = []
      let created = 0

      for (let i = 0; i < records.length; i++) {
        const record = records[i]

        // Validate collector email
        const collector = users.find((u) => u.email === record.collector_email && u.role === 'ANALYST')
        if (!collector) {
          errors.push({ row: i + 2, message: `Collector not found: ${record.collector_email}` })
          continue
        }

        // Validate month format
        if (!/^\d{4}-\d{2}$/.test(record.target_month)) {
          errors.push({ row: i + 2, message: `Invalid month format: ${record.target_month}` })
          continue
        }

        // Validate rates (0-100)
        if (
          record.contact_rate_target < 0 ||
          record.contact_rate_target > 100 ||
          record.ptp_rate_target < 0 ||
          record.ptp_rate_target > 100 ||
          record.ptp_kept_rate_target < 0 ||
          record.ptp_kept_rate_target > 100
        ) {
          errors.push({ row: i + 2, message: 'Rate targets must be between 0 and 100' })
          continue
        }

        // Check if target already exists
        const existing = targets.find(
          (t) => t.collector_id === String(collector.id) && t.target_month === record.target_month
        )
        if (existing) {
          errors.push({
            row: i + 2,
            message: `Target already exists for ${collector.name} in ${record.target_month}`,
          })
          continue
        }

        // Get team info
        const team = users.find((u) => u.teamId === collector.teamId && u.role === 'LEAD')
        const teamName = team ? `Team ${team.name}` : 'Unknown Team'

        // Create target
        const newTarget: CollectorTarget = {
          target_id: String(Math.max(...targets.map((t) => parseInt(t.target_id)), 0) + 1 + created),
          collector_id: String(collector.id),
          collector_name: collector.name,
          team_id: String(collector.teamId || ''),
          team_name: teamName,
          target_month: record.target_month,
          collection_target: record.collection_target,
          dso_target: record.dso_target,
          contact_rate_target: record.contact_rate_target,
          ptp_rate_target: record.ptp_rate_target,
          ptp_kept_rate_target: record.ptp_kept_rate_target,
          status: 'DRAFT',
          created_by: createdBy,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }

        targets.push(newTarget)
        created++
      }

      return { created, errors }
    },

    /**
     * Publish all draft targets for a month
     */
    async publish(month: string): Promise<number> {
      await simulateDelay()

      const draftTargets = targets.filter((t) => t.target_month === month && t.status === 'DRAFT')
      draftTargets.forEach((t) => {
        t.status = 'PUBLISHED'
        t.updated_at = new Date().toISOString()
      })

      return draftTargets.length
    },

    /**
     * Lock targets for a month (no more edits allowed)
     */
    async lock(month: string): Promise<number> {
      await simulateDelay()

      const targetsToLock = targets.filter(
        (t) => t.target_month === month && (t.status === 'DRAFT' || t.status === 'PUBLISHED')
      )
      targetsToLock.forEach((t) => {
        t.status = 'LOCKED'
        t.updated_at = new Date().toISOString()
      })

      return targetsToLock.length
    },

    /**
     * Get CSV template for target upload
     */
    async getTemplate(): Promise<string> {
      await simulateDelay()

      // Return CSV header row
      return 'collector_email,target_month,collection_target,dso_target,contact_rate_target,ptp_rate_target,ptp_kept_rate_target'
    },

    /**
     * Get achievement data (actual vs target) for a month
     */
    async getAchievement(month: string): Promise<{
      overallAchievement: number
      onTrack: number
      atRisk: number
      belowTarget: number
      achievements: TargetAchievement[]
    }> {
      await simulateDelay()

      const monthTargets = targets.filter((t) => t.target_month === month && t.status !== 'DRAFT')
      const achievements: TargetAchievement[] = []

      for (const target of monthTargets) {
        // Mock actual data - in real app, this would come from actual collection data
        const collector = users.find((u) => u.id === parseInt(target.collector_id))
        if (!collector) continue

        // Get collector's accounts
        const collectorAccounts = accounts.filter((acc) => acc.assignedAnalystId === collector.id)

        // Mock actual collection (sum of last payments)
        const actualAmount = collectorAccounts.reduce((sum, acc) => sum + (acc.lastPaymentAmount || 0), 0)
        const achievementPercent = target.collection_target > 0 
          ? (actualAmount / target.collection_target) * 100 
          : 0

        // Mock DSO (days since last payment)
        const dsoActual = collectorAccounts.length > 0
          ? Math.floor(Math.random() * 20) + 25 // Mock: 25-45 days
          : 0

        // Mock contact rate
        const collectorActivities = activities.filter(
          (act) => act.accountId && collectorAccounts.some((acc) => acc.id === act.accountId)
        )
        const contactActivities = collectorActivities.filter((act) =>
          ['CALL', 'EMAIL', 'VISIT', 'MEETING'].includes(act.activityType)
        )
        const contactRateActual = collectorActivities.length > 0
          ? (contactActivities.length / collectorActivities.length) * 100
          : 0

        // Mock PTP rate
        const collectorPtps = ptps.filter(
          (ptp) => ptp.accountId && collectorAccounts.some((acc) => acc.id === ptp.accountId)
        )
        const ptpRateActual = collectorAccounts.length > 0
          ? (collectorPtps.length / collectorAccounts.length) * 100
          : 0

        // Mock PTP kept rate
        const fulfilledPtps = collectorPtps.filter((ptp) => ptp.status === 'FULFILLED').length
        const ptpKeptRateActual = collectorPtps.length > 0
          ? (fulfilledPtps / collectorPtps.length) * 100
          : 0

        // Determine status
        let status: 'ON_TRACK' | 'AT_RISK' | 'BELOW_TARGET'
        if (achievementPercent >= 90) {
          status = 'ON_TRACK'
        } else if (achievementPercent >= 70) {
          status = 'AT_RISK'
        } else {
          status = 'BELOW_TARGET'
        }

        achievements.push({
          collector_id: target.collector_id,
          collector_name: target.collector_name,
          team_id: target.team_id,
          team_name: target.team_name,
          target_amount: target.collection_target,
          actual_amount: actualAmount,
          achievement_percent: achievementPercent,
          status,
          dso_target: target.dso_target,
          dso_actual: dsoActual,
          contact_rate_target: target.contact_rate_target,
          contact_rate_actual: contactRateActual,
          ptp_rate_target: target.ptp_rate_target,
          ptp_rate_actual: ptpRateActual,
          ptp_kept_rate_target: target.ptp_kept_rate_target,
          ptp_kept_rate_actual: ptpKeptRateActual,
        })
      }

      // Calculate summary
      const overallAchievement =
        achievements.length > 0
          ? achievements.reduce((sum, a) => sum + a.achievement_percent, 0) / achievements.length
          : 0
      const onTrack = achievements.filter((a) => a.status === 'ON_TRACK').length
      const atRisk = achievements.filter((a) => a.status === 'AT_RISK').length
      const belowTarget = achievements.filter((a) => a.status === 'BELOW_TARGET').length

      return {
        overallAchievement,
        onTrack,
        atRisk,
        belowTarget,
        achievements,
      }
    },
  },

  // ==========================================================================
  // USERS
  // ==========================================================================

  users: {
    /**
     * Get all users with optional filters
     */
    async getAll(filters: {
      role?: UserRole
      teamId?: string
      clusterId?: string
      isActive?: boolean
      search?: string
    } & PaginationParams & SortParams = {}): Promise<ListResponse<UserManagement>> {
      await simulateDelay()

      // Convert existing users to UserManagement format
      let filtered = users.map((u) => ({
        user_id: String(u.id),
        email: u.email,
        full_name: u.name,
        role: u.role,
        team_id: u.teamId ? String(u.teamId) : undefined,
        manager_id: undefined, // Not in existing data
        cluster_id: u.clusterId ? String(u.clusterId) : undefined,
        avatar_url: undefined, // Not in existing data
        is_active: u.isActive,
        last_login_at: u.lastLoginAt,
        created_at: u.createdAt,
        updated_at: u.updatedAt,
      }))

      // Apply filters
      if (filters.role) {
        filtered = filtered.filter((u) => u.role === filters.role)
      }

      if (filters.teamId) {
        filtered = filtered.filter((u) => u.team_id === filters.teamId)
      }

      if (filters.clusterId) {
        filtered = filtered.filter((u) => u.cluster_id === filters.clusterId)
      }

      if (filters.isActive !== undefined) {
        filtered = filtered.filter((u) => u.is_active === filters.isActive)
      }

      if (filters.search) {
        const searchLower = filters.search.toLowerCase()
        filtered = filtered.filter(
          (u) =>
            u.email.toLowerCase().includes(searchLower) ||
            u.full_name.toLowerCase().includes(searchLower)
        )
      }

      // Sorting
      if (filters.sortBy) {
        filtered.sort((a, b) => {
          const aVal = (a as Record<string, unknown>)[filters.sortBy!]
          const bVal = (b as Record<string, unknown>)[filters.sortBy!]
          const order = filters.sortOrder === 'desc' ? -1 : 1

          if (aVal === bVal) return 0
          if (aVal < bVal) return -1 * order
          return 1 * order
        })
      }

      // Paginate
      const page = filters.page || 1
      const pageSize = filters.pageSize || 20
      return paginate(filtered, page, pageSize)
    },

    /**
     * Get single user by ID
     */
    async getById(userId: string): Promise<UserManagement | null> {
      await simulateDelay()

      const user = users.find((u) => String(u.id) === userId)
      if (!user) return null

      return {
        user_id: String(user.id),
        email: user.email,
        full_name: user.name,
        role: user.role,
        team_id: user.teamId ? String(user.teamId) : undefined,
        manager_id: undefined,
        cluster_id: user.clusterId ? String(user.clusterId) : undefined,
        avatar_url: undefined,
        is_active: user.isActive,
        last_login_at: user.lastLoginAt,
        created_at: user.createdAt,
        updated_at: user.updatedAt,
      }
    },

    /**
     * Get all users with specific role
     */
    async getByRole(role: UserRole): Promise<UserManagement[]> {
      await simulateDelay()

      return users
        .filter((u) => u.role === role)
        .map((u) => ({
          user_id: String(u.id),
          email: u.email,
          full_name: u.name,
          role: u.role,
          team_id: u.teamId ? String(u.teamId) : undefined,
          manager_id: undefined,
          cluster_id: u.clusterId ? String(u.clusterId) : undefined,
          avatar_url: undefined,
          is_active: u.isActive,
          last_login_at: u.lastLoginAt,
          created_at: u.createdAt,
          updated_at: u.updatedAt,
        }))
    },

    /**
     * Get all users in a team
     */
    async getByTeam(teamId: string): Promise<UserManagement[]> {
      await simulateDelay()

      return users
        .filter((u) => u.teamId && String(u.teamId) === teamId)
        .map((u) => ({
          user_id: String(u.id),
          email: u.email,
          full_name: u.name,
          role: u.role,
          team_id: u.teamId ? String(u.teamId) : undefined,
          manager_id: undefined,
          cluster_id: u.clusterId ? String(u.clusterId) : undefined,
          avatar_url: undefined,
          is_active: u.isActive,
          last_login_at: u.lastLoginAt,
          created_at: u.createdAt,
          updated_at: u.updatedAt,
        }))
    },

    /**
     * Get all users in a cluster
     */
    async getByCluster(clusterId: string): Promise<UserManagement[]> {
      await simulateDelay()

      return users
        .filter((u) => u.clusterId && String(u.clusterId) === clusterId)
        .map((u) => ({
          user_id: String(u.id),
          email: u.email,
          full_name: u.name,
          role: u.role,
          team_id: u.teamId ? String(u.teamId) : undefined,
          manager_id: undefined,
          cluster_id: u.clusterId ? String(u.clusterId) : undefined,
          avatar_url: undefined,
          is_active: u.isActive,
          last_login_at: u.lastLoginAt,
          created_at: u.createdAt,
          updated_at: u.updatedAt,
        }))
    },

    /**
     * Get users who can be managers
     */
    async getManagers(): Promise<UserManagement[]> {
      await simulateDelay()

      // Roles that can be managers: LEAD, INDUSTRY_HEAD, SALES_CLUSTER_HEAD, COLLECTION_CLUSTER_HEAD
      const managerRoles: UserRole[] = [
        'LEAD',
        'INDUSTRY_HEAD',
        'SALES_CLUSTER_HEAD',
        'COLLECTION_CLUSTER_HEAD',
        'ACCOUNT_MANAGER',
      ]

      return users
        .filter((u) => managerRoles.includes(u.role) && u.isActive)
        .map((u) => ({
          user_id: String(u.id),
          email: u.email,
          full_name: u.name,
          role: u.role,
          team_id: u.teamId ? String(u.teamId) : undefined,
          manager_id: undefined,
          cluster_id: u.clusterId ? String(u.clusterId) : undefined,
          avatar_url: undefined,
          is_active: u.isActive,
          last_login_at: u.lastLoginAt,
          created_at: u.createdAt,
          updated_at: u.updatedAt,
        }))
    },

    /**
     * Create new user
     */
    async create(input: UserCreateInput): Promise<UserManagement> {
      await simulateDelay()

      // Check if email already exists
      const existingUser = users.find((u) => u.email === input.email)
      if (existingUser) {
        throw new Error(`User with email ${input.email} already exists`)
      }

      // Generate new user ID
      const newId = Math.max(...users.map((u) => u.id), 0) + 1
      const now = new Date().toISOString()

      // Create user in existing format (for compatibility)
      const newUser: User = {
        id: newId,
        email: input.email,
        name: input.full_name,
        role: input.role,
        teamId: input.team_id ? parseInt(input.team_id) : undefined,
        clusterId: input.cluster_id ? parseInt(input.cluster_id) : undefined,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      }

      users.push(newUser)

      // Return in UserManagement format
      return {
        user_id: String(newUser.id),
        email: newUser.email,
        full_name: newUser.name,
        role: newUser.role,
        team_id: newUser.teamId ? String(newUser.teamId) : undefined,
        manager_id: input.manager_id,
        cluster_id: newUser.clusterId ? String(newUser.clusterId) : undefined,
        avatar_url: undefined,
        is_active: newUser.isActive,
        last_login_at: undefined,
        created_at: newUser.createdAt,
        updated_at: newUser.updatedAt,
      }
    },

    /**
     * Update existing user
     */
    async update(userId: string, input: UserUpdateInput): Promise<UserManagement> {
      await simulateDelay()

      const user = users.find((u) => String(u.id) === userId)
      if (!user) {
        throw new Error(`User with id ${userId} not found`)
      }

      // Update fields
      if (input.full_name !== undefined) {
        user.name = input.full_name
      }

      if (input.role !== undefined) {
        user.role = input.role
      }

      if (input.team_id !== undefined) {
        user.teamId = input.team_id ? parseInt(input.team_id) : undefined
      }

      if (input.cluster_id !== undefined) {
        user.clusterId = input.cluster_id ? parseInt(input.cluster_id) : undefined
      }

      if (input.is_active !== undefined) {
        user.isActive = input.is_active
      }

      user.updatedAt = new Date().toISOString()

      // Return in UserManagement format
      return {
        user_id: String(user.id),
        email: user.email,
        full_name: user.name,
        role: user.role,
        team_id: user.teamId ? String(user.teamId) : undefined,
        manager_id: input.manager_id,
        cluster_id: user.clusterId ? String(user.clusterId) : undefined,
        avatar_url: undefined,
        is_active: user.isActive,
        last_login_at: user.lastLoginAt,
        created_at: user.createdAt,
        updated_at: user.updatedAt,
      }
    },

    /**
     * Soft delete by setting is_active to false
     */
    async deactivate(userId: string): Promise<UserManagement> {
      await simulateDelay()

      const user = users.find((u) => String(u.id) === userId)
      if (!user) {
        throw new Error(`User with id ${userId} not found`)
      }

      user.isActive = false
      user.updatedAt = new Date().toISOString()

      return {
        user_id: String(user.id),
        email: user.email,
        full_name: user.name,
        role: user.role,
        team_id: user.teamId ? String(user.teamId) : undefined,
        manager_id: undefined,
        cluster_id: user.clusterId ? String(user.clusterId) : undefined,
        avatar_url: undefined,
        is_active: false,
        last_login_at: user.lastLoginAt,
        created_at: user.createdAt,
        updated_at: user.updatedAt,
      }
    },

    /**
     * Reactivate user
     */
    async reactivate(userId: string): Promise<UserManagement> {
      await simulateDelay()

      const user = users.find((u) => String(u.id) === userId)
      if (!user) {
        throw new Error(`User with id ${userId} not found`)
      }

      user.isActive = true
      user.updatedAt = new Date().toISOString()

      return {
        user_id: String(user.id),
        email: user.email,
        full_name: user.name,
        role: user.role,
        team_id: user.teamId ? String(user.teamId) : undefined,
        manager_id: undefined,
        cluster_id: user.clusterId ? String(user.clusterId) : undefined,
        avatar_url: undefined,
        is_active: true,
        last_login_at: user.lastLoginAt,
        created_at: user.createdAt,
        updated_at: user.updatedAt,
      }
    },

    /**
     * Reset user password (mock)
     */
    async resetPassword(userId: string): Promise<{ message: string }> {
      await simulateDelay()

      const user = users.find((u) => String(u.id) === userId)
      if (!user) {
        throw new Error(`User with id ${userId} not found`)
      }

      // Mock password reset - in real app, this would send an email
      return {
        message: `Password reset email sent to ${user.email}`,
      }
    },
  },

  // ==========================================================================
  // TEAMS
  // ==========================================================================

  teams: {
    /**
     * Get all teams
     */
    async getAll(): Promise<TeamManagement[]> {
      await simulateDelay()

      // Derive teams from users (LEADs with teamId)
      const teamLeads = users.filter((u) => u.role === 'LEAD' && u.teamId)
      const teamsMap = new Map<number, TeamManagement>()

      for (const lead of teamLeads) {
        if (!lead.teamId) continue

        // Get team members (analysts in same team)
        const members = users.filter(
          (u) => u.teamId === lead.teamId && u.role === 'ANALYST'
        )

        // Determine segment focus (default to KEY_ACCOUNTS if not specified)
        // In real app, this would come from team data
        const segmentFocus: Segment = 'KEY_ACCOUNTS'

        teamsMap.set(lead.teamId, {
          team_id: String(lead.teamId),
          team_name: `Collection Team ${lead.teamId === 1 ? 'Alpha' : lead.teamId === 2 ? 'Beta' : `#${lead.teamId}`}`,
          team_lead_id: String(lead.id),
          team_lead_name: lead.name,
          segment_focus: segmentFocus,
          member_count: members.length,
          is_active: lead.isActive,
          created_at: lead.createdAt,
          updated_at: lead.updatedAt,
        })
      }

      return Array.from(teamsMap.values())
    },

    /**
     * Get single team by ID
     */
    async getById(teamId: string): Promise<TeamManagement | null> {
      await simulateDelay()

      const teamIdNum = parseInt(teamId)
      const lead = users.find((u) => u.role === 'LEAD' && u.teamId === teamIdNum)
      if (!lead) return null

      const members = users.filter(
        (u) => u.teamId === teamIdNum && u.role === 'ANALYST'
      )

      const segmentFocus: Segment = 'KEY_ACCOUNTS'

      return {
        team_id: String(lead.teamId),
        team_name: `Collection Team ${teamIdNum === 1 ? 'Alpha' : teamIdNum === 2 ? 'Beta' : `#${teamIdNum}`}`,
        team_lead_id: String(lead.id),
        team_lead_name: lead.name,
        segment_focus: segmentFocus,
        member_count: members.length,
        is_active: lead.isActive,
        created_at: lead.createdAt,
        updated_at: lead.updatedAt,
      }
    },

    /**
     * Get all members of a team
     */
    async getMembers(teamId: string): Promise<UserManagement[]> {
      await simulateDelay()

      const teamIdNum = parseInt(teamId)
      const teamMembers = users.filter(
        (u) => u.teamId === teamIdNum && (u.role === 'ANALYST' || u.role === 'LEAD')
      )

      return teamMembers.map((u) => ({
        user_id: String(u.id),
        email: u.email,
        full_name: u.name,
        role: u.role,
        team_id: u.teamId ? String(u.teamId) : undefined,
        manager_id: undefined,
        cluster_id: u.clusterId ? String(u.clusterId) : undefined,
        avatar_url: undefined,
        is_active: u.isActive,
        last_login_at: u.lastLoginAt,
        created_at: u.createdAt,
        updated_at: u.updatedAt,
      }))
    },

    /**
     * Get LEAD users not currently assigned to a team
     */
    async getAvailableLeads(): Promise<UserManagement[]> {
      await simulateDelay()

      const availableLeads = users.filter(
        (u) => u.role === 'LEAD' && !u.teamId && u.isActive
      )

      return availableLeads.map((u) => ({
        user_id: String(u.id),
        email: u.email,
        full_name: u.name,
        role: u.role,
        team_id: undefined,
        manager_id: undefined,
        cluster_id: u.clusterId ? String(u.clusterId) : undefined,
        avatar_url: undefined,
        is_active: u.isActive,
        last_login_at: u.lastLoginAt,
        created_at: u.createdAt,
        updated_at: u.updatedAt,
      }))
    },

    /**
     * Create new team
     */
    async create(input: TeamCreateInput): Promise<TeamManagement> {
      await simulateDelay()

      // Check if lead is already assigned to a team
      const lead = users.find((u) => String(u.id) === input.team_lead_id)
      if (!lead) {
        throw new Error(`Lead with id ${input.team_lead_id} not found`)
      }

      if (lead.role !== 'LEAD') {
        throw new Error(`User with id ${input.team_lead_id} is not a LEAD`)
      }

      if (lead.teamId) {
        throw new Error(`Lead is already assigned to team ${lead.teamId}`)
      }

      // Generate new team ID
      const existingTeamIds = users
        .filter((u) => u.teamId !== undefined)
        .map((u) => u.teamId!)
      const newTeamId = Math.max(...existingTeamIds, 0) + 1

      // Assign team to lead
      lead.teamId = newTeamId
      lead.updatedAt = new Date().toISOString()

      const now = new Date().toISOString()

      return {
        team_id: String(newTeamId),
        team_name: input.team_name,
        team_lead_id: input.team_lead_id,
        team_lead_name: lead.name,
        segment_focus: input.segment_focus,
        member_count: 0,
        is_active: true,
        created_at: now,
        updated_at: now,
      }
    },

    /**
     * Update team
     */
    async update(teamId: string, input: TeamUpdateInput): Promise<TeamManagement> {
      await simulateDelay()

      const teamIdNum = parseInt(teamId)
      const lead = users.find((u) => u.role === 'LEAD' && u.teamId === teamIdNum)
      if (!lead) {
        throw new Error(`Team with id ${teamId} not found`)
      }

      // Update team name (stored in lead's name or derived)
      // In real app, team name would be stored separately
      if (input.team_name) {
        // For mock, we'll just update the timestamp
        lead.updatedAt = new Date().toISOString()
      }

      // Update team lead if provided
      if (input.team_lead_id && input.team_lead_id !== String(lead.id)) {
        const newLead = users.find((u) => String(u.id) === input.team_lead_id)
        if (!newLead) {
          throw new Error(`Lead with id ${input.team_lead_id} not found`)
        }

        if (newLead.role !== 'LEAD') {
          throw new Error(`User with id ${input.team_lead_id} is not a LEAD`)
        }

        if (newLead.teamId && newLead.teamId !== teamIdNum) {
          throw new Error(`Lead is already assigned to another team`)
        }

        // Remove old lead's team assignment
        lead.teamId = undefined
        lead.updatedAt = new Date().toISOString()

        // Assign new lead to team
        newLead.teamId = teamIdNum
        newLead.updatedAt = new Date().toISOString()
      }

      // Update is_active (affects lead's isActive)
      if (input.is_active !== undefined) {
        lead.isActive = input.is_active
        lead.updatedAt = new Date().toISOString()
      }

      // Get updated team data
      const members = users.filter(
        (u) => u.teamId === teamIdNum && u.role === 'ANALYST'
      )

      const currentLead = users.find((u) => u.role === 'LEAD' && u.teamId === teamIdNum)
      if (!currentLead) {
        throw new Error(`Team lead not found for team ${teamId}`)
      }

      return {
        team_id: teamId,
        team_name: input.team_name || `Collection Team ${teamIdNum === 1 ? 'Alpha' : teamIdNum === 2 ? 'Beta' : `#${teamIdNum}`}`,
        team_lead_id: String(currentLead.id),
        team_lead_name: currentLead.name,
        segment_focus: input.segment_focus || 'KEY_ACCOUNTS',
        member_count: members.length,
        is_active: currentLead.isActive,
        created_at: currentLead.createdAt,
        updated_at: currentLead.updatedAt,
      }
    },

    /**
     * Soft delete team (deactivate)
     */
    async deactivate(teamId: string): Promise<TeamManagement> {
      await simulateDelay()

      const teamIdNum = parseInt(teamId)
      const lead = users.find((u) => u.role === 'LEAD' && u.teamId === teamIdNum)
      if (!lead) {
        throw new Error(`Team with id ${teamId} not found`)
      }

      // Deactivate lead (which deactivates the team)
      lead.isActive = false
      lead.updatedAt = new Date().toISOString()

      // Optionally deactivate all team members
      const members = users.filter(
        (u) => u.teamId === teamIdNum && u.role === 'ANALYST'
      )
      members.forEach((member) => {
        member.isActive = false
        member.updatedAt = new Date().toISOString()
      })

      return {
        team_id: teamId,
        team_name: `Collection Team ${teamIdNum === 1 ? 'Alpha' : teamIdNum === 2 ? 'Beta' : `#${teamIdNum}`}`,
        team_lead_id: String(lead.id),
        team_lead_name: lead.name,
        segment_focus: 'KEY_ACCOUNTS',
        member_count: members.length,
        is_active: false,
        created_at: lead.createdAt,
        updated_at: lead.updatedAt,
      }
    },

    /**
     * Add analyst to team
     */
    async addMember(teamId: string, userId: string): Promise<UserManagement> {
      await simulateDelay()

      const teamIdNum = parseInt(teamId)
      const team = users.find((u) => u.role === 'LEAD' && u.teamId === teamIdNum)
      if (!team) {
        throw new Error(`Team with id ${teamId} not found`)
      }

      const user = users.find((u) => String(u.id) === userId)
      if (!user) {
        throw new Error(`User with id ${userId} not found`)
      }

      if (user.role !== 'ANALYST') {
        throw new Error(`User with id ${userId} is not an ANALYST`)
      }

      if (user.teamId && user.teamId !== teamIdNum) {
        throw new Error(`User is already assigned to another team`)
      }

      // Assign user to team
      user.teamId = teamIdNum
      user.updatedAt = new Date().toISOString()

      return {
        user_id: String(user.id),
        email: user.email,
        full_name: user.name,
        role: user.role,
        team_id: String(user.teamId),
        manager_id: undefined,
        cluster_id: user.clusterId ? String(user.clusterId) : undefined,
        avatar_url: undefined,
        is_active: user.isActive,
        last_login_at: user.lastLoginAt,
        created_at: user.createdAt,
        updated_at: user.updatedAt,
      }
    },

    /**
     * Remove analyst from team
     */
    async removeMember(teamId: string, userId: string): Promise<void> {
      await simulateDelay()

      const teamIdNum = parseInt(teamId)
      const team = users.find((u) => u.role === 'LEAD' && u.teamId === teamIdNum)
      if (!team) {
        throw new Error(`Team with id ${teamId} not found`)
      }

      const user = users.find((u) => String(u.id) === userId)
      if (!user) {
        throw new Error(`User with id ${userId} not found`)
      }

      if (user.teamId !== teamIdNum) {
        throw new Error(`User is not a member of this team`)
      }

      // Remove user from team
      user.teamId = undefined
      user.updatedAt = new Date().toISOString()
    },
  },

  // ==========================================================================
  // CLUSTERS
  // ==========================================================================

  clusters: {
    /**
     * Get all clusters
     */
    async getAll(): Promise<ClusterManagement[]> {
      await simulateDelay()

      // Derive clusters from users (SALES_CLUSTER_HEAD and COLLECTION_CLUSTER_HEAD)
      const clusterHeads = users.filter(
        (u) =>
          (u.role === 'SALES_CLUSTER_HEAD' || u.role === 'COLLECTION_CLUSTER_HEAD') &&
          u.clusterId
      )
      const clustersMap = new Map<number, ClusterManagement>()

      for (const head of clusterHeads) {
        if (!head.clusterId) continue

        // Get cluster members (users in same cluster with roles INDUSTRY_HEAD or LEAD)
        const members = users.filter(
          (u) =>
            u.clusterId === head.clusterId &&
            (u.role === 'INDUSTRY_HEAD' || u.role === 'LEAD')
        )

        // Determine cluster type from head role
        const clusterType: ClusterType =
          head.role === 'SALES_CLUSTER_HEAD' ? 'SALES' : 'COLLECTION'

        clustersMap.set(head.clusterId, {
          cluster_id: String(head.clusterId),
          cluster_name: `${clusterType} Cluster ${head.clusterId === 1 ? 'Alpha' : head.clusterId === 2 ? 'Beta' : `#${head.clusterId}`}`,
          cluster_type: clusterType,
          cluster_head_id: String(head.id),
          cluster_head_name: head.name,
          member_count: members.length,
          is_active: head.isActive,
          created_at: head.createdAt,
          updated_at: head.updatedAt,
        })
      }

      return Array.from(clustersMap.values())
    },

    /**
     * Get single cluster by ID
     */
    async getById(clusterId: string): Promise<ClusterManagement | null> {
      await simulateDelay()

      const clusterIdNum = parseInt(clusterId)
      const head = users.find(
        (u) =>
          (u.role === 'SALES_CLUSTER_HEAD' || u.role === 'COLLECTION_CLUSTER_HEAD') &&
          u.clusterId === clusterIdNum
      )
      if (!head) return null

      const members = users.filter(
        (u) =>
          u.clusterId === clusterIdNum &&
          (u.role === 'INDUSTRY_HEAD' || u.role === 'LEAD')
      )

      const clusterType: ClusterType =
        head.role === 'SALES_CLUSTER_HEAD' ? 'SALES' : 'COLLECTION'

      return {
        cluster_id: String(head.clusterId),
        cluster_name: `${clusterType} Cluster ${clusterIdNum === 1 ? 'Alpha' : clusterIdNum === 2 ? 'Beta' : `#${clusterIdNum}`}`,
        cluster_type: clusterType,
        cluster_head_id: String(head.id),
        cluster_head_name: head.name,
        member_count: members.length,
        is_active: head.isActive,
        created_at: head.createdAt,
        updated_at: head.updatedAt,
      }
    },

    /**
     * Get clusters by type (SALES or COLLECTION)
     */
    async getByType(type: ClusterType): Promise<ClusterManagement[]> {
      await simulateDelay()

      const headRole =
        type === 'SALES' ? 'SALES_CLUSTER_HEAD' : 'COLLECTION_CLUSTER_HEAD'
      const clusterHeads = users.filter(
        (u) => u.role === headRole && u.clusterId
      )

      const clusters: ClusterManagement[] = []

      for (const head of clusterHeads) {
        if (!head.clusterId) continue

        const members = users.filter(
          (u) =>
            u.clusterId === head.clusterId &&
            (u.role === 'INDUSTRY_HEAD' || u.role === 'LEAD')
        )

        clusters.push({
          cluster_id: String(head.clusterId),
          cluster_name: `${type} Cluster ${head.clusterId === 1 ? 'Alpha' : head.clusterId === 2 ? 'Beta' : `#${head.clusterId}`}`,
          cluster_type: type,
          cluster_head_id: String(head.id),
          cluster_head_name: head.name,
          member_count: members.length,
          is_active: head.isActive,
          created_at: head.createdAt,
          updated_at: head.updatedAt,
        })
      }

      return clusters
    },

    /**
     * Get all members of a cluster
     */
    async getMembers(clusterId: string): Promise<ClusterMember[]> {
      await simulateDelay()

      const clusterIdNum = parseInt(clusterId)
      const clusterMembers = users.filter(
        (u) =>
          u.clusterId === clusterIdNum &&
          (u.role === 'INDUSTRY_HEAD' || u.role === 'LEAD')
      )

      return clusterMembers.map((u) => ({
        user_id: String(u.id),
        user_name: u.name,
        role: u.role,
        assigned_date: u.createdAt, // Use createdAt as assigned_date for mock
      }))
    },

    /**
     * Get available cluster heads for a cluster type
     */
    async getAvailableHeads(type: ClusterType): Promise<UserManagement[]> {
      await simulateDelay()

      const headRole =
        type === 'SALES' ? 'SALES_CLUSTER_HEAD' : 'COLLECTION_CLUSTER_HEAD'
      const availableHeads = users.filter(
        (u) => u.role === headRole && !u.clusterId && u.isActive
      )

      return availableHeads.map((u) => ({
        user_id: String(u.id),
        email: u.email,
        full_name: u.name,
        role: u.role,
        team_id: u.teamId ? String(u.teamId) : undefined,
        manager_id: undefined,
        cluster_id: undefined,
        avatar_url: undefined,
        is_active: u.isActive,
        last_login_at: u.lastLoginAt,
        created_at: u.createdAt,
        updated_at: u.updatedAt,
      }))
    },

    /**
     * Get users who can be added to a cluster (INDUSTRY_HEAD or LEAD not in any cluster)
     */
    async getAvailableMembers(type: ClusterType): Promise<UserManagement[]> {
      await simulateDelay()

      // For SALES clusters, available members are INDUSTRY_HEAD
      // For COLLECTION clusters, available members are LEAD
      const targetRole = type === 'SALES' ? 'INDUSTRY_HEAD' : 'LEAD'
      const availableMembers = users.filter(
        (u) => u.role === targetRole && !u.clusterId && u.isActive
      )

      return availableMembers.map((u) => ({
        user_id: String(u.id),
        email: u.email,
        full_name: u.name,
        role: u.role,
        team_id: u.teamId ? String(u.teamId) : undefined,
        manager_id: undefined,
        cluster_id: undefined,
        avatar_url: undefined,
        is_active: u.isActive,
        last_login_at: u.lastLoginAt,
        created_at: u.createdAt,
        updated_at: u.updatedAt,
      }))
    },

    /**
     * Create new cluster
     */
    async create(input: ClusterCreateInput): Promise<ClusterManagement> {
      await simulateDelay()

      // Check if cluster head exists and has correct role
      const head = users.find((u) => String(u.id) === input.cluster_head_id)
      if (!head) {
        throw new Error(`Cluster head with id ${input.cluster_head_id} not found`)
      }

      const expectedRole =
        input.cluster_type === 'SALES'
          ? 'SALES_CLUSTER_HEAD'
          : 'COLLECTION_CLUSTER_HEAD'
      if (head.role !== expectedRole) {
        throw new Error(
          `User with id ${input.cluster_head_id} is not a ${expectedRole}`
        )
      }

      if (head.clusterId) {
        throw new Error(
          `Cluster head is already assigned to cluster ${head.clusterId}`
        )
      }

      // Generate new cluster ID
      const existingClusterIds = users
        .filter((u) => u.clusterId !== undefined)
        .map((u) => u.clusterId!)
      const newClusterId = Math.max(...existingClusterIds, 0) + 1

      // Assign cluster to head
      head.clusterId = newClusterId
      head.updatedAt = new Date().toISOString()

      const now = new Date().toISOString()

      return {
        cluster_id: String(newClusterId),
        cluster_name: input.cluster_name,
        cluster_type: input.cluster_type,
        cluster_head_id: input.cluster_head_id,
        cluster_head_name: head.name,
        member_count: 0,
        is_active: true,
        created_at: now,
        updated_at: now,
      }
    },

    /**
     * Update cluster
     */
    async update(
      clusterId: string,
      input: ClusterUpdateInput
    ): Promise<ClusterManagement> {
      await simulateDelay()

      const clusterIdNum = parseInt(clusterId)
      const head = users.find(
        (u) =>
          (u.role === 'SALES_CLUSTER_HEAD' ||
            u.role === 'COLLECTION_CLUSTER_HEAD') &&
          u.clusterId === clusterIdNum
      )
      if (!head) {
        throw new Error(`Cluster with id ${clusterId} not found`)
      }

      // Update cluster head if provided
      if (input.cluster_head_id && input.cluster_head_id !== String(head.id)) {
        const newHead = users.find((u) => String(u.id) === input.cluster_head_id)
        if (!newHead) {
          throw new Error(`Cluster head with id ${input.cluster_head_id} not found`)
        }

        const expectedRole =
          head.role === 'SALES_CLUSTER_HEAD'
            ? 'SALES_CLUSTER_HEAD'
            : 'COLLECTION_CLUSTER_HEAD'
        if (newHead.role !== expectedRole) {
          throw new Error(
            `User with id ${input.cluster_head_id} is not a ${expectedRole}`
          )
        }

        if (newHead.clusterId && newHead.clusterId !== clusterIdNum) {
          throw new Error(
            `Cluster head is already assigned to another cluster`
          )
        }

        // Remove old head's cluster assignment
        head.clusterId = undefined
        head.updatedAt = new Date().toISOString()

        // Assign new head to cluster
        newHead.clusterId = clusterIdNum
        newHead.updatedAt = new Date().toISOString()
      }

      // Update is_active (affects head's isActive)
      if (input.is_active !== undefined) {
        head.isActive = input.is_active
        head.updatedAt = new Date().toISOString()
      }

      // Get updated cluster data
      const members = users.filter(
        (u) =>
          u.clusterId === clusterIdNum &&
          (u.role === 'INDUSTRY_HEAD' || u.role === 'LEAD')
      )

      const currentHead = users.find(
        (u) =>
          (u.role === 'SALES_CLUSTER_HEAD' ||
            u.role === 'COLLECTION_CLUSTER_HEAD') &&
          u.clusterId === clusterIdNum
      )
      if (!currentHead) {
        throw new Error(`Cluster head not found for cluster ${clusterId}`)
      }

      const clusterType: ClusterType =
        currentHead.role === 'SALES_CLUSTER_HEAD' ? 'SALES' : 'COLLECTION'

      return {
        cluster_id: clusterId,
        cluster_name:
          input.cluster_name ||
          `${clusterType} Cluster ${clusterIdNum === 1 ? 'Alpha' : clusterIdNum === 2 ? 'Beta' : `#${clusterIdNum}`}`,
        cluster_type: clusterType,
        cluster_head_id: String(currentHead.id),
        cluster_head_name: currentHead.name,
        member_count: members.length,
        is_active: currentHead.isActive,
        created_at: currentHead.createdAt,
        updated_at: currentHead.updatedAt,
      }
    },

    /**
     * Soft delete cluster (deactivate)
     */
    async deactivate(clusterId: string): Promise<ClusterManagement> {
      await simulateDelay()

      const clusterIdNum = parseInt(clusterId)
      const head = users.find(
        (u) =>
          (u.role === 'SALES_CLUSTER_HEAD' ||
            u.role === 'COLLECTION_CLUSTER_HEAD') &&
          u.clusterId === clusterIdNum
      )
      if (!head) {
        throw new Error(`Cluster with id ${clusterId} not found`)
      }

      // Deactivate head (which deactivates the cluster)
      head.isActive = false
      head.updatedAt = new Date().toISOString()

      // Optionally deactivate all cluster members
      const members = users.filter(
        (u) =>
          u.clusterId === clusterIdNum &&
          (u.role === 'INDUSTRY_HEAD' || u.role === 'LEAD')
      )
      members.forEach((member) => {
        member.isActive = false
        member.updatedAt = new Date().toISOString()
      })

      const clusterType: ClusterType =
        head.role === 'SALES_CLUSTER_HEAD' ? 'SALES' : 'COLLECTION'

      return {
        cluster_id: clusterId,
        cluster_name: `${clusterType} Cluster ${clusterIdNum === 1 ? 'Alpha' : clusterIdNum === 2 ? 'Beta' : `#${clusterIdNum}`}`,
        cluster_type: clusterType,
        cluster_head_id: String(head.id),
        cluster_head_name: head.name,
        member_count: members.length,
        is_active: false,
        created_at: head.createdAt,
        updated_at: head.updatedAt,
      }
    },

    /**
     * Add member to cluster
     */
    async addMember(
      clusterId: string,
      userId: string
    ): Promise<ClusterMember> {
      await simulateDelay()

      const clusterIdNum = parseInt(clusterId)
      const cluster = users.find(
        (u) =>
          (u.role === 'SALES_CLUSTER_HEAD' ||
            u.role === 'COLLECTION_CLUSTER_HEAD') &&
          u.clusterId === clusterIdNum
      )
      if (!cluster) {
        throw new Error(`Cluster with id ${clusterId} not found`)
      }

      const user = users.find((u) => String(u.id) === userId)
      if (!user) {
        throw new Error(`User with id ${userId} not found`)
      }

      // Determine expected role based on cluster type
      const clusterType: ClusterType =
        cluster.role === 'SALES_CLUSTER_HEAD' ? 'SALES' : 'COLLECTION'
      const expectedRole = clusterType === 'SALES' ? 'INDUSTRY_HEAD' : 'LEAD'

      if (user.role !== expectedRole) {
        throw new Error(
          `User with id ${userId} is not an ${expectedRole} (required for ${clusterType} cluster)`
        )
      }

      if (user.clusterId && user.clusterId !== clusterIdNum) {
        throw new Error(`User is already assigned to another cluster`)
      }

      // Assign user to cluster
      user.clusterId = clusterIdNum
      user.updatedAt = new Date().toISOString()

      return {
        user_id: String(user.id),
        user_name: user.name,
        role: user.role,
        assigned_date: new Date().toISOString(),
      }
    },

    /**
     * Remove member from cluster
     */
    async removeMember(clusterId: string, userId: string): Promise<void> {
      await simulateDelay()

      const clusterIdNum = parseInt(clusterId)
      const cluster = users.find(
        (u) =>
          (u.role === 'SALES_CLUSTER_HEAD' ||
            u.role === 'COLLECTION_CLUSTER_HEAD') &&
          u.clusterId === clusterIdNum
      )
      if (!cluster) {
        throw new Error(`Cluster with id ${clusterId} not found`)
      }

      const user = users.find((u) => String(u.id) === userId)
      if (!user) {
        throw new Error(`User with id ${userId} not found`)
      }

      if (user.clusterId !== clusterIdNum) {
        throw new Error(`User is not a member of this cluster`)
      }

      // Remove user from cluster
      user.clusterId = undefined
      user.updatedAt = new Date().toISOString()
    },
  },

  // ==========================================================================
  // AUDIT LOGS
  // ==========================================================================

  auditLogs: {
    /**
     * Get all audit logs with optional filters
     */
    async getAll(filters: {
      userId?: string
      action?: AuditActionType
      entityType?: EntityType
      dateFrom?: string
      dateTo?: string
      page?: number
      pageSize?: number
      sortBy?: string
      sortOrder?: 'asc' | 'desc'
    } = {}): Promise<ListResponse<AuditLog>> {
      await simulateDelay()

      let filtered = [...auditLogs]

      // Apply filters
      if (filters.userId) {
        filtered = filtered.filter((log) => String(log.userId) === filters.userId)
      }

      if (filters.action) {
        filtered = filtered.filter((log) => log.action === filters.action)
      }

      if (filters.entityType) {
        filtered = filtered.filter((log) => log.entityType === filters.entityType)
      }

      if (filters.dateFrom) {
        const fromDate = new Date(filters.dateFrom)
        fromDate.setHours(0, 0, 0, 0)
        filtered = filtered.filter((log) => new Date(log.timestamp) >= fromDate)
      }

      if (filters.dateTo) {
        const toDate = new Date(filters.dateTo)
        toDate.setHours(23, 59, 59, 999)
        filtered = filtered.filter((log) => new Date(log.timestamp) <= toDate)
      }

      // Sorting
      if (filters.sortBy) {
        filtered.sort((a, b) => {
          const aValue = (a as any)[filters.sortBy!]
          const bValue = (b as any)[filters.sortBy!]
          const order = filters.sortOrder === 'desc' ? -1 : 1

          if (aValue < bValue) return -1 * order
          if (aValue > bValue) return 1 * order
          return 0
        })
      } else {
        // Default sort by timestamp descending
        filtered.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      }

      // Pagination
      const page = filters.page || 1
      const pageSize = filters.pageSize || 20
      const startIndex = (page - 1) * pageSize
      const endIndex = startIndex + pageSize
      const paginated = filtered.slice(startIndex, endIndex)

      return {
        items: paginated,
        total: filtered.length,
        page,
        pageSize,
        totalPages: Math.ceil(filtered.length / pageSize),
      }
    },
  },

  // ==========================================================================
  // COLLECTION ASSISTANTS
  // ==========================================================================

  collectionAssistants: {
    /**
     * Get all Collection Assistants
     */
    async getAll(): Promise<UserManagement[]> {
      await simulateDelay()

      const assistants = users.filter((u) => u.role === 'COLLECTION_ASSISTANT')
      return assistants.map((u) => ({
        user_id: String(u.id),
        email: u.email,
        full_name: u.name,
        role: u.role,
        team_id: u.teamId ? String(u.teamId) : undefined,
        manager_id: undefined,
        cluster_id: u.clusterId ? String(u.clusterId) : undefined,
        avatar_url: undefined,
        is_active: u.isActive,
        last_login_at: u.lastLoginAt,
        created_at: u.createdAt,
        updated_at: u.updatedAt,
      }))
    },

    /**
     * Get assistants assigned to an analyst for a month
     */
    async getByAnalyst(
      analystId: string,
      month: string
    ): Promise<CollectionAssistantAssignment[]> {
      await simulateDelay()

      // Mock data - in real implementation, this would query the database
      const mockAssignments: CollectionAssistantAssignment[] = []

      // Find assistants assigned to this analyst for the given month
      // This is a simplified mock - in reality, you'd have assignment data
      const analyst = users.find((u) => String(u.id) === analystId && u.role === 'ANALYST')
      if (!analyst) {
        return []
      }

      // Return empty array for now - can be populated with mock data if needed
      return mockAssignments.filter(
        (a) => a.analyst_id === analystId && a.assignment_month === month && a.status === 'ACTIVE'
      )
    },

    /**
     * Get which analyst an assistant is assigned to
     */
    async getAssignment(
      assistantId: string,
      month: string
    ): Promise<CollectionAssistantAssignment | null> {
      await simulateDelay()

      // Mock data - in real implementation, this would query the database
      const mockAssignments: CollectionAssistantAssignment[] = []

      const assignment = mockAssignments.find(
        (a) => a.assistant_id === assistantId && a.assignment_month === month && a.status === 'ACTIVE'
      )

      return assignment || null
    },

    /**
     * Assign assistant to analyst
     */
    async assignToAnalyst(
      assistantId: string,
      analystId: string,
      month: string,
      createdBy: string
    ): Promise<CollectionAssistantAssignment> {
      await simulateDelay()

      const assistant = users.find((u) => String(u.id) === assistantId && u.role === 'COLLECTION_ASSISTANT')
      if (!assistant) {
        throw new Error(`Collection Assistant with id ${assistantId} not found`)
      }

      const analyst = users.find((u) => String(u.id) === analystId && u.role === 'ANALYST')
      if (!analyst) {
        throw new Error(`Analyst with id ${analystId} not found`)
      }

      const assignment: CollectionAssistantAssignment = {
        assignment_id: `CA-${Date.now()}`,
        assistant_id: assistantId,
        assistant_name: assistant.name,
        analyst_id: analystId,
        analyst_name: analyst.name,
        assignment_month: month,
        status: 'ACTIVE',
        created_by: createdBy,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }

      return assignment
    },

    /**
     * Remove assignment
     */
    async removeAssignment(assignmentId: string): Promise<void> {
      await simulateDelay()

      // In real implementation, this would mark the assignment as INACTIVE or delete it
      // For mock, we just simulate the delay
    },

    /**
     * Get unassigned assistants for a month
     */
    async getAvailable(month: string): Promise<UserManagement[]> {
      await simulateDelay()

      // Get all assistants
      const allAssistants = users.filter((u) => u.role === 'COLLECTION_ASSISTANT' && u.isActive)

      // In real implementation, you'd check which ones are already assigned for the month
      // For mock, return all active assistants
      return allAssistants.map((u) => ({
        user_id: String(u.id),
        email: u.email,
        full_name: u.name,
        role: u.role,
        team_id: u.teamId ? String(u.teamId) : undefined,
        manager_id: undefined,
        cluster_id: u.clusterId ? String(u.clusterId) : undefined,
        avatar_url: undefined,
        is_active: u.isActive,
        last_login_at: u.lastLoginAt,
        created_at: u.createdAt,
        updated_at: u.updatedAt,
      }))
    },
  },

  // ==========================================================================
  // ACCOUNT ASSIGNMENTS
  // ==========================================================================

  accountAssignments: {
    /**
     * Get accounts assigned to assistant
     */
    async getByAssistant(
      assistantId: string,
      month: string
    ): Promise<AccountAssignment[]> {
      await simulateDelay()

      // Mock data - in real implementation, this would query the database
      const mockAssignments: AccountAssignment[] = []

      return mockAssignments.filter(
        (a) => a.assigned_to === assistantId && a.assignment_month === month && a.status === 'ACTIVE'
      )
    },

    /**
     * Get all account assignments for analyst's portfolio
     */
    async getByAnalyst(
      analystId: string,
      month: string
    ): Promise<AccountAssignment[]> {
      await simulateDelay()

      // Get all accounts assigned to this analyst
      const analystAccounts = accounts.filter(
        (acc) => acc.assignedAnalystId && String(acc.assignedAnalystId) === analystId
      )

      // Convert to AccountAssignment format
      const assignments: AccountAssignment[] = analystAccounts.map((acc) => {
        const analyst = users.find((u) => u.id === acc.assignedAnalystId)
        const corp = corporations.find((c) => c.id === acc.corporationId)

        return {
          account_assignment_id: `AA-${acc.id}-${month}`,
          faid: acc.faid,
          account_name: acc.accountName,
          corp_id: corp?.corpId || '',
          segment: corp?.segment || 'KEY_ACCOUNTS',
          total_overdue: acc.overdueAmount,
          assigned_to: String(acc.assignedAnalystId || ''),
          assigned_to_name: analyst?.name || '',
          assigned_to_role: 'ANALYST',
          assigned_by: String(acc.assignedAnalystId || ''),
          assignment_month: month,
          status: 'ACTIVE',
          notes: acc.notes || '',
          created_at: acc.createdAt,
          updated_at: acc.updatedAt,
        }
      })

      return assignments.filter((a) => a.assignment_month === month)
    },

    /**
     * Get accounts not yet assigned to any assistant
     */
    async getUnassigned(
      analystId: string,
      month: string
    ): Promise<AccountAssignment[]> {
      await simulateDelay()

      // Get all accounts for this analyst
      const analystAccounts = accounts.filter(
        (acc) => acc.assignedAnalystId && String(acc.assignedAnalystId) === analystId
      )

      // In real implementation, you'd check which accounts are already assigned to assistants
      // For mock, return all analyst accounts as "unassigned"
      const corp = corporations.find((c) => c.id === analystAccounts[0]?.corporationId)
      const analyst = users.find((u) => String(u.id) === analystId)

      return analystAccounts.map((acc) => {
        const accountCorp = corporations.find((c) => c.id === acc.corporationId)
        return {
          account_assignment_id: `AA-${acc.id}-${month}`,
          faid: acc.faid,
          account_name: acc.accountName,
          corp_id: accountCorp?.corpId || '',
          segment: accountCorp?.segment || 'KEY_ACCOUNTS',
          total_overdue: acc.overdueAmount,
          assigned_to: String(acc.assignedAnalystId || ''),
          assigned_to_name: analyst?.name || '',
          assigned_to_role: 'ANALYST',
          assigned_by: String(acc.assignedAnalystId || ''),
          assignment_month: month,
          status: 'ACTIVE',
          notes: acc.notes || '',
          created_at: acc.createdAt,
          updated_at: acc.updatedAt,
        }
      })
    },

    /**
     * Get assignment summary stats
     */
    async getSummary(
      analystId: string,
      month: string
    ): Promise<{
      total_accounts: number
      assigned_to_assistants: number
      assigned_to_self: number
      unassigned: number
      total_overdue: number
    }> {
      await simulateDelay()

      const analystAccounts = accounts.filter(
        (acc) => acc.assignedAnalystId && String(acc.assignedAnalystId) === analystId
      )

      const totalOverdue = analystAccounts.reduce((sum, acc) => sum + acc.overdueAmount, 0)

      // In real implementation, you'd count actual assignments
      return {
        total_accounts: analystAccounts.length,
        assigned_to_assistants: 0, // Mock - would be calculated from actual assignments
        assigned_to_self: analystAccounts.length, // Mock - all assigned to self
        unassigned: 0, // Mock
        total_overdue: totalOverdue,
      }
    },

    /**
     * Assign single account to assistant
     */
    async assignAccount(
      faid: string,
      assistantId: string,
      analystId: string,
      month: string,
      notes?: string
    ): Promise<AccountAssignment> {
      await simulateDelay()

      const account = accounts.find((a) => a.faid === faid)
      if (!account) {
        throw new Error(`Account with FAID ${faid} not found`)
      }

      const assistant = users.find((u) => String(u.id) === assistantId && u.role === 'COLLECTION_ASSISTANT')
      if (!assistant) {
        throw new Error(`Collection Assistant with id ${assistantId} not found`)
      }

      const analyst = users.find((u) => String(u.id) === analystId && u.role === 'ANALYST')
      if (!analyst) {
        throw new Error(`Analyst with id ${analystId} not found`)
      }

      const corp = corporations.find((c) => c.id === account.corporationId)

      const assignment: AccountAssignment = {
        account_assignment_id: `AA-${Date.now()}`,
        faid: account.faid,
        account_name: account.accountName,
        corp_id: corp?.corpId || '',
        segment: corp?.segment || 'KEY_ACCOUNTS',
        total_overdue: account.overdueAmount,
        assigned_to: assistantId,
        assigned_to_name: assistant.name,
        assigned_to_role: 'COLLECTION_ASSISTANT',
        assigned_by: analystId,
        assignment_month: month,
        status: 'ACTIVE',
        notes: notes || '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }

      return assignment
    },

    /**
     * Analyst keeps account for self
     */
    async assignToSelf(
      faid: string,
      analystId: string,
      month: string
    ): Promise<AccountAssignment> {
      await simulateDelay()

      const account = accounts.find((a) => a.faid === faid)
      if (!account) {
        throw new Error(`Account with FAID ${faid} not found`)
      }

      const analyst = users.find((u) => String(u.id) === analystId && u.role === 'ANALYST')
      if (!analyst) {
        throw new Error(`Analyst with id ${analystId} not found`)
      }

      const corp = corporations.find((c) => c.id === account.corporationId)

      const assignment: AccountAssignment = {
        account_assignment_id: `AA-${Date.now()}`,
        faid: account.faid,
        account_name: account.accountName,
        corp_id: corp?.corpId || '',
        segment: corp?.segment || 'KEY_ACCOUNTS',
        total_overdue: account.overdueAmount,
        assigned_to: analystId,
        assigned_to_name: analyst.name,
        assigned_to_role: 'ANALYST',
        assigned_by: analystId,
        assignment_month: month,
        status: 'ACTIVE',
        notes: '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }

      return assignment
    },

    /**
     * Bulk assign multiple accounts
     */
    async bulkAssign(
      faids: string[],
      assistantId: string,
      analystId: string,
      month: string
    ): Promise<AccountAssignment[]> {
      await simulateDelay()

      const assignments: AccountAssignment[] = []

      for (const faid of faids) {
        try {
          const assignment = await this.assignAccount(faid, assistantId, analystId, month)
          assignments.push(assignment)
        } catch (error) {
          // Continue with other assignments even if one fails
          console.error(`Failed to assign account ${faid}:`, error)
        }
      }

      return assignments
    },

    /**
     * Upload assignments from CSV
     */
    async bulkUpload(
      records: AccountAssignmentUpload[],
      analystId: string,
      month: string
    ): Promise<{
      success: AccountAssignment[]
      errors: Array<{ faid: string; error: string }>
    }> {
      await simulateDelay()

      const success: AccountAssignment[] = []
      const errors: Array<{ faid: string; error: string }> = []

      for (const record of records) {
        try {
          const account = accounts.find((a) => a.faid === record.faid)
          if (!account) {
            errors.push({ faid: record.faid, error: 'Account not found' })
            continue
          }

          const assistant = users.find(
            (u) => u.email === record.assistant_email && u.role === 'COLLECTION_ASSISTANT'
          )
          if (!assistant) {
            errors.push({ faid: record.faid, error: 'Assistant not found' })
            continue
          }

          const assignment = await this.assignAccount(
            record.faid,
            String(assistant.id),
            analystId,
            month,
            record.notes
          )
          success.push(assignment)
        } catch (error) {
          errors.push({
            faid: record.faid,
            error: error instanceof Error ? error.message : 'Unknown error',
          })
        }
      }

      return { success, errors }
    },

    /**
     * Reassign to different assistant
     */
    async reassign(
      accountAssignmentId: string,
      newAssistantId: string
    ): Promise<AccountAssignment> {
      await simulateDelay()

      const assistant = users.find((u) => String(u.id) === newAssistantId && u.role === 'COLLECTION_ASSISTANT')
      if (!assistant) {
        throw new Error(`Collection Assistant with id ${newAssistantId} not found`)
      }

      // In real implementation, you'd fetch the existing assignment and update it
      // For mock, we'll simulate by finding the account from the assignment ID
      // Extract FAID from assignment ID (format: AA-{accountId}-{month})
      const parts = accountAssignmentId.split('-')
      if (parts.length < 2) {
        throw new Error(`Invalid assignment ID format: ${accountAssignmentId}`)
      }

      const accountId = parseInt(parts[1])
      const account = accounts.find((a) => a.id === accountId)
      if (!account) {
        throw new Error(`Account not found for assignment ${accountAssignmentId}`)
      }

      const analyst = users.find((u) => u.id === account.assignedAnalystId)
      if (!analyst) {
        throw new Error(`Analyst not found for account ${account.faid}`)
      }

      const corp = corporations.find((c) => c.id === account.corporationId)

      // Create updated assignment with new assistant
      const assignment: AccountAssignment = {
        account_assignment_id: accountAssignmentId,
        faid: account.faid,
        account_name: account.accountName,
        corp_id: corp?.corpId || '',
        segment: corp?.segment || 'KEY_ACCOUNTS',
        total_overdue: account.overdueAmount,
        assigned_to: newAssistantId,
        assigned_to_name: assistant.name,
        assigned_to_role: 'COLLECTION_ASSISTANT',
        assigned_by: String(account.assignedAnalystId || ''),
        assignment_month: parts.length > 2 ? parts.slice(2).join('-') : new Date().toISOString().slice(0, 7),
        status: 'REASSIGNED',
        notes: '',
        created_at: account.createdAt,
        updated_at: new Date().toISOString(),
      }

      return assignment
    },

    /**
     * Remove account assignment
     */
    async removeAssignment(accountAssignmentId: string): Promise<void> {
      await simulateDelay()

      // In real implementation, this would mark the assignment as COMPLETED or delete it
      // For mock, we just simulate the delay
    },

    /**
     * Download CSV template with analyst's accounts
     */
    async downloadTemplate(analystId: string, month: string): Promise<string> {
      await simulateDelay()

      const analystAccounts = accounts.filter(
        (acc) => acc.assignedAnalystId && String(acc.assignedAnalystId) === analystId
      )

      // Get current assignments
      const currentAssignments = await this.getByAnalyst(analystId, month)
      const assignmentMap = new Map(currentAssignments.map(a => [a.faid, a]))

      // Get assistants directly from users data (avoid circular reference)
      const assistantUsers = users.filter((u) => u.role === 'COLLECTION_ASSISTANT')
      const assistantIdMap = new Map(assistantUsers.map(u => [String(u.id), u.email]))

      // Generate CSV header
      const header = 'faid,account_name,segment,total_overdue,current_assigned_to,assistant_email,notes\n'

      // Generate instruction row
      const instructionRow = 'Instructions: Fill assistant_email with the email of the Collection Assistant. Leave empty to keep unassigned or assign to yourself.\n'

      // Generate CSV rows
      const rows = analystAccounts.map((acc) => {
        const corp = corporations.find((c) => c.id === acc.corporationId)
        const assignment = assignmentMap.get(acc.faid)
        const currentAssignedTo = assignment
          ? assignment.assigned_to_role === 'ANALYST' && assignment.assigned_to === analystId
            ? 'Self'
            : assignment.assigned_to_role === 'COLLECTION_ASSISTANT'
            ? assistantIdMap.get(assignment.assigned_to) || assignment.assigned_to_name
            : 'Unassigned'
          : 'Unassigned'

        // Escape quotes in account name
        const accountName = (acc.accountName || '').replace(/"/g, '""')
        const segment = (corp?.segment || 'KEY_ACCOUNTS').replace(/"/g, '""')
        const assignedTo = currentAssignedTo.replace(/"/g, '""')

        return `${acc.faid},"${accountName}","${segment}",${acc.overdueAmount},"${assignedTo}",,\n`
      }).join('')

      return header + instructionRow + rows
    },

    /**
     * Validate upload before processing
     */
    async validateUpload(
      records: AccountAssignmentUpload[],
      analystId: string
    ): Promise<{
      valid: AccountAssignmentUpload[]
      errors: Array<{ faid: string; error: string }>
    }> {
      await simulateDelay()

      const valid: AccountAssignmentUpload[] = []
      const errors: Array<{ faid: string; error: string }> = []

      for (const record of records) {
        // Validate FAID exists and belongs to analyst
        const account = accounts.find((a) => a.faid === record.faid)
        if (!account) {
          errors.push({ faid: record.faid, error: 'Account not found' })
          continue
        }

        if (String(account.assignedAnalystId) !== analystId) {
          errors.push({ faid: record.faid, error: 'Account does not belong to analyst' })
          continue
        }

        // Validate assistant email
        if (!record.assistant_email || !record.assistant_email.includes('@')) {
          errors.push({ faid: record.faid, error: 'Invalid assistant email' })
          continue
        }

        const assistant = users.find(
          (u) => u.email === record.assistant_email && u.role === 'COLLECTION_ASSISTANT'
        )
        if (!assistant) {
          errors.push({ faid: record.faid, error: 'Assistant not found' })
          continue
        }

        valid.push(record)
      }

      return { valid, errors }
    },
  },

  // ==========================================================================
  // TIME LOGS
  // ==========================================================================

  timeLogs: {
    // In-memory storage for time log entries (starts with mock data, can be modified)
    _entries: [...timeLogEntries],

    /**
     * Get all time log entries for a user on a specific date
     */
    async getByDate(userId: string, date: string): Promise<TimeLogEntry[]> {
      await simulateDelay()
      return this._entries.filter(
        (entry) => entry.user_id === userId && entry.log_date === date
      ).sort((a, b) => {
        // Sort by start time
        if (a.start_time < b.start_time) return -1
        if (a.start_time > b.start_time) return 1
        return 0
      })
    },

    /**
     * Get time log entries for a user within a date range
     */
    async getByDateRange(
      userId: string,
      startDate: string,
      endDate: string
    ): Promise<TimeLogEntry[]> {
      await simulateDelay()
      return this._entries.filter(
        (entry) =>
          entry.user_id === userId &&
          entry.log_date >= startDate &&
          entry.log_date <= endDate
      ).sort((a, b) => {
        // Sort by date, then start time
        if (a.log_date < b.log_date) return -1
        if (a.log_date > b.log_date) return 1
        if (a.start_time < b.start_time) return -1
        if (a.start_time > b.start_time) return 1
        return 0
      })
    },

    /**
     * Get time spent on a specific account for a month
     */
    async getByAccount(
      userId: string,
      faid: string,
      month: string
    ): Promise<TimeLogEntry[]> {
      await simulateDelay()
      return this._entries.filter(
        (entry) =>
          entry.user_id === userId &&
          entry.faid === faid &&
          entry.log_date.startsWith(month)
      ).sort((a, b) => {
        if (a.log_date < b.log_date) return -1
        if (a.log_date > b.log_date) return 1
        if (a.start_time < b.start_time) return -1
        if (a.start_time > b.start_time) return 1
        return 0
      })
    },

    /**
     * Get daily summary stats for a user on a date
     */
    async getDailySummary(userId: string, date: string): Promise<DailyTimeSummary | null> {
      await simulateDelay()
      const entries = await this.getByDate(userId, date)
      if (entries.length === 0) return null

      const totalMinutes = entries.reduce((sum, entry) => sum + entry.duration_minutes, 0)
      const productiveMinutes = entries
        .filter((e) => e.activity_type !== 'BREAK' && e.activity_type !== 'TRAINING')
        .reduce((sum, entry) => sum + entry.duration_minutes, 0)

      const accountsWorked = new Set(entries.filter((e) => e.faid).map((e) => e.faid)).size
      const callsMade = entries.filter(
        (e) => e.activity_type === 'CALL_ATTEMPT' || e.activity_type === 'CALL_CONNECTED'
      ).length
      const callsConnected = entries.filter((e) => e.activity_type === 'CALL_CONNECTED').length
      const emailsSent = entries.filter((e) => e.activity_type === 'EMAIL_SENT').length

      const user = users.find((u) => String(u.id) === userId)

      return {
        log_date: date,
        user_id: userId,
        total_hours: totalMinutes / 60,
        productive_hours: productiveMinutes / 60,
        accounts_worked: accountsWorked,
        calls_made: callsMade,
        calls_connected: callsConnected,
        emails_sent: emailsSent,
        entries: entries,
      }
    },

    /**
     * Get weekly summary for a user
     */
    async getWeeklySummary(
      userId: string,
      weekStartDate: string
    ): Promise<WeeklyTimeSummary | null> {
      await simulateDelay()
      // Will be populated with mock data
      return null
    },

    /**
     * Get monthly summary for a user
     */
    async getMonthlySummary(
      userId: string,
      month: string
    ): Promise<MonthlyTimeSummary | null> {
      await simulateDelay()
      // Will be populated with mock data
      return null
    },

    /**
     * Create a new time log entry
     */
    async create(entry: Omit<TimeLogEntry, 'entry_id' | 'created_at' | 'updated_at'>): Promise<TimeLogEntry> {
      await simulateDelay()
      const newEntry: TimeLogEntry = {
        ...entry,
        entry_id: `TL-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }
      this._entries.push(newEntry)
      return newEntry
    },

    /**
     * Update an existing time log entry
     */
    async update(
      entryId: string,
      data: Partial<Omit<TimeLogEntry, 'entry_id' | 'user_id' | 'created_at'>>): Promise<TimeLogEntry> {
      await simulateDelay()
      const index = this._entries.findIndex((e) => e.entry_id === entryId)
      if (index === -1) {
        throw new Error(`Time log entry with id ${entryId} not found`)
      }

      const updatedEntry: TimeLogEntry = {
        ...this._entries[index],
        ...data,
        updated_at: new Date().toISOString(),
      }
      this._entries[index] = updatedEntry
      return updatedEntry
    },

    /**
     * Delete a time log entry
     */
    async delete(entryId: string): Promise<void> {
      await simulateDelay()
      const index = this._entries.findIndex((e) => e.entry_id === entryId)
      if (index === -1) {
        throw new Error(`Time log entry with id ${entryId} not found`)
      }
      this._entries.splice(index, 1)
    },

    /**
     * Get currently running timer (if any)
     * A timer is active if it has start_time but end_time equals start_time (duration is 0)
     */
    async getActiveEntry(userId: string): Promise<TimeLogEntry | null> {
      await simulateDelay()
      const today = new Date().toISOString().split('T')[0]
      const activeEntry = this._entries.find(
        (entry) =>
          entry.user_id === userId &&
          entry.log_date === today &&
          entry.start_time === entry.end_time &&
          entry.duration_minutes === 0
      )
      return activeEntry || null
    },

    /**
     * Start a timer for an activity
     */
    async startTimer(
      userId: string,
      faid: string | null,
      activityType: TimeLogActivity
    ): Promise<TimeLogEntry> {
      await simulateDelay()
      const user = users.find((u) => String(u.id) === userId)
      if (!user) {
        throw new Error(`User with id ${userId} not found`)
      }

      const now = new Date()
      const startTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      const logDate = now.toISOString().split('T')[0]

      let accountName: string | undefined
      let corpId: string | undefined
      let corpName: string | undefined

      if (faid) {
        const account = accounts.find((a) => a.faid === faid)
        if (account) {
          accountName = account.accountName
          const corp = corporations.find((c) => c.id === account.corporationId)
          if (corp) {
            corpId = corp.corpId
            corpName = corp.name
          }
        }
      }

      const entry: TimeLogEntry = {
        entry_id: `TL-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        user_id: userId,
        user_name: user.name,
        log_date: logDate,
        faid: faid || null,
        account_name: accountName,
        corp_id: corpId,
        corp_name: corpName,
        activity_type: activityType,
        start_time: startTime,
        end_time: startTime, // Will be updated when stopped
        duration_minutes: 0,
        description: '',
        created_at: now.toISOString(),
        updated_at: now.toISOString(),
      }

      // Check if there's already an active timer and stop it first
      const activeTimer = await this.getActiveEntry(userId)
      if (activeTimer) {
        // Stop the previous timer
        await this.stopTimer(activeTimer.entry_id)
      }

      this._entries.push(entry)
      return entry
    },

    /**
     * Stop a running timer
     */
    async stopTimer(entryId: string): Promise<TimeLogEntry> {
      await simulateDelay()
      const index = this._entries.findIndex((e) => e.entry_id === entryId)
      if (index === -1) {
        throw new Error(`Time log entry with id ${entryId} not found`)
      }

      const entry = this._entries[index]
      const now = new Date()
      const endTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`

      // Calculate duration
      const [startHours, startMinutes] = entry.start_time.split(':').map(Number)
      const [endHours, endMinutes] = endTime.split(':').map(Number)
      const startTotal = startHours * 60 + startMinutes
      const endTotal = endHours * 60 + endMinutes
      const durationMinutes = endTotal - startTotal

      const updatedEntry: TimeLogEntry = {
        ...entry,
        end_time: endTime,
        duration_minutes: durationMinutes,
        updated_at: now.toISOString(),
      }

      this._entries[index] = updatedEntry
      return updatedEntry
    },

    /**
     * Analyst views their assistants' time logs for a date
     */
    async getAnalystTeamLogs(
      analystId: string,
      date: string
    ): Promise<TimeLogEntry[]> {
      await simulateDelay()
      // Will return all assistant logs for accounts assigned by this analyst
      return []
    },

    /**
     * Lead views team time logs for a date
     */
    async getTeamLogs(
      leadId: string,
      date: string
    ): Promise<TimeLogEntry[]> {
      await simulateDelay()
      // Will return all team member logs
      return []
    },
  },

  // ==========================================================================
  // ANALYST-ACCOUNT MANAGER ASSIGNMENTS
  // ==========================================================================

  analystAssignments: {
    /**
     * Get Account Managers assigned to an Analyst
     */
    async getAccountManagersByAnalyst(
      analystId: string,
      month: string
    ): Promise<AnalystAccountManagerAssignment[]> {
      await simulateDelay()
      return mockAnalystAssignments.filter(
        (a) => a.analyst_id === analystId && a.assignment_month === month && a.status === 'ACTIVE'
      )
    },

    /**
     * Get Analyst assigned to an Account Manager
     */
    async getAnalystByAccountManager(
      accountManagerId: string,
      month: string
    ): Promise<AnalystAccountManagerAssignment | null> {
      await simulateDelay()
      const assignment = mockAnalystAssignments.find(
        (a) => a.account_manager_id === accountManagerId && a.assignment_month === month && a.status === 'ACTIVE'
      )
      return assignment || null
    },

    /**
     * Create an assignment
     */
    async assign(
      analystId: string,
      accountManagerId: string,
      month: string,
      createdBy: string
    ): Promise<AnalystAccountManagerAssignment> {
      await simulateDelay()
      const analyst = users.find((u) => String(u.id) === analystId)
      const am = users.find((u) => String(u.id) === accountManagerId)
      
      if (!analyst || !am) {
        throw new Error('Analyst or Account Manager not found')
      }

      const assignment: AnalystAccountManagerAssignment = {
        assignment_id: `ASSIGN-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        analyst_id: analystId,
        analyst_name: analyst.name,
        account_manager_id: accountManagerId,
        account_manager_name: am.name,
        assignment_month: month,
        status: 'ACTIVE',
        created_by: createdBy,
        created_at: new Date().toISOString(),
      }

      mockAnalystAssignments.push(assignment)
      return assignment
    },

    /**
     * Remove an assignment
     */
    async remove(assignmentId: string): Promise<void> {
      await simulateDelay()
      const index = mockAnalystAssignments.findIndex((a) => a.assignment_id === assignmentId)
      if (index === -1) {
        throw new Error('Assignment not found')
      }
      mockAnalystAssignments[index].status = 'INACTIVE'
    },

    /**
     * Bulk assign multiple Account Managers to an Analyst
     */
    async bulkAssign(
      analystId: string,
      accountManagerIds: string[],
      month: string,
      createdBy: string
    ): Promise<AnalystAccountManagerAssignment[]> {
      await simulateDelay()
      const assignments: AnalystAccountManagerAssignment[] = []
      
      for (const amId of accountManagerIds) {
        // Check if assignment already exists
        const existing = mockAnalystAssignments.find(
          (a) => a.analyst_id === analystId && a.account_manager_id === amId && a.assignment_month === month
        )
        
        if (existing) {
          if (existing.status === 'INACTIVE') {
            existing.status = 'ACTIVE'
            assignments.push(existing)
          }
        } else {
          const assignment = await this.assign(analystId, amId, month, createdBy)
          assignments.push(assignment)
        }
      }
      
      return assignments
    },
  },

  // ==========================================================================
  // CHAT SYSTEM
  // ==========================================================================

  chats: {
    /**
     * Get all chats for a user
     */
    async getAll(userId: string): Promise<Chat[]> {
      await simulateDelay()
      return mockChats.filter((chat) =>
        chat.participants.some((p) => p.user_id === userId) && chat.status === 'ACTIVE'
      )
    },

    /**
     * Get single chat with participants
     */
    async getById(chatId: string): Promise<Chat | null> {
      await simulateDelay()
      return mockChats.find((c) => c.chat_id === chatId) || null
    },

    /**
     * Find existing direct chat or return null
     */
    async getDirectChat(userId1: string, userId2: string): Promise<Chat | null> {
      await simulateDelay()
      return mockChats.find(
        (chat) =>
          chat.chat_type === 'DIRECT' &&
          chat.participants.some((p) => p.user_id === userId1) &&
          chat.participants.some((p) => p.user_id === userId2) &&
          chat.status === 'ACTIVE'
      ) || null
    },

    /**
     * Create direct chat between two users
     */
    async createDirect(userId1: string, userId2: string, createdBy: string): Promise<Chat> {
      await simulateDelay()
      
      // Check if direct chat already exists
      const existing = await this.getDirectChat(userId1, userId2)
      if (existing) {
        return existing
      }

      const user1 = users.find((u) => String(u.id) === userId1)
      const user2 = users.find((u) => String(u.id) === userId2)
      
      if (!user1 || !user2) {
        throw new Error('Users not found')
      }

      const now = new Date().toISOString()
      const chat: Chat = {
        chat_id: `CHAT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        chat_type: 'DIRECT',
        chat_name: `${user1.name} & ${user2.name}`,
        participants: [
          {
            user_id: userId1,
            user_name: user1.name,
            role: user1.role,
            joined_at: now,
            last_read_at: now,
            is_admin: false,
          },
          {
            user_id: userId2,
            user_name: user2.name,
            role: user2.role,
            joined_at: now,
            last_read_at: now,
            is_admin: false,
          },
        ],
        created_by: createdBy,
        created_at: now,
        updated_at: now,
        last_message_at: now,
        status: 'ACTIVE',
      }

      mockChats.push(chat)
      return chat
    },

    /**
     * Create group chat
     */
    async createGroup(
      name: string,
      participantIds: string[],
      createdBy: string
    ): Promise<Chat> {
      await simulateDelay()
      
      if (participantIds.length < 2) {
        throw new Error('Group chat requires at least 2 participants')
      }

      const now = new Date().toISOString()
      const participants: ChatParticipant[] = participantIds.map((userId) => {
        const user = users.find((u) => String(u.id) === userId)
        if (!user) {
          throw new Error(`User ${userId} not found`)
        }
        return {
          user_id: userId,
          user_name: user.name,
          role: user.role,
          joined_at: now,
          last_read_at: now,
          is_admin: userId === createdBy,
        }
      })

      const chat: Chat = {
        chat_id: `CHAT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        chat_type: 'GROUP',
        chat_name: name,
        participants,
        created_by: createdBy,
        created_at: now,
        updated_at: now,
        last_message_at: now,
        status: 'ACTIVE',
      }

      mockChats.push(chat)
      return chat
    },

    /**
     * Create account-specific thread
     */
    async createAccountThread(
      faid: string,
      participantIds: string[],
      createdBy: string
    ): Promise<Chat> {
      await simulateDelay()
      
      const account = accounts.find((a) => a.faid === faid)
      if (!account) {
        throw new Error('Account not found')
      }

      const now = new Date().toISOString()
      const participants: ChatParticipant[] = participantIds.map((userId) => {
        const user = users.find((u) => String(u.id) === userId)
        if (!user) {
          throw new Error(`User ${userId} not found`)
        }
        return {
          user_id: userId,
          user_name: user.name,
          role: user.role,
          joined_at: now,
          last_read_at: now,
          is_admin: userId === createdBy,
        }
      })

      const chat: Chat = {
        chat_id: `CHAT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        chat_type: 'ACCOUNT_THREAD',
        chat_name: `Thread: ${account.accountName}`,
        participants,
        faid,
        account_name: account.accountName,
        created_by: createdBy,
        created_at: now,
        updated_at: now,
        last_message_at: now,
        status: 'ACTIVE',
      }

      mockChats.push(chat)
      return chat
    },

    /**
     * Add user to group chat
     */
    async addParticipant(chatId: string, userId: string, addedBy: string): Promise<Chat> {
      await simulateDelay()
      
      const chat = mockChats.find((c) => c.chat_id === chatId)
      if (!chat) {
        throw new Error('Chat not found')
      }

      if (chat.chat_type !== 'GROUP') {
        throw new Error('Can only add participants to group chats')
      }

      const user = users.find((u) => String(u.id) === userId)
      if (!user) {
        throw new Error('User not found')
      }

      // Check if user is already a participant
      if (chat.participants.some((p) => p.user_id === userId)) {
        return chat
      }

      chat.participants.push({
        user_id: userId,
        user_name: user.name,
        role: user.role,
        joined_at: new Date().toISOString(),
        last_read_at: new Date().toISOString(),
        is_admin: false,
      })

      chat.updated_at = new Date().toISOString()
      return chat
    },

    /**
     * Remove user from group chat
     */
    async removeParticipant(chatId: string, userId: string, removedBy: string): Promise<Chat> {
      await simulateDelay()
      
      const chat = mockChats.find((c) => c.chat_id === chatId)
      if (!chat) {
        throw new Error('Chat not found')
      }

      if (chat.chat_type !== 'GROUP') {
        throw new Error('Can only remove participants from group chats')
      }

      const index = chat.participants.findIndex((p) => p.user_id === userId)
      if (index === -1) {
        throw new Error('User is not a participant')
      }

      chat.participants.splice(index, 1)
      chat.updated_at = new Date().toISOString()
      return chat
    },

    /**
     * User leaves group chat
     */
    async leave(chatId: string, userId: string): Promise<void> {
      await simulateDelay()
      await this.removeParticipant(chatId, userId, userId)
    },

    /**
     * Archive chat for user
     */
    async archive(chatId: string, userId: string): Promise<Chat> {
      await simulateDelay()
      
      const chat = mockChats.find((c) => c.chat_id === chatId)
      if (!chat) {
        throw new Error('Chat not found')
      }

      // For direct chats, archive for both users
      if (chat.chat_type === 'DIRECT') {
        chat.status = 'ARCHIVED'
      } else {
        // For group chats, we could implement per-user archiving
        // For now, just archive the chat
        chat.status = 'ARCHIVED'
      }

      chat.updated_at = new Date().toISOString()
      return chat
    },

    /**
     * Get users this person can chat with based on permissions
     */
    async getAvailableContacts(userId: string): Promise<User[]> {
      await simulateDelay()
      const user = users.find((u) => String(u.id) === userId)
      if (!user) {
        return []
      }

      return getAvailableContactsForUser(user, users, mockAnalystAssignments)
    },
  },

  // ==========================================================================
  // CHAT MESSAGES
  // ==========================================================================

  messages: {
    /**
     * Get messages with pagination
     */
    async getByChatId(
      chatId: string,
      limit: number = 50,
      before?: string
    ): Promise<ChatMessage[]> {
      await simulateDelay()
      
      let chatMessages = mockMessages.filter((m) => m.chat_id === chatId)
      
      // Sort by created_at descending
      chatMessages.sort((a, b) => 
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )

      // If before is provided, get messages before that timestamp
      if (before) {
        chatMessages = chatMessages.filter((m) => m.created_at < before)
      }

      // Limit results
      return chatMessages.slice(0, limit).reverse() // Reverse to show oldest first
    },

    /**
     * Send message
     */
    async send(
      chatId: string,
      senderId: string,
      content: string,
      messageType: MessageType = 'TEXT',
      replyToId?: string
    ): Promise<ChatMessage> {
      await simulateDelay()
      
      const chat = mockChats.find((c) => c.chat_id === chatId)
      if (!chat) {
        throw new Error('Chat not found')
      }

      const sender = users.find((u) => String(u.id) === senderId)
      if (!sender) {
        throw new Error('Sender not found')
      }

      const now = new Date().toISOString()
      const message: ChatMessage = {
        message_id: `MSG-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        chat_id: chatId,
        sender_id: senderId,
        sender_name: sender.name,
        sender_role: sender.role,
        content,
        message_type: messageType,
        reply_to_message_id: replyToId,
        status: 'SENT',
        read_by: [senderId], // Sender has read their own message
        created_at: now,
      }

      mockMessages.push(message)
      
      // Update chat's last_message_at
      chat.last_message_at = now
      chat.updated_at = now

      // Create notifications for other participants
      chat.participants
        .filter((p) => p.user_id !== senderId)
        .forEach((participant) => {
          const notification: ChatNotification = {
            notification_id: `NOTIF-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            user_id: participant.user_id,
            chat_id: chatId,
            message_id: message.message_id,
            is_read: false,
            created_at: now,
          }
          mockNotifications.push(notification)
        })

      return message
    },

    /**
     * Mark all messages as read
     */
    async markAsRead(chatId: string, userId: string): Promise<void> {
      await simulateDelay()
      
      const unreadMessages = mockMessages.filter(
        (m) => m.chat_id === chatId && !m.read_by.includes(userId)
      )

      unreadMessages.forEach((message) => {
        if (!message.read_by.includes(userId)) {
          message.read_by.push(userId)
          message.status = 'READ'
        }
      })

      // Mark notifications as read
      mockNotifications
        .filter((n) => n.chat_id === chatId && n.user_id === userId && !n.is_read)
        .forEach((n) => {
          n.is_read = true
        })

      // Update participant's last_read_at
      const chat = mockChats.find((c) => c.chat_id === chatId)
      if (chat) {
        const participant = chat.participants.find((p) => p.user_id === userId)
        if (participant) {
          participant.last_read_at = new Date().toISOString()
        }
      }
    },

    /**
     * Delete own message
     */
    async delete(messageId: string, userId: string): Promise<void> {
      await simulateDelay()
      
      const index = mockMessages.findIndex((m) => m.message_id === messageId)
      if (index === -1) {
        throw new Error('Message not found')
      }

      const message = mockMessages[index]
      if (message.sender_id !== userId) {
        throw new Error('Can only delete own messages')
      }

      // Soft delete by replacing content
      message.content = '[Message deleted]'
      message.message_type = 'SYSTEM'
    },

    /**
     * Search messages across chats
     */
    async search(userId: string, query: string): Promise<ChatMessage[]> {
      await simulateDelay()
      
      // Get all chats user is part of
      const userChats = mockChats.filter((chat) =>
        chat.participants.some((p) => p.user_id === userId)
      )
      const chatIds = userChats.map((c) => c.chat_id)

      // Search in user's chats
      return mockMessages.filter(
        (m) =>
          chatIds.includes(m.chat_id) &&
          m.content.toLowerCase().includes(query.toLowerCase())
      )
    },
  },

  // ==========================================================================
  // BILLING REQUESTS
  // ==========================================================================

  billingRequests: {
    /**
     * Get all billing requests with optional filters
     */
    async getAll(filters: BillingRequestFilters = {}): Promise<ListResponse<BillingRequest>> {
      await simulateDelay()

      let filtered = [...mockBillingRequests]

      // Apply filters
      if (filters.search) {
        const searchLower = filters.search.toLowerCase()
        filtered = filtered.filter(
          (r) =>
            r.faid.toLowerCase().includes(searchLower) ||
            r.account_name.toLowerCase().includes(searchLower) ||
            r.request_id.toLowerCase().includes(searchLower)
        )
      }

      if (filters.request_type) {
        filtered = filtered.filter((r) => r.request_type === filters.request_type)
      }

      if (filters.status) {
        filtered = filtered.filter((r) => r.status === filters.status)
      }

      if (filters.priority) {
        filtered = filtered.filter((r) => r.priority === filters.priority)
      }

      if (filters.requested_by) {
        filtered = filtered.filter((r) => r.requested_by === filters.requested_by)
      }

      if (filters.assigned_to) {
        filtered = filtered.filter((r) => r.assigned_to === filters.assigned_to)
      }

      if (filters.requester_role) {
        filtered = filtered.filter((r) => r.requested_by_role === filters.requester_role)
      }

      if (filters.faid) {
        filtered = filtered.filter((r) => r.faid === filters.faid)
      }

      if (filters.date_from) {
        filtered = filtered.filter((r) => r.created_at >= filters.date_from!)
      }

      if (filters.date_to) {
        filtered = filtered.filter((r) => r.created_at <= filters.date_to!)
      }

      // Apply sorting
      if (filters.sortBy) {
        filtered.sort((a, b) => {
          const aVal = (a as any)[filters.sortBy!]
          const bVal = (b as any)[filters.sortBy!]
          const order = filters.sortOrder === 'desc' ? -1 : 1
          if (aVal < bVal) return -1 * order
          if (aVal > bVal) return 1 * order
          return 0
        })
      } else {
        // Default sort by created_at desc
        filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      }

      // Apply pagination
      const page = filters.page || 1
      const pageSize = filters.pageSize || 50
      const start = (page - 1) * pageSize
      const end = start + pageSize
      const paginated = filtered.slice(start, end)

      return {
        items: paginated,
        total: filtered.length,
        page,
        pageSize,
        totalPages: Math.ceil(filtered.length / pageSize),
      }
    },

    /**
     * Get single request by ID
     */
    async getById(requestId: string): Promise<BillingRequest | null> {
      await simulateDelay()
      return mockBillingRequests.find((r) => r.request_id === requestId) || null
    },

    /**
     * Get requests assigned to a specific billing analyst
     */
    async getIncoming(billingAnalystId: string): Promise<BillingRequest[]> {
      await simulateDelay()
      return mockBillingRequests.filter(
        (r) => r.assigned_to === billingAnalystId && (r.status === 'PENDING' || r.status === 'IN_PROGRESS')
      )
    },

    /**
     * Get all pending requests (for billing team)
     */
    async getPending(): Promise<BillingRequest[]> {
      await simulateDelay()
      return mockBillingRequests.filter((r) => r.status === 'PENDING')
    },

    /**
     * Get requests created by a user
     */
    async getByRequester(userId: string): Promise<BillingRequest[]> {
      await simulateDelay()
      return mockBillingRequests.filter((r) => r.requested_by === userId)
    },

    /**
     * Get requests for a specific account
     */
    async getByAccount(faid: string): Promise<BillingRequest[]> {
      await simulateDelay()
      return mockBillingRequests.filter((r) => r.faid === faid)
    },

    /**
     * Create a new billing request
     */
    async create(request: Omit<BillingRequest, 'request_id' | 'created_at' | 'updated_at'>): Promise<BillingRequest> {
      await simulateDelay()
      const newRequest: BillingRequest = {
        ...request,
        request_id: `REQ-${String(mockBillingRequests.length + 1).padStart(3, '0')}`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }
      mockBillingRequests.push(newRequest)
      return newRequest
    },

    /**
     * Assign request to a billing analyst
     */
    async assign(requestId: string, billingAnalystId: string): Promise<BillingRequest> {
      await simulateDelay()
      const request = mockBillingRequests.find((r) => r.request_id === requestId)
      if (!request) {
        throw new Error(`Request ${requestId} not found`)
      }

      const analyst = users.find((u) => String(u.id) === billingAnalystId)
      if (!analyst || analyst.role !== 'BILLING_ANALYST') {
        throw new Error(`User ${billingAnalystId} is not a billing analyst`)
      }

      request.assigned_to = billingAnalystId
      request.assigned_to_name = analyst.name
      request.updated_at = new Date().toISOString()

      return request
    },

    /**
     * Update request status
     */
    async updateStatus(
      requestId: string,
      status: BillingRequestStatus,
      notes?: string
    ): Promise<BillingRequest> {
      await simulateDelay()
      const request = mockBillingRequests.find((r) => r.request_id === requestId)
      if (!request) {
        throw new Error(`Request ${requestId} not found`)
      }

      request.status = status
      if (notes) {
        request.resolution_notes = notes
      }
      request.updated_at = new Date().toISOString()

      return request
    },

    /**
     * Resolve (complete) a request
     */
    async resolve(requestId: string, resolvedBy: string, notes: string): Promise<BillingRequest> {
      await simulateDelay()
      const request = mockBillingRequests.find((r) => r.request_id === requestId)
      if (!request) {
        throw new Error(`Request ${requestId} not found`)
      }

      const resolver = users.find((u) => String(u.id) === resolvedBy)
      const resolvedByName = resolver?.name || 'Unknown'

      request.status = 'COMPLETED'
      request.resolved_by = resolvedBy
      request.resolved_at = new Date().toISOString()
      request.resolution_notes = notes
      request.updated_at = new Date().toISOString()
      
      // Ensure request is assigned if not already
      if (!request.assigned_to) {
        request.assigned_to = resolvedBy
        request.assigned_to_name = resolvedByName
      }

      return request
    },

    /**
     * Reject a request
     */
    async reject(requestId: string, rejectedBy: string, notes: string): Promise<BillingRequest> {
      await simulateDelay()
      const request = mockBillingRequests.find((r) => r.request_id === requestId)
      if (!request) {
        throw new Error(`Request ${requestId} not found`)
      }

      const rejector = users.find((u) => String(u.id) === rejectedBy)
      const rejectedByName = rejector?.name || 'Unknown'

      request.status = 'REJECTED'
      request.resolved_by = rejectedBy
      request.resolved_at = new Date().toISOString()
      request.resolution_notes = notes
      request.updated_at = new Date().toISOString()
      
      // Ensure request is assigned if not already
      if (!request.assigned_to) {
        request.assigned_to = rejectedBy
        request.assigned_to_name = rejectedByName
      }

      return request
    },

    /**
     * Cancel a request
     */
    async cancel(requestId: string, cancelledBy: string): Promise<BillingRequest> {
      await simulateDelay()
      const request = mockBillingRequests.find((r) => r.request_id === requestId)
      if (!request) {
        throw new Error(`Request ${requestId} not found`)
      }

      request.status = 'CANCELLED'
      request.updated_at = new Date().toISOString()

      return request
    },

    /**
     * Add attachment to request
     */
    async addAttachment(requestId: string, attachment: RequestAttachment): Promise<BillingRequest> {
      await simulateDelay()
      const request = mockBillingRequests.find((r) => r.request_id === requestId)
      if (!request) {
        throw new Error(`Request ${requestId} not found`)
      }

      request.attachments.push(attachment)
      request.updated_at = new Date().toISOString()

      return request
    },

    /**
     * Remove attachment from request
     */
    async removeAttachment(requestId: string, attachmentId: string): Promise<BillingRequest> {
      await simulateDelay()
      const request = mockBillingRequests.find((r) => r.request_id === requestId)
      if (!request) {
        throw new Error(`Request ${requestId} not found`)
      }

      request.attachments = request.attachments.filter((a) => a.attachment_id !== attachmentId)
      request.updated_at = new Date().toISOString()

      return request
    },

    /**
     * Get request statistics
     */
    async getStats(dateRange?: { from: string; to: string }): Promise<BillingRequestStats> {
      await simulateDelay()

      let filtered = [...mockBillingRequests]

      if (dateRange) {
        filtered = filtered.filter(
          (r) => r.created_at >= dateRange.from && r.created_at <= dateRange.to
        )
      }

      const pending = filtered.filter((r) => r.status === 'PENDING').length
      const inProgress = filtered.filter((r) => r.status === 'IN_PROGRESS').length
      const urgent = filtered.filter((r) => r.priority === 'URGENT').length
      const today = new Date().toISOString().split('T')[0]
      const completedToday = filtered.filter(
        (r) => r.status === 'COMPLETED' && r.resolved_at && r.resolved_at.startsWith(today)
      ).length

      const byType: Record<BillingRequestType, number> = {
        RESEND_INVOICE: 0,
        UPDATE_BILLING_EMAIL: 0,
        UPDATE_BILLING_SPOC: 0,
        INCLUDE_FAID_TO_BILLING: 0,
        POST_PAYMENT: 0,
        ADJUST_PAYMENT: 0,
      }

      const byPriority: Record<BillingRequestPriority, number> = {
        LOW: 0,
        MEDIUM: 0,
        HIGH: 0,
        URGENT: 0,
      }

      filtered.forEach((r) => {
        byType[r.request_type] = (byType[r.request_type] || 0) + 1
        byPriority[r.priority] = (byPriority[r.priority] || 0) + 1
      })

      // Calculate average resolution time
      const completed = filtered.filter((r) => r.status === 'COMPLETED' && r.resolved_at)
      let avgResolutionTime = 0
      if (completed.length > 0) {
        const totalDays = completed.reduce((sum, r) => {
          const created = new Date(r.created_at)
          const resolved = new Date(r.resolved_at!)
          const days = (resolved.getTime() - created.getTime()) / (1000 * 60 * 60 * 24)
          return sum + days
        }, 0)
        avgResolutionTime = totalDays / completed.length
      }

      return {
        pending,
        in_progress: inProgress,
        urgent,
        completed_today: completedToday,
        total: filtered.length,
        by_type: byType,
        by_priority: byPriority,
        average_resolution_time: avgResolutionTime,
      }
    },

    /**
     * Get active requests (PENDING and IN_PROGRESS)
     */
    async getActive(userId: string, filters: BillingRequestFilters = {}): Promise<ListResponse<BillingRequest>> {
      await simulateDelay()
      
      let filtered = mockBillingRequests.filter(
        (r) => 
          (r.status === 'PENDING' || r.status === 'IN_PROGRESS') &&
          (r.assigned_to === userId || !r.assigned_to)
      )

      // Apply additional filters
      if (filters.status) {
        filtered = filtered.filter((r) => r.status === filters.status)
      }
      if (filters.request_type) {
        filtered = filtered.filter((r) => r.request_type === filters.request_type)
      }
      if (filters.priority) {
        filtered = filtered.filter((r) => r.priority === filters.priority)
      }

      // Sort by priority (URGENT first) then by created date
      filtered.sort((a, b) => {
        const priorityOrder: Record<BillingRequestPriority, number> = {
          URGENT: 0,
          HIGH: 1,
          MEDIUM: 2,
          LOW: 3,
        }
        const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority]
        if (priorityDiff !== 0) return priorityDiff
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      })

      return paginate(filtered, filters.page || 1, filters.pageSize || 50)
    },

    /**
     * Get archived requests (COMPLETED and REJECTED)
     */
    async getArchived(userId: string, filters: BillingRequestFilters = {}): Promise<ListResponse<BillingRequest>> {
      await simulateDelay()
      
      let filtered = mockBillingRequests.filter(
        (r) => 
          (r.status === 'COMPLETED' || r.status === 'REJECTED') &&
          r.assigned_to === userId
      )

      // Apply date range filter (default to last 30 days, including today)
      const dateFrom = filters.date_from || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      const dateTo = filters.date_to || new Date().toISOString().split('T')[0]
      filtered = filtered.filter((r) => {
        const resolvedDate = r.resolved_at || r.updated_at
        if (!resolvedDate) return false
        // Extract date part (YYYY-MM-DD) from ISO string for comparison
        const resolvedDateOnly = resolvedDate.split('T')[0]
        return resolvedDateOnly >= dateFrom && resolvedDateOnly <= dateTo
      })

      // Apply additional filters
      if (filters.status) {
        filtered = filtered.filter((r) => r.status === filters.status)
      }
      if (filters.request_type) {
        filtered = filtered.filter((r) => r.request_type === filters.request_type)
      }

      // Sort by resolved date descending
      filtered.sort((a, b) => {
        const aDate = a.resolved_at || a.updated_at
        const bDate = b.resolved_at || b.updated_at
        return new Date(bDate).getTime() - new Date(aDate).getTime()
      })

      return paginate(filtered, filters.page || 1, filters.pageSize || 50)
    },

    /**
     * Create notification for requestor when request is completed or rejected
     */
    async createNotification(notification: Omit<BillingRequestNotification, 'notification_id' | 'is_read' | 'created_at'>): Promise<BillingRequestNotification> {
      await simulateDelay()
      
      const newNotification: BillingRequestNotification = {
        ...notification,
        notification_id: `NOTIF-BR-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        is_read: false,
        created_at: new Date().toISOString(),
      }
      
      // Store in mock notifications array (would be in database in real app)
      // For now, we'll just return it - in a real app this would be stored and retrieved
      return newNotification
    },
  },

  // ==========================================================================
  // CHAT NOTIFICATIONS
  // ==========================================================================

  notifications: {
    /**
     * Get unread notification count per chat
     */
    async getUnread(userId: string): Promise<Record<string, number>> {
      await simulateDelay()
      
      const unread = mockNotifications.filter(
        (n) => n.user_id === userId && !n.is_read
      )

      const counts: Record<string, number> = {}
      unread.forEach((n) => {
        counts[n.chat_id] = (counts[n.chat_id] || 0) + 1
      })

      return counts
    },

    /**
     * Mark notification as read
     */
    async markRead(notificationId: string): Promise<void> {
      await simulateDelay()
      
      const notification = mockNotifications.find((n) => n.notification_id === notificationId)
      if (notification) {
        notification.is_read = true
      }
    },

    /**
     * Mark all notifications read for a chat
     */
    async markAllRead(userId: string, chatId: string): Promise<void> {
      await simulateDelay()
      
      mockNotifications
        .filter((n) => n.user_id === userId && n.chat_id === chatId && !n.is_read)
        .forEach((n) => {
          n.is_read = true
        })
    },
  },
}
