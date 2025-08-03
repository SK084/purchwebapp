'use client'

import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { DocumentTextIcon, PrinterIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { format } from 'date-fns'
import { VisuallyHidden } from '@/components/ui/visually-hidden'
import React from 'react'

interface ViewArcDialogProps {
  arc: {
    _id?: string;
    materialGroup: string;
    suppliers: TransformedSupplier[];
    validFrom: string | Date;
    validTo: string | Date;
    attachmentUrl?: string;
    attachmentName?: string;
    status: 'active' | 'expired';
  };
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface Supplier {
  supplierName: string;
  city: string | null;
  phone: string | null;
  items: Array<{
    materialName: string;
    brandName: string;
    uom: string;
    quantity: number;
    unitPrice: number;
    discountPercentage: number;
  }>;
  terms?: {
    gst?: string;
    incoterms?: string;
    packagingAndForwarding?: string;
    delivery?: string;
    payment?: string;
  };
}

interface SupplierDetails extends Supplier {
  _id?: string;
  supplier?: any;
}

interface SupplierData {
  supplierName: string;
  unitPrice: number;
  discountPercentage: number;
  quantity: number;
  uom: string;
  city: string | null;
  phone: string | null;
  brandName: string;
  netAmount: number;
  discountedUnitPrice: number;
  isMinPrice: boolean;
  terms: {
    gst?: string;
    incoterms?: string;
    packagingAndForwarding?: string;
    delivery?: string;
    payment?: string;
  };
}

interface UniqueItem {
  materialName: string;
  suppliers: SupplierData[];
}

interface TransformedSupplier extends Supplier {
  _id?: string;
  supplier?: any;
}

interface ArcData {
  _id?: string;
  materialGroup: string;
  suppliers: TransformedSupplier[];
  validFrom: string | Date;
  validTo: string | Date;
  attachmentUrl?: string;
  attachmentName?: string;
  status: 'active' | 'expired';
}

export default function ViewArcDialog({
  arc,
  open,
  onOpenChange,
}: ViewArcDialogProps) {
  const [currentArc, setCurrentArc] = useState<ArcData>(arc)
  const [isLoading, setIsLoading] = useState(false)

  // Fetch ARC data when dialog opens
  useEffect(() => {
    async function fetchArcData() {
      if (!open || !arc._id) return

      try {
        setIsLoading(true)
        const response = await fetch(`/api/arcs/${arc._id}`)
        if (!response.ok) {
          throw new Error('Failed to fetch ARC data')
        }
        const data = await response.json()
        
        // Debug logging for API response
        console.log('Raw API Response:', {
          arcId: data._id,
          supplierCount: data.suppliers?.length,
          suppliers: data.suppliers?.map((s: any) => ({
            name: s.supplierName,
            city: s.city,
            phone: s.phone,
            hasCity: !!s.city,
            hasPhone: !!s.phone,
            rawSupplier: s
          }))
        });

        // Transform supplier data to ensure city and phone are properly set
        const transformedData = {
          ...data,
          suppliers: data.suppliers.map((supplier: any) => {
            // Debug logging for each supplier transformation
            console.log('Transforming supplier:', {
              before: {
                name: supplier.supplierName,
                city: supplier.city,
                phone: supplier.phone,
                supplierRef: supplier.supplier
              }
            });

            // Get city and phone from supplier reference if available
            const supplierRef = supplier.supplier || {};
            const city = supplier.city || supplierRef.city || null;
            const phone = supplier.phone || 
                         supplierRef.contactPersons?.[0]?.phone || 
                         supplierRef.phone || 
                         null;

            const transformed = {
              ...supplier,
              city,
              phone,
              items: supplier.items.map((item: any) => ({
                materialName: item.materialName || '',
                brandName: item.brandName || '',
                uom: item.uom || '',
                quantity: item.quantity || 0,
                unitPrice: item.unitPrice || 0,
                discountPercentage: item.discountPercentage || 0
              }))
            };

            // Debug logging for transformed supplier
            console.log('Transformed supplier:', {
              after: {
                name: transformed.supplierName,
                city: transformed.city,
                phone: transformed.phone
              }
            });

            return transformed;
          })
        };

        console.log('Final transformed data:', {
          arcId: transformedData._id,
          supplierCount: transformedData.suppliers?.length,
          suppliers: transformedData.suppliers?.map((s: any) => ({
            name: s.supplierName,
            city: s.city,
            phone: s.phone,
            hasCity: !!s.city,
            hasPhone: !!s.phone
          }))
        });

        setCurrentArc(transformedData)
      } catch (error) {
        console.error('Error fetching ARC data:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchArcData()
  }, [open, arc._id])

  // Debug logging for current state
  useEffect(() => {
    if (currentArc?.suppliers?.length > 0) {
      console.log('Current ARC state:', {
        arcId: currentArc._id,
        supplierCount: currentArc.suppliers.length,
        suppliers: currentArc.suppliers.map(s => ({
          name: s.supplierName,
          city: s.city,
          phone: s.phone,
          hasCity: !!s.city,
          hasPhone: !!s.phone
        }))
      });
    }
  }, [currentArc]);

  // Use currentArc instead of arc for all rendering
  console.log('ViewArcDialog: Current arc data:', JSON.stringify(currentArc, null, 2))
  console.log('ViewArcDialog: Suppliers:', JSON.stringify(currentArc.suppliers, null, 2))
  if (currentArc.suppliers?.[0]) {
    console.log('ViewArcDialog: First supplier items:', JSON.stringify(currentArc.suppliers[0].items, null, 2))
  }

  const handleDownload = async () => {
    if (!currentArc.attachmentUrl) return

    try {
      const response = await fetch(currentArc.attachmentUrl)
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = currentArc.attachmentName || 'document'
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (error) {
      console.error('Error downloading document:', error)
    }
  }

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const content = `
      <html>
        <head>
          <title>ARC Details - ${currentArc.materialGroup}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f5f5f5; }
            .header { margin-bottom: 20px; }
            .highlight { background-color: #e6ffe6; color: #006600; font-weight: bold; }
            .footer { margin-top: 20px; font-weight: bold; }
            @media print {
              body { margin: 0; padding: 20px; }
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h2>ARC Details</h2>
            <p><strong>Material Group:</strong> ${currentArc.materialGroup}</p>
            <p><strong>Status:</strong> ${currentArc.status}</p>
            <p><strong>Valid From:</strong> ${format(new Date(currentArc.validFrom), 'dd/MM/yyyy')}</p>
            <p><strong>Valid To:</strong> ${format(new Date(currentArc.validTo), 'dd/MM/yyyy')}</p>
          </div>

          <table>
            <thead>
              <tr>
                <th>Material Name</th>
                <th>Quantity</th>
                <th>UOM</th>
                ${suppliers.map(supplier => `
                  <th>
                    ${supplier.supplierName}<br>
                    ${supplier.city ? supplier.city : ''} ${supplier.phone ? supplier.phone : ''}
                    ${supplier.terms ? `
                      <br>Payment: ${supplier.terms.payment || 'N/A'}
                      <br>Delivery: ${supplier.terms.delivery || 'N/A'}
                      <br>GST: ${supplier.terms.gst || 'N/A'}
                      <br>Incoterms: ${supplier.terms.incoterms || 'N/A'}
                      <br>P&F: ${supplier.terms.packagingAndForwarding || 'N/A'}
                    ` : ''}
                  </th>
                `).join('')}
              </tr>
            </thead>
            <tbody>
              ${materialRows.map(row => {
                const firstSupplierData = Object.values(row.supplierData)[0] || {};
                const minPrice = findMinPriceForMaterial(row.supplierData);
                return `
                  <tr>
                    <td>${row.materialName}</td>
                    <td>${firstSupplierData.quantity || 0}</td>
                    <td>${firstSupplierData.uom || 'N/A'}</td>
                    ${suppliers.map(supplier => {
                      const data = row.supplierData[supplier.supplierName];
                      if (!data) return '<td>Not Available</td>';
                      
                      const isMinPrice = data.unitPrice === minPrice;
                      const discountedPrice = (data.unitPrice || 0) * (1 - (data.discountPercentage || 0) / 100);
                      
                      return `
                        <td>
                          Price: ₹${(data.unitPrice || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}${isMinPrice ? ' (Best Price)' : ''}<br>
                          Discount: ${(data.discountPercentage || 0)}%, ₹${discountedPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}<br>
                          Net: ₹${(data.netAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}<br>
                          ${data.brandName || 'N/A'}
                        </td>
                      `;
                    }).join('')}
                  </tr>
                `;
              }).join('')}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="3" style="font-weight: bold;">Grand Total</td>
                ${supplierGrandTotals.map((total, index) => {
                  const isMinTotal = total === minGrandTotal;
                  return `
                    <td style="font-weight: bold; ${isMinTotal ? 'color: #006600;' : ''}">
                      ₹${total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      ${isMinTotal ? ' (Lowest)' : ''}
                  </td>
                  `;
                }).join('')}
              </tr>
            </tfoot>
          </table>
        </body>
      </html>
    `;

    printWindow.document.write(content);
    printWindow.document.close();
      printWindow.print();
  };

  // Calculate net amount for a supplier's item
  const calculateNetAmount = (unitPrice: number, quantity: number, discountPercentage: number) => {
    const discountMultiplier = 1 - (discountPercentage / 100)
    return unitPrice * quantity * discountMultiplier
  }

  // Calculate discounted unit price
  const calculateDiscountedPrice = (unitPrice: number, discountPercentage: number) => {
    const discountMultiplier = 1 - (discountPercentage / 100)
    return unitPrice * discountMultiplier
  }

  // Process items and suppliers using currentArc
  const processedItems = currentArc.suppliers.reduce<UniqueItem[]>((items, supplier) => {
    console.log('Processing supplier with details:', {
      name: supplier.supplierName,
      city: supplier.city,
      phone: supplier.phone,
      itemsCount: supplier.items?.length
    });
    
    if (!Array.isArray(supplier.items)) {
      console.error('Supplier items is not an array:', supplier);
      return items;
    }

    supplier.items.forEach((item) => {
      console.log('Processing item for supplier:', {
        supplierName: supplier.supplierName,
        itemName: item.materialName,
        hasCity: !!supplier.city,
        hasPhone: !!supplier.phone
      });
      
      if (!item.materialName) {
        console.log('Skipping item due to missing materialName:', item);
        return;
      }

      const existingItem = items.find(i => 
        i.materialName?.toLowerCase() === item.materialName?.toLowerCase()
      );

      if (!existingItem) {
        const suppliers = currentArc.suppliers
          .map((s) => {
            const supplierItem = s.items.find(i => 
              i.materialName?.toLowerCase() === item.materialName?.toLowerCase()
            );
            
            if (!supplierItem) return null;

              const supplierData: SupplierData = {
              supplierName: s.supplierName,
                unitPrice: supplierItem.unitPrice || 0,
                discountPercentage: supplierItem.discountPercentage || 0,
                quantity: supplierItem.quantity || 0,
                uom: supplierItem.uom || '',
                city: s.city,
                phone: s.phone,
                brandName: supplierItem.brandName || '',
              netAmount: calculateNetAmount(
                supplierItem.unitPrice || 0,
                supplierItem.quantity || 0,
                supplierItem.discountPercentage || 0
              ),
              discountedUnitPrice: calculateDiscountedPrice(
                supplierItem.unitPrice || 0,
                supplierItem.discountPercentage || 0
              ),
                isMinPrice: false,
                terms: s.terms || {}
            };
            return supplierData;
          })
          .filter(Boolean) as SupplierData[];

        items.push({
          materialName: item.materialName,
          suppliers
        });
      }
    });
    return items;
  }, []);

  // Mark minimum prices
  processedItems.forEach((item) => {
    const validPrices = item.suppliers
      .map((s) => s.discountedUnitPrice)
      .filter((price) => price > 0);
    
    if (validPrices.length > 0) {
      const minPrice = Math.min(...validPrices);
      item.suppliers.forEach((supplier) => {
        supplier.isMinPrice = supplier.discountedUnitPrice === minPrice;
      });
    }
  });

  // Calculate supplier totals
  const supplierTotals = currentArc.suppliers.map((supplier) => {
    return processedItems.reduce((total: number, item) => {
      const supplierData = item.suppliers.find((s) => s.supplierName === supplier.supplierName);
      return total + (supplierData?.netAmount || 0);
    }, 0);
  });

  // Add a function to organize data by material
  const organizeByMaterial = (suppliers: TransformedSupplier[]) => {
    const materialMap = new Map<string, { 
      materialName: string;
      supplierData: {
        [key: string]: {
          brandName: string;
          uom: string;
          quantity: number;
          unitPrice: number;
          discountPercentage: number;
          netAmount: number;
        }
      }
    }>();

    suppliers.forEach(supplier => {
      supplier.items.forEach(item => {
        if (!materialMap.has(item.materialName)) {
          materialMap.set(item.materialName, {
            materialName: item.materialName,
            supplierData: {}
          });
        }
        
        const netAmount = calculateNetAmount(item.unitPrice, item.quantity, item.discountPercentage);
        materialMap.get(item.materialName)!.supplierData[supplier.supplierName] = {
          brandName: item.brandName,
          uom: item.uom,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discountPercentage: item.discountPercentage,
          netAmount: netAmount
        };
      });
    });

    return Array.from(materialMap.values());
  };

  // Get unique suppliers and organized materials
  const suppliers = currentArc.suppliers;
  const materialRows = organizeByMaterial(suppliers);

  // Add a function to find minimum price for a material
  const findMinPriceForMaterial = (supplierData: { [key: string]: any }) => {
    const prices = Object.values(supplierData)
      .filter(data => data && data.unitPrice)
      .map(data => data.unitPrice);
    return Math.min(...prices);
  };

  // Calculate grand totals for each supplier
  const supplierGrandTotals = suppliers.map(supplier => {
    let total = 0;
    materialRows.forEach(row => {
      const data = row.supplierData[supplier.supplierName];
      if (data && typeof data.netAmount === 'number') {
        total += data.netAmount;
      }
    });
    return total;
  });
  const minGrandTotal = Math.min(...supplierGrandTotals.filter(t => !isNaN(t)));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] max-h-[90vh] flex flex-col overflow-hidden">
        <DialogHeader className="flex-shrink-0 border-b pb-4">
          <div className="flex justify-between items-center">
            <DialogTitle>View ARC Details</DialogTitle>
            <div className="flex gap-2">
              {currentArc.attachmentUrl && (
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleDownload}
                  className="h-8 w-8"
                >
                  <DocumentTextIcon className="h-4 w-4" />
                  <VisuallyHidden>Download Document</VisuallyHidden>
                </Button>
              )}
              <Button
                variant="outline"
                size="icon"
                onClick={handlePrint}
                className="h-8 w-8 mr-2.5"
              >
                <PrinterIcon className="h-4 w-4" />
                <VisuallyHidden>Print</VisuallyHidden>
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto min-h-0 p-6">
          <div className="space-y-6">
            {/* ARC Header Information */}
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <strong>Material Group:</strong> {currentArc.materialGroup}
              </div>
              <div>
                <strong>Status:</strong>{' '}
                <span className={currentArc.status === 'active' ? 'text-green-600' : 'text-red-600'}>
                  {currentArc.status.charAt(0).toUpperCase() + currentArc.status.slice(1)}
                </span>
              </div>
              <div>
                <strong>Valid From:</strong>{' '}
                {format(new Date(currentArc.validFrom), 'dd/MM/yyyy')}
              </div>
              <div>
                <strong>Valid To:</strong>{' '}
                {format(new Date(currentArc.validTo), 'dd/MM/yyyy')}
              </div>
            </div>

            {/* Materials and Suppliers Table */}
            <div className="overflow-x-auto border rounded-lg">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="sticky top-0 bg-gray-50 px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Material Name
                    </th>
                    <th scope="col" className="sticky top-0 bg-gray-50 px-3 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Quantity
                    </th>
                    <th scope="col" className="sticky top-0 bg-gray-50 px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      UOM
                    </th>
                    {suppliers.map((supplier, index) => (
                      <th key={index} scope="col" className="sticky top-0 bg-gray-50 px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider group">
                        <div>{supplier.supplierName}</div>
                        <div className="text-xs font-normal text-gray-400 whitespace-nowrap">
                          {supplier.city && `${supplier.city}`}
                          {supplier.city && supplier.phone && ' • '}
                          {supplier.phone && `${supplier.phone}`}
                        </div>
                        {supplier.terms && (
                          <div className="text-xs font-normal text-gray-400 mt-1">
                            {supplier.terms.payment && <div>Payment: {supplier.terms.payment}</div>}
                            {supplier.terms.delivery && <div>Delivery: {supplier.terms.delivery}</div>}
                            {supplier.terms.gst && <div>GST: {supplier.terms.gst}</div>}
                            {supplier.terms.incoterms && <div>Incoterms: {supplier.terms.incoterms}</div>}
                            {supplier.terms.packagingAndForwarding && <div>P&F: {supplier.terms.packagingAndForwarding}</div>}
                        </div>
                        )}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {materialRows.map((row, rowIndex) => {
                    const firstSupplierData = Object.values(row.supplierData)[0] || {};
                    const minPrice = findMinPriceForMaterial(row.supplierData);
                    
                    return (
                      <tr key={rowIndex} className="hover:bg-gray-50">
                        <td className="px-3 py-2 text-sm text-gray-900 align-top">
                          {row.materialName}
                      </td>
                        <td className="px-3 py-2 text-sm text-gray-900 align-top text-right">
                          {firstSupplierData.quantity || 0}
                      </td>
                        <td className="px-3 py-2 text-sm text-gray-900 align-top">
                          {firstSupplierData.uom || 'N/A'}
                      </td>
                        {suppliers.map((supplier, supplierIndex) => {
                          const data = row.supplierData[supplier.supplierName];
                          if (!data) {
                            return (
                              <td key={supplierIndex} className="px-3 py-2 text-sm text-gray-900 align-top">
                                <span className="text-gray-400">Not Available</span>
                      </td>
                        );
                          }

                          const isMinPrice = data.unitPrice === minPrice;
                          const discountedPrice = (data.unitPrice || 0) * (1 - (data.discountPercentage || 0) / 100);
                          
                        return (
                            <td key={supplierIndex} className="px-3 py-2 text-sm text-gray-900 align-top">
                              <div className="space-y-1">
                                <div className={isMinPrice ? "font-semibold text-green-600" : ""}>
                                  Price: ₹{(data.unitPrice || 0).toFixed(2)}
                                  {isMinPrice && <span className="ml-1 text-xs">(Best Price)</span>}
                                </div>
                                <div>
                                  Discount: {(data.discountPercentage || 0)}%, ₹{discountedPrice.toFixed(2)}
                                    </div>
                                <div className={`font-medium ${isMinPrice ? "text-green-600" : ""}`}>
                                  Net: ₹{(data.netAmount || 0).toFixed(2)}
                                </div>
                                <div className="text-gray-600">{data.brandName || 'N/A'}</div>
                              </div>
                            </td>
                        );
                      })}
                    </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-gray-50">
                  <tr>
                    <td colSpan={3} className="px-3 py-2 text-sm font-semibold text-gray-900 text-left">
                      Grand Total
                    </td>
                    {suppliers.map((supplier, index) => {
                      const total = supplierGrandTotals[index];
                      const isMinTotal = total === minGrandTotal;
                      return (
                        <td key={index} className={`px-3 py-2 text-sm font-semibold text-left ${isMinTotal ? 'text-green-600' : 'text-gray-900'}`}>
                          ₹{total.toLocaleString('en-IN', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2
                          })}
                          {isMinTotal && ' (Lowest)'}
                      </td>
                      );
                    })}
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
