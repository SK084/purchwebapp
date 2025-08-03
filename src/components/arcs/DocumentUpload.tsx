'use client'

import { useRef } from 'react'
import { Button } from '@/components/ui/button'
import { PlusIcon, XMarkIcon, DocumentIcon } from '@heroicons/react/24/outline'

interface DocumentUploadProps {
  files: File[]
  onChange: (files: File[]) => void
  disabled?: boolean
}

export default function DocumentUpload({ files, onChange, disabled = false }: DocumentUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files)
      onChange([...files, ...newFiles])
    }
  }

  const removeFile = (index: number) => {
    const newFiles = files.filter((_, i) => i !== index)
    onChange(newFiles)
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {files.map((file, index) => (
          <div
            key={`${file.name}-${index}`}
            className="flex items-center gap-2 bg-gray-50 rounded-lg p-2 text-sm"
          >
            <DocumentIcon className="h-4 w-4 text-gray-500" />
            <span className="max-w-[200px] truncate">{file.name}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => removeFile(index)}
              disabled={disabled}
              className="h-5 w-5 text-red-500 hover:text-red-600"
            >
              <XMarkIcon className="h-3 w-3" />
            </Button>
          </div>
        ))}
      </div>
      <div>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
          multiple
          accept=".pdf,.doc,.docx,.xls,.xlsx"
          disabled={disabled}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled}
          className="text-xs"
        >
          <PlusIcon className="h-3 w-3 mr-1" />
          Add Documents
        </Button>
      </div>
    </div>
  )
} 