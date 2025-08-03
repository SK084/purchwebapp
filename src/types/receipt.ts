export interface ReceiptItem {
  name: string;
  quantity: number;
  unit?: string;
}

export interface Receipt {
  _id: string;
  receiptNo: string;
  dispatchId?: string;
  materials: ReceiptItem[];
  vendor: {
    _id: string;
    vendorName: string;
  };
  status: 'Pending' | 'Partial' | 'Completed';
  totalAmount: number;
  receiptDate: string;
  receivedBy?: string;
  qualityCheck?: {
    passed: boolean;
    comments?: string;
    checkedBy?: string;
    checkedAt?: string;
  };
  notes?: string;
} 