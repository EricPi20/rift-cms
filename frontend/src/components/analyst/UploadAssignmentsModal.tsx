import { useState, useRef, useEffect } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { mockApi } from '@/api/mockApi'
import { formatCurrency } from '@/lib/formatters'
import type { AccountAssignmentUpload, AccountAssignment } from '@/types'
import {
  X,
  Download,
  Upload,
  FileText,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ChevronRight,
  Loader2,
} from 'lucide-react'

interface UploadAssignmentsModalProps {
  isOpen: boolean
  onClose: () => void
  month: string
  analystId: string
}

type Step = 1 | 2 | 3 | 4 | 5

interface ValidationError {
  row: number
  faid: string
  error: string
}

interface ValidationResult {
  totalRows: number
  valid: number
  invalid: number
  newAssignments: number
  reassignments: number
  noChange: number
  errors: ValidationError[]
  validRecords: AccountAssignmentUpload[]
}

interface PreviewChange {
  faid: string
  account_name: string
  current_assignment: string
  new_assignment: string
  change_type: 'New' | 'Reassign' | 'Remove'
}

export function UploadAssignmentsModal({
  isOpen,
  onClose,
  month,
  analystId,
}: UploadAssignmentsModalProps) {
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [currentStep, setCurrentStep] = useState<Step>(1)
  const [file, setFile] = useState<File | null>(null)
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null)
  const [previewChanges, setPreviewChanges] = useState<PreviewChange[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setCurrentStep(1)
      setFile(null)
      setValidationResult(null)
      setPreviewChanges([])
      setIsProcessing(false)
      setUploadProgress(0)
    }
  }, [isOpen])

  // Download template mutation
  const downloadTemplateMutation = useMutation({
    mutationFn: async () => {
      const template = await mockApi.accountAssignments.downloadTemplate(analystId, month)
      return template
    },
    onSuccess: (template) => {
      const blob = new Blob([template], { type: 'text/csv' })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `account_assignments_${month}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
    },
  })

  // Upload mutation
  const uploadMutation = useMutation({
    mutationFn: async (records: AccountAssignmentUpload[]) => {
      return mockApi.accountAssignments.bulkUpload(records, analystId, month)
    },
    onSuccess: () => {
      setUploadProgress(100)
      setTimeout(() => {
        onClose()
      }, 1500)
    },
    onError: (error) => {
      alert(`Upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
      setIsProcessing(false)
    },
  })

  // Parse CSV file
  const parseCSV = (csvText: string): AccountAssignmentUpload[] => {
    const lines = csvText.trim().split('\n')
    if (lines.length < 2) return []

    // Skip header row and instruction row
    const dataLines = lines.slice(2).filter(line => line.trim())

    const records: AccountAssignmentUpload[] = []

    for (const line of dataLines) {
      // Handle CSV with quoted values
      const values: string[] = []
      let current = ''
      let inQuotes = false

      for (let i = 0; i < line.length; i++) {
        const char = line[i]
        if (char === '"') {
          inQuotes = !inQuotes
        } else if (char === ',' && !inQuotes) {
          values.push(current.trim())
          current = ''
        } else {
          current += char
        }
      }
      values.push(current.trim())

      if (values.length >= 2) {
        records.push({
          faid: values[0] || '',
          assistant_email: values[1] || '',
          notes: values[2] || '',
        })
      }
    }

    return records
  }

  // Parse XLSX (simplified - in real app, use a library like xlsx)
  const parseXLSX = async (file: File): Promise<AccountAssignmentUpload[]> => {
    // For now, treat XLSX as CSV (in production, use xlsx library)
    const text = await file.text()
    return parseCSV(text)
  }

  // Validate upload
  const validateUpload = async (records: AccountAssignmentUpload[]): Promise<ValidationResult> => {
    const result = await mockApi.accountAssignments.validateUpload(records, analystId)

    // Get current assignments to determine change types
    const currentAssignments = await mockApi.accountAssignments.getByAnalyst(analystId, month)
    const assignmentMap = new Map(currentAssignments.map(a => [a.faid, a]))

    // Get assistants
    const allAssistants = await mockApi.collectionAssistants.getAll()
    const assistantEmailMap = new Map(allAssistants.map(a => [a.email, a.user_id]))

    let newAssignments = 0
    let reassignments = 0
    let noChange = 0

    result.valid.forEach((record) => {
      const current = assignmentMap.get(record.faid)
      const newAssistantId = record.assistant_email ? assistantEmailMap.get(record.assistant_email) : null

      if (!current) {
        newAssignments++
      } else if (newAssistantId && current.assigned_to !== newAssistantId) {
        reassignments++
      } else if (!newAssistantId && current.assigned_to_role === 'ANALYST' && current.assigned_to === analystId) {
        noChange++
      } else if (newAssistantId && current.assigned_to === newAssistantId) {
        noChange++
      } else {
        newAssignments++
      }
    })

    return {
      totalRows: records.length,
      valid: result.valid.length,
      invalid: result.errors.length,
      newAssignments,
      reassignments,
      noChange,
      errors: result.errors.map((e, idx) => ({
        row: idx + 3, // +3 because row 1 is header, row 2 is instructions, data starts at row 3
        faid: e.faid,
        error: e.error,
      })),
      validRecords: result.valid,
    }
  }

  // Generate preview changes
  const generatePreviewChanges = async (validRecords: AccountAssignmentUpload[]): Promise<PreviewChange[]> => {
    const currentAssignments = await mockApi.accountAssignments.getByAnalyst(analystId, month)
    const assignmentMap = new Map(currentAssignments.map(a => [a.faid, a]))

    const allAssistants = await mockApi.collectionAssistants.getAll()
    const assistantEmailMap = new Map(allAssistants.map(a => [a.email, { id: a.user_id, name: a.full_name }]))

    const changes: PreviewChange[] = []

    for (const record of validRecords) {
      const current = assignmentMap.get(record.faid)
      const newAssistant = record.assistant_email ? assistantEmailMap.get(record.assistant_email) : null

      let currentAssignment = 'Unassigned'
      if (current) {
        if (current.assigned_to_role === 'ANALYST' && current.assigned_to === analystId) {
          currentAssignment = 'Self'
        } else {
          currentAssignment = current.assigned_to_name
        }
      }

      let newAssignment = 'Unassigned'
      if (newAssistant) {
        newAssignment = newAssistant.name
      } else if (record.assistant_email === '') {
        newAssignment = 'Self'
      }

      let changeType: 'New' | 'Reassign' | 'Remove' = 'New'
      if (current) {
        if (newAssistant && current.assigned_to !== newAssistant.id) {
          changeType = 'Reassign'
        } else if (!newAssistant && current.assigned_to_role === 'COLLECTION_ASSISTANT') {
          changeType = 'Remove'
        } else {
          changeType = 'New'
        }
      }

      changes.push({
        faid: record.faid,
        account_name: current?.account_name || record.faid,
        current_assignment,
        new_assignment: newAssignment,
        change_type: changeType,
      })
    }

    return changes
  }

  // Handle file selection
  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0]
    if (!selectedFile) return

    setFile(selectedFile)
    setCurrentStep(2)

    // Auto-parse and validate
    try {
      let records: AccountAssignmentUpload[] = []
      if (selectedFile.name.endsWith('.csv')) {
        const text = await selectedFile.text()
        records = parseCSV(text)
      } else if (selectedFile.name.endsWith('.xlsx')) {
        records = await parseXLSX(selectedFile)
      } else {
        alert('Please upload a CSV or XLSX file')
        return
      }

      const validation = await validateUpload(records)
      setValidationResult(validation)

      if (validation.valid > 0) {
        const preview = await generatePreviewChanges(validation.validRecords)
        setPreviewChanges(preview)
      }

      setCurrentStep(3)
    } catch (error) {
      alert(`Error processing file: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  // Handle file drop
  const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    const droppedFile = event.dataTransfer.files[0]
    if (!droppedFile) return

    if (!droppedFile.name.endsWith('.csv') && !droppedFile.name.endsWith('.xlsx')) {
      alert('Please upload a CSV or XLSX file')
      return
    }

    setFile(droppedFile)
    setCurrentStep(2)

    // Auto-parse and validate
    try {
      let records: AccountAssignmentUpload[] = []
      if (droppedFile.name.endsWith('.csv')) {
        const text = await droppedFile.text()
        records = parseCSV(text)
      } else {
        records = await parseXLSX(droppedFile)
      }

      const validation = await validateUpload(records)
      setValidationResult(validation)

      if (validation.valid > 0) {
        const preview = await generatePreviewChanges(validation.validRecords)
        setPreviewChanges(preview)
      }

      setCurrentStep(3)
    } catch (error) {
      alert(`Error processing file: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  // Handle drag over
  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
  }

  // Handle download error report
  const handleDownloadErrorReport = () => {
    if (!validationResult || validationResult.errors.length === 0) return

    const headers = ['Row', 'FAID', 'Error Message']
    const rows = validationResult.errors.map(e => [e.row.toString(), e.faid, e.error])

    const csv = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `assignment_upload_errors_${month}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
  }

  // Handle confirm upload
  const handleConfirmUpload = () => {
    if (!validationResult || validationResult.validRecords.length === 0) {
      alert('No valid records to upload')
      return
    }

    setCurrentStep(5)
    setIsProcessing(true)
    setUploadProgress(0)

    // Simulate progress
    const interval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 90) {
          clearInterval(interval)
          return 90
        }
        return prev + 10
      })
    }, 200)

    uploadMutation.mutate(validationResult.validRecords, {
      onSettled: () => {
        clearInterval(interval)
      },
    })
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-white rounded-lg shadow-lg w-full max-w-4xl mx-4 max-h-[95vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 flex-shrink-0">
          <h2 className="text-2xl font-semibold text-navy">Upload Assignments</h2>
          <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Content - Scrollable */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Step 1 - Download Template */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-navy mb-2">Step 1: Download Template</h3>
                <p className="text-gray-600 mb-4">
                  Download the template with your current accounts, then fill in the assistant email for each account.
                </p>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Template Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm text-gray-600">
                    <p>The template includes the following columns:</p>
                    <ul className="list-disc list-inside space-y-1 ml-4">
                      <li><strong>faid</strong> - Financial Account ID (pre-filled)</li>
                      <li><strong>account_name</strong> - Account name (pre-filled)</li>
                      <li><strong>segment</strong> - Account segment (pre-filled)</li>
                      <li><strong>total_overdue</strong> - Total overdue amount (pre-filled)</li>
                      <li><strong>current_assigned_to</strong> - Current assignment (pre-filled)</li>
                      <li><strong>assistant_email</strong> - Collection Assistant email (fill this in)</li>
                      <li><strong>notes</strong> - Optional notes (fill this in)</li>
                    </ul>
                    <p className="mt-4">
                      <strong>Instructions:</strong> Fill in the <strong>assistant_email</strong> column with the email
                      of the Collection Assistant. Leave empty to keep unassigned or assign to yourself.
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Button
                onClick={() => downloadTemplateMutation.mutate()}
                className="w-full bg-yellow text-navy hover:bg-yellow/90"
                disabled={downloadTemplateMutation.isPending}
              >
                {downloadTemplateMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Downloading...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4 mr-2" />
                    Download Template
                  </>
                )}
              </Button>

              <div className="flex justify-end">
                <Button onClick={() => setCurrentStep(2)} variant="outline">
                  Next: Upload File <ChevronRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 2 - Upload File */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-navy mb-2">Step 2: Upload File</h3>
                <p className="text-gray-600 mb-4">
                  Select or drag and drop your completed template file.
                </p>
              </div>

              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center hover:border-cyan transition-colors"
              >
                <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 mb-2">
                  Drag and drop your file here, or click to browse
                </p>
                <p className="text-sm text-gray-500 mb-4">
                  Supports CSV and XLSX files
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xlsx"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  variant="outline"
                >
                  Select File
                </Button>
                {file && (
                  <div className="mt-4 flex items-center justify-center gap-2">
                    <FileText className="h-4 w-4 text-cyan" />
                    <span className="text-sm font-medium">{file.name}</span>
                  </div>
                )}
              </div>

              <div className="flex justify-between">
                <Button onClick={() => setCurrentStep(1)} variant="outline">
                  Back
                </Button>
                {file && (
                  <Button onClick={() => setCurrentStep(3)} variant="outline">
                    Next: Review Validation <ChevronRight className="h-4 w-4 ml-2" />
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Step 3 - Validation */}
          {currentStep === 3 && validationResult && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-navy mb-2">Step 3: Validation Results</h3>
                <p className="text-gray-600 mb-4">
                  Review the validation results before proceeding.
                </p>
              </div>

              {/* Validation Summary */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Validation Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    <div>
                      <div className="text-2xl font-bold text-navy">{validationResult.totalRows}</div>
                      <div className="text-xs text-gray-600">Total Rows</div>
                    </div>
                    <div>
                      <div className="text-2xl font-bold text-green">{validationResult.valid}</div>
                      <div className="text-xs text-gray-600">Valid</div>
                    </div>
                    <div>
                      <div className="text-2xl font-bold text-red">{validationResult.invalid}</div>
                      <div className="text-xs text-gray-600">Invalid</div>
                    </div>
                    <div>
                      <div className="text-2xl font-bold text-cyan">{validationResult.newAssignments}</div>
                      <div className="text-xs text-gray-600">New Assignments</div>
                    </div>
                    <div>
                      <div className="text-2xl font-bold text-amber">{validationResult.reassignments}</div>
                      <div className="text-xs text-gray-600">Reassignments</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Error Details */}
              {validationResult.errors.length > 0 && (
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">Error Details</CardTitle>
                      <Button
                        onClick={handleDownloadErrorReport}
                        size="sm"
                        variant="outline"
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download Error Report
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="max-h-64 overflow-y-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b">
                            <th className="text-left py-2 px-3">Row</th>
                            <th className="text-left py-2 px-3">FAID</th>
                            <th className="text-left py-2 px-3">Error Message</th>
                          </tr>
                        </thead>
                        <tbody>
                          {validationResult.errors.map((error, idx) => (
                            <tr key={idx} className="border-b">
                              <td className="py-2 px-3">{error.row}</td>
                              <td className="py-2 px-3 font-mono">{error.faid}</td>
                              <td className="py-2 px-3 text-red">{error.error}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              )}

              <div className="flex justify-between">
                <Button onClick={() => setCurrentStep(2)} variant="outline">
                  Back
                </Button>
                {validationResult.valid > 0 && (
                  <Button onClick={() => setCurrentStep(4)} variant="outline">
                    Next: Preview Changes <ChevronRight className="h-4 w-4 ml-2" />
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Step 4 - Preview Changes */}
          {currentStep === 4 && previewChanges.length > 0 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-navy mb-2">Step 4: Preview Changes</h3>
                <p className="text-gray-600 mb-4">
                  Review all changes that will be made. This will update {previewChanges.length} account assignments.
                </p>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Changes Preview</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="max-h-96 overflow-y-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left py-2 px-3">FAID</th>
                          <th className="text-left py-2 px-3">Account Name</th>
                          <th className="text-left py-2 px-3">Current Assignment</th>
                          <th className="text-left py-2 px-3">New Assignment</th>
                          <th className="text-left py-2 px-3">Change Type</th>
                        </tr>
                      </thead>
                      <tbody>
                        {previewChanges.map((change, idx) => (
                          <tr
                            key={idx}
                            className={`border-b ${
                              change.change_type === 'Reassign' ? 'bg-amber/10' : ''
                            }`}
                          >
                            <td className="py-2 px-3 font-mono">{change.faid}</td>
                            <td className="py-2 px-3">{change.account_name}</td>
                            <td className="py-2 px-3">{change.current_assignment}</td>
                            <td className="py-2 px-3 font-medium">{change.new_assignment}</td>
                            <td className="py-2 px-3">
                              <span
                                className={`px-2 py-1 rounded text-xs ${
                                  change.change_type === 'New'
                                    ? 'bg-green/20 text-green'
                                    : change.change_type === 'Reassign'
                                    ? 'bg-amber/20 text-amber'
                                    : 'bg-red/20 text-red'
                                }`}
                              >
                                {change.change_type}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              <div className="flex justify-between">
                <Button onClick={() => setCurrentStep(3)} variant="outline">
                  Back
                </Button>
                <Button
                  onClick={handleConfirmUpload}
                  className="bg-yellow text-navy hover:bg-yellow/90"
                >
                  Confirm Upload
                </Button>
              </div>
            </div>
          )}

          {/* Step 5 - Processing */}
          {currentStep === 5 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-navy mb-2">Step 5: Processing</h3>
                <p className="text-gray-600 mb-4">
                  Uploading assignments. Please wait...
                </p>
              </div>

              <Card>
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    <Progress value={uploadProgress} className="h-2" />
                    <p className="text-sm text-center text-gray-600">
                      {uploadProgress}% complete
                    </p>
                  </div>
                </CardContent>
              </Card>

              {uploadMutation.isSuccess && (
                <Card className="border-green">
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3 text-green">
                      <CheckCircle2 className="h-5 w-5" />
                      <span className="font-semibold">
                        {validationResult?.valid || 0} assignments updated successfully!
                      </span>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
