import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { X, Download, ZoomIn, ZoomOut, FileText, Image as ImageIcon } from 'lucide-react'
import type { RequestAttachment } from '@/types'

interface AttachmentViewerProps {
  attachment: RequestAttachment
  onClose: () => void
}

export function AttachmentViewer({ attachment, onClose }: AttachmentViewerProps) {
  const [zoom, setZoom] = useState(1)

  const handleDownload = () => {
    // In a real app, this would download the file from the URL
    const link = document.createElement('a')
    link.href = attachment.file_url
    link.download = attachment.file_name
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleZoomIn = () => {
    setZoom((prev) => Math.min(prev + 0.25, 3))
  }

  const handleZoomOut = () => {
    setZoom((prev) => Math.max(prev - 0.25, 0.5))
  }

  const handleResetZoom = () => {
    setZoom(1)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/80"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-lg shadow-xl w-full max-w-6xl mx-4 max-h-[95vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 flex-shrink-0">
          <div className="flex items-center gap-3">
            {attachment.file_type === 'IMAGE' ? (
              <ImageIcon className="h-5 w-5 text-cyan" />
            ) : (
              <FileText className="h-5 w-5 text-cyan" />
            )}
            <div>
              <h3 className="text-lg font-semibold text-navy">{attachment.file_name}</h3>
              <p className="text-sm text-gray-500">
                {(attachment.file_size / 1024).toFixed(1)} KB
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {attachment.file_type === 'IMAGE' && (
              <>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleZoomOut}
                  disabled={zoom <= 0.5}
                >
                  <ZoomOut className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleResetZoom}
                >
                  <span className="text-xs">100%</span>
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleZoomIn}
                  disabled={zoom >= 3}
                >
                  <ZoomIn className="h-4 w-4" />
                </Button>
              </>
            )}
            <Button
              variant="outline"
              size="icon"
              onClick={handleDownload}
            >
              <Download className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-6 flex items-center justify-center bg-gray-100">
          {attachment.file_type === 'IMAGE' ? (
            <img
              src={attachment.file_url}
              alt={attachment.file_name}
              className="max-w-full max-h-full object-contain rounded-lg shadow-lg"
              style={{ transform: `scale(${zoom})` }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <iframe
                src={attachment.file_url}
                className="w-full h-[80vh] rounded-lg border border-gray-300"
                title={attachment.file_name}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
