// TypeScript type definitions for RIFT B2B Collection System

// ============================================================================
// ENUMS
// ============================================================================

export type Segment = 
  | 'KEY_ACCOUNTS'
  | 'EMERGING_VERTICALS'
  | 'GOVERNMENT'
  | 'OMNI'

export type Product = 
  | 'MOBILE'
  | 'DATA'
  | 'ICT'

export type RiskTier = 
  | 'LOW'
  | 'MEDIUM'
  | 'HIGH'
  | 'CRITICAL'

export type LOARCategory = 
  | 'CURRENT'
  | 'LOAR_1_YEAR'
  | 'LOAR_2_YEAR'

export type ActivityType = 
  | 'CALL'
  | 'EMAIL'
  | 'SMS'
  | 'VISIT'
  | 'MEETING'
  | 'FOLLOW_UP'
  | 'DOCUMENT_REQUEST'
  | 'OTHER'

export type Outcome = 
  | 'PROMISE_TO_PAY'
  | 'PAYMENT_RECEIVED'
  | 'NO_RESPONSE'
  | 'DISPUTED'
  | 'ESCALATED'
  | 'RESOLVED'
  | 'FOLLOW_UP_REQUIRED'
  | 'OTHER'

export type UserRole =
  | 'ADMIN'
  | 'MANAGEMENT'
  | 'SALES_CLUSTER_HEAD'
  | 'COLLECTION_CLUSTER_HEAD'
  | 'COLLECTION_STRATEGY'
  | 'COLLECTION_STRATEGIST'
  | 'INDUSTRY_HEAD'
  | 'LEAD'
  | 'ACCOUNT_MANAGER'
  | 'ANALYST'
  | 'BILLING_ANALYST'
  | 'COLLECTION_ASSISTANT'

export type RequestType = 
  | 'CORRECT_EMAIL'
  | 'RESEND_BILL'
  | 'POST_PAYMENT'
  | 'REQUEST_INFO'
  | 'UPDATE_ACCOUNT'
  | 'PRIORITIZE_ACCOUNT'

export type RequestStatus = 
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'REJECTED'
  | 'CANCELLED'

// ============================================================================
// BILLING REQUEST TYPES
// ============================================================================

export type BillingRequestType = 
  | 'RESEND_INVOICE'
  | 'UPDATE_BILLING_EMAIL'
  | 'UPDATE_BILLING_SPOC'
  | 'INCLUDE_FAID_TO_BILLING'
  | 'POST_PAYMENT'
  | 'ADJUST_PAYMENT'

export type BillingRequestStatus = 
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'REJECTED'
  | 'CANCELLED'

export type BillingRequestPriority = 
  | 'LOW'
  | 'MEDIUM'
  | 'HIGH'
  | 'URGENT'

export interface RequestAttachment {
  attachment_id: string
  file_name: string
  file_type: 'IMAGE' | 'PDF'
  file_size: number // bytes
  file_url: string
  uploaded_by: string
  uploaded_at: string
}

export interface ResendInvoiceRequestData {
  invoice_number?: string
  billing_period: string // YYYY-MM
  delivery_method: 'EMAIL' | 'PRINT'
  recipient_email?: string
  reason: string
}

export interface UpdateBillingEmailRequestData {
  current_email: string
  new_email: string
  reason: string
}

export interface UpdateBillingSPOCRequestData {
  current_spoc_name: string
  current_spoc_email: string
  current_spoc_phone: string
  new_spoc_name: string
  new_spoc_email: string
  new_spoc_phone: string
  reason: string
}

export interface IncludeFAIDToBillingRequestData {
  parent_billing_account: string
  faids_to_include: string[]
  billing_arrangement: 'CONSOLIDATED' | 'SEPARATE'
  reason: string
}

export interface PostPaymentRequestData {
  payment_amount: number
  payment_date: string
  payment_reference: string
  payment_method: 'BANK_TRANSFER' | 'CHECK' | 'CASH' | 'ONLINE'
  bank_name?: string
  invoice_numbers?: string[]
  reason: string
}

export interface AdjustPaymentRequestData {
  original_payment_reference: string
  original_amount: number
  adjusted_amount: number
  adjustment_type: 'INCREASE' | 'DECREASE' | 'REVERSAL'
  affected_invoices: string[]
  reason: string
}

export type BillingRequestData = 
  | ResendInvoiceRequestData
  | UpdateBillingEmailRequestData
  | UpdateBillingSPOCRequestData
  | IncludeFAIDToBillingRequestData
  | PostPaymentRequestData
  | AdjustPaymentRequestData

export interface BillingRequest {
  request_id: string
  request_type: BillingRequestType
  faid: string
  account_name: string
  corp_id: string
  corp_name: string
  requested_by: string
  requested_by_name: string
  requested_by_role: UserRole
  assigned_to?: string
  assigned_to_name?: string
  priority: BillingRequestPriority
  status: BillingRequestStatus
  request_data: BillingRequestData
  attachments: RequestAttachment[]
  resolution_notes?: string
  resolved_by?: string
  resolved_at?: string
  created_at: string
  updated_at: string
}

export interface BillingRequestFilters extends PaginationParams, SortParams {
  search?: string
  request_type?: BillingRequestType
  status?: BillingRequestStatus
  priority?: BillingRequestPriority
  requested_by?: string
  assigned_to?: string
  requester_role?: UserRole
  faid?: string
  date_from?: string
  date_to?: string
}

export interface BillingRequestStats {
  pending: number
  in_progress: number
  urgent: number
  completed_today: number
  total: number
  by_type: Record<BillingRequestType, number>
  by_priority: Record<BillingRequestPriority, number>
  average_resolution_time: number // days
}

export type PaymentArrangementStatus = 
  | 'PENDING_ENDORSEMENT'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'ACTIVE'
  | 'COMPLETED'
  | 'DEFAULTED'
  | 'CANCELLED'

export type PromiseToPayStatus = 
  | 'PENDING'
  | 'FULFILLED'
  | 'BROKEN'
  | 'CANCELLED'

export type PTPStatus = 
  | 'PENDING'
  | 'KEPT'
  | 'BROKEN'
  | 'PARTIAL'

export type TargetStatus = 
  | 'DRAFT'
  | 'PUBLISHED'
  | 'LOCKED'

// ============================================================================
// ENTITIES
// ============================================================================

export interface Corporation {
  id: number
  corpId: string // Business Corp ID - can be shared by multiple corporation records
  name: string
  segment: Segment
  taxId?: string
  registrationNumber?: string
  address?: string
  city?: string
  province?: string
  country?: string
  phone?: string
  email?: string
  website?: string
  createdAt: string
  updatedAt: string
}

export interface Account {
  id: number
  faid: string // Financial Account ID
  corporationId: number
  accountName: string
  accountNumber?: string
  accountType: Product // MOBILE, DATA, or ICT - primary classification of the account
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'CLOSED'
  riskTier: RiskTier
  loarCategory: LOARCategory
  totalOutstanding: number
  overdueAmount: number
  daysPastDue: number
  priorityScore: number // 0-100
  lastPaymentDate?: string
  lastPaymentAmount?: number
  assignedAnalystId?: number
  assignedAccountManagerId?: number
  notes?: string
  createdAt: string
  updatedAt: string
  // Relations
  corporation?: Corporation
  products?: AccountProduct[]
  activities?: CollectionActivity[]
  promisesToPay?: PromiseToPay[]
  paymentArrangements?: PaymentArrangement[]
  scorecard?: Scorecard
}

export interface AccountProduct {
  id: number
  accountId: number
  product: Product
  productName?: string
  monthlyRecurringCharge?: number
  outstandingBalance: number
  overdueBalance: number
  daysPastDue: number
  lastBillingDate?: string
  nextBillingDate?: string
  status: 'ACTIVE' | 'SUSPENDED' | 'TERMINATED'
  createdAt: string
  updatedAt: string
  // Relations
  account?: Account
}

export interface User {
  id: number
  email: string
  name: string
  role: UserRole
  teamId?: number
  clusterId?: number
  isActive: boolean
  lastLoginAt?: string
  createdAt: string
  updatedAt: string
  // Relations
  team?: Team
  cluster?: Cluster
}

// ============================================================================
// USER MANAGEMENT TYPES
// ============================================================================

export interface UserManagement {
  user_id: string
  email: string
  full_name: string
  role: UserRole
  team_id?: string
  manager_id?: string
  cluster_id?: string
  avatar_url?: string
  is_active: boolean
  last_login_at?: string
  created_at: string
  updated_at: string
}

export interface UserCreateInput {
  email: string
  full_name: string
  role: UserRole
  team_id?: string
  manager_id?: string
  cluster_id?: string
  password: string
}

export interface UserUpdateInput {
  full_name?: string
  role?: UserRole
  team_id?: string
  manager_id?: string
  cluster_id?: string
  is_active?: boolean
}

// ============================================================================
// TEAM MANAGEMENT TYPES
// ============================================================================

export interface TeamManagement {
  team_id: string
  team_name: string
  team_lead_id: string
  team_lead_name: string // denormalized for display
  segment_focus: Segment
  member_count: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface TeamCreateInput {
  team_name: string
  team_lead_id: string
  segment_focus: Segment
}

export interface TeamUpdateInput {
  team_name?: string
  team_lead_id?: string
  segment_focus?: Segment
  is_active?: boolean
}

// ============================================================================
// CLUSTER MANAGEMENT TYPES
// ============================================================================

export type ClusterType = 'SALES' | 'COLLECTION'

export interface ClusterManagement {
  cluster_id: string
  cluster_name: string
  cluster_type: ClusterType
  cluster_head_id: string
  cluster_head_name: string // denormalized for display
  member_count: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface ClusterMember {
  user_id: string
  user_name: string
  role: UserRole
  assigned_date: string
}

export interface ClusterCreateInput {
  cluster_name: string
  cluster_type: ClusterType
  cluster_head_id: string
}

export interface ClusterUpdateInput {
  cluster_name?: string
  cluster_head_id?: string
  is_active?: boolean
}

export interface Team {
  id: number
  name: string
  clusterId?: number
  leadId?: number
  description?: string
  createdAt: string
  updatedAt: string
  // Relations
  cluster?: Cluster
  lead?: User
  members?: User[]
}

export interface Cluster {
  id: number
  name: string
  type: 'SALES' | 'COLLECTION'
  clusterHeadId?: number
  description?: string
  createdAt: string
  updatedAt: string
  // Relations
  clusterHead?: User
  teams?: Team[]
}

export interface CollectionActivity {
  id: number
  accountId: number
  performedById: number
  activityType: ActivityType
  outcome: Outcome
  subject?: string
  description?: string
  scheduledDate?: string
  performedDate: string
  nextFollowUpDate?: string
  isCompleted: boolean
  attachments?: string[] // URLs or file paths
  createdAt: string
  updatedAt: string
  // Relations
  account?: Account
  performedBy?: User
  promiseToPay?: PromiseToPay
}

export interface PromiseToPay {
  id: number
  accountId: number
  activityId?: number
  promisedAmount: number
  promisedDate: string
  status: PromiseToPayStatus
  actualPaymentDate?: string
  actualPaymentAmount?: number
  notes?: string
  createdAt: string
  updatedAt: string
  // Relations
  account?: Account
  activity?: CollectionActivity
}

export interface PTP {
  ptp_id: string
  faid: string
  activity_id?: string
  promised_amount: number
  promised_date: string
  status: PTPStatus
  actual_amount?: number
  actual_date?: string
  break_probability: number // AI prediction 0-100
  created_by: string
  created_at: string
  updated_at: string
}

// Legacy PaymentArrangement interface - kept for backward compatibility
// New PaymentArrangement interface is defined below with new structure
export interface PaymentArrangementLegacy {
  id: number
  accountId: number
  requestedById: number
  approvedById?: number
  totalAmount: number
  numberOfInstallments: number
  startDate: string
  status: PaymentArrangementStatus
  approvalLevel: 'LEAD' | 'INDUSTRY_HEAD'
  rejectionReason?: string
  notes?: string
  createdAt: string
  updatedAt: string
  // Relations
  account?: Account
  requestedBy?: User
  approvedBy?: User
  installments?: ArrangementInstallment[]
}

export interface ArrangementInstallment {
  id: number
  arrangementId: number
  installmentNumber: number
  dueDate: string
  amount: number
  status: 'PENDING' | 'PAID' | 'OVERDUE' | 'DEFAULTED'
  paidDate?: string
  paidAmount?: number
  createdAt: string
  updatedAt: string
  // Relations
  arrangement?: PaymentArrangement
}

export interface Scorecard {
  id: number
  accountId: number
  priorityScore: number // 0-100
  overdueAmount: number
  daysPastDue: number
  riskTier: RiskTier
  loarCategory: LOARCategory
  brokenPtpCount: number
  activeArrangementCount: number
  lastActivityDate?: string
  lastPaymentDate?: string
  calculatedAt: string
  // Relations
  account?: Account
}

export interface Request {
  id: number
  type: RequestType
  status: RequestStatus
  requestedById: number
  assignedToId?: number
  accountId?: number
  subject: string
  description?: string
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
  dueDate?: string
  resolvedAt?: string
  resolutionNotes?: string
  createdAt: string
  updatedAt: string
  // Relations
  requestedBy?: User
  assignedTo?: User
  account?: Account
  comments?: RequestComment[]
}

export interface RequestComment {
  id: number
  requestId: number
  userId: number
  comment: string
  attachments?: string[] // URLs or file paths
  createdAt: string
  updatedAt: string
  // Relations
  request?: Request
  user?: User
}

// ============================================================================
// ACCOUNT ASSIGNMENTS (Legacy)
// ============================================================================

// Legacy AccountAssignment interface - kept for backward compatibility
// New AccountAssignment interface is defined below for assistant-assigned accounts
export interface AccountAssignmentLegacy {
  id: number
  accountId: number
  userId: number
  role: 'ANALYST' | 'ACCOUNT_MANAGER'
  assignedAt: string
  assignedById?: number
  unassignedAt?: string
  unassignedById?: number
  isActive: boolean
  // Relations
  account?: Account
  user?: User
  assignedBy?: User
  unassignedBy?: User
}

// ============================================================================
// COLLECTION ASSISTANT ASSIGNMENTS
// ============================================================================

export interface CollectionAssistantAssignment {
  assignment_id: string
  assistant_id: string // user_id of Collection Assistant
  assistant_name: string
  analyst_id: string // user_id of Collection Analyst
  analyst_name: string
  assignment_month: string // format: YYYY-MM
  status: 'ACTIVE' | 'INACTIVE'
  created_by: string
  created_at: string
  updated_at: string
}

// ============================================================================
// ACCOUNT ASSIGNMENTS (New Structure for Assistant-Assigned Accounts)
// ============================================================================

export interface AccountAssignment {
  account_assignment_id: string
  faid: string
  account_name: string
  corp_id: string
  segment: Segment
  total_overdue: number
  assigned_to: string // user_id, can be Analyst or Assistant
  assigned_to_name: string
  assigned_to_role: 'ANALYST' | 'COLLECTION_ASSISTANT'
  assigned_by: string // user_id of Analyst
  assignment_month: string // format: YYYY-MM
  status: 'ACTIVE' | 'REASSIGNED' | 'COMPLETED'
  notes: string
  created_at: string
  updated_at: string
}

export interface AccountAssignmentUpload {
  faid: string
  assistant_email: string
  notes?: string
}

// ============================================================================
// API RESPONSE TYPES
// ============================================================================

export interface ListResponse<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface ApiError {
  message: string
  code?: string
  details?: Record<string, unknown>
}

// ============================================================================
// FILTER & QUERY TYPES
// ============================================================================

export interface PaginationParams {
  page?: number
  pageSize?: number
}

export interface SortParams {
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export interface AccountFilters extends PaginationParams, SortParams {
  search?: string
  segment?: Segment
  riskTier?: RiskTier
  loarCategory?: LOARCategory
  status?: string
  assignedAnalystId?: number
  assignedAccountManagerId?: number
  teamId?: number
  corporationId?: number
  minPriorityScore?: number
  maxPriorityScore?: number
  minOverdueAmount?: number
  maxOverdueAmount?: number
}

export interface ActivityFilters extends PaginationParams, SortParams {
  accountId?: number
  performedById?: number
  activityType?: ActivityType
  outcome?: Outcome
  dateFrom?: string
  dateTo?: string
}

export interface RequestFilters extends PaginationParams, SortParams {
  type?: RequestType
  status?: RequestStatus
  requestedById?: number
  assignedToId?: number
  priority?: string
  dateFrom?: string
  dateTo?: string
}

// ============================================================================
// TARGET MANAGEMENT
// ============================================================================

export interface CollectorTarget {
  target_id: string
  collector_id: string
  collector_name: string
  team_id: string
  team_name: string
  target_month: string // YYYY-MM format
  collection_target: number
  dso_target: number
  contact_rate_target: number // 0-100
  ptp_rate_target: number // 0-100
  ptp_kept_rate_target: number // 0-100
  status: TargetStatus
  created_by: string
  created_at: string
  updated_at: string
}

export interface TargetFilters extends PaginationParams, SortParams {
  month?: string
  teamId?: string
  status?: TargetStatus
  collectorId?: string
}

export interface TargetAchievement {
  collector_id: string
  collector_name: string
  team_id: string
  team_name: string
  target_amount: number
  actual_amount: number
  achievement_percent: number
  status: 'ON_TRACK' | 'AT_RISK' | 'BELOW_TARGET'
  dso_target: number
  dso_actual: number
  contact_rate_target: number
  contact_rate_actual: number
  ptp_rate_target: number
  ptp_rate_actual: number
  ptp_kept_rate_target: number
  ptp_kept_rate_actual: number
}

// ============================================================================
// PAYMENT ARRANGEMENT TYPES (New Structure)
// ============================================================================

export type ArrangementType = 
  | 'INSTALLMENT'
  | 'RESTRUCTURE'
  | 'SETTLEMENT'
  | 'DISCOUNT'

export type ArrangementStatus = 
  | 'DRAFT'
  | 'PENDING_ENDORSEMENT'
  | 'PENDING_APPROVAL'
  | 'ACTIVE'
  | 'COMPLETED'
  | 'DEFAULTED'
  | 'CANCELLED'

export interface PaymentArrangement {
  arrangement_id: string
  faid: string // Primary FAID (kept for backward compatibility)
  faids?: string[] // List of FAIDs included in this payment arrangement
  arrangement_type: ArrangementType
  total_amount: number
  discount_amount?: number // Optional discount applied to the account
  down_payment: number
  monthly_amount: number
  num_installments: number
  start_date: string
  end_date: string
  status: ArrangementStatus
  endorsed_by?: string // User ID who endorsed (LEAD)
  endorsed_at?: string // Date when endorsed by LEAD
  endorsement_notes?: string // Notes from LEAD endorsement
  approved_by?: string // User ID who approved (CLUSTER_HEAD)
  approved_at?: string // Date when approved by CLUSTER_HEAD
  approval_notes?: string // Notes from CLUSTER_HEAD approval
  created_by: string
  created_at: string
  // Discount arrangement fields
  original_amount?: number // Total overdue before discount
  discount_percentage?: number // Discount percentage applied
  payment_due_date?: string // Payment due date for discount arrangements
  payment_status?: 'PENDING' | 'PAID' | 'OVERDUE' // Payment status
  payment_date?: string // Date payment was made
  payment_amount?: number // Amount paid
  payment_reference_number?: string // Payment reference number
  payment_method?: string // Payment method
  received_by?: string // User ID who received the payment
  discount_tier?: string // Discount tier applied (e.g., "10%", "20%", "30%")
  eligibility_criteria?: string // Eligibility criteria met
  validity_period?: string // Offer valid until date
  conditions?: string // Conditions (e.g., "must pay in full by due date")
  discount_justification?: string // Discount justification from approver
}

export type InstallmentStatus = 
  | 'PENDING'
  | 'PAID'
  | 'OVERDUE'
  | 'PARTIAL'

export interface Installment {
  installment_id: string
  arrangement_id: string
  installment_number: number
  due_date: string
  amount_due: number
  amount_paid: number
  paid_date?: string
  status: InstallmentStatus
}

// ============================================================================
// ACCOUNT STATISTICS TYPES
// ============================================================================

export interface MonthlyData {
  month: string // YYYY-MM format
  value: number
}

export interface AccountAging {
  currentTo89DPD: number // Current to 89 DPD
  dpd90To180: number // 90 DPD to 180 DPD
  dpd180To360: number // 180 DPD to 360 DPD
  loar1Year: number // LOAR 1-Year (180-365 days)
  loar2Year: number // LOAR 2-Year (>365 days)
}

export interface AccountStatistics {
  // Historical data for last 12 months
  historicalAR: MonthlyData[] // Historical AR monthly for last 12 months
  historicalBilled: MonthlyData[] // Historical billed amount monthly for last 12 months
  historicalPayments: MonthlyData[] // Historical payments monthly for last 12 months
  
  // Account counts and totals
  activeAccountsCount: number
  historicAccountsCount: number // Churned accounts
  totalActiveAccountsAmount: number
  totalHistoricAccountsAmount: number
  totalDQAccount: number // Total delinquent account amount
  
  // Aging of AR
  aging: AccountAging
}

// ============================================================================
// TIME LOG TYPES
// ============================================================================

export type TimeLogActivity = 
  | 'CALL_ATTEMPT'
  | 'CALL_CONNECTED'
  | 'EMAIL_SENT'
  | 'SMS_SENT'
  | 'RESEARCH'
  | 'DOCUMENTATION'
  | 'RECONCILIATION'
  | 'PTP_FOLLOWUP'
  | 'ESCALATION_HANDLING'
  | 'MEETING'
  | 'BREAK'
  | 'TRAINING'
  | 'OTHER'

export interface TimeLogEntry {
  entry_id: string
  user_id: string
  user_name: string
  log_date: string // format: YYYY-MM-DD
  faid?: string | null // optional, null for non-account activities like break/training
  account_name?: string
  corp_id?: string
  corp_name?: string
  activity_type: TimeLogActivity
  start_time: string // format: HH:mm
  end_time: string // format: HH:mm
  duration_minutes: number
  description: string
  outcome?: string // optional, for calls: connected, no answer, voicemail, etc.
  created_at: string
  updated_at: string
}

export interface DailyTimeSummary {
  log_date: string
  user_id: string
  total_hours: number
  productive_hours: number // excludes break/training
  accounts_worked: number
  calls_made: number
  calls_connected: number
  emails_sent: number
  entries: TimeLogEntry[]
}

export interface WeeklyTimeSummary {
  week_start_date: string // format: YYYY-MM-DD
  week_end_date: string // format: YYYY-MM-DD
  user_id: string
  total_hours: number
  average_hours_per_day: number
  total_accounts_worked: number
  total_calls_made: number
  daily_summaries: DailyTimeSummary[]
}

export interface MonthlyTimeSummary {
  month: string // format: YYYY-MM
  user_id: string
  total_hours: number
  average_hours_per_day: number
  total_accounts_worked: number
  total_calls_made: number
  total_calls_connected: number
  total_emails_sent: number
  days_logged: number
  days_with_less_than_8_hours: number
}

// ============================================================================
// ANALYST-ACCOUNT MANAGER ASSIGNMENT TYPES
// ============================================================================

export interface AnalystAccountManagerAssignment {
  assignment_id: string
  analyst_id: string
  analyst_name: string
  account_manager_id: string
  account_manager_name: string
  assignment_month: string // format: YYYY-MM
  status: 'ACTIVE' | 'INACTIVE'
  created_by: string
  created_at: string
}

// ============================================================================
// CHAT SYSTEM TYPES
// ============================================================================

export type ChatType = 
  | 'DIRECT'
  | 'GROUP'
  | 'ACCOUNT_THREAD'

export type ChatStatus = 
  | 'ACTIVE'
  | 'ARCHIVED'

export type MessageStatus = 
  | 'SENT'
  | 'DELIVERED'
  | 'READ'

export type MessageType = 
  | 'TEXT'
  | 'FILE'
  | 'IMAGE'
  | 'SYSTEM'

export interface Chat {
  chat_id: string
  chat_type: ChatType
  chat_name: string // for group chats, auto-generated for direct
  participants: ChatParticipant[]
  faid?: string // optional, for account threads
  account_name?: string
  created_by: string
  created_at: string
  updated_at: string
  last_message_at: string
  status: ChatStatus
}

export interface ChatParticipant {
  user_id: string
  user_name: string
  role: UserRole
  avatar_url?: string
  joined_at: string
  last_read_at: string
  is_admin: boolean // can add/remove participants in group
}

export interface ChatMessage {
  message_id: string
  chat_id: string
  sender_id: string
  sender_name: string
  sender_role: UserRole
  content: string
  message_type: MessageType
  file_url?: string
  file_name?: string
  reply_to_message_id?: string
  status: MessageStatus
  read_by: string[] // array of user_ids
  created_at: string
}

export interface ChatNotification {
  notification_id: string
  user_id: string
  chat_id: string
  message_id: string
  is_read: boolean
  created_at: string
}

export interface BillingRequestNotification {
  notification_id: string
  user_id: string // requestor
  request_id: string
  request_type: BillingRequestType
  account_name: string
  faid: string
  status: 'COMPLETED' | 'REJECTED'
  resolved_by_name: string
  resolution_notes: string
  is_read: boolean
  created_at: string
}
