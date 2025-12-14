import { users } from './users'
import { accounts } from './accounts'
import { ptps } from './ptps'
import { arrangements } from './arrangements'
import { activities } from './activities'
import { requests } from './requests'

export type AuditActionType =
  | 'USER_LOGIN'
  | 'USER_LOGOUT'
  | 'USER_CREATED'
  | 'USER_UPDATED'
  | 'USER_DEACTIVATED'
  | 'TEAM_CREATED'
  | 'TEAM_UPDATED'
  | 'CLUSTER_CREATED'
  | 'CLUSTER_UPDATED'
  | 'PTP_CREATED'
  | 'PTP_STATUS_CHANGED'
  | 'ARRANGEMENT_CREATED'
  | 'ARRANGEMENT_APPROVED'
  | 'ARRANGEMENT_REJECTED'
  | 'SCORE_UPDATED'
  | 'TARGET_UPLOADED'
  | 'REQUEST_CREATED'
  | 'REQUEST_COMPLETED'

export type EntityType = 'User' | 'Team' | 'Cluster' | 'Account' | 'PTP' | 'Arrangement' | 'Score' | 'Target' | 'Request'

export interface AuditLog {
  id: string
  timestamp: string
  userId: number
  userName: string
  action: AuditActionType
  entityType: EntityType
  entityId: string
  changes?: {
    field: string
    oldValue: any
    newValue: any
  }[]
  ipAddress: string
  details?: Record<string, any>
}

// Generate random IP address
function randomIP(): string {
  return `${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`
}

// Generate audit logs based on existing data
// This function generates audit logs from activities, PTPs, arrangements, and requests
function generateAuditLogsFromData(): AuditLog[] {
  const logs: AuditLog[] = []
  // Start from 1000 to avoid conflicts with base logs
  let logId = 1000

  // Helper to get user name by ID
  const getUserName = (userId: number): string => {
    const user = users.find((u) => u.id === userId)
    return user?.name || `User ${userId}`
  }

  // Helper to get account FAID by ID
  const getAccountFaid = (accountId: number): string => {
    const account = accounts.find((a) => a.id === accountId)
    return account?.faid || `ACCOUNT-${accountId}`
  }

  // Generate audit logs from PTPs
  ptps.forEach((ptp) => {
    // Generate logs for all PTPs (not just last 30 days)
    {
      // PTP Created
      logs.push({
        id: String(logId++),
        timestamp: ptp.createdAt,
        userId: ptp.activityId
          ? activities.find((a) => a.id === ptp.activityId)?.performedById || 12
          : 12,
        userName: getUserName(
          ptp.activityId
            ? activities.find((a) => a.id === ptp.activityId)?.performedById || 12
            : 12
        ),
        action: 'PTP_CREATED',
        entityType: 'PTP',
        entityId: String(ptp.id),
        ipAddress: randomIP(),
        changes: [
          { field: 'promisedAmount', oldValue: null, newValue: String(ptp.promisedAmount) },
          { field: 'promisedDate', oldValue: null, newValue: ptp.promisedDate },
          { field: 'accountId', oldValue: null, newValue: String(ptp.accountId) },
        ],
        details: { accountFaid: getAccountFaid(ptp.accountId) },
      })

      // PTP Status Changed (if updated)
      if (ptp.updatedAt !== ptp.createdAt && ptp.status !== 'PENDING') {
        logs.push({
          id: String(logId++),
          timestamp: ptp.updatedAt,
          userId: 12, // System update
          userName: getUserName(12),
          action: 'PTP_STATUS_CHANGED',
          entityType: 'PTP',
          entityId: String(ptp.id),
          ipAddress: randomIP(),
          changes: [
            { field: 'status', oldValue: 'PENDING', newValue: ptp.status },
            { field: 'updatedAt', oldValue: ptp.createdAt, newValue: ptp.updatedAt },
          ],
          details: { accountFaid: getAccountFaid(ptp.accountId) },
        })
      }
    }
  })

  // Generate audit logs from Arrangements
  arrangements.forEach((arr) => {
    // Generate logs for all arrangements
    {
      // Arrangement Created
      logs.push({
        id: String(logId++),
        timestamp: arr.createdAt,
        userId: arr.requestedById,
        userName: getUserName(arr.requestedById),
        action: 'ARRANGEMENT_CREATED',
        entityType: 'Arrangement',
        entityId: String(arr.id),
        ipAddress: randomIP(),
        changes: [
          { field: 'totalAmount', oldValue: null, newValue: String(arr.totalAmount) },
          {
            field: 'numberOfInstallments',
            oldValue: null,
            newValue: String(arr.numberOfInstallments),
          },
          { field: 'accountId', oldValue: null, newValue: String(arr.accountId) },
        ],
        details: { accountFaid: getAccountFaid(arr.accountId) },
      })

      // Arrangement Approved/Rejected
      if (arr.approvedById) {
        logs.push({
          id: String(logId++),
          timestamp: arr.updatedAt,
          userId: arr.approvedById,
          userName: getUserName(arr.approvedById),
          action: arr.status === 'REJECTED' ? 'ARRANGEMENT_REJECTED' : 'ARRANGEMENT_APPROVED',
          entityType: 'Arrangement',
          entityId: String(arr.id),
          ipAddress: randomIP(),
          changes: [
            { field: 'status', oldValue: 'PENDING_APPROVAL', newValue: arr.status },
            { field: 'approvedById', oldValue: null, newValue: String(arr.approvedById) },
          ],
          details: {
            accountFaid: getAccountFaid(arr.accountId),
            rejectionReason: arr.rejectionReason,
          },
        })
      }
    }
  })

  // Generate audit logs from Requests
  requests.forEach((req) => {
    // Generate logs for all requests
    {
      // Request Created
      logs.push({
        id: String(logId++),
        timestamp: req.createdAt,
        userId: req.requestedById,
        userName: getUserName(req.requestedById),
        action: 'REQUEST_CREATED',
        entityType: 'Request',
        entityId: String(req.id),
        ipAddress: randomIP(),
        changes: [
          { field: 'type', oldValue: null, newValue: req.type },
          { field: 'status', oldValue: null, newValue: req.status },
          { field: 'accountId', oldValue: null, newValue: String(req.accountId) },
        ],
        details: { accountFaid: getAccountFaid(req.accountId), subject: req.subject },
      })

      // Request Completed
      if (req.status === 'RESOLVED' && req.resolvedAt) {
        logs.push({
          id: String(logId++),
          timestamp: req.resolvedAt,
          userId: req.assignedToId,
          userName: getUserName(req.assignedToId),
          action: 'REQUEST_COMPLETED',
          entityType: 'Request',
          entityId: String(req.id),
          ipAddress: randomIP(),
          changes: [
            { field: 'status', oldValue: 'PENDING', newValue: 'RESOLVED' },
            { field: 'resolvedAt', oldValue: null, newValue: req.resolvedAt },
          ],
          details: {
            accountFaid: getAccountFaid(req.accountId),
            resolutionNotes: req.resolutionNotes,
          },
        })
      }
    }
  })

  // Generate score updates from account changes
  accounts.forEach((account) => {
    // Generate logs for accounts that have been updated
    if (account.updatedAt !== account.createdAt) {
      logs.push({
        id: String(logId++),
        timestamp: account.updatedAt,
        userId: account.assignedAnalystId || 12,
        userName: getUserName(account.assignedAnalystId || 12),
        action: 'SCORE_UPDATED',
        entityType: 'Score',
        entityId: String(account.id),
        ipAddress: randomIP(),
        changes: [
          { field: 'priorityScore', oldValue: '80', newValue: String(account.priorityScore) },
          { field: 'daysPastDue', oldValue: '240', newValue: String(account.daysPastDue) },
        ],
        details: { accountFaid: account.faid },
      })
    }
  })

  return logs
}

// Helper function to get a date N days ago
function getDateDaysAgo(daysAgo: number): string {
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  date.setHours(8 + Math.floor(Math.random() * 8), Math.floor(Math.random() * 60), 0, 0)
  return date.toISOString()
}

// Base audit logs (user actions, system actions)
const baseAuditLogs: AuditLog[] = [
  // User actions
  {
    id: '1',
    timestamp: getDateDaysAgo(0), // Today
    userId: 1,
    userName: 'System Administrator',
    action: 'USER_LOGIN',
    entityType: 'User',
    entityId: '1',
    ipAddress: '192.168.1.100',
    details: { role: 'ADMIN' },
  },
  {
    id: '2',
    timestamp: getDateDaysAgo(0), // Today
    userId: 3,
    userName: 'Maria Santos',
    action: 'USER_LOGIN',
    entityType: 'User',
    entityId: '3',
    ipAddress: '192.168.1.101',
    details: { role: 'SALES_CLUSTER_HEAD' },
  },
  {
    id: '3',
    timestamp: getDateDaysAgo(2),
    userId: 1,
    userName: 'System Administrator',
    action: 'USER_CREATED',
    entityType: 'User',
    entityId: '19',
    ipAddress: '192.168.1.100',
    changes: [
      { field: 'email', oldValue: null, newValue: 'new.user@globe.com.ph' },
      { field: 'name', oldValue: null, newValue: 'New User' },
      { field: 'role', oldValue: null, newValue: 'ANALYST' },
    ],
  },
  {
    id: '4',
    timestamp: getDateDaysAgo(5),
    userId: 1,
    userName: 'System Administrator',
    action: 'USER_UPDATED',
    entityType: 'User',
    entityId: '12',
    ipAddress: '192.168.1.100',
    changes: [
      { field: 'teamId', oldValue: '1', newValue: '2' },
      { field: 'isActive', oldValue: true, newValue: true },
    ],
  },
  {
    id: '5',
    timestamp: getDateDaysAgo(7),
    userId: 1,
    userName: 'System Administrator',
    action: 'USER_DEACTIVATED',
    entityType: 'User',
    entityId: '20',
    ipAddress: '192.168.1.100',
    changes: [{ field: 'isActive', oldValue: true, newValue: false }],
  },
  {
    id: '6',
    timestamp: getDateDaysAgo(1),
    userId: 9,
    userName: 'Patricia Tan',
    action: 'USER_LOGOUT',
    entityType: 'User',
    entityId: '9',
    ipAddress: '192.168.1.102',
  },
  // Team actions
  {
    id: '7',
    timestamp: getDateDaysAgo(10),
    userId: 1,
    userName: 'System Administrator',
    action: 'TEAM_CREATED',
    entityType: 'Team',
    entityId: '3',
    ipAddress: '192.168.1.100',
    changes: [
      { field: 'name', oldValue: null, newValue: 'Team Alpha' },
      { field: 'leadId', oldValue: null, newValue: '7' },
    ],
  },
  {
    id: '8',
    timestamp: getDateDaysAgo(9),
    userId: 1,
    userName: 'System Administrator',
    action: 'TEAM_UPDATED',
    entityType: 'Team',
    entityId: '1',
    ipAddress: '192.168.1.100',
    changes: [{ field: 'leadId', oldValue: '7', newValue: '8' }],
  },
  // Cluster actions
  {
    id: '9',
    timestamp: getDateDaysAgo(12),
    userId: 1,
    userName: 'System Administrator',
    action: 'CLUSTER_CREATED',
    entityType: 'Cluster',
    entityId: '3',
    ipAddress: '192.168.1.100',
    changes: [
      { field: 'name', oldValue: null, newValue: 'Sales Cluster C' },
      { field: 'type', oldValue: null, newValue: 'SALES' },
      { field: 'headId', oldValue: null, newValue: '5' },
    ],
  },
  {
    id: '10',
    timestamp: getDateDaysAgo(15),
    userId: 1,
    userName: 'System Administrator',
    action: 'CLUSTER_UPDATED',
    entityType: 'Cluster',
    entityId: '1',
    ipAddress: '192.168.1.100',
    changes: [{ field: 'headId', oldValue: '3', newValue: '5' }],
  },
  // PTP actions
  {
    id: '11',
    timestamp: getDateDaysAgo(3),
    userId: 12,
    userName: 'Ramon Villanueva',
    action: 'PTP_CREATED',
    entityType: 'PTP',
    entityId: '1',
    ipAddress: randomIP(),
    changes: [
      { field: 'promisedAmount', oldValue: null, newValue: '500000' },
      { field: 'promisedDate', oldValue: null, newValue: '2024-01-20' },
      { field: 'accountId', oldValue: null, newValue: '1' },
    ],
  },
  {
    id: '12',
    timestamp: getDateDaysAgo(25),
    userId: 12,
    userName: 'Ramon Villanueva',
    action: 'PTP_STATUS_CHANGED',
    entityType: 'PTP',
    entityId: '2',
    ipAddress: randomIP(),
    changes: [
      { field: 'status', oldValue: 'PENDING', newValue: 'BROKEN' },
      { field: 'updatedAt', oldValue: '2023-12-01T10:00:00Z', newValue: getDateDaysAgo(25) },
    ],
  },
  {
    id: '13',
    timestamp: getDateDaysAgo(5),
    userId: 13,
    userName: 'Liza Fernandez',
    action: 'PTP_CREATED',
    entityType: 'PTP',
    entityId: '10',
    ipAddress: randomIP(),
    changes: [
      { field: 'promisedAmount', oldValue: null, newValue: '150000' },
      { field: 'promisedDate', oldValue: null, newValue: '2024-01-25' },
      { field: 'accountId', oldValue: null, newValue: '4' },
    ],
  },
  // Arrangement actions
  {
    id: '14',
    timestamp: getDateDaysAgo(10),
    userId: 13,
    userName: 'Liza Fernandez',
    action: 'ARRANGEMENT_CREATED',
    entityType: 'Arrangement',
    entityId: '1',
    ipAddress: randomIP(),
    changes: [
      { field: 'totalAmount', oldValue: null, newValue: '450000' },
      { field: 'numberOfInstallments', oldValue: null, newValue: '3' },
      { field: 'accountId', oldValue: null, newValue: '2' },
    ],
  },
  {
    id: '15',
    timestamp: getDateDaysAgo(5),
    userId: 7,
    userName: 'Ana Martinez',
    action: 'ARRANGEMENT_APPROVED',
    entityType: 'Arrangement',
    entityId: '1',
    ipAddress: randomIP(),
    changes: [
      { field: 'status', oldValue: 'PENDING_APPROVAL', newValue: 'APPROVED' },
      { field: 'approvedById', oldValue: null, newValue: '7' },
    ],
  },
  {
    id: '16',
    timestamp: getDateDaysAgo(8),
    userId: 5,
    userName: 'Roberto Garcia',
    action: 'ARRANGEMENT_REJECTED',
    entityType: 'Arrangement',
    entityId: '5',
    ipAddress: randomIP(),
    changes: [
      { field: 'status', oldValue: 'PENDING_APPROVAL', newValue: 'REJECTED' },
      {
        field: 'rejectionReason',
        oldValue: null,
        newValue: 'Account has multiple broken PTPs. Legal review required before arrangement approval.',
      },
    ],
  },
  {
    id: '17',
    timestamp: getDateDaysAgo(3),
    userId: 12,
    userName: 'Ramon Villanueva',
    action: 'ARRANGEMENT_CREATED',
    entityType: 'Arrangement',
    entityId: '3',
    ipAddress: randomIP(),
    changes: [
      { field: 'totalAmount', oldValue: null, newValue: '1800000' },
      { field: 'numberOfInstallments', oldValue: null, newValue: '4' },
      { field: 'accountId', oldValue: null, newValue: '1' },
    ],
  },
  // Score actions
  {
    id: '18',
    timestamp: getDateDaysAgo(0),
    userId: 12,
    userName: 'Ramon Villanueva',
    action: 'SCORE_UPDATED',
    entityType: 'Score',
    entityId: '1',
    ipAddress: randomIP(),
    changes: [
      { field: 'priorityScore', oldValue: '80', newValue: '85' },
      { field: 'daysPastDue', oldValue: '240', newValue: '245' },
    ],
    details: { accountFaid: 'FAID-001' },
  },
  {
    id: '19',
    timestamp: getDateDaysAgo(1),
    userId: 13,
    userName: 'Liza Fernandez',
    action: 'SCORE_UPDATED',
    entityType: 'Score',
    entityId: '2',
    ipAddress: randomIP(),
    changes: [
      { field: 'priorityScore', oldValue: '60', newValue: '65' },
      { field: 'overdueAmount', oldValue: '400000', newValue: '450000' },
    ],
    details: { accountFaid: 'FAID-002' },
  },
  // Target actions
  {
    id: '20',
    timestamp: getDateDaysAgo(10),
    userId: 18,
    userName: 'Michael Torres',
    action: 'TARGET_UPLOADED',
    entityType: 'Target',
    entityId: 'bulk-upload-2024-01-10',
    ipAddress: randomIP(),
    details: { recordCount: 150, successCount: 148, errorCount: 2 },
  },
  {
    id: '21',
    timestamp: getDateDaysAgo(15),
    userId: 18,
    userName: 'Michael Torres',
    action: 'TARGET_UPLOADED',
    entityType: 'Target',
    entityId: 'bulk-upload-2024-01-08',
    ipAddress: randomIP(),
    details: { recordCount: 200, successCount: 200, errorCount: 0 },
  },
  // Request actions
  {
    id: '22',
    timestamp: getDateDaysAgo(4),
    userId: 12,
    userName: 'Ramon Villanueva',
    action: 'REQUEST_CREATED',
    entityType: 'Request',
    entityId: '1',
    ipAddress: randomIP(),
    changes: [
      { field: 'type', oldValue: null, newValue: 'CORRECT_EMAIL' },
      { field: 'status', oldValue: null, newValue: 'PENDING' },
      { field: 'accountId', oldValue: null, newValue: '1' },
    ],
  },
  {
    id: '23',
    timestamp: getDateDaysAgo(1),
    userId: 16,
    userName: 'Susan Lee',
    action: 'REQUEST_COMPLETED',
    entityType: 'Request',
    entityId: '1',
    ipAddress: randomIP(),
    changes: [
      { field: 'status', oldValue: 'PENDING', newValue: 'COMPLETED' },
      { field: 'completedAt', oldValue: null, newValue: getDateDaysAgo(1) },
    ],
  },
  // More user logins/logouts
  {
    id: '24',
    timestamp: getDateDaysAgo(0),
    userId: 2,
    userName: 'Management User',
    action: 'USER_LOGIN',
    entityType: 'User',
    entityId: '2',
    ipAddress: '192.168.1.103',
    details: { role: 'MANAGEMENT' },
  },
  {
    id: '25',
    timestamp: getDateDaysAgo(0),
    userId: 12,
    userName: 'Ramon Villanueva',
    action: 'USER_LOGIN',
    entityType: 'User',
    entityId: '12',
    ipAddress: randomIP(),
    details: { role: 'ANALYST' },
  },
  {
    id: '26',
    timestamp: getDateDaysAgo(0),
    userId: 13,
    userName: 'Liza Fernandez',
    action: 'USER_LOGIN',
    entityType: 'User',
    entityId: '13',
    ipAddress: randomIP(),
    details: { role: 'ANALYST' },
  },
  {
    id: '27',
    timestamp: getDateDaysAgo(0),
    userId: 14,
    userName: 'Jose Torres',
    action: 'USER_LOGIN',
    entityType: 'User',
    entityId: '14',
    ipAddress: randomIP(),
    details: { role: 'ANALYST' },
  },
  {
    id: '28',
    timestamp: getDateDaysAgo(0),
    userId: 15,
    userName: 'Grace Aquino',
    action: 'USER_LOGIN',
    entityType: 'User',
    entityId: '15',
    ipAddress: randomIP(),
    details: { role: 'ANALYST' },
  },
  {
    id: '29',
    timestamp: getDateDaysAgo(0),
    userId: 16,
    userName: 'Susan Lee',
    action: 'USER_LOGIN',
    entityType: 'User',
    entityId: '16',
    ipAddress: randomIP(),
    details: { role: 'BILLING_ANALYST' },
  },
  {
    id: '30',
    timestamp: getDateDaysAgo(0),
    userId: 17,
    userName: 'David Kim',
    action: 'USER_LOGIN',
    entityType: 'User',
    entityId: '17',
    ipAddress: randomIP(),
    details: { role: 'BILLING_ANALYST' },
  },
  // More PTP and arrangement actions
  {
    id: '31',
    timestamp: getDateDaysAgo(11),
    userId: 12,
    userName: 'Ramon Villanueva',
    action: 'PTP_CREATED',
    entityType: 'PTP',
    entityId: '11',
    ipAddress: randomIP(),
    changes: [
      { field: 'promisedAmount', oldValue: null, newValue: '400000' },
      { field: 'promisedDate', oldValue: null, newValue: '2024-01-22' },
      { field: 'accountId', oldValue: null, newValue: '5' },
    ],
  },
  {
    id: '32',
    timestamp: getDateDaysAgo(10),
    userId: 8,
    userName: 'Carlos Rodriguez',
    action: 'ARRANGEMENT_APPROVED',
    entityType: 'Arrangement',
    entityId: '2',
    ipAddress: randomIP(),
    changes: [
      { field: 'status', oldValue: 'PENDING_APPROVAL', newValue: 'APPROVED' },
      { field: 'approvedById', oldValue: null, newValue: '8' },
    ],
  },
  {
    id: '33',
    timestamp: getDateDaysAgo(5),
    userId: 12,
    userName: 'Ramon Villanueva',
    action: 'ARRANGEMENT_CREATED',
    entityType: 'Arrangement',
    entityId: '4',
    ipAddress: randomIP(),
    changes: [
      { field: 'totalAmount', oldValue: null, newValue: '2000000' },
      { field: 'numberOfInstallments', oldValue: null, newValue: '8' },
      { field: 'accountId', oldValue: null, newValue: '9' },
    ],
  },
  {
    id: '34',
    timestamp: getDateDaysAgo(5),
    userId: 12,
    userName: 'Ramon Villanueva',
    action: 'PTP_CREATED',
    entityType: 'PTP',
    entityId: '16',
    ipAddress: randomIP(),
    changes: [
      { field: 'promisedAmount', oldValue: null, newValue: '600000' },
      { field: 'promisedDate', oldValue: null, newValue: '2024-01-28' },
      { field: 'accountId', oldValue: null, newValue: '9' },
    ],
  },
]

// Combine base logs with generated logs from data
export const auditLogs: AuditLog[] = [
  ...baseAuditLogs,
  ...generateAuditLogsFromData(),
].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())

