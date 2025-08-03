import { IPurchaseOrder } from "@/types/purchase-order";
import { ISupplier } from "@/models/Supplier";
import { Types, isValidObjectId } from "mongoose";
import { format } from "date-fns";

export function isPurchaseOrder(obj: any): obj is IPurchaseOrder {
  return (
    obj &&
    typeof obj === "object" &&
    "poNo" in obj &&
    "vendor" in obj &&
    (typeof obj.vendor === "string" ||
      (obj.vendor instanceof Types.ObjectId) ||
      isSupplier(obj.vendor))
  );
}

export function isSupplier(obj: any): obj is ISupplier {
  return (
    obj &&
    typeof obj === "object" &&
    "vendorName" in obj &&
    typeof obj.vendorName === "string"
  );
}

export function getPoNumber(purchaseOrder: any): string {
  if (!purchaseOrder) return "N/A";
  
  // Handle nested materialDispatch structure
  if (purchaseOrder.materialDispatch && typeof purchaseOrder.materialDispatch === "object") {
    const dispatch = purchaseOrder.materialDispatch;
    if (dispatch.purchaseOrder && typeof dispatch.purchaseOrder === "object") {
      const po = dispatch.purchaseOrder;
      return po.poNo || "N/A";
    }
  }
  
  // Handle direct purchaseOrder object
  if (typeof purchaseOrder === "object") {
    if ("poNo" in purchaseOrder) {
      return purchaseOrder.poNo;
    }
    if (purchaseOrder.purchaseOrder && typeof purchaseOrder.purchaseOrder === "object") {
      return purchaseOrder.purchaseOrder.poNo || "N/A";
    }
  }
  
  // Handle string or ObjectId
  if (typeof purchaseOrder === "string") return purchaseOrder;
  if (purchaseOrder instanceof Types.ObjectId) return purchaseOrder.toString();
  
  return "N/A";
}

export function getCustomPoNumber(purchaseOrder: any): string {
  if (!purchaseOrder) return "N/A";
  
  // Handle nested materialDispatch structure
  if (purchaseOrder.materialDispatch && typeof purchaseOrder.materialDispatch === "object") {
    const dispatch = purchaseOrder.materialDispatch;
    if (dispatch.purchaseOrder && typeof dispatch.purchaseOrder === "object") {
      const po = dispatch.purchaseOrder;
      return po.customPoNo || "N/A";
    }
  }
  
  // Handle direct purchaseOrder object
  if (typeof purchaseOrder === "object") {
    if ("customPoNo" in purchaseOrder) {
      return purchaseOrder.customPoNo || "N/A";
    }
    if (purchaseOrder.purchaseOrder && typeof purchaseOrder.purchaseOrder === "object") {
      return purchaseOrder.purchaseOrder.customPoNo || "N/A";
    }
  }
  
  return "N/A";
}

export function getPoDate(purchaseOrder: any): string {
  if (!purchaseOrder) return "N/A";
  
  // Handle nested materialDispatch structure
  if (purchaseOrder.materialDispatch && typeof purchaseOrder.materialDispatch === "object") {
    const dispatch = purchaseOrder.materialDispatch;
    if (dispatch.purchaseOrder && typeof dispatch.purchaseOrder === "object") {
      const po = dispatch.purchaseOrder;
      return po.poDate ? format(new Date(po.poDate), "dd/MM/yyyy") : "N/A";
    }
  }
  
  // Handle direct purchaseOrder object
  if (typeof purchaseOrder === "object") {
    if ("poDate" in purchaseOrder) {
      return purchaseOrder.poDate ? format(new Date(purchaseOrder.poDate), "dd/MM/yyyy") : "N/A";
    }
    if (purchaseOrder.purchaseOrder && typeof purchaseOrder.purchaseOrder === "object") {
      const po = purchaseOrder.purchaseOrder;
      return po.poDate ? format(new Date(po.poDate), "dd/MM/yyyy") : "N/A";
    }
  }
  
  return "N/A";
}

export function getVendorNameFromVendor(vendor: any): string {
  if (!vendor) return "N/A";
  
  // Handle nested materialDispatch structure
  if (vendor.materialDispatch && typeof vendor.materialDispatch === "object") {
    const dispatch = vendor.materialDispatch;
    if (dispatch.purchaseOrder && typeof dispatch.purchaseOrder === "object") {
      const po = dispatch.purchaseOrder;
      if (po.vendor && typeof po.vendor === "object") {
        return po.vendor.vendorName || "N/A";
      }
    }
  }
  
  // Handle direct vendor object
  if (typeof vendor === "object") {
    if ("vendorName" in vendor) {
      return vendor.vendorName;
    }
    if (vendor.vendor && typeof vendor.vendor === "object") {
      return vendor.vendor.vendorName || "N/A";
    }
  }
  
  // Handle ObjectId
  if (vendor instanceof Types.ObjectId) return vendor.toString();
  
  return "N/A";
}

export function getVendorName(purchaseOrder: string | Types.ObjectId | IPurchaseOrder | null | undefined): string {
  if (!purchaseOrder) return "N/A";
  if (typeof purchaseOrder === "string" || purchaseOrder instanceof Types.ObjectId) {
    return "N/A";
  }
  
  if (isPurchaseOrder(purchaseOrder)) {
    const vendor = purchaseOrder.vendor;
    if (typeof vendor === "string" || vendor instanceof Types.ObjectId) {
      return "N/A";
    }
    if (isSupplier(vendor)) {
      return vendor.vendorName;
    }
  }
  
  return "N/A";
}

export function getPaymentStatus(receipt: any): string {
  if (!receipt) return "N/A";
  if (typeof receipt !== "object") return "N/A";
  
  // If receipt has a direct paymentStatus property
  if ("paymentStatus" in receipt) {
    return receipt.paymentStatus || "Pending";
  }
  
  // If receipt has direct payment properties
  if ("totalPaid" in receipt && "amountWithGst" in receipt) {
    const totalPaid = Number(receipt.totalPaid) || 0;
    const amountWithGst = Number(receipt.amountWithGst) || 0;
    
    if (totalPaid === 0) return "Pending";
    if (totalPaid < amountWithGst) return "Partial";
    return "Paid";
  }
  
  // If receipt has a nested purchaseOrder with payment information
  if (receipt.purchaseOrder && typeof receipt.purchaseOrder === "object") {
    const po = receipt.purchaseOrder;
    const totalPaid = Number(po.totalPaid) || 0;
    const amountWithGst = Number(po.amountWithGst) || 0;
    
    if (totalPaid === 0) return "Pending";
    if (totalPaid < amountWithGst) return "Partial";
    if (totalPaid >= amountWithGst) return "Paid";
  }
  
  return "Pending";
}

export function getObjectId(value: string | Types.ObjectId): Types.ObjectId {
  if (value instanceof Types.ObjectId) {
    return value;
  }
  
  if (!isValidObjectId(value)) {
    throw new Error(`Invalid ObjectId: ${value}`);
  }
  
  // For string values, return the original ObjectId
  return value as unknown as Types.ObjectId;
}

export interface PopulatedPurchaseOrder extends IPurchaseOrder {
  totalPaid?: number;
  amountWithGst: number;
  vendor: ISupplier;
}

export interface PopulatedMaterialDispatch {
  purchaseOrder: PopulatedPurchaseOrder;
}

export function isPopulatedMaterialDispatch(obj: any): obj is PopulatedMaterialDispatch {
  return (
    obj &&
    typeof obj === 'object' &&
    'purchaseOrder' in obj &&
    obj.purchaseOrder &&
    typeof obj.purchaseOrder === 'object' &&
    'poNo' in obj.purchaseOrder &&
    'amountWithGst' in obj.purchaseOrder &&
    typeof obj.purchaseOrder.amountWithGst === 'number'
  );
} 