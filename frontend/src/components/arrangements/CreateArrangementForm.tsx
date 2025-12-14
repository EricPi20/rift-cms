import { useState, useEffect, useMemo } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Lightbulb, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { mockApi } from '@/api/mockApi'
import { useAuthStore } from '@/store/authStore'
import { useToast } from '@/hooks/useToast'
import { formatCurrency, formatPercent } from '@/lib/formatters'
import type { ArrangementType, Account } from '@/types'

interface CreateArrangementFormProps {
  faid: string
  accountName: string
  selectedFaids?: Set<string>
  allCorporationAccounts?: Array<{ faid: string; accountName: string }>
  onSuccess?: () => void
  onCancel?: () => void
  initialData?: Partial<FormData>
  arrangementId?: string // For editing existing arrangements
}

interface FormData {
  arrangement_type: ArrangementType
  total_amount: string
  notes: string
  down_payment: string
  num_installments: string
  start_date: string
  // Discount arrangement fields
  original_amount: string
  discount_percentage: string
  discount_amount: string
  payment_due_date: string
  discount_tier: string
  eligibility_criteria: string
  validity_period: string
  conditions: string
}

interface InstallmentScheduleItem {
  installmentNumber: number
  dueDate: string
  amount: number
}

// Helper to get minimum date (today) for date input
const getMinDate = () => {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// Helper to format date for display
const formatDate = (dateString: string): string => {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  })
}

// Helper to add months to a date
const addMonths = (date: Date, months: number): Date => {
  const result = new Date(date)
  result.setMonth(result.getMonth() + months)
  return result
}

// Generate installment schedule
const generateInstallmentSchedule = (
  startDate: string,
  numInstallments: number,
  monthlyAmount: number
): InstallmentScheduleItem[] => {
  const schedule: InstallmentScheduleItem[] = []
  const start = new Date(startDate)
  
  for (let i = 1; i <= numInstallments; i++) {
    const dueDate = addMonths(start, i - 1)
    schedule.push({
      installmentNumber: i,
      dueDate: dueDate.toISOString().split('T')[0],
      amount: monthlyAmount,
    })
  }
  
  return schedule
}

// Get approver - only Collection Cluster Head can approve
const getApprover = (amount: number): string => {
  return 'Collection Cluster Head'
}

// Generate AI suggestions (mock - would come from API in real app)
const generateAISuggestions = (account: Account | null): {
  recommendedTerm: number
  recommendedDownPayment: number
  successProbability: number
} => {
  if (!account) {
    return { recommendedTerm: 6, recommendedDownPayment: 0.1, successProbability: 75 }
  }
  
  // Simple logic based on account characteristics
  let recommendedTerm = 6
  let recommendedDownPayment = 0.1 // 10%
  let successProbability = 75
  
  if (account.daysPastDue > 365) {
    recommendedTerm = 12
    recommendedDownPayment = 0.2 // 20%
    successProbability = 60
  } else if (account.daysPastDue > 180) {
    recommendedTerm = 9
    recommendedDownPayment = 0.15 // 15%
    successProbability = 70
  } else if (account.daysPastDue > 90) {
    recommendedTerm = 6
    recommendedDownPayment = 0.1 // 10%
    successProbability = 78
  } else {
    recommendedTerm = 3
    recommendedDownPayment = 0.05 // 5%
    successProbability = 85
  }
  
  // Adjust based on risk tier
  if (account.riskTier === 'CRITICAL') {
    successProbability -= 10
    recommendedDownPayment += 0.05
  } else if (account.riskTier === 'HIGH') {
    successProbability -= 5
  }
  
  return {
    recommendedTerm,
    recommendedDownPayment: Math.min(recommendedDownPayment, 0.3), // Cap at 30%
    successProbability: Math.max(successProbability, 50), // Min 50%
  }
}

export function CreateArrangementForm({
  faid,
  accountName,
  selectedFaids,
  allCorporationAccounts,
  onSuccess,
  onCancel,
  initialData,
  arrangementId,
}: CreateArrangementFormProps) {
  const isEditMode = !!arrangementId
  const queryClient = useQueryClient()
  const currentUser = useAuthStore((state) => state.currentUser)
  const { showToast } = useToast()
  
  // Determine which FAIDs are included in this arrangement
  const includedFaids = useMemo(() => {
    if (selectedFaids && selectedFaids.size > 0) {
      return Array.from(selectedFaids)
    }
    return [faid]
  }, [selectedFaids, faid])

  // Get account details for included FAIDs
  const includedAccounts = useMemo(() => {
    if (!allCorporationAccounts) return []
    return allCorporationAccounts.filter(acc => includedFaids.includes(acc.faid))
  }, [allCorporationAccounts, includedFaids])
  
  // Fetch existing arrangement if editing
  const { data: existingArrangement } = useQuery({
    queryKey: ['arrangement', arrangementId],
    queryFn: () => {
      if (!arrangementId) return null
      return mockApi.arrangements.getById(arrangementId)
    },
    enabled: isEditMode && !!arrangementId,
  })
  
  const [currentStep, setCurrentStep] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState<FormData>({
    arrangement_type: initialData?.arrangement_type || 'INSTALLMENT',
    total_amount: initialData?.total_amount || '',
    notes: initialData?.notes || '',
    down_payment: initialData?.down_payment || '',
    num_installments: initialData?.num_installments || '6',
    start_date: initialData?.start_date || getMinDate(),
    // Discount fields
    original_amount: initialData?.original_amount || '',
    discount_percentage: initialData?.discount_percentage || '',
    discount_amount: initialData?.discount_amount || '',
    payment_due_date: initialData?.payment_due_date || '',
    discount_tier: initialData?.discount_tier || '',
    eligibility_criteria: initialData?.eligibility_criteria || '',
    validity_period: initialData?.validity_period || '',
    conditions: initialData?.conditions || '',
  })
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({})

  // Fetch account to get overdue amount and for AI suggestions
  const { data: account } = useQuery({
    queryKey: ['account', faid],
    queryFn: () => mockApi.accounts.getById(faid),
    enabled: !!faid,
  })

  // Pre-fill total amount and original amount with account overdue amount
  useEffect(() => {
    if (account && account.overdueAmount > 0) {
      setFormData((prev) => {
        const updates: Partial<FormData> = {}
        
        // For DISCOUNT type, always set original_amount to overdue amount if not set or if it's 0
        if (prev.arrangement_type === 'DISCOUNT') {
          if (!prev.original_amount || parseFloat(prev.original_amount) === 0) {
            updates.original_amount = account.overdueAmount.toString()
          }
          // Also set total_amount if not set
          if (!prev.total_amount || parseFloat(prev.total_amount) === 0) {
            updates.total_amount = account.overdueAmount.toString()
          }
        } else {
          // For other types, set total_amount if not set
          if (!prev.total_amount || parseFloat(prev.total_amount) === 0) {
            updates.total_amount = account.overdueAmount.toString()
          }
        }
        
        return { ...prev, ...updates }
      })
    }
  }, [account, formData.arrangement_type])

  // Calculate discount values when discount fields change
  useEffect(() => {
    if (formData.arrangement_type === 'DISCOUNT') {
      const original = parseFloat(formData.original_amount) || 0
      const discountPct = parseFloat(formData.discount_percentage) || 0
      const discountAmt = parseFloat(formData.discount_amount) || 0
      
      // Only calculate if we have original amount
      if (original > 0) {
        let newDiscountAmt = discountAmt
        let newDiscountPct = discountPct
        let finalAmount = original
        let shouldUpdate = false

        // If user entered percentage, calculate amount
        if (discountPct > 0 && discountPct <= 100) {
          const calculatedDiscount = (original * discountPct) / 100
          // Only update if the calculated value is different from current (to avoid loops)
          if (Math.abs(calculatedDiscount - discountAmt) > 0.01) {
            newDiscountAmt = calculatedDiscount
            shouldUpdate = true
          }
        }
        // If user entered amount, calculate percentage
        else if (discountAmt > 0 && discountAmt <= original) {
          const calculatedPct = (discountAmt / original) * 100
          // Only update if the calculated value is different from current (to avoid loops)
          if (Math.abs(calculatedPct - discountPct) > 0.01) {
            newDiscountPct = calculatedPct
            shouldUpdate = true
          }
        }

        // Calculate final amount
        if (newDiscountAmt > 0) {
          finalAmount = original - newDiscountAmt
          if (Math.abs(finalAmount - parseFloat(formData.total_amount || '0')) > 0.01) {
            shouldUpdate = true
          }
        } else {
          finalAmount = original
        }

        if (shouldUpdate) {
          setFormData((prev) => ({
            ...prev,
            discount_amount: newDiscountAmt > 0 ? newDiscountAmt.toFixed(2) : prev.discount_amount,
            discount_percentage: newDiscountPct > 0 ? newDiscountPct.toFixed(2) : prev.discount_percentage,
            total_amount: finalAmount.toFixed(2),
          }))
        }
      }
    }
  }, [formData.arrangement_type, formData.original_amount, formData.discount_percentage, formData.discount_amount])

  // Calculate monthly amount
  const calculatedValues = useMemo(() => {
    const totalAmount = parseFloat(formData.total_amount) || 0
    const downPayment = parseFloat(formData.down_payment) || 0
    const numInstallments = parseInt(formData.num_installments) || 0

    const remainingAfterDown = totalAmount - downPayment
    const monthlyAmount = numInstallments > 0 ? remainingAfterDown / numInstallments : 0

    // Calculate end date
    let endDate = ''
    if (formData.start_date && numInstallments > 0) {
      const startDate = new Date(formData.start_date)
      const endDateObj = addMonths(startDate, numInstallments - 1)
      const year = endDateObj.getFullYear()
      const month = String(endDateObj.getMonth() + 1).padStart(2, '0')
      const day = String(endDateObj.getDate()).padStart(2, '0')
      endDate = `${year}-${month}-${day}`
    }

    // Generate installment schedule
    const schedule = formData.start_date && numInstallments > 0 && monthlyAmount > 0
      ? generateInstallmentSchedule(formData.start_date, numInstallments, monthlyAmount)
      : []

    return {
      monthlyAmount,
      endDate,
      schedule,
      netTotal: totalAmount,
    }
  }, [formData.total_amount, formData.down_payment, formData.num_installments, formData.start_date])

  // Get AI suggestions
  const aiSuggestions = useMemo(() => generateAISuggestions(account || null), [account])

  // Get approver
  const approver = useMemo(() => {
    const amount = parseFloat(formData.total_amount) || 0
    return getApprover(amount)
  }, [formData.total_amount])

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => {
      const updated = {
        ...prev,
        [name]: value,
      }
      // Auto-set installments to 1 for SETTLEMENT type
      if (name === 'arrangement_type' && value === 'SETTLEMENT') {
        updated.num_installments = '1'
      } else if (name === 'arrangement_type' && prev.num_installments === '1' && value !== 'SETTLEMENT' && value !== 'DISCOUNT') {
        // Reset to default if changing away from SETTLEMENT
        updated.num_installments = '6'
      }
      // For DISCOUNT type, set payment_due_date to 30 days from today if not set
      // Also auto-fill original_amount with account overdue amount if available
      if (name === 'arrangement_type' && value === 'DISCOUNT') {
        if (!updated.payment_due_date) {
          const dueDate = new Date()
          dueDate.setDate(dueDate.getDate() + 30)
          const year = dueDate.getFullYear()
          const month = String(dueDate.getMonth() + 1).padStart(2, '0')
          const day = String(dueDate.getDate()).padStart(2, '0')
          updated.payment_due_date = `${year}-${month}-${day}`
          updated.validity_period = `${year}-${month}-${day}`
        }
        // Auto-fill original_amount if not set or is 0
        if (account && (!updated.original_amount || parseFloat(updated.original_amount) === 0)) {
          updated.original_amount = account.overdueAmount.toString()
          updated.total_amount = account.overdueAmount.toString()
        }
      }
      // When discount tier is selected, auto-fill discount percentage
      if (name === 'discount_tier' && value && value !== '') {
        const tierValue = parseFloat(value.replace('%', ''))
        if (!isNaN(tierValue)) {
          updated.discount_percentage = tierValue.toFixed(2)
        }
      }
      // When discount percentage is manually changed, clear tier selection if it doesn't match
      if (name === 'discount_percentage' && updated.discount_tier) {
        const tierValue = parseFloat(updated.discount_tier.replace('%', ''))
        const enteredValue = parseFloat(value) || 0
        if (Math.abs(tierValue - enteredValue) > 0.01) {
          updated.discount_tier = ''
        }
      }
      return updated
    })
    // Clear error when user starts typing
    if (errors[name as keyof typeof errors]) {
      setErrors((prev) => ({
        ...prev,
        [name]: undefined,
      }))
    }
  }

  const formatAmountInput = (value: string): string => {
    const cleaned = value.replace(/[^\d.]/g, '')
    const parts = cleaned.split('.')
    if (parts.length > 2) {
      return parts[0] + '.' + parts.slice(1).join('')
    }
    return cleaned
  }

  const handleAmountChange = (fieldName: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatAmountInput(e.target.value)
    setFormData((prev) => {
      const updated = {
        ...prev,
        [fieldName]: formatted,
      }
      
      // For discount arrangements, calculate values immediately
      if (prev.arrangement_type === 'DISCOUNT' && (fieldName === 'original_amount' || fieldName === 'discount_percentage' || fieldName === 'discount_amount')) {
        const original = fieldName === 'original_amount' ? parseFloat(formatted) || 0 : parseFloat(prev.original_amount) || 0
        const discountPct = fieldName === 'discount_percentage' ? parseFloat(formatted) || 0 : parseFloat(prev.discount_percentage) || 0
        const discountAmt = fieldName === 'discount_amount' ? parseFloat(formatted) || 0 : parseFloat(prev.discount_amount) || 0
        
        if (original > 0) {
          // If user is typing percentage, calculate amount
          if (fieldName === 'discount_percentage' && discountPct > 0 && discountPct <= 100) {
            const calculatedDiscount = (original * discountPct) / 100
            const finalAmount = original - calculatedDiscount
            updated.discount_amount = calculatedDiscount.toFixed(2)
            updated.total_amount = finalAmount.toFixed(2)
          } 
          // If user is typing amount, calculate percentage
          else if (fieldName === 'discount_amount' && discountAmt > 0 && discountAmt <= original) {
            const calculatedPct = (discountAmt / original) * 100
            const finalAmount = original - discountAmt
            updated.discount_percentage = calculatedPct.toFixed(2)
            updated.total_amount = finalAmount.toFixed(2)
          } 
          // If user is typing original amount, recalculate based on existing discount
          else if (fieldName === 'original_amount') {
            if (discountPct > 0 && discountPct <= 100) {
              const calculatedDiscount = (original * discountPct) / 100
              const finalAmount = original - calculatedDiscount
              updated.discount_amount = calculatedDiscount.toFixed(2)
              updated.total_amount = finalAmount.toFixed(2)
            } else if (discountAmt > 0 && discountAmt <= original) {
              const finalAmount = original - discountAmt
              updated.total_amount = finalAmount.toFixed(2)
            } else {
              updated.total_amount = original.toFixed(2)
            }
          }
        }
      }
      
      return updated
    })
    if (errors[fieldName as keyof typeof errors]) {
      setErrors((prev) => ({
        ...prev,
        [fieldName]: undefined,
      }))
    }
  }

  const validateStep = (step: number): boolean => {
    const newErrors: Partial<Record<keyof FormData, string>> = {}

    if (step === 1) {
      // Validate arrangement type
      if (!formData.arrangement_type) {
        newErrors.arrangement_type = 'Arrangement type is required'
      }

      if (formData.arrangement_type === 'DISCOUNT') {
        // Validate discount fields
        const originalAmount = parseFloat(formData.original_amount)
        if (!formData.original_amount || isNaN(originalAmount) || originalAmount <= 0) {
          newErrors.original_amount = 'Original amount must be greater than 0'
        }

        const discountPct = parseFloat(formData.discount_percentage)
        const discountAmt = parseFloat(formData.discount_amount)
        
        // At least one of percentage or amount must be provided
        if ((!formData.discount_percentage || isNaN(discountPct) || discountPct <= 0) && 
            (!formData.discount_amount || isNaN(discountAmt) || discountAmt <= 0)) {
          newErrors.discount_percentage = 'Discount percentage or amount is required'
          newErrors.discount_amount = 'Discount percentage or amount is required'
        } else {
          // Validate the provided value
          if (formData.discount_percentage && (!isNaN(discountPct) && (discountPct <= 0 || discountPct > 100))) {
            newErrors.discount_percentage = 'Discount percentage must be between 0 and 100'
          }
          if (formData.discount_amount && (!isNaN(discountAmt) && (discountAmt <= 0 || (originalAmount > 0 && discountAmt > originalAmount)))) {
            newErrors.discount_amount = 'Discount amount must be greater than 0 and less than original amount'
          }
        }

        if (!formData.payment_due_date) {
          newErrors.payment_due_date = 'Payment due date is required'
        }
      } else {
        // Validate total amount for non-discount arrangements
        const totalAmount = parseFloat(formData.total_amount)
        if (!formData.total_amount || isNaN(totalAmount) || totalAmount <= 0) {
          newErrors.total_amount = 'Total amount must be greater than 0'
        }
      }
    }

    if (step === 2) {
      if (formData.arrangement_type !== 'DISCOUNT') {
        // Validate down payment (optional but must be valid if provided)
        if (formData.down_payment) {
          const downPayment = parseFloat(formData.down_payment)
          if (isNaN(downPayment) || downPayment < 0) {
            newErrors.down_payment = 'Down payment must be 0 or greater'
          } else {
            const totalAmount = parseFloat(formData.total_amount) || 0
            if (downPayment > totalAmount) {
              newErrors.down_payment = 'Down payment cannot exceed total amount'
            }
          }
        }

        // Validate number of installments
        const numInstallments = parseInt(formData.num_installments)
        if (!formData.num_installments || isNaN(numInstallments) || numInstallments < 1) {
          newErrors.num_installments = 'Number of installments must be at least 1'
        }

        // Validate start date
        if (!formData.start_date) {
          newErrors.start_date = 'Start date is required'
        }
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleNext = () => {
    const isValid = validateStep(currentStep)
    if (isValid) {
      setCurrentStep((prev) => Math.min(prev + 1, 3))
    } else {
      // Show error message if validation fails
      const stepErrors = Object.entries(errors)
        .filter(([_, value]) => value)
        .map(([key, value]) => `${key}: ${value}`)
      
      if (stepErrors.length > 0) {
        // Show first error in toast
        showToast(stepErrors[0], 'error')
        // Also scroll to first error field
        const firstErrorField = Object.keys(errors).find(key => errors[key as keyof typeof errors])
        if (firstErrorField) {
          const element = document.getElementById(firstErrorField)
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' })
            element.focus()
          }
        }
      } else {
        showToast('Please fill in all required fields', 'error')
      }
    }
  }

  const handlePrevious = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1))
  }

  const handleSaveDraft = async () => {
    if (!currentUser) {
      showToast('User not authenticated', 'error')
      return
    }

    if (!validateStep(1) || !validateStep(2)) {
      showToast('Please fix validation errors before saving', 'error')
      return
    }

    setIsSubmitting(true)

    try {
      const totalAmount = parseFloat(formData.total_amount)
      const downPayment = parseFloat(formData.down_payment) || 0
      // For DISCOUNT type, set num_installments to 1 (single payment)
      const numInstallments = formData.arrangement_type === 'DISCOUNT' ? 1 : parseInt(formData.num_installments)
      const monthlyAmount = formData.arrangement_type === 'DISCOUNT' ? totalAmount : calculatedValues.monthlyAmount

      const arrangementPayload: any = {
        faid,
        faids: includedFaids.length > 1 ? includedFaids : undefined, // Include faids array if multiple
        arrangement_type: formData.arrangement_type,
        total_amount: totalAmount,
        down_payment: downPayment,
        monthly_amount: monthlyAmount,
        num_installments: numInstallments,
        start_date: formData.start_date,
        end_date: calculatedValues.endDate,
        status: 'DRAFT' as const,
        approval_notes: formData.notes || undefined,
        created_by: String(currentUser.id),
      }

      // Add discount fields if DISCOUNT type
      if (formData.arrangement_type === 'DISCOUNT') {
        arrangementPayload.original_amount = parseFloat(formData.original_amount) || 0
        arrangementPayload.discount_percentage = parseFloat(formData.discount_percentage) || 0
        arrangementPayload.discount_amount = parseFloat(formData.discount_amount) || 0
        arrangementPayload.payment_due_date = formData.payment_due_date
        arrangementPayload.payment_status = 'PENDING'
        arrangementPayload.discount_tier = formData.discount_tier || undefined
        arrangementPayload.eligibility_criteria = formData.eligibility_criteria || undefined
        arrangementPayload.validity_period = formData.validity_period || undefined
        arrangementPayload.conditions = formData.conditions || undefined
        arrangementPayload.end_date = formData.payment_due_date
      }

      await mockApi.arrangements.create(arrangementPayload)

      showToast('Payment arrangement saved as draft!', 'success')
      
      // Invalidate all arrangement queries to refresh the list
      // This will invalidate ['arrangements'], ['arrangements', faid], ['arrangements', faid, status], etc.
      queryClient.invalidateQueries({ queryKey: ['arrangements'] })
      queryClient.invalidateQueries({ queryKey: ['account', faid] })
      
      // Force refetch to ensure UI updates immediately
      await Promise.all([
        queryClient.refetchQueries({ queryKey: ['arrangements'] }),
        queryClient.refetchQueries({ queryKey: ['account', faid] }),
      ])

      onSuccess?.()
    } catch (error) {
      console.error('Error saving arrangement:', error)
      showToast(
        error instanceof Error ? error.message : 'Failed to save arrangement. Please try again.',
        'error'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmit = async () => {
    if (!currentUser) {
      showToast('User not authenticated', 'error')
      return
    }

    // Role check: Only ANALYST can create payment arrangements
    if (currentUser.role !== 'ANALYST') {
      showToast('Only Collection Analysts can create Payment Arrangements', 'error')
      return
    }

    if (!validateStep(1) || !validateStep(2)) {
      showToast('Please fix validation errors before submitting', 'error')
      return
    }

    setIsSubmitting(true)

    try {
      const totalAmount = parseFloat(formData.total_amount)
      const downPayment = parseFloat(formData.down_payment) || 0
      // For DISCOUNT type, set num_installments to 1 (single payment)
      const numInstallments = formData.arrangement_type === 'DISCOUNT' ? 1 : parseInt(formData.num_installments)
      const monthlyAmount = formData.arrangement_type === 'DISCOUNT' ? totalAmount : calculatedValues.monthlyAmount

      // Create as DRAFT first
      const arrangementPayload: any = {
        faid,
        faids: includedFaids.length > 1 ? includedFaids : undefined, // Include faids array if multiple
        arrangement_type: formData.arrangement_type,
        total_amount: totalAmount,
        down_payment: downPayment,
        monthly_amount: monthlyAmount,
        num_installments: numInstallments,
        start_date: formData.start_date,
        end_date: calculatedValues.endDate,
        status: 'DRAFT' as const,
        approval_notes: formData.notes || undefined,
        created_by: String(currentUser.id),
      }

      // Add discount fields if DISCOUNT type
      if (formData.arrangement_type === 'DISCOUNT') {
        arrangementPayload.original_amount = parseFloat(formData.original_amount) || 0
        arrangementPayload.discount_percentage = parseFloat(formData.discount_percentage) || 0
        arrangementPayload.discount_amount = parseFloat(formData.discount_amount) || 0
        arrangementPayload.payment_due_date = formData.payment_due_date
        arrangementPayload.payment_status = 'PENDING'
        arrangementPayload.discount_tier = formData.discount_tier || undefined
        arrangementPayload.eligibility_criteria = formData.eligibility_criteria || undefined
        arrangementPayload.validity_period = formData.validity_period || undefined
        arrangementPayload.conditions = formData.conditions || undefined
        arrangementPayload.end_date = formData.payment_due_date
        // For discount, ensure num_installments is 1 and monthly_amount equals total
        arrangementPayload.num_installments = 1
        arrangementPayload.monthly_amount = totalAmount
      }

      if (isEditMode && arrangementId) {
        // Update existing arrangement
        await mockApi.arrangements.update(arrangementId, arrangementPayload)
        // Always submit for approval after edit (if in DRAFT or PENDING_ENDORSEMENT status)
        const updatedArrangement = await mockApi.arrangements.getById(arrangementId)
        if (updatedArrangement && (updatedArrangement.status === 'DRAFT' || updatedArrangement.status === 'PENDING_ENDORSEMENT')) {
          await mockApi.arrangements.submit(arrangementId)
        }
        showToast('Payment arrangement updated and submitted for approval!', 'success')
      } else {
        const createdArrangement = await mockApi.arrangements.create(arrangementPayload)
        // Submit for approval (will set status to PENDING_ENDORSEMENT for LEAD)
        await mockApi.arrangements.submit(createdArrangement.arrangement_id)
        showToast('Payment arrangement submitted for approval!', 'success')
      }
      
      // Invalidate all arrangement queries to refresh the list
      // This will invalidate ['arrangements'], ['arrangements', faid], ['arrangements', faid, status], etc.
      queryClient.invalidateQueries({ queryKey: ['arrangements'] })
      queryClient.invalidateQueries({ queryKey: ['account', faid] })
      
      // Force refetch to ensure UI updates immediately
      await Promise.all([
        queryClient.refetchQueries({ queryKey: ['arrangements'] }),
        queryClient.refetchQueries({ queryKey: ['account', faid] }),
      ])

      onSuccess?.()
    } catch (error) {
      console.error('Error submitting arrangement:', error)
      showToast(
        error instanceof Error ? error.message : 'Failed to submit arrangement. Please try again.',
        'error'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="w-full">
      {/* Progress Steps */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          {[1, 2, 3].map((step) => (
            <div key={step} className="flex items-center flex-1">
              <div className="flex flex-col items-center flex-1">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                    currentStep >= step
                      ? 'bg-cyan text-white'
                      : 'bg-gray-200 text-gray-600'
                  }`}
                >
                  {currentStep > step ? (
                    <CheckCircle2 className="h-6 w-6" />
                  ) : (
                    step
                  )}
                </div>
                <div className="mt-2 text-sm font-medium text-gray-700">
                  {step === 1 && 'Basic Info'}
                  {step === 2 && 'Payment Terms'}
                  {step === 3 && 'Review'}
                </div>
              </div>
              {step < 3 && (
                <div
                  className={`h-1 flex-1 mx-2 ${
                    currentStep > step ? 'bg-cyan' : 'bg-gray-200'
                  }`}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Form */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-navy">
                {isEditMode ? 'Edit Payment Arrangement' : 'Create Payment Arrangement'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* Step 1: Basic Info */}
              {currentStep === 1 && (
                <div className="space-y-6">
                  {/* Accounts Included - Show list if multiple FAIDs */}
                  {includedFaids.length > 1 ? (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Accounts Included in This Arrangement ({includedFaids.length})
                      </label>
                      <div className="space-y-2 max-h-48 overflow-y-auto border border-gray-200 rounded-lg p-3 bg-gray-50">
                        {includedAccounts.length > 0 ? (
                          includedAccounts.map((acc) => (
                            <div
                              key={acc.faid}
                              className="flex items-center justify-between p-2 bg-white rounded border border-gray-200 hover:border-cyan transition-colors"
                            >
                              <div className="flex-1">
                                <Link
                                  to={`/accounts/${acc.faid}`}
                                  className="text-cyan hover:text-cyan/80 font-medium text-sm"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {acc.accountName}
                                </Link>
                                <div className="text-xs text-gray-500 font-mono mt-0.5">{acc.faid}</div>
                              </div>
                            </div>
                          ))
                        ) : (
                          includedFaids.map((faid) => (
                            <div
                              key={faid}
                              className="flex items-center justify-between p-2 bg-white rounded border border-gray-200"
                            >
                              <div className="flex-1">
                                <span className="text-sm font-medium text-gray-700">{faid}</span>
                                <div className="text-xs text-gray-500 font-mono mt-0.5">{faid}</div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        This payment arrangement will include all {includedFaids.length} selected accounts.
                      </p>
                    </div>
                  ) : (
                    /* Single Account - Show as before */
                    <div>
                      <label htmlFor="account" className="block text-sm font-medium text-gray-700 mb-1">
                        Account
                      </label>
                      <Input
                        id="account"
                        type="text"
                        value={accountName}
                        disabled
                        readOnly
                        className="bg-gray-50 cursor-not-allowed"
                      />
                    </div>
                  )}

                  {/* Arrangement Type */}
                  <div>
                    <label htmlFor="arrangement_type" className="block text-sm font-medium text-gray-700 mb-1">
                      Arrangement Type <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="arrangement_type"
                      name="arrangement_type"
                      value={formData.arrangement_type}
                      onChange={handleChange}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      required
                    >
                      <option value="INSTALLMENT">Installment</option>
                      <option value="RESTRUCTURE">Restructure</option>
                      <option value="SETTLEMENT">Settlement</option>
                      <option value="DISCOUNT">Discount</option>
                    </select>
                    {errors.arrangement_type && (
                      <p className="mt-1 text-sm text-red-500">{errors.arrangement_type}</p>
                    )}
                  </div>

                  {/* For DISCOUNT: Original Amount */}
                  {formData.arrangement_type === 'DISCOUNT' ? (
                    <>
                      <div>
                        <label htmlFor="original_amount" className="block text-sm font-medium text-gray-700 mb-1">
                          Original Amount (Before Discount) <span className="text-red-500">*</span>
                        </label>
                        <Input
                          id="original_amount"
                          name="original_amount"
                          type="text"
                          value={formData.original_amount}
                          onChange={handleAmountChange('original_amount')}
                          placeholder={account ? account.overdueAmount.toString() : "0.00"}
                          className={errors.original_amount ? 'border-red-500' : ''}
                          required
                        />
                        {formData.original_amount && (
                          <div className="mt-1 text-sm text-gray-600">
                            {formatCurrency(parseFloat(formData.original_amount) || 0)}
                          </div>
                        )}
                        {errors.original_amount && (
                          <p className="mt-1 text-sm text-red-500">{errors.original_amount}</p>
                        )}
                        {account && (
                          <div className="mt-1 space-y-1">
                            <p className="text-xs text-gray-500">
                              Account overdue: {formatCurrency(account.overdueAmount)}
                            </p>
                            {(!formData.original_amount || parseFloat(formData.original_amount) === 0) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setFormData((prev) => ({
                                    ...prev,
                                    original_amount: account.overdueAmount.toString(),
                                    total_amount: account.overdueAmount.toString(),
                                  }))
                                  // Clear any errors
                                  setErrors((prev) => ({
                                    ...prev,
                                    original_amount: undefined,
                                  }))
                                }}
                                className="text-xs text-cyan hover:text-cyan/80 underline"
                              >
                                Click to use account overdue amount
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="discount_percentage" className="block text-sm font-medium text-gray-700 mb-1">
                            Discount Percentage <span className="text-red-500">*</span>
                          </label>
                          <Input
                            id="discount_percentage"
                            name="discount_percentage"
                            type="text"
                            value={formData.discount_percentage}
                            onChange={handleAmountChange('discount_percentage')}
                            placeholder="0.00"
                            className={errors.discount_percentage ? 'border-red-500' : ''}
                            disabled={!!formData.discount_tier}
                            required
                          />
                          {formData.discount_percentage && (
                            <div className="mt-1 text-sm text-gray-600">
                              {formatPercent(parseFloat(formData.discount_percentage) || 0)}
                            </div>
                          )}
                          {errors.discount_percentage && (
                            <p className="mt-1 text-sm text-red-500">{errors.discount_percentage}</p>
                          )}
                          {formData.discount_tier && (
                            <p className="mt-1 text-xs text-gray-500">
                              Auto-filled from selected tier
                            </p>
                          )}
                        </div>

                        <div>
                          <label htmlFor="discount_amount" className="block text-sm font-medium text-gray-700 mb-1">
                            Discount Amount <span className="text-red-500">*</span>
                          </label>
                          <Input
                            id="discount_amount"
                            name="discount_amount"
                            type="text"
                            value={formData.discount_amount}
                            onChange={handleAmountChange('discount_amount')}
                            placeholder="0.00"
                            className={errors.discount_amount ? 'border-red-500' : ''}
                            required
                          />
                          {formData.discount_amount && (
                            <div className="mt-1 text-sm text-gray-600">
                              {formatCurrency(parseFloat(formData.discount_amount) || 0)}
                            </div>
                          )}
                          {errors.discount_amount && (
                            <p className="mt-1 text-sm text-red-500">{errors.discount_amount}</p>
                          )}
                        </div>
                      </div>

                      <div className="p-4 bg-green/10 border border-green/20 rounded-md">
                        <div className="text-sm font-semibold text-navy mb-2">Final Amount to Pay:</div>
                        <div className="text-2xl font-bold text-green">
                          {formatCurrency(parseFloat(formData.total_amount) || 0)}
                        </div>
                        <div className="text-xs text-gray-600 mt-1">
                          Original: {formatCurrency(parseFloat(formData.original_amount) || 0)} - Discount: {formatCurrency(parseFloat(formData.discount_amount) || 0)}
                        </div>
                      </div>

                      <div>
                        <label htmlFor="payment_due_date" className="block text-sm font-medium text-gray-700 mb-1">
                          Payment Due Date <span className="text-red-500">*</span>
                        </label>
                        <Input
                          id="payment_due_date"
                          name="payment_due_date"
                          type="date"
                          value={formData.payment_due_date}
                          onChange={handleChange}
                          min={getMinDate()}
                          className={errors.payment_due_date ? 'border-red-500' : ''}
                          required
                        />
                        {errors.payment_due_date && (
                          <p className="mt-1 text-sm text-red-500">{errors.payment_due_date}</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="discount_tier" className="block text-sm font-medium text-gray-700 mb-1">
                          Discount Tier (Optional)
                        </label>
                        <select
                          id="discount_tier"
                          name="discount_tier"
                          value={formData.discount_tier}
                          onChange={handleChange}
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        >
                          <option value="">Select tier (optional)</option>
                          <option value="10%">10%</option>
                          <option value="20%">20%</option>
                          <option value="30%">30%</option>
                        </select>
                        <p className="mt-1 text-xs text-gray-500">
                          Selecting a tier will auto-fill the discount percentage above
                        </p>
                      </div>

                      <div>
                        <label htmlFor="eligibility_criteria" className="block text-sm font-medium text-gray-700 mb-1">
                          Eligibility Criteria Met
                        </label>
                        <textarea
                          id="eligibility_criteria"
                          name="eligibility_criteria"
                          value={formData.eligibility_criteria}
                          onChange={handleChange}
                          rows={3}
                          placeholder="Describe the eligibility criteria met..."
                          className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        />
                      </div>

                      <div>
                        <label htmlFor="validity_period" className="block text-sm font-medium text-gray-700 mb-1">
                          Validity Period (Offer Valid Until)
                        </label>
                        <Input
                          id="validity_period"
                          name="validity_period"
                          type="date"
                          value={formData.validity_period}
                          onChange={handleChange}
                          min={getMinDate()}
                        />
                      </div>

                      <div>
                        <label htmlFor="conditions" className="block text-sm font-medium text-gray-700 mb-1">
                          Conditions
                        </label>
                        <textarea
                          id="conditions"
                          name="conditions"
                          value={formData.conditions}
                          onChange={handleChange}
                          rows={3}
                          placeholder="e.g., must pay in full by due date"
                          className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        />
                      </div>
                    </>
                  ) : (
                    /* For non-DISCOUNT: Total Amount */
                    <div>
                      <label htmlFor="total_amount" className="block text-sm font-medium text-gray-700 mb-1">
                        Total Amount <span className="text-red-500">*</span>
                      </label>
                      <Input
                        id="total_amount"
                        name="total_amount"
                        type="text"
                        value={formData.total_amount}
                        onChange={handleAmountChange('total_amount')}
                        placeholder="0.00"
                        className={errors.total_amount ? 'border-red-500' : ''}
                        required
                      />
                      {formData.total_amount && (
                        <div className="mt-1 text-sm text-gray-600">
                          {formatCurrency(parseFloat(formData.total_amount) || 0)}
                        </div>
                      )}
                      {errors.total_amount && (
                        <p className="mt-1 text-sm text-red-500">{errors.total_amount}</p>
                      )}
                      {account && (
                        <p className="mt-1 text-xs text-gray-500">
                          Account overdue: {formatCurrency(account.overdueAmount)}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Notes */}
                  <div>
                    <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-1">
                      Notes
                    </label>
                    <textarea
                      id="notes"
                      name="notes"
                      value={formData.notes}
                      onChange={handleChange}
                      rows={4}
                      placeholder="Enter notes about this payment arrangement..."
                      className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    />
                  </div>
                </div>
              )}

              {/* Step 2: Payment Terms */}
              {currentStep === 2 && (
                <div className="space-y-6">
                  {formData.arrangement_type === 'DISCOUNT' ? (
                    /* Discount arrangement fields are already in Step 1 */
                    <div className="p-4 bg-blue/10 border border-blue/20 rounded-md">
                      <p className="text-sm text-gray-700">
                        Discount arrangement details are configured in Step 1. Review the information above and proceed to review.
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Down Payment */}
                      <div>
                        <label htmlFor="down_payment" className="block text-sm font-medium text-gray-700 mb-1">
                          Down Payment (Optional)
                        </label>
                        <Input
                          id="down_payment"
                          name="down_payment"
                          type="text"
                          value={formData.down_payment}
                          onChange={handleAmountChange('down_payment')}
                          placeholder="0.00"
                          className={errors.down_payment ? 'border-red-500' : ''}
                        />
                        {formData.down_payment && (
                          <div className="mt-1 text-sm text-gray-600">
                            {formatCurrency(parseFloat(formData.down_payment) || 0)}
                          </div>
                        )}
                        {errors.down_payment && (
                          <p className="mt-1 text-sm text-red-500">{errors.down_payment}</p>
                        )}
                      </div>

                      {/* Number of Installments */}
                      <div>
                        <label htmlFor="num_installments" className="block text-sm font-medium text-gray-700 mb-1">
                          Number of Installments <span className="text-red-500">*</span>
                        </label>
                        <select
                          id="num_installments"
                          name="num_installments"
                          value={formData.num_installments}
                          onChange={handleChange}
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                          required
                        >
                          <option value="1">1 month (One-time payment)</option>
                          <option value="3">3 months</option>
                          <option value="6">6 months</option>
                          <option value="9">9 months</option>
                          <option value="12">12 months</option>
                        </select>
                        {errors.num_installments && (
                          <p className="mt-1 text-sm text-red-500">{errors.num_installments}</p>
                        )}
                      </div>

                      {/* Monthly Amount (Auto-calculated) */}
                      {calculatedValues.monthlyAmount > 0 && (
                        <div className="p-4 bg-cyan/10 border border-cyan/20 rounded-md">
                          <div className="text-sm font-semibold text-navy mb-2">Calculated Monthly Amount:</div>
                          <div className="text-2xl font-bold text-cyan">
                            {formatCurrency(calculatedValues.monthlyAmount)}
                          </div>
                          <div className="text-xs text-gray-600 mt-2">
                            ({formatCurrency(parseFloat(formData.total_amount) || 0)} - {formatCurrency(parseFloat(formData.down_payment) || 0)}) ÷ {formData.num_installments} months
                          </div>
                        </div>
                      )}

                      {/* Start Date */}
                      <div>
                        <label htmlFor="start_date" className="block text-sm font-medium text-gray-700 mb-1">
                          Start Date <span className="text-red-500">*</span>
                        </label>
                        <Input
                          id="start_date"
                          name="start_date"
                          type="date"
                          value={formData.start_date}
                          onChange={handleChange}
                          min={getMinDate()}
                          className={errors.start_date ? 'border-red-500' : ''}
                          required
                        />
                        {errors.start_date && (
                          <p className="mt-1 text-sm text-red-500">{errors.start_date}</p>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Step 3: Review */}
              {currentStep === 3 && (
                <div className="space-y-6">
                  {/* Accounts Included - Show in review step */}
                  {includedFaids.length > 1 && (
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold text-navy mb-3">Accounts Included</h3>
                      <div className="space-y-2 max-h-48 overflow-y-auto border border-gray-200 rounded-lg p-3 bg-gray-50">
                        {includedAccounts.length > 0 ? (
                          includedAccounts.map((acc) => (
                            <div
                              key={acc.faid}
                              className="flex items-center justify-between p-2 bg-white rounded border border-gray-200 hover:border-cyan transition-colors"
                            >
                              <div className="flex-1">
                                <Link
                                  to={`/accounts/${acc.faid}`}
                                  className="text-cyan hover:text-cyan/80 font-medium text-sm"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {acc.accountName}
                                </Link>
                                <div className="text-xs text-gray-500 font-mono mt-0.5">{acc.faid}</div>
                              </div>
                            </div>
                          ))
                        ) : (
                          includedFaids.map((faid) => (
                            <div
                              key={faid}
                              className="flex items-center justify-between p-2 bg-white rounded border border-gray-200"
                            >
                              <div className="flex-1">
                                <span className="text-sm font-medium text-gray-700">{faid}</span>
                                <div className="text-xs text-gray-500 font-mono mt-0.5">{faid}</div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                  
                  {/* Summary */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-navy">Arrangement Summary</h3>
                    {formData.arrangement_type === 'DISCOUNT' ? (
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <div className="text-sm text-gray-600">Arrangement Type</div>
                          <div className="font-semibold text-navy">{formData.arrangement_type}</div>
                        </div>
                        <div>
                          <div className="text-sm text-gray-600">Original Amount</div>
                          <div className="font-semibold text-navy">
                            {formatCurrency(parseFloat(formData.original_amount) || 0)}
                          </div>
                        </div>
                        <div>
                          <div className="text-sm text-gray-600">Discount Percentage</div>
                          <div className="font-semibold text-green">
                            {formatPercent(parseFloat(formData.discount_percentage) || 0)}
                          </div>
                        </div>
                        <div>
                          <div className="text-sm text-gray-600">Discount Amount</div>
                          <div className="font-semibold text-green">
                            {formatCurrency(parseFloat(formData.discount_amount) || 0)}
                          </div>
                        </div>
                        <div>
                          <div className="text-sm text-gray-600">Final Amount to Pay</div>
                          <div className="font-semibold text-navy">
                            {formatCurrency(parseFloat(formData.total_amount) || 0)}
                          </div>
                        </div>
                        <div>
                          <div className="text-sm text-gray-600">Payment Due Date</div>
                          <div className="font-semibold text-navy">
                            {formData.payment_due_date ? formatDate(formData.payment_due_date) : 'N/A'}
                          </div>
                        </div>
                        {formData.discount_tier && (
                          <div>
                            <div className="text-sm text-gray-600">Discount Tier</div>
                            <div className="font-semibold text-navy">{formData.discount_tier}</div>
                          </div>
                        )}
                        {formData.validity_period && (
                          <div>
                            <div className="text-sm text-gray-600">Validity Period</div>
                            <div className="font-semibold text-navy">
                              {formatDate(formData.validity_period)}
                            </div>
                          </div>
                        )}
                        {formData.eligibility_criteria && (
                          <div className="col-span-2">
                            <div className="text-sm text-gray-600">Eligibility Criteria</div>
                            <div className="mt-1 p-3 bg-gray-50 rounded-md text-sm">{formData.eligibility_criteria}</div>
                          </div>
                        )}
                        {formData.conditions && (
                          <div className="col-span-2">
                            <div className="text-sm text-gray-600">Conditions</div>
                            <div className="mt-1 p-3 bg-gray-50 rounded-md text-sm">{formData.conditions}</div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <div className="text-sm text-gray-600">Arrangement Type</div>
                          <div className="font-semibold text-navy">{formData.arrangement_type}</div>
                        </div>
                        <div>
                          <div className="text-sm text-gray-600">Total Amount</div>
                          <div className="font-semibold text-navy">
                            {formatCurrency(parseFloat(formData.total_amount) || 0)}
                          </div>
                        </div>
                        <div>
                          <div className="text-sm text-gray-600">Down Payment</div>
                          <div className="font-semibold text-navy">
                            {formatCurrency(parseFloat(formData.down_payment) || 0)}
                          </div>
                        </div>
                        <div>
                          <div className="text-sm text-gray-600">Number of Installments</div>
                          <div className="font-semibold text-navy">{formData.num_installments} months</div>
                        </div>
                        <div>
                          <div className="text-sm text-gray-600">Monthly Amount</div>
                          <div className="font-semibold text-cyan">
                            {formatCurrency(calculatedValues.monthlyAmount)}
                          </div>
                        </div>
                        <div>
                          <div className="text-sm text-gray-600">Start Date</div>
                          <div className="font-semibold text-navy">
                            {formatDate(formData.start_date)}
                          </div>
                        </div>
                      </div>
                    )}
                    {formData.notes && (
                      <div className="mt-4">
                        <div className="text-sm text-gray-600">Notes</div>
                        <div className="mt-1 p-3 bg-gray-50 rounded-md text-sm">{formData.notes}</div>
                      </div>
                    )}
                  </div>

                  {/* Installment Schedule - Only show for non-DISCOUNT arrangements */}
                  {formData.arrangement_type !== 'DISCOUNT' && calculatedValues.schedule.length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold text-navy mb-4">Installment Schedule</h3>
                      <div className="border rounded-lg overflow-hidden">
                        <table className="w-full">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">#</th>
                              <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Due Date</th>
                              <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">Amount</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-200">
                            {calculatedValues.schedule.map((item) => (
                              <tr key={item.installmentNumber}>
                                <td className="px-4 py-3 text-sm text-gray-700">{item.installmentNumber}</td>
                                <td className="px-4 py-3 text-sm text-gray-700">{formatDate(item.dueDate)}</td>
                                <td className="px-4 py-3 text-sm font-semibold text-navy text-right">
                                  {formatCurrency(item.amount)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Approver */}
                  <div className="p-4 bg-amber/10 border border-amber/20 rounded-md">
                    <div className="text-sm font-semibold text-navy mb-1">Approval Required</div>
                    <div className="text-sm text-gray-700">
                      This arrangement will be reviewed by: <strong>{approver}</strong>
                    </div>
                  </div>
                </div>
              )}

              {/* Navigation Buttons */}
              <div className="flex items-center justify-between mt-8 pt-6 border-t border-gray-200">
                <div>
                  {currentStep > 1 && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handlePrevious}
                      disabled={isSubmitting}
                    >
                      <ChevronLeft className="h-4 w-4 mr-2" />
                      Previous
                    </Button>
                  )}
                </div>
                <div className="flex gap-3">
                  {onCancel && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={onCancel}
                      disabled={isSubmitting}
                    >
                      Cancel
                    </Button>
                  )}
                  {currentStep < 3 ? (
                    <Button
                      type="button"
                      onClick={handleNext}
                      disabled={isSubmitting}
                      className="bg-cyan hover:bg-cyan/90 text-white"
                    >
                      Next
                      <ChevronRight className="h-4 w-4 ml-2" />
                    </Button>
                  ) : (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleSaveDraft}
                        disabled={isSubmitting}
                      >
                        Save as Draft
                      </Button>
                      <Button
                        type="button"
                        onClick={handleSubmit}
                        disabled={isSubmitting}
                        className="bg-yellow hover:bg-yellow/90 text-navy"
                      >
                        {isSubmitting ? 'Submitting...' : 'Submit for Approval'}
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* AI Suggestion Panel */}
        <div className="lg:col-span-1">
          <Card className="sticky top-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-navy">
                <Lightbulb className="h-5 w-5 text-yellow" />
                AI Suggestions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 bg-yellow/10 border border-yellow/20 rounded-lg">
                  <p className="text-sm text-gray-700 mb-4">
                    Based on customer payment history, we recommend:
                  </p>
                  <div className="space-y-3">
                    <div>
                      <div className="text-xs text-gray-600">Recommended Term</div>
                      <div className="font-semibold text-navy">
                        {aiSuggestions.recommendedTerm}-month term
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-600">Recommended Down Payment</div>
                      <div className="font-semibold text-navy">
                        {formatPercent(aiSuggestions.recommendedDownPayment * 100, 0)} down payment
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-600">Success Probability</div>
                      <div className="font-semibold text-cyan">
                        {aiSuggestions.successProbability}%
                      </div>
                    </div>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => {
                    setFormData((prev) => ({
                      ...prev,
                      num_installments: aiSuggestions.recommendedTerm.toString(),
                      down_payment: (
                        (parseFloat(prev.total_amount) || 0) * aiSuggestions.recommendedDownPayment
                      ).toString(),
                    }))
                    showToast('AI suggestions applied!', 'success')
                  }}
                >
                  Apply Suggestions
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

