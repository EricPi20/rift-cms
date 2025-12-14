import { useState, useRef } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { mockApi } from '@/api/mockApi'
import { useAuthStore } from '@/store/authStore'
import { formatCurrency, formatNumber } from '@/lib/formatters'
import {
  Upload,
  Download,
  FileText,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
} from 'lucide-react'

interface CSVRecord {
  collector_email: string
  target_month: string
  collection_target: number
  dso_target: number
  contact_rate_target: number
  ptp_rate_target: number
  ptp_kept_rate_target: number
}

interface ValidationResult {
  valid: CSVRecord[]
  invalid: Array<{ row: number; record: CSVRecord; error: string }>
}

export default function TargetUploadPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const currentUser = useAuthStore((state) => state.currentUser)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [file, setFile] = useState<File | null>(null)
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)

  const uploadMutation = useMutation({
    mutationFn: (records: CSVRecord[]) =>
      mockApi.targets.bulkUpload(records, currentUser?.id ? String(currentUser.id) : ''),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['targets'] })
      setIsProcessing(false)
      if (result.errors.length === 0) {
        alert(`Successfully imported ${result.created} targets!`)
        navigate('/targets')
      }
    },
    onError: (error) => {
      setIsProcessing(false)
      alert(`Upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    },
  })

  const handleDownloadTemplate = async () => {
    const template = await mockApi.targets.getTemplate()
    const blob = new Blob([template], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'target_upload_template.csv'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
  }

  const parseCSV = (csvText: string): CSVRecord[] => {
    const lines = csvText.trim().split('\n')
    if (lines.length < 2) return []

    const headers = lines[0].split(',').map((h) => h.trim())
    const records: CSVRecord[] = []

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map((v) => v.trim())
      if (values.length !== headers.length) continue

      const record: CSVRecord = {
        collector_email: values[0] || '',
        target_month: values[1] || '',
        collection_target: parseFloat(values[2]) || 0,
        dso_target: parseFloat(values[3]) || 0,
        contact_rate_target: parseFloat(values[4]) || 0,
        ptp_rate_target: parseFloat(values[5]) || 0,
        ptp_kept_rate_target: parseFloat(values[6]) || 0,
      }

      records.push(record)
    }

    return records
  }

  const validateRecords = (records: CSVRecord[]): ValidationResult => {
    const valid: CSVRecord[] = []
    const invalid: Array<{ row: number; record: CSVRecord; error: string }> = []

    records.forEach((record, index) => {
      const row = index + 2 // +2 because row 1 is header, and we're 0-indexed

      // Validate email
      if (!record.collector_email || !record.collector_email.includes('@')) {
        invalid.push({ row, record, error: 'Invalid email address' })
        return
      }

      // Validate month format
      if (!/^\d{4}-\d{2}$/.test(record.target_month)) {
        invalid.push({ row, record, error: 'Invalid month format (expected YYYY-MM)' })
        return
      }

      // Validate numeric fields
      if (record.collection_target <= 0) {
        invalid.push({ row, record, error: 'Collection target must be greater than 0' })
        return
      }

      if (record.dso_target <= 0) {
        invalid.push({ row, record, error: 'DSO target must be greater than 0' })
        return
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
        invalid.push({ row, record, error: 'Rate targets must be between 0 and 100' })
        return
      }

      valid.push(record)
    })

    return { valid, invalid }
  }

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0]
    if (!selectedFile) return

    setFile(selectedFile)

    // Read and parse CSV
    const text = await selectedFile.text()
    const records = parseCSV(text)
    const validation = validateRecords(records)
    setValidationResult(validation)
  }

  const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    const droppedFile = event.dataTransfer.files[0]
    if (!droppedFile || !droppedFile.name.endsWith('.csv')) return

    setFile(droppedFile)

    // Read and parse CSV
    const text = await droppedFile.text()
    const records = parseCSV(text)
    const validation = validateRecords(records)
    setValidationResult(validation)
  }

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
  }

  const handleImport = () => {
    if (!validationResult || validationResult.valid.length === 0) {
      alert('No valid records to import')
      return
    }

    setIsProcessing(true)
    uploadMutation.mutate(validationResult.valid)
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-navy mb-2">Upload Targets</h1>
          <p className="text-gray-600">Upload collection targets from CSV file</p>
        </div>

        {/* Download Template */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Download className="h-5 w-5 text-cyan" />
              Download Template
            </CardTitle>
            <CardDescription>Get the CSV template with required columns</CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={handleDownloadTemplate}
              className="bg-yellow text-navy hover:bg-yellow/90"
            >
              <Download className="h-4 w-4 mr-2" />
              Download CSV Template
            </Button>
            <div className="mt-4 text-sm text-gray-600">
              <p className="font-semibold mb-2">Required columns:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>collector_email - Email address of the collector (ANALYST role)</li>
                <li>target_month - Month in YYYY-MM format (e.g., 2024-02)</li>
                <li>collection_target - Collection target amount</li>
                <li>dso_target - Days Sales Outstanding target</li>
                <li>contact_rate_target - Contact rate target (0-100)</li>
                <li>ptp_rate_target - Promise to Pay rate target (0-100)</li>
                <li>ptp_kept_rate_target - PTP kept rate target (0-100)</li>
              </ul>
            </div>
          </CardContent>
        </Card>

        {/* File Upload Zone */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5 text-cyan" />
              Upload CSV File
            </CardTitle>
            <CardDescription>Select or drag and drop your CSV file</CardDescription>
          </CardHeader>
          <CardContent>
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center hover:border-cyan transition-colors cursor-pointer"
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleFileSelect}
                className="hidden"
              />
              {file ? (
                <div className="space-y-2">
                  <FileText className="h-12 w-12 mx-auto text-cyan" />
                  <p className="font-semibold text-navy">{file.name}</p>
                  <p className="text-sm text-gray-600">
                    {(file.size / 1024).toFixed(2)} KB
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      setFile(null)
                      setValidationResult(null)
                      if (fileInputRef.current) {
                        fileInputRef.current.value = ''
                      }
                    }}
                  >
                    Remove File
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <Upload className="h-12 w-12 mx-auto text-gray-400" />
                  <p className="text-gray-600">Click to select or drag and drop CSV file</p>
                  <p className="text-sm text-gray-500">CSV files only</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Validation Results */}
        {validationResult && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-cyan" />
                Validation Results
              </CardTitle>
              <CardDescription>Review validation results before importing</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="p-4 bg-green/10 border border-green rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle2 className="h-5 w-5 text-green" />
                    <span className="font-semibold text-green">Valid Rows</span>
                  </div>
                  <div className="text-2xl font-bold text-navy">
                    {validationResult.valid.length}
                  </div>
                </div>

                <div className="p-4 bg-red/10 border border-red rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <XCircle className="h-5 w-5 text-red" />
                    <span className="font-semibold text-red">Invalid Rows</span>
                  </div>
                  <div className="text-2xl font-bold text-navy">
                    {validationResult.invalid.length}
                  </div>
                </div>
              </div>

              {/* Invalid Rows Details */}
              {validationResult.invalid.length > 0 && (
                <div className="mb-6">
                  <h4 className="font-semibold text-navy mb-3">Invalid Rows:</h4>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {validationResult.invalid.map((item, index) => (
                      <div
                        key={index}
                        className="p-3 bg-red/10 border border-red/20 rounded-lg"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-semibold text-sm">
                              Row {item.row}: {item.error}
                            </p>
                            <p className="text-xs text-gray-600 mt-1">
                              {item.record.collector_email} - {item.record.target_month}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Preview Table */}
              {validationResult.valid.length > 0 && (
                <div className="mb-6">
                  <h4 className="font-semibold text-navy mb-3">Preview (First 10 Valid Rows):</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse border border-gray-200">
                      <thead>
                        <tr className="bg-gray-100">
                          <th className="border border-gray-200 p-2 text-left text-sm font-semibold">
                            Collector Email
                          </th>
                          <th className="border border-gray-200 p-2 text-left text-sm font-semibold">
                            Month
                          </th>
                          <th className="border border-gray-200 p-2 text-left text-sm font-semibold">
                            Collection Target
                          </th>
                          <th className="border border-gray-200 p-2 text-left text-sm font-semibold">
                            DSO Target
                          </th>
                          <th className="border border-gray-200 p-2 text-left text-sm font-semibold">
                            Contact Rate
                          </th>
                          <th className="border border-gray-200 p-2 text-left text-sm font-semibold">
                            PTP Rate
                          </th>
                          <th className="border border-gray-200 p-2 text-left text-sm font-semibold">
                            PTP Kept Rate
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {validationResult.valid.slice(0, 10).map((record, index) => (
                          <tr key={index} className="hover:bg-gray-50">
                            <td className="border border-gray-200 p-2 text-sm">
                              {record.collector_email}
                            </td>
                            <td className="border border-gray-200 p-2 text-sm">
                              {record.target_month}
                            </td>
                            <td className="border border-gray-200 p-2 text-sm">
                              {formatCurrency(record.collection_target)}
                            </td>
                            <td className="border border-gray-200 p-2 text-sm">
                              {record.dso_target} days
                            </td>
                            <td className="border border-gray-200 p-2 text-sm">
                              {record.contact_rate_target}%
                            </td>
                            <td className="border border-gray-200 p-2 text-sm">
                              {record.ptp_rate_target}%
                            </td>
                            <td className="border border-gray-200 p-2 text-sm">
                              {record.ptp_kept_rate_target}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {validationResult.valid.length > 10 && (
                    <p className="text-sm text-gray-600 mt-2">
                      ... and {validationResult.valid.length - 10} more rows
                    </p>
                  )}
                </div>
              )}

              {/* Import Button */}
              <div className="flex items-center gap-4">
                <Button
                  onClick={handleImport}
                  disabled={validationResult.valid.length === 0 || isProcessing}
                  className="bg-yellow text-navy hover:bg-yellow/90 disabled:opacity-50"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Importing...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      Import {validationResult.valid.length} Target
                      {validationResult.valid.length !== 1 ? 's' : ''}
                    </>
                  )}
                </Button>
                {uploadMutation.data && (
                  <div className="text-sm text-gray-600">
                    {uploadMutation.data.created} created, {uploadMutation.data.errors.length}{' '}
                    errors
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

