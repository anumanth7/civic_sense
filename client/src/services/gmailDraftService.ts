import { Authority } from '../types';

export interface EmailDraftOptions {
  referenceNumber: string;
  category: string;
  subcategory?: string;
  locationName: string;
  landmark?: string;
  city?: string;
  description: string;
  duration?: string;
  urgency: string;
  citizenName: string;
  citizenPhone: string;
  citizenEmail: string;
  authority: Authority;
  customRecipientEmail?: string;
}

export interface PreparedEmailDraft {
  recipientEmail: string;
  subject: string;
  body: string;
  gmailComposeUrl: string;
  mailtoUrl: string;
  pdfAttachmentName: string;
}

/**
 * Builds a formal Indian civic grievance email draft addressed to the official authority
 */
export const prepareEmailDraft = (options: EmailDraftOptions): PreparedEmailDraft => {
  const recipientEmail = (options.customRecipientEmail || options.authority.officialEmail || '').trim();
  const pdfAttachmentName = `CivicVoice_Complaint_${options.referenceNumber.replace(/[^a-zA-Z0-9-_]/g, '_')}.pdf`;

  // Format Subject: Formal Civic Complaint – [Category/Problem] [Location] – [RefNo]
  const subject = `Formal Civic Complaint – ${options.category} Near ${options.landmark || options.locationName}, ${options.city || 'Tamil Nadu'} – ${options.referenceNumber}`;

  // Format Body: Professional government letter format
  const authorityTitle = options.authority.officialDesignation || options.authority.name;
  const authorityDepartment = options.authority.departmentTitle || 'Public Grievance Cell';

  const body = `To,
${authorityTitle}
${authorityDepartment}
${options.authority.name}
Official Email: ${recipientEmail || 'Concerned Public Officer'}

RESPECTED SIR / MADAM,

SUBJECT: FORMAL GRIEVANCE REGARDING ${options.category.toUpperCase()} AT ${options.locationName.toUpperCase()}
REFERENCE: CIVICVOICE PUBLIC DOCKET ID #${options.referenceNumber}

I am formally submitting this public grievance regarding an unaddressed civic issue in your jurisdiction:

• Problem Category: ${options.category} ${options.subcategory ? `(${options.subcategory})` : ''}
• Precise Location: ${options.locationName}${options.landmark ? ` (Landmark: ${options.landmark})` : ''}
• Priority / Urgency: ${options.urgency}
• Duration of Issue: ${options.duration || 'Active recurring problem'}

PROBLEM DESCRIPTION:
${options.description}

REQUESTED ACTION:
I respectfully request your office to assign a field engineer to inspect the site and initiate repair/remedial action in accordance with the Citizen Charter SLA.

ATTACHMENT NOTICE:
Please find attached the formal signed representation PDF (${pdfAttachmentName}) generated through the CivicVoice civic-tech platform, containing complete ground particulars, verification notes, and geocoordinates.

Thank you.

Yours faithfully,
${options.citizenName || 'Concerned Citizen'}
Phone: ${options.citizenPhone}
Email: ${options.citizenEmail}
Filing Platform: CivicVoice (Speak. Report. Resolve.)
Docket Tracking ID: ${options.referenceNumber}`;

  // Gmail Compose Web URL
  const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(recipientEmail)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  // Native Mailto URL
  const mailtoUrl = `mailto:${encodeURIComponent(recipientEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return {
    recipientEmail,
    subject,
    body,
    gmailComposeUrl,
    mailtoUrl,
    pdfAttachmentName
  };
};

/**
 * Triggers browser download of a PDF Blob
 */
export const downloadPdfBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};

/**
 * Executes the complete workflow:
 * 1. Downloads the formal PDF complaint to the user's computer
 * 2. Opens the Gmail compose window with prefilled recipient, subject, and body
 */
export const openGmailWithDownloadedPdf = (
  blob: Blob,
  draft: PreparedEmailDraft
): { success: boolean; windowOpened: boolean } => {
  // Step 1: Download PDF
  downloadPdfBlob(blob, draft.pdfAttachmentName);

  // Step 2: Open Gmail Compose
  const win = window.open(draft.gmailComposeUrl, '_blank', 'noopener,noreferrer');

  return {
    success: true,
    windowOpened: Boolean(win)
  };
};
