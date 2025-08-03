import { IPurchaseOrder } from '@/types/purchase-order'
import { sendStatusUpdateNotifications } from './notifications'
import { MaterialReceipt } from '@/models/MaterialReceipt'
import { FullPayment } from '@/models/FullPayment'

type WorkflowAction = (po: IPurchaseOrder) => Promise<void>

interface WorkflowRule {
  fromStatus: string
  toStatus: string
  actions: WorkflowAction[]
}

const createMaterialReceipt: WorkflowAction = async (po) => {
  if (await MaterialReceipt.exists({ purchaseOrder: po._id })) {
    return
  }

  await MaterialReceipt.create({
    purchaseOrder: po._id,
    status: 'Pending',
    expectedDeliveryDate: po.deliveryDate,
    quantity: po.qty,
    receivedQuantity: 0,
  })
}

const initializePaymentTracking: WorkflowAction = async (po) => {
  if (await FullPayment.exists({ purchaseOrder: po._id })) {
    return
  }

  await FullPayment.create({
    purchaseOrder: po._id,
    totalAmount: po.amountWithGst,
    paidAmount: po.advanceAmount || 0,
    status: po.advanceAmount > 0 ? 'Partial' : 'Pending',
  })
}

const workflowRules: WorkflowRule[] = [
  {
    fromStatus: 'Draft',
    toStatus: 'Pending',
    actions: [],
  },
  {
    fromStatus: 'Pending',
    toStatus: 'Approved',
    actions: [
      createMaterialReceipt,
      initializePaymentTracking,
    ],
  },
  {
    fromStatus: 'Approved',
    toStatus: 'Completed',
    actions: [],
  },
  {
    fromStatus: 'Pending',
    toStatus: 'Rejected',
    actions: [],
  },
]

export async function executeWorkflow(
  po: IPurchaseOrder,
  previousStatus: string,
  newStatus: string
) {
  try {
    const rule = workflowRules.find(
      (r) => r.fromStatus === previousStatus && r.toStatus === newStatus
    )

    if (!rule) {
      console.log(`No workflow rules found for transition from ${previousStatus} to ${newStatus}`)
      return
    }

    console.log(`Executing workflow actions for PO ${po.poNo}: ${previousStatus} -> ${newStatus}`)
    
    for (const action of rule.actions) {
      await action(po)
    }

    console.log(`Workflow actions completed for PO ${po.poNo}`)
  } catch (error) {
    console.error(`Error executing workflow for PO ${po.poNo}:`, error)
    throw error
  }
} 