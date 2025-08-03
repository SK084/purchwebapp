import { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { 
  PencilIcon, 
  TrashIcon, 
  DocumentIcon,
  LinkIcon,
} from '@heroicons/react/24/outline';

interface DocumentUploadProps {
  onFileChange: (file: File | null) => void;
  accept?: string;
  disabled?: boolean;
  maxSizeMB?: number;
  initialFileName?: string;
  initialFileUrl?: string;
  onRemoveInitial?: () => void;
}

export function DocumentUpload({ 
  onFileChange, 
  accept = ".pdf,.doc,.docx,.jpg,.jpeg,.png", 
  disabled = false,
  maxSizeMB = 5,
  initialFileName,
  initialFileUrl,
  onRemoveInitial
}: DocumentUploadProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isInitialFileRemovedByUser, setIsInitialFileRemovedByUser] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Log state changes for debugging
  useEffect(() => {
    console.log('[DocumentUpload] Selected File State:', selectedFile);
    console.log('[DocumentUpload] Preview URL State:', previewUrl);
  }, [selectedFile, previewUrl]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    console.log('[DocumentUpload] File selected:', file);
    if (file) {
      console.log('[DocumentUpload] File type:', file.type);
      if (file.size > maxSizeMB * 1024 * 1024) {
        alert(`File size must be less than ${maxSizeMB}MB`);
        if (fileInputRef.current) fileInputRef.current.value = '';
        setPreviewUrl(null);
        return;
      }
      setSelectedFile(file);
      onFileChange(file);
      setIsInitialFileRemovedByUser(false);

      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string') {
            console.log('[DocumentUpload] FileReader result (Data URL snippet):', reader.result.substring(0, 100) + '...');
          } else {
            console.log('[DocumentUpload] FileReader result (not a string, likely ArrayBuffer)');
          }
          setPreviewUrl(reader.result as string);
        };
        reader.readAsDataURL(file);
      } else {
        setPreviewUrl(null);
      }
    } else {
      setSelectedFile(null);
      onFileChange(null);
      setPreviewUrl(null);
    }
  };

  const handleClearSelectedFile = () => {
    setSelectedFile(null);
    onFileChange(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoveInitialFile = () => {
    if (onRemoveInitial) {
      onRemoveInitial();
    }
    setIsInitialFileRemovedByUser(true);
    setSelectedFile(null);
    onFileChange(null);
    setPreviewUrl(null);
  };

  const triggerFileInput = () => {
    if (!disabled) {
      if (isInitialFileRemovedByUser && initialFileName) {
        setIsInitialFileRemovedByUser(false);
      }
      fileInputRef.current?.click();
    }
  };

  const showInitialFile = !selectedFile && initialFileName && !isInitialFileRemovedByUser;
  const showNewFile = !!selectedFile;
  const showUploadPrompt = !showInitialFile && !showNewFile;

  const baseButtonClasses = "px-2.5 py-1.5 text-xs shadow-sm flex items-center justify-center";
  const outlineButtonClasses = `${baseButtonClasses} border border-gray-300 bg-white text-gray-700 hover:bg-gray-50`;
  const destructiveButtonClasses = `${baseButtonClasses} bg-red-600 text-white hover:bg-red-700`;

  return (
    <div className="w-full space-y-2">
      <Input
        ref={fileInputRef}
        type="file"
        accept={accept}
        onChange={handleFileSelect}
        className="hidden"
        disabled={disabled}
      />

      {showUploadPrompt && (
        <div 
          className={`border-2 border-dashed border-gray-300 rounded-lg p-4 text-center w-full ${disabled ? 'bg-gray-100 cursor-not-allowed' : 'cursor-pointer hover:border-gray-400'}`}
          onClick={triggerFileInput}
          role="button"
          tabIndex={disabled ? -1 : 0}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') triggerFileInput(); }}
        >
          <DocumentIcon className="mx-auto h-8 w-8 text-gray-400" />
          <p className="mt-2 text-sm text-gray-600">Click to upload</p>
          <p className="text-xs text-gray-500 mt-1">{accept.split(',').join(', ')} (max {maxSizeMB}MB)</p>
        </div>
      )}

      {showInitialFile && initialFileName && (
        <div className="border rounded-lg p-3 w-full bg-gray-50 text-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center space-x-2 min-w-0">
              <DocumentIcon className="h-5 w-5 flex-shrink-0 text-gray-600" />
              <div className="min-w-0">
                <p className="font-medium text-gray-700 truncate" title={initialFileName}>
                  {initialFileName}
                </p>
                {initialFileUrl && (
                  <a 
                    href={initialFileUrl} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="text-xs text-indigo-600 hover:text-indigo-800 flex items-center"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <LinkIcon className="h-3 w-3 mr-1" /> View
                  </a>
                )}
              </div>
            </div>
            {!disabled && (
              <div className="flex items-center gap-1 flex-shrink-0">
                <Button 
                  type="button"
                  className={outlineButtonClasses}
                  onClick={(e) => { e.stopPropagation(); triggerFileInput(); }} 
                  aria-label="Replace document"
                >
                  <PencilIcon className="h-4 w-4" />
                </Button>
                {onRemoveInitial && (
                  <Button 
                    type="button"
                    className={destructiveButtonClasses}
                    onClick={(e) => { e.stopPropagation(); handleRemoveInitialFile(); }} 
                    aria-label="Remove current document"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {showNewFile && selectedFile && (
        <div className="border rounded-lg p-3 w-full text-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center space-x-2 min-w-0">
              <DocumentIcon className="h-5 w-5 flex-shrink-0 text-blue-600" />
              <div className="min-w-0">
                <p className="font-medium text-gray-900 truncate" title={selectedFile.name}>
                  {selectedFile.name}
                </p>
                <p className="text-xs text-gray-500">
                  {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>
            </div>
            {!disabled && (
              <div className="flex items-center gap-1 flex-shrink-0">
                <Button 
                  type="button"
                  className={outlineButtonClasses}
                  onClick={(e) => { e.stopPropagation(); triggerFileInput(); }} 
                  aria-label="Change file"
                >
                  <PencilIcon className="h-4 w-4" />
                </Button>
                <Button 
                  type="button"
                  className={destructiveButtonClasses}
                  onClick={(e) => { e.stopPropagation(); handleClearSelectedFile(); }} 
                  aria-label="Clear selected file"
                >
                  <TrashIcon className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Image Preview for newly selected file - ADDING IT HERE */}
      {previewUrl && selectedFile && selectedFile.type.startsWith('image/') && (
        <div className="mt-2 border rounded-lg p-2 w-full flex justify-center bg-gray-50">
          <img 
            src={previewUrl} 
            alt="Preview" 
            className="max-w-full max-h-64 object-contain rounded"
          />
        </div>
      )}
    </div>
  );
} 