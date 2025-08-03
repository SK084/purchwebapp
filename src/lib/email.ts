import nodemailer from 'nodemailer'

interface EmailOptions {
  to: string
  subject: string
  html: string
}

// Create reusable transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
})

export async function sendEmail({ to, subject, html }: EmailOptions) {
  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to,
      subject,
      html,
    })
    console.log('Email sent:', info.messageId)
    return true
  } catch (error) {
    console.error('Error sending email:', error)
    return false
  }
}

// Email templates
export function getStatusUpdateEmailTemplate(
  poNo: string,
  previousStatus: string,
  newStatus: string,
  comment?: string
) {
  return `
    <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #333;">Purchase Order Status Update</h2>
      <p>The status of Purchase Order <strong>${poNo}</strong> has been updated.</p>
      
      <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
        <p style="margin: 5px 0;">Previous Status: <strong>${previousStatus}</strong></p>
        <p style="margin: 5px 0;">New Status: <strong>${newStatus}</strong></p>
        ${comment ? `<p style="margin: 5px 0;">Comment: ${comment}</p>` : ''}
      </div>
      
      <p style="color: #666; font-size: 14px;">
        This is an automated notification. Please do not reply to this email.
      </p>
    </div>
  `
} 