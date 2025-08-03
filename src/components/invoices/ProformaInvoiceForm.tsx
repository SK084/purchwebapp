'use client'

import { useState, useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { toast } from 'react-hot-toast'
import { format, addDays } from 'date-fns'
import { Combobox } from '@headlessui/react'
import { CheckIcon, ChevronUpDownIcon } from '@heroicons/react/20/solid'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'

const itemSchema = z.object({
  description: z.string().min(1, 'Description is required'),
  quantity: z.number().min(0, 'Quantity must be non-negative'),
  unitPrice: z.number().min(0, 'Unit price must be non-negative'),
  amount: z.number().min(0, 'Amount must be non-negative'),
  gstRate: z.number().min(0, 'GST rate must be non-negative'),
  gstAmount: z.number().min(0, 'GST amount must be non-negative'),
  totalAmount: z.number().min(0, 'Total amount must be non-negative'),
  unit: z.string().min(1, 'Unit is required'),
  materialCode: z.string().min(1, 'Material code is required')
})

const proformaInvoiceSchema = z.object({
  poId: z.string().min(1, 'PO ID is required'),
  invoiceNo: z.string().optional(), // Auto-generated internal invoice number (Inv:{serialNo})
  cpiNumber: z.string().min(1, 'Vendor CPI number is required'), // New field for vendor's proforma invoice number
  invoiceDate: z.string().min(1, 'Invoice date is required'),
  dueDate: z.string().min(1, 'Due date is required'),
  items: z.array(itemSchema).min(1, 'At least one item is required'),
  totalAmount: z.number().min(0, 'Total amount must be non-negative'),
  gstAmount: z.number().min(0, 'GST amount must be non-negative'),
  totalAmountWithGst: z.number().min(0, 'Total amount with GST must be non-negative'),
  advanceReceived: z.number().min(0, 'Advance received must be non-negative'),
  balanceAmount: z.number().min(0, 'Balance amount must be non-negative'),
  remarks: z.string().optional(),
  status: z.enum(['pending', 'partial', 'paid']).default('pending'),
  paymentTerms: z.string().optional(),
  deliveryTerms: z.string().optional(),
  shippingAddress: z.string().optional(),
  billingAddress: z.string().optional(),
  contactPerson: z.string().optional(),
  contactEmail: z.string().optional(),
  contactPhone: z.string().optional(),
  document: z.instanceof(File).optional()
})

export type ProformaInvoiceFormData = z.infer<typeof proformaInvoiceSchema>

interface PurchaseOrder {
  _id: string
  poNo: string
  customPoNo: string
  poDate: string
  vendor: {
    _id: string
    name: string
    email: string
    vendorName: string
    contactPersons?: Array<{
      name: string
      email: string
      contactNo: string
    }>
  }
  status: 'Draft' | 'Pending' | 'Approved' | 'Rejected' | 'Completed'
  deliveryDate: string
  qty: number
  unit: string
  amountWithGst: number
  advanceAmount: number
  advancePercentage: number
  advancePaid: number
  totalPaid: number
  paymentTerm: string
  division: string
  materials: {
    name: string
    description: string
    quantity: number
    unit: string
    baseAmount: number
    gstPercentage: number
    totalAmount: number
  }[]
}

interface ProformaInvoiceFormProps {
  purchaseOrders: PurchaseOrder[]
  onSubmit: (data: FormData) => Promise<void>
  initialData?: Partial<ProformaInvoiceFormData>
  isSubmitting?: boolean
}

export default function ProformaInvoiceForm({
  purchaseOrders,
  onSubmit,
  initialData,
  isSubmitting = false
}: ProformaInvoiceFormProps) {
  const router = useRouter()
  const { data: session } = useSession()
  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null)
  const [totalAmount, setTotalAmount] = useState(0)
  const [advanceReceived, setAdvanceReceived] = useState(0)
  const [balanceAmount, setBalanceAmount] = useState(0)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [compressionQuality, setCompressionQuality] = useState(0.8)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [imageAdjustments, setImageAdjustments] = useState({
    brightness: 0,
    contrast: 0,
    sharpness: 0
  })
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [originalFileSize, setOriginalFileSize] = useState<number | null>(null)
  const [compressedFileSize, setCompressedFileSize] = useState<number | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [autoCompress, setAutoCompress] = useState(true)
  const [targetFileSize, setTargetFileSize] = useState(1024) // Default 1MB
  const [compressionProgress, setCompressionProgress] = useState<number | null>(null)
  const [advancePercentage, setAdvancePercentage] = useState(0)
  const [poAdvanceStatus, setPoAdvanceStatus] = useState<'paid' | 'unpaid'>('unpaid')
  const [poAdvanceAmount, setPoAdvanceAmount] = useState(0)
  const [paidPayments, setPaidPayments] = useState<number>(0)
  const [pendingAdvanceAmount, setPendingAdvanceAmount] = useState<number>(0)

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isValid }
  } = useForm<ProformaInvoiceFormData>({
    resolver: zodResolver(proformaInvoiceSchema),
    defaultValues: {
      poId: initialData?.poId || '',
      invoiceNo: '', // Using empty string for auto-generation
      cpiNumber: initialData?.cpiNumber || '', // Vendor's proforma invoice number
      invoiceDate: initialData?.invoiceDate || format(new Date(), 'yyyy-MM-dd'),
      dueDate: initialData?.dueDate || format(addDays(new Date(), 30), 'yyyy-MM-dd'),
      items: initialData?.items || [
        {
          description: '',
          quantity: 0,
          unitPrice: 0,
          amount: 0,
          gstRate: 0,
          gstAmount: 0,
          totalAmount: 0,
          unit: '',
          materialCode: '',
        },
      ],
      totalAmount: initialData?.totalAmount || 0,
      gstAmount: initialData?.gstAmount || 0,
      totalAmountWithGst: initialData?.totalAmountWithGst || 0,
      advanceReceived: initialData?.advanceReceived || 0,
      balanceAmount: initialData?.balanceAmount || 0,
      remarks: initialData?.remarks || '',
      status: initialData?.status || 'pending',
      paymentTerms: initialData?.paymentTerms || '',
      deliveryTerms: initialData?.deliveryTerms || '',
      shippingAddress: initialData?.shippingAddress || '',
      billingAddress: initialData?.billingAddress || '',
      contactPerson: initialData?.contactPerson || '',
      contactEmail: initialData?.contactEmail || '',
      contactPhone: initialData?.contactPhone || '',
    },
    mode: 'onChange'
  })

  // Add state for real-time invoice number validation
  const [isCheckingInvoice, setIsCheckingInvoice] = useState(false);
  const [invoiceNumberError, setInvoiceNumberError] = useState<string | null>(null);
  
  // Watch the invoice number and date for validation
  const watchedInvoiceNo = watch('invoiceNo');
  const watchedInvoiceDate = watch('invoiceDate');
  
  // Add debounce function for API calls
  const debounce = (func: Function, delay: number) => {
    let timeout: NodeJS.Timeout;
    return (...args: any[]) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => func(...args), delay);
    };
  };
  
  // Real-time validation for invoice number uniqueness
  useEffect(() => {
    // Skip validation if no selected PO, no invoice number, or no date
    if (!selectedPO || !watchedInvoiceNo || !watchedInvoiceDate || isSubmitting) {
      setInvoiceNumberError(null);
      return;
    }
    
    // Skip validation if invoice number doesn't match pattern
    const validInvoiceNumberPattern = /^[A-Za-z0-9\-_/]+$/;
    if (!validInvoiceNumberPattern.test(watchedInvoiceNo)) {
      return;
    }
    
    // Debounced function to check invoice number uniqueness
    const checkInvoiceUniqueness = debounce(async () => {
      try {
        setIsCheckingInvoice(true);
        
        // Call API to check if this invoice number exists for this vendor and date
        const response = await fetch(`/api/invoice-check?invoiceNo=${encodeURIComponent(watchedInvoiceNo)}&vendorId=${selectedPO.vendor._id}&date=${watchedInvoiceDate}`);
        
        if (!response.ok) {
          const data = await response.json();
          
          if (response.status === 400 && (data.error === 'Duplicate invoice number for vendor' || data.error === 'Duplicate invoice number for vendor and date')) {
            setInvoiceNumberError(data.message || 'This invoice number is already in use');
          } else {
            // Don't show other errors in real-time validation
            setInvoiceNumberError(null);
          }
        } else {
          // Invoice number is valid and unique
          setInvoiceNumberError(null);
        }
      } catch (error) {
        console.error('Error checking invoice uniqueness:', error);
        // Don't show technical errors to user in real-time
        setInvoiceNumberError(null);
      } finally {
        setIsCheckingInvoice(false);
      }
    }, 500); // 500ms debounce
    
    checkInvoiceUniqueness();
  }, [watchedInvoiceNo, watchedInvoiceDate, selectedPO, isSubmitting]);

  // Add effect to log form state changes
  useEffect(() => {
    console.log('Form state:', {
      errors,
      isValid,
      values: watch()
    });
  }, [errors, isValid, watch()]);

  // Sort purchase orders
  const sortedPOs = [...purchaseOrders]
    .filter(po => po.status === 'Approved') // Only show approved POs
    .sort((a, b) => {
      // First sort by vendor name
      const vendorCompare = (a.vendor?.vendorName || '').localeCompare(b.vendor?.vendorName || '')
      if (vendorCompare !== 0) return vendorCompare

      // Then by PO date (newest first)
      return new Date(b.poDate).getTime() - new Date(a.poDate).getTime()
    });

  // Add useEffect to update advance status when PO changes
  useEffect(() => {
    if (selectedPO) {
      const fetchPayments = async () => {
        try {
          const response = await fetch(`/api/payments?poId=${selectedPO._id}`, {
            credentials: 'include',
            cache: 'no-store'
          });
          
          if (!response.ok) {
            throw new Error('Failed to fetch payments');
          }
          
          const responseData = await response.json();
          
          // Extract payments from the response structure
          const payments = responseData.data || [];
          
          // Calculate total paid amount from all paid payments
          const paidAmount = payments
            .filter((p: any) => p.status === 'paid' && p.paymentType === 'advance')
            .reduce((sum: number, p: any) => sum + (p.amount || 0), 0);
          
          console.log('Payments for PO:', payments);
          console.log('Paid advance amount:', paidAmount);
          
          setPaidPayments(paidAmount);
          
          // Calculate pending advance amount
          const pendingAdvance = selectedPO.advanceAmount - paidAmount;
          setPendingAdvanceAmount(pendingAdvance);
          
          // Set PO advance status and amount
          if (selectedPO.advancePercentage > 0) {
            if (paidAmount >= selectedPO.advanceAmount) {
              setPoAdvanceStatus('paid')
              setPoAdvanceAmount(paidAmount)
              setAdvanceReceived(paidAmount)
              setValue('advanceReceived', paidAmount)
              
              // Calculate balance amount considering paid payments
              const balanceAfterPayment = selectedPO.amountWithGst - paidAmount;
              setBalanceAmount(balanceAfterPayment)
              setValue('balanceAmount', balanceAfterPayment)
            } else {
              setPoAdvanceStatus('unpaid')
              setPoAdvanceAmount(0)
              setAdvanceReceived(0)
              setValue('advanceReceived', 0)
              
              // Calculate balance amount considering advance amount
              const balanceWithAdvance = selectedPO.amountWithGst;
              setBalanceAmount(balanceWithAdvance)
              setValue('balanceAmount', balanceWithAdvance)
            }
          } else {
            // If advance percentage is 0, treat as no advance
            setPoAdvanceStatus('unpaid')
            setPoAdvanceAmount(0)
            setAdvanceReceived(0)
            setValue('advanceReceived', 0)
            setBalanceAmount(selectedPO.amountWithGst)
            setValue('balanceAmount', selectedPO.amountWithGst)
          }
        } catch (error) {
          console.error('Error fetching payments:', error);
          toast.error('Failed to fetch payment status');
        }
      };

      fetchPayments();
    }
  }, [selectedPO, setValue]);

  const handlePOSelect = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const poId = e.target.value
    const po = purchaseOrders.find(p => p._id === poId)
    
    if (po) {
      if (po.status !== 'Approved') {
        toast.error('Only approved purchase orders can be used for creating invoices')
        return
      }

      console.log('Selected PO:', po)

      setSelectedPO(po)
      setValue('poId', po._id)
      setValue('items', po.materials.map(m => ({
        description: m.name,
        quantity: m.quantity,
        unitPrice: m.baseAmount,
        amount: m.totalAmount,
        gstRate: m.gstPercentage,
        gstAmount: m.totalAmount - m.baseAmount,
        totalAmount: m.totalAmount,
        unit: m.unit || 'PCS', // Default to PCS if not provided
        materialCode: m.name.replace(/\s+/g, '_').toUpperCase() // Generate material code from name
      })))
      setTotalAmount(po.amountWithGst)
      setValue('totalAmount', po.amountWithGst)
      setValue('gstAmount', po.amountWithGst - po.materials.reduce((sum, m) => sum + m.baseAmount, 0))
      setValue('totalAmountWithGst', po.amountWithGst)

      // Set default due date to 30 days from today
      const defaultDueDate = new Date();
      defaultDueDate.setDate(defaultDueDate.getDate() + 30);
      setValue('dueDate', defaultDueDate.toISOString().split('T')[0]);

      // Fetch payments and update amounts
      try {
        const response = await fetch(`/api/payments?poId=${po._id}`, {
          credentials: 'include',
          cache: 'no-store'
        });
        
        if (!response.ok) {
          throw new Error('Failed to fetch payments');
        }

        const responseData = await response.json();
        
        // Extract payments from the response structure
        const payments = responseData.data || [];
        
        // Calculate total paid amount from all paid payments
        const paidAmount = payments
          .filter((p: any) => p.status === 'paid' && p.paymentType === 'advance')
          .reduce((sum: number, p: any) => sum + (p.amount || 0), 0);

        console.log('Payments for PO:', payments);
        console.log('Paid advance amount:', paidAmount);

        setPaidPayments(paidAmount);
        
        // Calculate pending advance amount
        const pendingAdvance = po.advanceAmount - paidAmount;
        setPendingAdvanceAmount(pendingAdvance);
        
        // Set PO advance status and amount
        if (po.advancePercentage > 0) {
          if (paidAmount >= po.advanceAmount) {
            setPoAdvanceStatus('paid')
            setPoAdvanceAmount(paidAmount)
            setAdvanceReceived(paidAmount)
            setValue('advanceReceived', paidAmount)
            
            // Calculate balance amount considering paid payments
            const balanceAfterPayment = po.amountWithGst - paidAmount;
            setBalanceAmount(balanceAfterPayment)
            setValue('balanceAmount', balanceAfterPayment)
          } else {
            setPoAdvanceStatus('unpaid')
            setPoAdvanceAmount(0)
            setAdvanceReceived(0)
            setValue('advanceReceived', 0)
            
            // Calculate balance amount considering advance amount
            const balanceWithAdvance = po.amountWithGst;
            setBalanceAmount(balanceWithAdvance)
            setValue('balanceAmount', balanceWithAdvance)
          }
        } else {
          // If advance percentage is 0, treat as no advance
          setPoAdvanceStatus('unpaid')
          setPoAdvanceAmount(0)
          setAdvanceReceived(0)
          setBalanceAmount(po.amountWithGst)
          setValue('balanceAmount', po.amountWithGst)
        }
      } catch (error) {
        console.error('Error fetching payments:', error);
        toast.error('Failed to fetch payment status');
      }
    } else {
      setSelectedPO(null)
      setValue('poId', '')
      setValue('items', [])
      setTotalAmount(0)
      setValue('totalAmount', 0)
      setValue('gstAmount', 0)
      setValue('totalAmountWithGst', 0)
      setAdvanceReceived(0)
      setBalanceAmount(0)
      setPoAdvanceStatus('unpaid')
      setPoAdvanceAmount(0)
      setPaidPayments(0)
      setPendingAdvanceAmount(0)
    }
  }

  const handleAdvanceReceivedChange = (value: number) => {
    if (poAdvanceStatus === 'paid') {
      // If advance is already paid, don't allow changes
      setAdvanceReceived(Number(paidPayments.toFixed(2)))
      return
    }

    const newAdvance = Math.min(value, selectedPO?.advanceAmount || 0) // Ensure advance doesn't exceed PO's advance amount
    setAdvanceReceived(Number(newAdvance.toFixed(2)))
    
    // Calculate balance based on PO advance status and paid payments
    const updatedBalance = Number((totalAmount - (paidPayments + newAdvance)).toFixed(2))
    setBalanceAmount(updatedBalance)
  }

  const applyImageAdjustments = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    const imageData = ctx.getImageData(0, 0, width, height)
    const data = imageData.data

    // Apply brightness and contrast
    const brightness = imageAdjustments.brightness / 100
    const contrast = (imageAdjustments.contrast + 100) / 100

    for (let i = 0; i < data.length; i += 4) {
      // Apply brightness
      data[i] = data[i] + (255 * brightness)
      data[i + 1] = data[i + 1] + (255 * brightness)
      data[i + 2] = data[i + 2] + (255 * brightness)

      // Apply contrast
      data[i] = ((data[i] - 128) * contrast) + 128
      data[i + 1] = ((data[i + 1] - 128) * contrast) + 128
      data[i + 2] = ((data[i + 2] - 128) * contrast) + 128
    }

    ctx.putImageData(imageData, 0, 0)

    // Apply sharpness if needed
    if (imageAdjustments.sharpness > 0) {
      const tempCanvas = document.createElement('canvas')
      const tempCtx = tempCanvas.getContext('2d')
      if (!tempCtx) return

      tempCanvas.width = width
      tempCanvas.height = height
      tempCtx.drawImage(ctx.canvas, 0, 0)

      const sharpness = imageAdjustments.sharpness / 100
      ctx.filter = `contrast(${1 + sharpness})`
      ctx.drawImage(tempCanvas, 0, 0)
      ctx.filter = 'none'
    }
  }

  // Handle drag events
  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)

    const files = e.dataTransfer.files
    if (files.length > 0) {
      handleFileChange({ target: { files } } as React.ChangeEvent<HTMLInputElement>)
    }
  }

  // Auto-adjust compression quality based on target file size
  const autoAdjustCompression = async (file: File, targetSize: number): Promise<number> => {
    let minQuality = 0.1
    let maxQuality = 1.0
    let currentQuality = 0.8
    let compressedSize = file.size
    let iterations = 0
    const maxIterations = 10

    while (Math.abs(compressedSize - targetSize) > targetSize * 0.1 && iterations < maxIterations) {
      iterations++
      setCompressionProgress(iterations * 10)

      const compressedFile = await compressImage(file, currentQuality)
      compressedSize = compressedFile.size

      if (compressedSize > targetSize) {
        maxQuality = currentQuality
        currentQuality = (minQuality + currentQuality) / 2
      } else {
        minQuality = currentQuality
        currentQuality = (currentQuality + maxQuality) / 2
      }
    }

    setCompressionProgress(null)
    return currentQuality
  }

  const compressImage = async (file: File, quality?: number): Promise<File> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        const img = new Image()
        img.onload = () => {
          const canvas = canvasRef.current
          if (!canvas) {
            reject(new Error('Canvas not found'))
            return
          }

          const ctx = canvas.getContext('2d', { willReadFrequently: true })
          if (!ctx) {
            reject(new Error('Could not get canvas context'))
            return
          }

          // Set canvas dimensions
          canvas.width = img.width
          canvas.height = img.height

          // Draw image
          ctx.drawImage(img, 0, 0)

          // Apply image adjustments
          applyImageAdjustments(ctx, img.width, img.height)

          // Convert to blob with compression
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                reject(new Error('Failed to compress image'))
                return
              }
              const compressedFile = new File([blob], file.name, {
                type: 'image/jpeg',
                lastModified: Date.now()
              })
              resolve(compressedFile)
            },
            'image/jpeg',
            quality || compressionQuality
          )
        }
        img.onerror = () => reject(new Error('Failed to load image'))
        img.src = e.target?.result as string
      }
      reader.onerror = () => reject(new Error('Failed to read file'))
      reader.readAsDataURL(file)
    })
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      try {
        // Check file size (max 10MB)
        if (file.size > 10 * 1024 * 1024) {
          toast.error('File size should not exceed 10MB')
          return
        }

        // Check file type
        const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
        if (!allowedTypes.includes(file.type)) {
          toast.error('Invalid file type. Please upload PDF, DOC, DOCX, JPG, JPEG, or PNG files.')
          return
        }

        let processedFile = file
        setOriginalFileSize(file.size)

        // If it's an image, compress it
        if (file.type.startsWith('image/')) {
          if (autoCompress) {
            const optimalQuality = await autoAdjustCompression(file, targetFileSize * 1024)
            setCompressionQuality(optimalQuality)
            processedFile = await compressImage(file, optimalQuality)
          } else {
            processedFile = await compressImage(file)
          }
          setCompressedFileSize(processedFile.size)
          setPreviewUrl(URL.createObjectURL(processedFile))
        }

        setSelectedFile(processedFile)
        setValue('document', processedFile, { shouldValidate: true })
        toast.success('File uploaded successfully')
      } catch (error) {
        console.error('Error processing file:', error)
        toast.error('Failed to process file')
      }
    }
  }

  const handleCompressionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const quality = parseFloat(e.target.value)
    setCompressionQuality(quality)
    
    // Recompress the image if one is selected
    if (selectedFile && selectedFile.type.startsWith('image/')) {
      const event = {
        target: {
          files: [selectedFile]
        }
      } as unknown as React.ChangeEvent<HTMLInputElement>
      handleFileChange(event)
    }
  }

  const handleTargetSizeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const size = parseInt(e.target.value)
    setTargetFileSize(size)
    
    // Recompress the image if auto-compress is enabled
    if (autoCompress && selectedFile && selectedFile.type.startsWith('image/')) {
      const event = {
        target: {
          files: [selectedFile]
        }
      } as unknown as React.ChangeEvent<HTMLInputElement>
      handleFileChange(event)
    }
  }

  const handleAdjustmentChange = (type: 'brightness' | 'contrast' | 'sharpness', value: number) => {
    setImageAdjustments(prev => ({
      ...prev,
      [type]: value
    }))

    // Recompress the image if one is selected
    if (selectedFile && selectedFile.type.startsWith('image/')) {
      const event = {
        target: {
          files: [selectedFile]
        }
      } as unknown as React.ChangeEvent<HTMLInputElement>
      handleFileChange(event)
    }
  }

  // Cleanup preview URL on unmount
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  const handleFormSubmit = async (data: ProformaInvoiceFormData) => {
    console.log('Form submission started with data:', data);
    try {
      if (!selectedPO) {
        toast.error('Please select a purchase order');
        return;
      }

      // Validate PO status
      if (selectedPO.status !== 'Approved') {
        toast.error('Only approved purchase orders can be used for creating invoices');
        return;
      }

      // Validate required fields
      if (!data.cpiNumber || !data.invoiceDate || !selectedPO._id) {
        const missingFields = [];
        if (!data.cpiNumber) missingFields.push('Vendor\'s CPI Number');
        if (!data.invoiceDate) missingFields.push('Invoice Date');
        if (!selectedPO._id) missingFields.push('Purchase Order');
        
        toast.error(`Please fill in required fields: ${missingFields.join(', ')}`);
        return;
      }

      // Create FormData object
      const formData = new FormData();
      
      // Format items from the selected PO
      const formattedItems = selectedPO.materials.map(material => ({
        materialCode: material.name.replace(/\s+/g, '_').toUpperCase(),
        description: material.name,
        quantity: material.quantity,
        unit: material.unit || 'PCS',
        unitPrice: material.baseAmount,
        amount: material.baseAmount * material.quantity,
        gstRate: material.gstPercentage,
        gstAmount: material.totalAmount - material.baseAmount,
        totalAmount: material.totalAmount
      }));

      // Add all required fields to FormData
      formData.append('purchaseOrderId', selectedPO._id);
      
      // IMPORTANT: Set empty string for invoice number and enable auto-generation
      formData.append('invoiceNo', ''); // Empty string for auto-generation (IPI-YYYY-MM-###)
      formData.append('autoGenerateInv', 'true'); // Flag to auto-generate IPI number
      
      // Ensure CPI number is not empty
      if (!data.cpiNumber || data.cpiNumber.trim() === '') {
        toast.error('Vendor\'s CPI Number is required');
        return;
      }
      
      // Clean up and validate CPI number
      const cleanCpiNumber = data.cpiNumber.trim();
      formData.append('cpiNumber', cleanCpiNumber); // Vendor-provided CPI number
      
      // Explicitly log what we're sending
      console.log('Form data details for invoice creation:', {
        purchaseOrderId: selectedPO._id,
        invoiceNo: '',
        autoGenerateInv: true,
        cpiNumber: cleanCpiNumber,
        cpiNumberLength: cleanCpiNumber.length,
        invoiceDate: data.invoiceDate
      });
      
      formData.append('invoiceDate', data.invoiceDate);
      formData.append('dueDate', data.dueDate);
      formData.append('materials', JSON.stringify(formattedItems));
      formData.append('subtotal', selectedPO.amountWithGst.toString());
      formData.append('gst', (selectedPO.amountWithGst - selectedPO.materials.reduce((sum, m) => sum + m.baseAmount, 0)).toString());
      formData.append('total', selectedPO.amountWithGst.toString());
      formData.append('status', 'pending');
      
      // Add user ID if available
      if (session?.user?.id) {
        formData.append('createdBy', session.user.id);
      }

      // Handle document upload
      if (data.document instanceof File) {
        formData.append('document', data.document);
      }

      // Log the form data being sent
      console.log('Submitting form data:', {
        purchaseOrderId: selectedPO._id,
        invoiceNo: 'Using auto-generated IPI number',
        autoGenerateInv: true,
        cpiNumber: data.cpiNumber,
        invoiceDate: data.invoiceDate,
        dueDate: data.dueDate,
        materialsCount: formattedItems.length,
        subtotal: selectedPO.amountWithGst,
        gst: selectedPO.amountWithGst - selectedPO.materials.reduce((sum, m) => sum + m.baseAmount, 0),
        total: selectedPO.amountWithGst,
        hasDocument: data.document instanceof File
      });

      try {
        // Submit the form via the parent component's onSubmit handler
        await onSubmit(formData);
        
        // If we get here, it means the submission was successful (handled by parent)
        // Reset form state for next invoice
        setValue('poId', '');
        setValue('invoiceNo', '');
        setValue('cpiNumber', '');
        setValue('invoiceDate', format(new Date(), 'yyyy-MM-dd'));
        setValue('dueDate', format(addDays(new Date(), 30), 'yyyy-MM-dd'));
        setSelectedPO(null);
        setSelectedFile(null);
        setPreviewUrl(null);
        
        // Reset other state values
        setTotalAmount(0);
        setAdvanceReceived(0);
        setBalanceAmount(0);
        setOriginalFileSize(null);
        setCompressedFileSize(null);
        
        // Reset any error states
        setInvoiceNumberError(null);
      } catch (apiError: any) {
        // This will only catch errors thrown by the onSubmit function itself
        // not HTTP errors which are handled in the parent component
        console.error('API error:', apiError);
        
        // Provide detailed error feedback
        if (apiError.message && apiError.message.includes('invoice number')) {
          toast.error(`Invoice number error: ${apiError.message}`);
        } else {
          toast.error(apiError instanceof Error ? apiError.message : 'An error occurred while submitting the form');
        }
      }
    } catch (error) {
      // Handle any other unexpected errors
      console.error('Error in form submission:', error);
      toast.error(error instanceof Error ? error.message : 'An unexpected error occurred. Please try again.');
    }
  };

  return (
    <div className="flex gap-6">
      {/* Main Form */}
      <form 
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit((data) => handleFormSubmit(data))(e);
        }} 
        className="space-y-6 flex-1" 
        encType="multipart/form-data"
      >
        {/* Purchase Order Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Select Purchase Order
          </label>
          <div className="mt-1">
            <select
              {...register('poId')}
              onChange={handlePOSelect}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
              disabled={isSubmitting}
            >
              <option value="">Select a Purchase Order</option>
              {sortedPOs.map((po) => {
                // Format the date
                const poDate = format(new Date(po.poDate), 'dd/MM/yyyy')
                // Format the amounts
                const poValue = po.amountWithGst.toLocaleString('en-IN')
                // Calculate advance amount from total base amount
                const totalBaseAmount = po.materials.reduce((sum, m) => sum + (m.quantity * m.baseAmount), 0)
                const advanceAmount = (totalBaseAmount * po.advancePercentage) / 100
                const advanceValue = advanceAmount.toLocaleString('en-IN')
                // Get vendor name
                const vendorName = po.vendor?.vendorName || po.vendor?.name || 'Unknown Vendor'
                
                return (
                  <option 
                    key={po._id} 
                    value={po._id}
                    className={po.status === 'Approved' ? 'text-green-700' : 'text-gray-500'}
                  >
                    {`${vendorName} : ${po.customPoNo || po.poNo} / ${poDate} : ₹${poValue}, Advance: ₹${advanceValue}`}
                  </option>
                )
              })}
            </select>
          </div>
          {errors.poId && (
            <p className="mt-1 text-sm text-red-600">{errors.poId.message}</p>
          )}
          {selectedPO && (
            <div className="mt-2">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                selectedPO.status === 'Approved' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
              }`}>
                Status: {selectedPO.status}
              </span>
            </div>
          )}
        </div>

        {/* PI Details */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              IPI Number <span className="text-gray-500 text-xs font-normal">(Auto-generated)</span>
            </label>
            <div className="mt-1 block w-full rounded-md border-gray-300 border shadow-sm text-sm text-gray-500 bg-gray-50"
                 style={{ height: '38px', display: 'flex', alignItems: 'center', paddingLeft: '0.75rem', paddingRight: '0.75rem' }}>
              Will be auto-generated upon saving
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Vendor's CPI Number <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              {...register('cpiNumber')}
              className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 ${
                errors.cpiNumber ? 'border-red-500' : ''
              }`}
              placeholder="Enter vendor's proforma invoice number"
              disabled={isSubmitting}
            />
            {errors.cpiNumber && (
              <p className="mt-1 text-sm text-red-600">{errors.cpiNumber.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              PI Date
            </label>
            <input
              type="date"
              {...register('invoiceDate')}
              className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 ${
                errors.invoiceDate ? 'border-red-500' : ''
              }`}
              disabled={isSubmitting}
            />
            {errors.invoiceDate && (
              <p className="mt-1 text-sm text-red-600">{errors.invoiceDate.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Due Date
            </label>
            <input
              type="date"
              {...register('dueDate')}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
              disabled={isSubmitting}
            />
            {errors.dueDate && (
              <p className="mt-1 text-sm text-red-600">{errors.dueDate.message}</p>
            )}
          </div>
        </div>

        {/* Materials Table */}
        {selectedPO && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Materials
            </label>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Material</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Unit</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Rate (₹)</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {selectedPO.materials.map((material, index) => (
                    <tr key={index}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{material.name}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">{material.quantity}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">{material.unit}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">{material.baseAmount.toFixed(2)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">{material.totalAmount.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Amount Details */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Total Amount (₹)
            </label>
            <input
              type="number"
              {...register('totalAmount', { valueAsNumber: true })}
              value={totalAmount.toFixed(2)}
              readOnly
              className="mt-1 block w-full rounded-md border-gray-300 bg-gray-50 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              {selectedPO ? (
                poAdvanceStatus === 'paid' ? (
                  <span className="flex items-center">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 mr-2">
                      Advance Paid
                    </span>
                    <span className="text-gray-900">
                      (₹{paidPayments.toFixed(2)})
                    </span>
                  </span>
                ) : (
                  <span className="flex items-center">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 mr-2">
                      Advance Amount Pending
                    </span>
                    <span className="text-gray-900">
                      (₹{(() => {
                        // Calculate total base amount from materials
                        const totalBaseAmount = selectedPO.materials.reduce((sum, m) => sum + (m.quantity * m.baseAmount), 0);
                        // Calculate advance amount based on total base amount and advance percentage
                        const advanceAmount = (totalBaseAmount * selectedPO.advancePercentage) / 100;
                        return advanceAmount.toFixed(2);
                      })()})
                    </span>
                  </span>
                )
              ) : (
                'Advance Received (₹)'
              )}
            </label>
            <div className="mt-1">
              <input
                type="number"
                {...register('advanceReceived', { valueAsNumber: true })}
                value={advanceReceived.toFixed(2)}
                onChange={(e) => handleAdvanceReceivedChange(Number(e.target.value))}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                disabled={isSubmitting || poAdvanceStatus === 'paid'}
                min={0}
                max={selectedPO?.advanceAmount || totalAmount}
                step="0.01"
              />
              {errors.advanceReceived && (
                <p className="mt-1 text-sm text-red-600">{errors.advanceReceived.message}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Balance Amount (₹)
            </label>
            <div className="mt-1">
              <input
                type="number"
                {...register('balanceAmount', { valueAsNumber: true })}
                value={balanceAmount.toFixed(2)}
                readOnly
                className="mt-1 block w-full rounded-md border-gray-300 bg-gray-50 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
              />
              {errors.balanceAmount && (
                <p className="mt-1 text-sm text-red-600">{errors.balanceAmount.message}</p>
              )}
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting || !selectedPO}
            className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Saving...' : 'Save Proforma Invoice'}
          </button>
        </div>
      </form>

      {/* Document Upload Section */}
      <div className="w-80">
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <h3 className="text-base font-medium text-gray-900 mb-2">Document Upload</h3>
          
          {/* Hidden Canvas for Image Processing */}
          <canvas ref={canvasRef} className="hidden" />

          {/* Upload Area */}
          <div
            className={`flex justify-center px-4 py-3 border-2 border-dashed rounded-md ${
              isDragging ? 'border-indigo-500 bg-indigo-50' : 'border-gray-300'
            }`}
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
          >
            <div className="space-y-1 text-center">
              <svg
                className={`mx-auto h-8 w-8 ${isDragging ? 'text-indigo-500' : 'text-gray-400'}`}
                stroke="currentColor"
                fill="none"
                viewBox="0 0 48 48"
                aria-hidden="true"
              >
                <path
                  d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <div className="flex text-xs text-gray-600">
                <label
                  htmlFor="file-upload"
                  className="relative cursor-pointer bg-white rounded-md font-medium text-indigo-600 hover:text-indigo-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-indigo-500"
                >
                  <span>Upload a file</span>
                  <input
                    id="file-upload"
                    name="file-upload"
                    type="file"
                    className="sr-only"
                    onChange={handleFileChange}
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                    ref={fileInputRef}
                  />
                </label>
                <p className="pl-1">or drag and drop</p>
              </div>
              <p className="text-xs text-gray-500">
                PDF, DOC, DOCX, JPG, JPEG, PNG up to 10MB
              </p>
            </div>
          </div>

          {/* Uploaded Documents */}
          {selectedFile && (
            <div className="mt-2">
              <div className="flex items-center justify-between bg-gray-50 p-2 rounded-md">
                <div className="flex items-center space-x-2">
                  <svg className="h-4 w-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                  </svg>
                  <div>
                    <p className="text-xs font-medium text-gray-900 truncate max-w-[180px]">{selectedFile.name}</p>
                    <p className="text-xs text-gray-500">
                      {(selectedFile.size / 1024).toFixed(2)} KB
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    setValue('document', undefined);
                    setPreviewUrl(null);
                    if (fileInputRef.current) {
                      fileInputRef.current.value = '';
                    }
                  }}
                  className="text-red-600 hover:text-red-800"
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>
          )}

          {/* Image Preview */}
          {previewUrl && (
            <div className="mt-2">
              <img
                src={previewUrl}
                alt="Preview"
                className="max-h-48 mx-auto rounded-lg shadow-sm"
              />
            </div>
          )}

          {/* File Size Info */}
          {originalFileSize && (
            <div className="mt-1 text-xs text-gray-600">
              Original: {(originalFileSize / 1024).toFixed(2)} KB
              {compressedFileSize && (
                <span className="ml-1">
                  Compressed: {(compressedFileSize / 1024).toFixed(2)} KB
                  ({(100 - (compressedFileSize / originalFileSize) * 100).toFixed(1)}%)
                </span>
              )}
            </div>
          )}

          {/* Image Adjustments */}
          {selectedFile?.type.startsWith('image/') && (
            <div className="mt-2 space-y-2">
              {/* Auto Compression Toggle */}
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="auto-compress"
                  checked={autoCompress}
                  onChange={(e) => setAutoCompress(e.target.checked)}
                  className="h-3 w-3 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                />
                <label htmlFor="auto-compress" className="ml-1 text-xs text-gray-700">
                  Auto-adjust compression
                </label>
              </div>

              {/* Target File Size */}
              {autoCompress && (
                <div>
                  <label className="block text-xs font-medium text-gray-700">
                    Target Size (KB)
                  </label>
                  <div className="mt-1 flex items-center space-x-2">
                    <input
                      type="range"
                      min="100"
                      max="5000"
                      step="100"
                      value={targetFileSize}
                      onChange={handleTargetSizeChange}
                      className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                    />
                    <span className="text-xs text-gray-500 w-12">
                      {targetFileSize} KB
                    </span>
                  </div>
                </div>
              )}

              {/* Manual Quality Control */}
              {!autoCompress && (
                <div>
                  <label className="block text-xs font-medium text-gray-700">
                    Quality
                  </label>
                  <div className="mt-1 flex items-center space-x-2">
                    <input
                      type="range"
                      min="0.1"
                      max="1"
                      step="0.1"
                      value={compressionQuality}
                      onChange={handleCompressionChange}
                      className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                    />
                    <span className="text-xs text-gray-500 w-12">
                      {Math.round(compressionQuality * 100)}%
                    </span>
                  </div>
                </div>
              )}

              {/* Image Adjustments */}
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-medium text-gray-700">
                    Brightness
                  </label>
                  <input
                    type="range"
                    min="-100"
                    max="100"
                    step="1"
                    value={imageAdjustments.brightness}
                    onChange={(e) => handleAdjustmentChange('brightness', parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700">
                    Contrast
                  </label>
                  <input
                    type="range"
                    min="-100"
                    max="100"
                    step="1"
                    value={imageAdjustments.contrast}
                    onChange={(e) => handleAdjustmentChange('contrast', parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700">
                    Sharpness
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={imageAdjustments.sharpness}
                    onChange={(e) => handleAdjustmentChange('sharpness', parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
} 