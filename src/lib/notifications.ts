import { IPurchaseOrder } from '@/types/purchase-order'
import { ISupplier, IContactPerson } from '@/models/Supplier'
import { sendEmail } from './email'

interface NotificationSettings {
  emailNotifications: boolean
  notifyVendor: boolean
  additionalEmails?: string[]
}

const getStatusUpdateEmailTemplate = (
  poNo: string,
  previousStatus: string,
  newStatus: string,
  comment?: string
): string => {
  return `
    <h2>Purchase Order Status Update</h2>
    <p>Purchase Order ${poNo} status has been updated from ${previousStatus} to ${newStatus}.</p>
    ${comment ? `<p>Comment: ${comment}</p>` : ''}
    <p>Please log in to the system to view more details.</p>
  `
}

export async function sendStatusUpdateNotifications(
  purchaseOrder: IPurchaseOrder & { notificationSettings?: NotificationSettings },
  previousStatus: string,
  newStatus: string,
  comment?: string
) {
  const {
    poNo,
    vendor,
    notificationSettings,
  } = purchaseOrder

  if (!notificationSettings?.emailNotifications) {
    return
  }

  const emailPromises: Promise<boolean>[] = []
  const emailTemplate = getStatusUpdateEmailTemplate(
    poNo,
    previousStatus,
    newStatus,
    comment
  )

  // Notify vendor's contact persons if enabled
  if (notificationSettings.notifyVendor && typeof vendor !== 'string') {
    const supplierVendor = vendor as ISupplier
    const contactPersons = supplierVendor.contactPerson || []
    
    contactPersons.forEach((contact: IContactPerson) => {
      if (contact.email) {
        emailPromises.push(
          sendEmail({
            to: contact.email,
            subject: `Purchase Order ${poNo} Status Update`,
            html: emailTemplate,
          })
        )
      }
    })
  }

  // Send to additional email recipients
  if (notificationSettings.additionalEmails?.length) {
    notificationSettings.additionalEmails.forEach((email: string) => {
      emailPromises.push(
        sendEmail({
          to: email,
          subject: `Purchase Order ${poNo} Status Update`,
          html: emailTemplate,
        })
      )
    })
  }

  try {
    await Promise.all(emailPromises)
    console.log(`Status update notifications sent for PO: ${poNo}`)
  } catch (error) {
    console.error(`Error sending status update notifications for PO: ${poNo}:`, error)
  }
} 