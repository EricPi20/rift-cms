import { useState, useEffect, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { X, FileText, Mail, User, Link, CreditCard, RefreshCw, ChevronRight, Search, Building2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { mockApi } from '@/api/mockApi'
import { useAuthStore } from '@/store/authStore'
import { useToast } from '@/hooks/useToast'
import { AttachmentUpload } from '@/components/common/AttachmentUpload'
import { formatCurrency } from '@/lib/formatters'
import type {
  BillingRequestType,
  BillingRequestPriority,
  Account,
  BillingRequest,
  ResendInvoiceRequestData,
  UpdateBillingEmailRequestData,
  UpdateBillingSPOCRequestData,
  IncludeFAIDToBillingRequestData,
  PostPaymentRequestData,
  AdjustPaymentRequestData,
} from '@/types'

interface CreateBillingRequestModalProps {
  isOpen: boolean
  onClose: () => void
  faid?: string
  accountName?: string
  defaultType?: BillingRequestType
}

type Step = 1 | 2 | 3 | 4 | 5

const requestTypeConfig: Record<
  BillingRequestType,
  { icon: typeof FileText; title: string; description: string }
> = {
  RESEND_INVOICE: {
    icon: FileText,
    title: 'Resend Invoice',
    description: 'Request invoice resend for a billing period',
  },
  UPDATE_BILLING_EMAIL: {
    icon: Mail,
    title: 'Update Billing Email',
    description: 'Change the email address for invoice delivery',
  },
  UPDATE_BILLING_SPOC: {
    icon: User,
    title: 'Update Billing Contact',
    description: 'Change the billing contact person details',
  },
  INCLUDE_FAID_TO_BILLING: {
    icon: Link,
    title: 'Include FAID to Billing Account',
    description: 'Add FAID to consolidated billing arrangement',
  },
  POST_PAYMENT: {
    icon: CreditCard,
    title: 'Post Payment',
    description: 'Request payment posting to account',
  },
  ADJUST_PAYMENT: {
    icon: RefreshCw,
    title: 'Adjust Payment',
    description: 'Request payment adjustment or reversal',
  },
}

export function CreateBillingRequestModal({
  isOpen,
  onClose,
  faid: initialFaid,
  accountName: initialAccountName,
  defaultType,
}: CreateBillingRequestModalProps) {
  const queryClient = useQueryClient()
  const currentUser = useAuthStore((state) => state.currentUser)
  const { showToast } = useToast()

  const [currentStep, setCurrentStep] = useState<Step>(1)
  const [selectedFaid, setSelectedFaid] = useState<string | undefined>(initialFaid)
  const [selectedAccountName, setSelectedAccountName] = useState<string | undefined>(initialAccountName)
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null)
  const [selectedType, setSelectedType] = useState<BillingRequestType | null>(defaultType || null)
  const [priority, setPriority] = useState<BillingRequestPriority>('MEDIUM')
  const [attachments, setAttachments] = useState<File[]>([])
  const [accountSearch, setAccountSearch] = useState('')

  // Form data by type
  const [resendInvoiceData, setResendInvoiceData] = useState<Partial<ResendInvoiceRequestData>>({
    billing_period: new Date().toISOString().slice(0, 7),
    delivery_method: 'EMAIL',
  })
  const [updateEmailData, setUpdateEmailData] = useState<Partial<UpdateBillingEmailRequestData>>({})
  const [updateSPOCData, setUpdateSPOCData] = useState<Partial<UpdateBillingSPOCRequestData>>({})
  const [includeFAIDData, setIncludeFAIDData] = useState<Partial<IncludeFAIDToBillingRequestData>>({
    billing_arrangement: 'CONSOLIDATED',
  })
  const [postPaymentData, setPostPaymentData] = useState<Partial<PostPaymentRequestData>>({
    payment_method: 'BANK_TRANSFER',
    payment_date: new Date().toISOString().split('T')[0],
  })
  const [adjustPaymentData, setAdjustPaymentData] = useState<Partial<AdjustPaymentRequestData>>({
    adjustment_type: 'DECREASE',
  })

  // Fetch accounts for search
  const { data: accountsResponse } = useQuery({
    queryKey: ['accounts', currentUser],
    queryFn: () => mockApi.accounts.getAll(currentUser!, {}),
    enabled: !!currentUser && isOpen && currentStep === 1,
  })

  const accounts = accountsResponse?.items || []

  // Filter accounts for search
  const filteredAccounts = useMemo(() => {
    if (!accountSearch) return accounts.slice(0, 5) // Show recent 5
    const searchLower = accountSearch.toLowerCase()
    return accounts.filter(
      (acc) =>
        acc.faid.toLowerCase().includes(searchLower) ||
        acc.accountName.toLowerCase().includes(searchLower) ||
        acc.corporation?.name.toLowerCase().includes(searchLower)
    )
  }, [accounts, accountSearch])

  // Fetch selected account details
  const { data: accountDetails } = useQuery({
    queryKey: ['account', selectedFaid],
    queryFn: async () => {
      if (!selectedFaid) return null
      const allAccounts = await mockApi.accounts.getAll(currentUser!, {})
      return allAccounts.items.find((a) => a.faid === selectedFaid) || null
    },
    enabled: !!selectedFaid && isOpen,
  })

  useEffect(() => {
    if (accountDetails) {
      setSelectedAccount(accountDetails)
      setSelectedAccountName(accountDetails.accountName)
      // Pre-fill current email if available
      if (selectedType === 'UPDATE_BILLING_EMAIL' && accountDetails.corporation?.email) {
        setUpdateEmailData((prev) => ({
          ...prev,
          current_email: accountDetails.corporation.email || '',
        }))
      }
    }
  }, [accountDetails, selectedType])

  // Reset form when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setCurrentStep(initialFaid ? 2 : 1)
      setSelectedFaid(initialFaid)
      setSelectedAccountName(initialAccountName)
      setSelectedType(defaultType || null)
      setPriority('MEDIUM')
      setAttachments([])
      setAccountSearch('')
      // Ensure resendInvoiceData has default values when modal opens
      setResendInvoiceData((prev) => ({
        billing_period: prev.billing_period || new Date().toISOString().slice(0, 7),
        delivery_method: prev.delivery_method || 'EMAIL',
      }))
    } else {
      // Reset all form data
      setResendInvoiceData({
        billing_period: new Date().toISOString().slice(0, 7),
        delivery_method: 'EMAIL',
      })
      setUpdateEmailData({})
      setUpdateSPOCData({})
      setIncludeFAIDData({ billing_arrangement: 'CONSOLIDATED' })
      setPostPaymentData({
        payment_method: 'BANK_TRANSFER',
        payment_date: new Date().toISOString().split('T')[0],
      })
      setAdjustPaymentData({ adjustment_type: 'DECREASE' })
    }
  }, [isOpen, initialFaid, initialAccountName, defaultType])

  // Ensure delivery_method defaults to EMAIL when step 3 is shown for RESEND_INVOICE
  useEffect(() => {
    if (currentStep === 3 && selectedType === 'RESEND_INVOICE' && !resendInvoiceData.delivery_method) {
      setResendInvoiceData((prev) => ({
        ...prev,
        delivery_method: 'EMAIL',
      }))
    }
  }, [currentStep, selectedType])

  // Create request mutation
  const createMutation = useMutation({
    mutationFn: async (request: Omit<BillingRequest, 'request_id' | 'created_at' | 'updated_at'>) => {
      // First upload attachments if any
      const uploadedAttachments = []
      for (const file of attachments) {
        // In a real app, upload file and get URL
        // For mock, create a placeholder attachment
        const attachment = {
          attachment_id: `ATT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          file_name: file.name,
          file_type: file.type.startsWith('image/') ? ('IMAGE' as const) : ('PDF' as const),
          file_size: file.size,
          file_url: URL.createObjectURL(file), // In real app, this would be server URL
          uploaded_by: String(currentUser!.id),
          uploaded_at: new Date().toISOString(),
        }
        uploadedAttachments.push(attachment)
      }

      const requestToCreate = {
        ...request,
        attachments: uploadedAttachments,
      }

      return mockApi.billingRequests.create(requestToCreate)
    },
    onSuccess: (request) => {
      showToast(`Billing request ${request.request_id} has been created successfully.`, 'success')
      queryClient.invalidateQueries({ queryKey: ['billingRequests'] })
      onClose()
    },
    onError: (error) => {
      showToast(error instanceof Error ? error.message : 'Failed to create request', 'error')
    },
  })

  const handleNext = () => {
    if (currentStep === 1) {
      if (!selectedFaid) {
        showToast('Please select an account', 'error')
        return
      }
      setCurrentStep(2)
    } else if (currentStep === 2) {
      if (!selectedType) {
        showToast('Please select a request type', 'error')
        return
      }
      setCurrentStep(3)
    } else if (currentStep === 3) {
      // Validate form data based on type
      if (!validateStep3()) return
      setCurrentStep(4)
    } else if (currentStep === 4) {
      setCurrentStep(5)
    }
  }

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as Step)
    }
  }

  const validateStep3 = (): boolean => {
    if (!selectedType) return false

    switch (selectedType) {
      case 'RESEND_INVOICE':
        if (!resendInvoiceData.billing_period) {
          showToast('Billing period is required', 'error')
          return false
        }
        if (resendInvoiceData.delivery_method === 'EMAIL' && !resendInvoiceData.recipient_email) {
          showToast('Recipient email is required', 'error')
          return false
        }
        if (!resendInvoiceData.reason) {
          showToast('Reason is required', 'error')
          return false
        }
        break
      case 'UPDATE_BILLING_EMAIL':
        if (!updateEmailData.new_email) {
          showToast('New email is required', 'error')
          return false
        }
        if (!updateEmailData.reason) {
          showToast('Reason is required', 'error')
          return false
        }
        break
      case 'UPDATE_BILLING_SPOC':
        if (!updateSPOCData.new_spoc_name || !updateSPOCData.new_spoc_email || !updateSPOCData.new_spoc_phone) {
          showToast('All new contact fields are required', 'error')
          return false
        }
        if (!updateSPOCData.reason) {
          showToast('Reason is required', 'error')
          return false
        }
        break
      case 'INCLUDE_FAID_TO_BILLING':
        if (!includeFAIDData.parent_billing_account) {
          showToast('Parent billing account is required', 'error')
          return false
        }
        if (!includeFAIDData.faids_to_include || includeFAIDData.faids_to_include.length === 0) {
          showToast('At least one FAID to include is required', 'error')
          return false
        }
        if (!includeFAIDData.reason) {
          showToast('Reason is required', 'error')
          return false
        }
        break
      case 'POST_PAYMENT':
        if (!postPaymentData.payment_amount || postPaymentData.payment_amount <= 0) {
          showToast('Valid payment amount is required', 'error')
          return false
        }
        if (!postPaymentData.payment_date) {
          showToast('Payment date is required', 'error')
          return false
        }
        if (!postPaymentData.payment_reference) {
          showToast('Payment reference is required', 'error')
          return false
        }
        break
      case 'ADJUST_PAYMENT':
        if (!adjustPaymentData.original_payment_reference) {
          showToast('Original payment reference is required', 'error')
          return false
        }
        if (!adjustPaymentData.original_amount || adjustPaymentData.original_amount <= 0) {
          showToast('Valid original amount is required', 'error')
          return false
        }
        if (!adjustPaymentData.adjusted_amount || adjustPaymentData.adjusted_amount <= 0) {
          showToast('Valid adjusted amount is required', 'error')
          return false
        }
        if (!adjustPaymentData.reason) {
          showToast('Reason is required', 'error')
          return false
        }
        break
    }
    return true
  }

  const handleSubmit = () => {
    if (!selectedFaid || !selectedType || !selectedAccount) return

    let requestData: any

    switch (selectedType) {
      case 'RESEND_INVOICE':
        requestData = resendInvoiceData as ResendInvoiceRequestData
        break
      case 'UPDATE_BILLING_EMAIL':
        requestData = updateEmailData as UpdateBillingEmailRequestData
        break
      case 'UPDATE_BILLING_SPOC':
        requestData = updateSPOCData as UpdateBillingSPOCRequestData
        break
      case 'INCLUDE_FAID_TO_BILLING':
        requestData = includeFAIDData as IncludeFAIDToBillingRequestData
        break
      case 'POST_PAYMENT':
        requestData = postPaymentData as PostPaymentRequestData
        break
      case 'ADJUST_PAYMENT':
        requestData = adjustPaymentData as AdjustPaymentRequestData
        break
    }

    const request: Omit<BillingRequest, 'request_id' | 'created_at' | 'updated_at'> = {
      request_type: selectedType,
      faid: selectedFaid,
      account_name: selectedAccountName || selectedAccount.accountName,
      corp_id: selectedAccount.corporationId.toString(),
      corp_name: selectedAccount.corporation?.name || 'Unknown',
      requested_by: String(currentUser!.id),
      requested_by_name: currentUser!.name,
      requested_by_role: currentUser!.role,
      priority,
      status: 'PENDING',
      request_data: requestData,
      attachments: [],
    }

    createMutation.mutate(request)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-lg shadow-lg w-full max-w-4xl mx-4 max-h-[95vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 flex-shrink-0">
          <div>
            <h2 className="text-2xl font-semibold text-navy">Create Billing Request</h2>
            <p className="text-sm text-gray-500 mt-1">Step {currentStep} of 5</p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Progress Steps */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center gap-2">
          {[1, 2, 3, 4, 5].map((step) => (
            <div key={step} className="flex items-center flex-1">
              <div
                className={`flex items-center justify-center w-8 h-8 rounded-full ${
                  step <= currentStep ? 'bg-cyan text-white' : 'bg-gray-200 text-gray-500'
                }`}
              >
                {step}
              </div>
              {step < 5 && (
                <div
                  className={`flex-1 h-1 mx-2 ${
                    step < currentStep ? 'bg-cyan' : 'bg-gray-200'
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Step 1: Select Account */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-navy mb-2">Select Account</h3>
                <p className="text-gray-600">Search and select the account for this billing request</p>
              </div>

              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search by FAID, Account Name, or Corporation..."
                  value={accountSearch}
                  onChange={(e) => setAccountSearch(e.target.value)}
                  className="pl-10"
                />
              </div>

              {selectedFaid && selectedAccountName && (
                <div className="p-4 bg-cyan/10 rounded-lg border border-cyan/20">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-cyan" />
                    <div>
                      <div className="font-medium text-navy">{selectedAccountName}</div>
                      <div className="text-sm text-gray-600">FAID: {selectedFaid}</div>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-2 max-h-96 overflow-y-auto">
                {filteredAccounts.map((account) => (
                  <button
                    key={account.faid}
                    onClick={() => {
                      setSelectedFaid(account.faid)
                      setSelectedAccountName(account.accountName)
                      setSelectedAccount(account)
                    }}
                    className={`w-full p-4 text-left rounded-lg border transition-colors ${
                      selectedFaid === account.faid
                        ? 'border-cyan bg-cyan/5'
                        : 'border-gray-200 hover:border-cyan hover:bg-gray-50'
                    }`}
                  >
                    <div className="font-medium text-navy">{account.accountName}</div>
                    <div className="text-sm text-gray-600">FAID: {account.faid}</div>
                    {account.corporation && (
                      <div className="text-sm text-gray-500">{account.corporation.name}</div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 2: Select Request Type */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-navy mb-2">Select Request Type</h3>
                <p className="text-gray-600">Choose the type of billing request you need</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(Object.keys(requestTypeConfig) as BillingRequestType[]).map((type) => {
                  const config = requestTypeConfig[type]
                  const Icon = config.icon
                  return (
                    <button
                      key={type}
                      onClick={() => setSelectedType(type)}
                      className={`p-6 rounded-lg border-2 text-left transition-all ${
                        selectedType === type
                          ? 'border-cyan bg-cyan/5'
                          : 'border-gray-200 hover:border-cyan hover:bg-gray-50'
                      }`}
                    >
                      <Icon className="h-8 w-8 text-cyan mb-3" />
                      <h4 className="font-semibold text-navy mb-1">{config.title}</h4>
                      <p className="text-sm text-gray-600">{config.description}</p>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Step 3: Request Details - This will be very long, so I'll create a separate component for each type */}
          {currentStep === 3 && selectedType && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-navy mb-2">Request Details</h3>
                <p className="text-gray-600">Provide the details for your {requestTypeConfig[selectedType].title.toLowerCase()} request</p>
              </div>

              {/* RESEND_INVOICE Form */}
              {selectedType === 'RESEND_INVOICE' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Invoice Number (Optional)
                    </label>
                    <Input
                      value={resendInvoiceData.invoice_number || ''}
                      onChange={(e) =>
                        setResendInvoiceData((prev) => ({ ...prev, invoice_number: e.target.value }))
                      }
                      placeholder="e.g., INV-2024-0001"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Billing Period <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="month"
                      value={resendInvoiceData.billing_period || ''}
                      onChange={(e) =>
                        setResendInvoiceData((prev) => ({ ...prev, billing_period: e.target.value }))
                      }
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Delivery Method <span className="text-red-500">*</span>
                    </label>
                    <div className="flex gap-4">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="delivery_method"
                          value="EMAIL"
                          checked={(resendInvoiceData.delivery_method || 'EMAIL') === 'EMAIL'}
                          onChange={(e) =>
                            setResendInvoiceData((prev) => ({ ...prev, delivery_method: e.target.value as 'EMAIL' | 'PRINT' }))
                          }
                          className="w-4 h-4 text-yellow-500 focus:ring-yellow-500 focus:ring-2 cursor-pointer"
                        />
                        <span className="cursor-pointer">Email</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="delivery_method"
                          value="PRINT"
                          checked={resendInvoiceData.delivery_method === 'PRINT'}
                          onChange={(e) =>
                            setResendInvoiceData((prev) => ({ ...prev, delivery_method: e.target.value as 'EMAIL' | 'PRINT' }))
                          }
                          className="w-4 h-4 text-yellow-500 focus:ring-yellow-500 focus:ring-2 cursor-pointer"
                        />
                        <span className="cursor-pointer">Print</span>
                      </label>
                    </div>
                  </div>
                  {resendInvoiceData.delivery_method === 'EMAIL' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Recipient Email <span className="text-red-500">*</span>
                      </label>
                      <Input
                        type="email"
                        value={resendInvoiceData.recipient_email || ''}
                        onChange={(e) =>
                          setResendInvoiceData((prev) => ({ ...prev, recipient_email: e.target.value }))
                        }
                        placeholder="email@example.com"
                        required
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Reason <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                      rows={4}
                      value={resendInvoiceData.reason || ''}
                      onChange={(e) =>
                        setResendInvoiceData((prev) => ({ ...prev, reason: e.target.value }))
                      }
                      placeholder="Explain why you need to resend this invoice..."
                      required
                    />
                  </div>
                </div>
              )}

              {/* UPDATE_BILLING_EMAIL Form */}
              {selectedType === 'UPDATE_BILLING_EMAIL' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Current Email
                    </label>
                    <Input
                      value={updateEmailData.current_email || ''}
                      readOnly
                      className="bg-gray-50"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      New Email <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="email"
                      value={updateEmailData.new_email || ''}
                      onChange={(e) =>
                        setUpdateEmailData((prev) => ({ ...prev, new_email: e.target.value }))
                      }
                      placeholder="newemail@example.com"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Reason <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                      rows={4}
                      value={updateEmailData.reason || ''}
                      onChange={(e) =>
                        setUpdateEmailData((prev) => ({ ...prev, reason: e.target.value }))
                      }
                      placeholder="Explain why the email needs to be updated..."
                      required
                    />
                  </div>
                </div>
              )}

              {/* UPDATE_BILLING_SPOC Form */}
              {selectedType === 'UPDATE_BILLING_SPOC' && (
                <div className="space-y-6">
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <h4 className="font-medium text-navy mb-3">Current Contact</h4>
                    <div className="space-y-2 text-sm">
                      <div>
                        <span className="text-gray-600">Name:</span>{' '}
                        <span className="font-medium">{updateSPOCData.current_spoc_name || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-gray-600">Email:</span>{' '}
                        <span className="font-medium">{updateSPOCData.current_spoc_email || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-gray-600">Phone:</span>{' '}
                        <span className="font-medium">{updateSPOCData.current_spoc_phone || 'N/A'}</span>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <h4 className="font-medium text-navy">New Contact</h4>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Name <span className="text-red-500">*</span>
                      </label>
                      <Input
                        value={updateSPOCData.new_spoc_name || ''}
                        onChange={(e) =>
                          setUpdateSPOCData((prev) => ({ ...prev, new_spoc_name: e.target.value }))
                        }
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Email <span className="text-red-500">*</span>
                      </label>
                      <Input
                        type="email"
                        value={updateSPOCData.new_spoc_email || ''}
                        onChange={(e) =>
                          setUpdateSPOCData((prev) => ({ ...prev, new_spoc_email: e.target.value }))
                        }
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Phone <span className="text-red-500">*</span>
                      </label>
                      <Input
                        value={updateSPOCData.new_spoc_phone || ''}
                        onChange={(e) =>
                          setUpdateSPOCData((prev) => ({ ...prev, new_spoc_phone: e.target.value }))
                        }
                        placeholder="+63 912 345 6789"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Reason <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                      rows={4}
                      value={updateSPOCData.reason || ''}
                      onChange={(e) =>
                        setUpdateSPOCData((prev) => ({ ...prev, reason: e.target.value }))
                      }
                      placeholder="Explain why the contact needs to be updated..."
                      required
                    />
                  </div>
                </div>
              )}

              {/* INCLUDE_FAID_TO_BILLING Form */}
              {selectedType === 'INCLUDE_FAID_TO_BILLING' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Parent Billing Account <span className="text-red-500">*</span>
                    </label>
                    <Input
                      value={includeFAIDData.parent_billing_account || ''}
                      onChange={(e) =>
                        setIncludeFAIDData((prev) => ({ ...prev, parent_billing_account: e.target.value }))
                      }
                      placeholder="FAID or Corp ID"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      FAIDs to Include <span className="text-red-500">*</span>
                    </label>
                    <Input
                      value={(includeFAIDData.faids_to_include || []).join(', ')}
                      onChange={(e) => {
                        const faids = e.target.value.split(',').map((f) => f.trim()).filter(Boolean)
                        setIncludeFAIDData((prev) => ({ ...prev, faids_to_include: faids }))
                      }}
                      placeholder="FAID-001, FAID-002"
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">Separate multiple FAIDs with commas</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Billing Arrangement <span className="text-red-500">*</span>
                    </label>
                    <div className="flex gap-4">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          value="CONSOLIDATED"
                          checked={includeFAIDData.billing_arrangement === 'CONSOLIDATED'}
                          onChange={(e) =>
                            setIncludeFAIDData((prev) => ({
                              ...prev,
                              billing_arrangement: e.target.value as 'CONSOLIDATED' | 'SEPARATE',
                            }))
                          }
                          className="w-4 h-4 text-yellow-500 focus:ring-yellow-500 focus:ring-2"
                        />
                        Consolidated
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          value="SEPARATE"
                          checked={includeFAIDData.billing_arrangement === 'SEPARATE'}
                          onChange={(e) =>
                            setIncludeFAIDData((prev) => ({
                              ...prev,
                              billing_arrangement: e.target.value as 'CONSOLIDATED' | 'SEPARATE',
                            }))
                          }
                          className="w-4 h-4 text-yellow-500 focus:ring-yellow-500 focus:ring-2"
                        />
                        Separate
                      </label>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Reason <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                      rows={4}
                      value={includeFAIDData.reason || ''}
                      onChange={(e) =>
                        setIncludeFAIDData((prev) => ({ ...prev, reason: e.target.value }))
                      }
                      placeholder="Explain why these FAIDs should be included..."
                      required
                    />
                  </div>
                </div>
              )}

              {/* POST_PAYMENT Form */}
              {selectedType === 'POST_PAYMENT' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Payment Amount <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="number"
                      step="0.01"
                      value={postPaymentData.payment_amount || ''}
                      onChange={(e) =>
                        setPostPaymentData((prev) => ({
                          ...prev,
                          payment_amount: parseFloat(e.target.value) || 0,
                        }))
                      }
                      placeholder="0.00"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Payment Date <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="date"
                      value={postPaymentData.payment_date || ''}
                      onChange={(e) =>
                        setPostPaymentData((prev) => ({ ...prev, payment_date: e.target.value }))
                      }
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Payment Reference <span className="text-red-500">*</span>
                    </label>
                    <Input
                      value={postPaymentData.payment_reference || ''}
                      onChange={(e) =>
                        setPostPaymentData((prev) => ({ ...prev, payment_reference: e.target.value }))
                      }
                      placeholder="e.g., BDO-TRF-20240110-001"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Payment Method <span className="text-red-500">*</span>
                    </label>
                    <select
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan"
                      value={postPaymentData.payment_method || 'BANK_TRANSFER'}
                      onChange={(e) =>
                        setPostPaymentData((prev) => ({
                          ...prev,
                          payment_method: e.target.value as any,
                        }))
                      }
                    >
                      <option value="BANK_TRANSFER">Bank Transfer</option>
                      <option value="CHECK">Check</option>
                      <option value="CASH">Cash</option>
                      <option value="ONLINE">Online</option>
                    </select>
                  </div>
                  {postPaymentData.payment_method === 'BANK_TRANSFER' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Bank Name
                      </label>
                      <Input
                        value={postPaymentData.bank_name || ''}
                        onChange={(e) =>
                          setPostPaymentData((prev) => ({ ...prev, bank_name: e.target.value }))
                        }
                        placeholder="e.g., BDO"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Invoice Numbers (Optional)
                    </label>
                    <Input
                      value={(postPaymentData.invoice_numbers || []).join(', ')}
                      onChange={(e) => {
                        const invoices = e.target.value.split(',').map((i) => i.trim()).filter(Boolean)
                        setPostPaymentData((prev) => ({ ...prev, invoice_numbers: invoices }))
                      }}
                      placeholder="INV-001, INV-002"
                    />
                    <p className="text-xs text-gray-500 mt-1">Separate multiple invoices with commas</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Notes
                    </label>
                    <textarea
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                      rows={3}
                      value={postPaymentData.reason || ''}
                      onChange={(e) =>
                        setPostPaymentData((prev) => ({ ...prev, reason: e.target.value }))
                      }
                      placeholder="Additional notes about the payment..."
                    />
                  </div>
                </div>
              )}

              {/* ADJUST_PAYMENT Form */}
              {selectedType === 'ADJUST_PAYMENT' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Original Payment Reference <span className="text-red-500">*</span>
                    </label>
                    <Input
                      value={adjustPaymentData.original_payment_reference || ''}
                      onChange={(e) =>
                        setAdjustPaymentData((prev) => ({ ...prev, original_payment_reference: e.target.value }))
                      }
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Original Amount <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="number"
                      step="0.01"
                      value={adjustPaymentData.original_amount || ''}
                      onChange={(e) =>
                        setAdjustPaymentData((prev) => ({
                          ...prev,
                          original_amount: parseFloat(e.target.value) || 0,
                        }))
                      }
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Adjusted Amount <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="number"
                      step="0.01"
                      value={adjustPaymentData.adjusted_amount || ''}
                      onChange={(e) =>
                        setAdjustPaymentData((prev) => ({
                          ...prev,
                          adjusted_amount: parseFloat(e.target.value) || 0,
                        }))
                      }
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Adjustment Type <span className="text-red-500">*</span>
                    </label>
                    <div className="flex gap-4">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          value="INCREASE"
                          checked={adjustPaymentData.adjustment_type === 'INCREASE'}
                          onChange={(e) =>
                            setAdjustPaymentData((prev) => ({
                              ...prev,
                              adjustment_type: e.target.value as any,
                            }))
                          }
                          className="w-4 h-4 text-yellow-500 focus:ring-yellow-500 focus:ring-2"
                        />
                        Increase
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          value="DECREASE"
                          checked={adjustPaymentData.adjustment_type === 'DECREASE'}
                          onChange={(e) =>
                            setAdjustPaymentData((prev) => ({
                              ...prev,
                              adjustment_type: e.target.value as any,
                            }))
                          }
                          className="w-4 h-4 text-yellow-500 focus:ring-yellow-500 focus:ring-2"
                        />
                        Decrease
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          value="REVERSAL"
                          checked={adjustPaymentData.adjustment_type === 'REVERSAL'}
                          onChange={(e) =>
                            setAdjustPaymentData((prev) => ({
                              ...prev,
                              adjustment_type: e.target.value as any,
                            }))
                          }
                          className="w-4 h-4 text-yellow-500 focus:ring-yellow-500 focus:ring-2"
                        />
                        Reversal
                      </label>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Affected Invoices
                    </label>
                    <Input
                      value={(adjustPaymentData.affected_invoices || []).join(', ')}
                      onChange={(e) => {
                        const invoices = e.target.value.split(',').map((i) => i.trim()).filter(Boolean)
                        setAdjustPaymentData((prev) => ({ ...prev, affected_invoices: invoices }))
                      }}
                      placeholder="INV-001, INV-002"
                    />
                    <p className="text-xs text-gray-500 mt-1">Separate multiple invoices with commas</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Reason <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                      rows={4}
                      value={adjustPaymentData.reason || ''}
                      onChange={(e) =>
                        setAdjustPaymentData((prev) => ({ ...prev, reason: e.target.value }))
                      }
                      placeholder="Explain why this adjustment is needed..."
                      required
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 4: Attachments */}
          {currentStep === 4 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-navy mb-2">Supporting Documents (Optional)</h3>
                <p className="text-gray-600">Upload files to support your request</p>
              </div>
              <AttachmentUpload
                attachments={attachments}
                onChange={setAttachments}
                maxFiles={5}
                maxSizeMB={10}
              />
            </div>
          )}

          {/* Step 5: Priority and Review */}
          {currentStep === 5 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-navy mb-2">Priority and Review</h3>
                <p className="text-gray-600">Set priority and review your request before submitting</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Priority
                </label>
                <div className="grid grid-cols-4 gap-3">
                  {(['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as BillingRequestPriority[]).map((p) => (
                    <button
                      key={p}
                      onClick={() => setPriority(p)}
                      className={`p-3 rounded-lg border-2 text-center transition-all ${
                        priority === p
                          ? 'border-cyan bg-cyan/5 font-semibold'
                          : 'border-gray-200 hover:border-cyan'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4 bg-gray-50 rounded-lg space-y-3">
                <h4 className="font-semibold text-navy">Request Summary</h4>
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="text-gray-600">Account:</span>{' '}
                    <span className="font-medium">
                      {selectedFaid} - {selectedAccountName}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Request Type:</span>{' '}
                    <span className="font-medium">
                      {selectedType && requestTypeConfig[selectedType].title}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Priority:</span>{' '}
                    <Badge
                      variant={
                        priority === 'URGENT'
                          ? 'destructive'
                          : priority === 'HIGH'
                          ? 'default'
                          : 'secondary'
                      }
                    >
                      {priority}
                    </Badge>
                  </div>
                  <div>
                    <span className="text-gray-600">Attachments:</span>{' '}
                    <span className="font-medium">{attachments.length} file(s)</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-gray-200 flex-shrink-0">
          <Button variant="outline" onClick={currentStep === 1 ? onClose : handleBack}>
            {currentStep === 1 ? 'Cancel' : 'Back'}
          </Button>
          <div className="flex gap-2">
            {currentStep < 5 ? (
              <Button onClick={handleNext}>
                Next <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            ) : (
              <Button
                onClick={handleSubmit}
                disabled={createMutation.isPending}
                className="bg-yellow hover:bg-yellow/90"
              >
                {createMutation.isPending ? 'Submitting...' : 'Submit Request'}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
