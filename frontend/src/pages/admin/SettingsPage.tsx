import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/useToast'
import { ToastContainer } from '@/components/ui/toast'
import { Settings } from 'lucide-react'

// LocalStorage keys
const STORAGE_KEYS = {
  APPROVAL_THRESHOLDS: 'rift_settings_approval_thresholds',
  SCORE_DECAY: 'rift_settings_score_decay',
  SLA: 'rift_settings_sla',
  NOTIFICATIONS: 'rift_settings_notifications',
  DATA_RETENTION: 'rift_settings_data_retention',
  AI: 'rift_settings_ai',
} as const

// Default values
const DEFAULT_SETTINGS = {
  approvalThresholds: {
    leadApprovalLimit: 500000,
  },
  scoreDecay: {
    enableAutoDecay: false,
    decayPeriodDays: 30,
    decayPercentage: 5,
  },
  sla: {
    requestSLAHours: 24,
    ptpFollowUpReminderDays: 3,
    arrangementOverdueThresholdDays: 7,
  },
  notifications: {
    enableEmailNotifications: true,
    enableInAppNotifications: true,
    digestFrequency: 'Instant' as 'Instant' | 'Daily' | 'Weekly',
  },
  dataRetention: {
    activityLogRetentionDays: 365,
    chatHistoryRetentionDays: 90,
  },
  ai: {
    enableAIRecommendations: true,
    aiConfidenceThreshold: 70,
  },
}

export default function SettingsPage() {
  const { toasts, showToast, removeToast } = useToast()

  // State for each section
  const [approvalThresholds, setApprovalThresholds] = useState(
    DEFAULT_SETTINGS.approvalThresholds
  )
  const [scoreDecay, setScoreDecay] = useState(DEFAULT_SETTINGS.scoreDecay)
  const [sla, setSla] = useState(DEFAULT_SETTINGS.sla)
  const [notifications, setNotifications] = useState(DEFAULT_SETTINGS.notifications)
  const [dataRetention, setDataRetention] = useState(DEFAULT_SETTINGS.dataRetention)
  const [ai, setAi] = useState(DEFAULT_SETTINGS.ai)

  // Load from localStorage on mount
  useEffect(() => {
    const loadSettings = () => {
      try {
        const storedApproval = localStorage.getItem(STORAGE_KEYS.APPROVAL_THRESHOLDS)
        if (storedApproval) {
          setApprovalThresholds(JSON.parse(storedApproval))
        }

        const storedScoreDecay = localStorage.getItem(STORAGE_KEYS.SCORE_DECAY)
        if (storedScoreDecay) {
          setScoreDecay(JSON.parse(storedScoreDecay))
        }

        const storedSLA = localStorage.getItem(STORAGE_KEYS.SLA)
        if (storedSLA) {
          setSla(JSON.parse(storedSLA))
        }

        const storedNotifications = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS)
        if (storedNotifications) {
          setNotifications(JSON.parse(storedNotifications))
        }

        const storedDataRetention = localStorage.getItem(STORAGE_KEYS.DATA_RETENTION)
        if (storedDataRetention) {
          setDataRetention(JSON.parse(storedDataRetention))
        }

        const storedAI = localStorage.getItem(STORAGE_KEYS.AI)
        if (storedAI) {
          setAi(JSON.parse(storedAI))
        }
      } catch (error) {
        console.error('Error loading settings:', error)
      }
    }

    loadSettings()
  }, [])

  // Format number with peso symbol
  const formatPeso = (value: number): string => {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value)
  }

  // Parse peso input (remove currency symbols and commas)
  const parsePesoInput = (value: string): number => {
    const cleaned = value.replace(/[₱,]/g, '')
    return parseInt(cleaned, 10) || 0
  }

  // Save handlers
  const handleSaveApprovalThresholds = () => {
    localStorage.setItem(STORAGE_KEYS.APPROVAL_THRESHOLDS, JSON.stringify(approvalThresholds))
    showToast('Approval thresholds saved successfully', 'success')
  }

  const handleSaveScoreDecay = () => {
    localStorage.setItem(STORAGE_KEYS.SCORE_DECAY, JSON.stringify(scoreDecay))
    showToast('Score decay settings saved successfully', 'success')
  }

  const handleSaveSLA = () => {
    localStorage.setItem(STORAGE_KEYS.SLA, JSON.stringify(sla))
    showToast('SLA settings saved successfully', 'success')
  }

  const handleSaveNotifications = () => {
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications))
    showToast('Notification settings saved successfully', 'success')
  }

  const handleSaveDataRetention = () => {
    localStorage.setItem(STORAGE_KEYS.DATA_RETENTION, JSON.stringify(dataRetention))
    showToast('Data retention settings saved successfully', 'success')
  }

  const handleSaveAI = () => {
    localStorage.setItem(STORAGE_KEYS.AI, JSON.stringify(ai))
    showToast('AI settings saved successfully', 'success')
  }

  return (
    <div className="p-6 space-y-6">
      <ToastContainer toasts={toasts} onClose={removeToast} />

      {/* Page Header */}
      <div className="flex items-center gap-3">
        <Settings className="h-6 w-6 text-navy" />
        <h1 className="text-2xl font-bold text-navy">System Settings</h1>
      </div>

      {/* Approval Thresholds Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-navy text-lg font-semibold">Approval Thresholds</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label htmlFor="leadApprovalLimit" className="block text-sm font-medium text-gray-700 mb-1">
              Lead Approval Limit
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">₱</span>
              <Input
                id="leadApprovalLimit"
                type="text"
                value={formatPeso(approvalThresholds.leadApprovalLimit)}
                onChange={(e) => {
                  const value = parsePesoInput(e.target.value)
                  setApprovalThresholds((prev) => ({ ...prev, leadApprovalLimit: value }))
                }}
                className="pl-8"
                placeholder="500,000"
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Arrangements above this amount require Sales Head approval
            </p>
          </div>
          <div className="flex justify-end pt-2">
            <Button
              onClick={handleSaveApprovalThresholds}
              className="bg-yellow text-navy hover:bg-yellow/90"
            >
              Save
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Score Decay Settings Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-navy text-lg font-semibold">Score Decay Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">Enable Auto Decay</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={scoreDecay.enableAutoDecay}
                  onChange={(e) =>
                    setScoreDecay((prev) => ({ ...prev, enableAutoDecay: e.target.checked }))
                  }
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-cyan rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
              </label>
            </label>
          </div>
          <div>
            <label htmlFor="decayPeriodDays" className="block text-sm font-medium text-gray-700 mb-1">
              Decay Period (days)
            </label>
            <Input
              id="decayPeriodDays"
              type="number"
              min="1"
              value={scoreDecay.decayPeriodDays}
              onChange={(e) =>
                setScoreDecay((prev) => ({
                  ...prev,
                  decayPeriodDays: parseInt(e.target.value, 10) || 0,
                }))
              }
            />
          </div>
          <div>
            <label htmlFor="decayPercentage" className="block text-sm font-medium text-gray-700 mb-1">
              Decay Percentage (%)
            </label>
            <Input
              id="decayPercentage"
              type="number"
              min="0"
              max="100"
              value={scoreDecay.decayPercentage}
              onChange={(e) =>
                setScoreDecay((prev) => ({
                  ...prev,
                  decayPercentage: parseInt(e.target.value, 10) || 0,
                }))
              }
            />
          </div>
          <div className="flex justify-end pt-2">
            <Button
              onClick={handleSaveScoreDecay}
              className="bg-yellow text-navy hover:bg-yellow/90"
            >
              Save
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* SLA Settings Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-navy text-lg font-semibold">SLA Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label htmlFor="requestSLAHours" className="block text-sm font-medium text-gray-700 mb-1">
              Request SLA (hours)
            </label>
            <Input
              id="requestSLAHours"
              type="number"
              min="1"
              value={sla.requestSLAHours}
              onChange={(e) =>
                setSla((prev) => ({
                  ...prev,
                  requestSLAHours: parseInt(e.target.value, 10) || 0,
                }))
              }
            />
          </div>
          <div>
            <label htmlFor="ptpFollowUpReminderDays" className="block text-sm font-medium text-gray-700 mb-1">
              PTP Follow-up Reminder (days before due)
            </label>
            <Input
              id="ptpFollowUpReminderDays"
              type="number"
              min="1"
              value={sla.ptpFollowUpReminderDays}
              onChange={(e) =>
                setSla((prev) => ({
                  ...prev,
                  ptpFollowUpReminderDays: parseInt(e.target.value, 10) || 0,
                }))
              }
            />
          </div>
          <div>
            <label htmlFor="arrangementOverdueThresholdDays" className="block text-sm font-medium text-gray-700 mb-1">
              Arrangement Overdue Threshold (days)
            </label>
            <Input
              id="arrangementOverdueThresholdDays"
              type="number"
              min="1"
              value={sla.arrangementOverdueThresholdDays}
              onChange={(e) =>
                setSla((prev) => ({
                  ...prev,
                  arrangementOverdueThresholdDays: parseInt(e.target.value, 10) || 0,
                }))
              }
            />
          </div>
          <div className="flex justify-end pt-2">
            <Button onClick={handleSaveSLA} className="bg-yellow text-navy hover:bg-yellow/90">
              Save
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Notification Settings Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-navy text-lg font-semibold">Notification Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">Enable Email Notifications</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifications.enableEmailNotifications}
                  onChange={(e) =>
                    setNotifications((prev) => ({
                      ...prev,
                      enableEmailNotifications: e.target.checked,
                    }))
                  }
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-cyan rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
              </label>
            </label>
          </div>
          <div>
            <label className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">Enable In-App Notifications</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifications.enableInAppNotifications}
                  onChange={(e) =>
                    setNotifications((prev) => ({
                      ...prev,
                      enableInAppNotifications: e.target.checked,
                    }))
                  }
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-cyan rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
              </label>
            </label>
          </div>
          <div>
            <label htmlFor="digestFrequency" className="block text-sm font-medium text-gray-700 mb-1">
              Digest Frequency
            </label>
            <select
              id="digestFrequency"
              value={notifications.digestFrequency}
              onChange={(e) =>
                setNotifications((prev) => ({
                  ...prev,
                  digestFrequency: e.target.value as 'Instant' | 'Daily' | 'Weekly',
                }))
              }
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan focus-visible:ring-offset-2"
            >
              <option value="Instant">Instant</option>
              <option value="Daily">Daily</option>
              <option value="Weekly">Weekly</option>
            </select>
          </div>
          <div className="flex justify-end pt-2">
            <Button
              onClick={handleSaveNotifications}
              className="bg-yellow text-navy hover:bg-yellow/90"
            >
              Save
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Data Retention Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-navy text-lg font-semibold">Data Retention</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label htmlFor="activityLogRetentionDays" className="block text-sm font-medium text-gray-700 mb-1">
              Activity Log Retention (days)
            </label>
            <Input
              id="activityLogRetentionDays"
              type="number"
              min="1"
              value={dataRetention.activityLogRetentionDays}
              onChange={(e) =>
                setDataRetention((prev) => ({
                  ...prev,
                  activityLogRetentionDays: parseInt(e.target.value, 10) || 0,
                }))
              }
            />
          </div>
          <div>
            <label htmlFor="chatHistoryRetentionDays" className="block text-sm font-medium text-gray-700 mb-1">
              Chat History Retention (days)
            </label>
            <Input
              id="chatHistoryRetentionDays"
              type="number"
              min="1"
              value={dataRetention.chatHistoryRetentionDays}
              onChange={(e) =>
                setDataRetention((prev) => ({
                  ...prev,
                  chatHistoryRetentionDays: parseInt(e.target.value, 10) || 0,
                }))
              }
            />
          </div>
          <div className="flex justify-end pt-2">
            <Button
              onClick={handleSaveDataRetention}
              className="bg-yellow text-navy hover:bg-yellow/90"
            >
              Save
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* AI Settings Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-navy text-lg font-semibold">AI Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">Enable AI Recommendations</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={ai.enableAIRecommendations}
                  onChange={(e) =>
                    setAi((prev) => ({ ...prev, enableAIRecommendations: e.target.checked }))
                  }
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-cyan rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
              </label>
            </label>
          </div>
          <div>
            <label htmlFor="aiConfidenceThreshold" className="block text-sm font-medium text-gray-700 mb-1">
              AI Confidence Threshold: {ai.aiConfidenceThreshold}%
            </label>
            <input
              id="aiConfidenceThreshold"
              type="range"
              min="0"
              max="100"
              value={ai.aiConfidenceThreshold}
              onChange={(e) =>
                setAi((prev) => ({
                  ...prev,
                  aiConfidenceThreshold: parseInt(e.target.value, 10),
                }))
              }
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-cyan"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>0%</span>
              <span>50%</span>
              <span>100%</span>
            </div>
          </div>
          <div className="flex justify-end pt-2">
            <Button onClick={handleSaveAI} className="bg-yellow text-navy hover:bg-yellow/90">
              Save
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

