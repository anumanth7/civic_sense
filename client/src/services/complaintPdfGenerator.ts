import { jsPDF } from 'jspdf';
import { Complaint, Authority, User } from '../types';

export interface PdfComplaintPayload {
  referenceNumber: string;
  date: string;
  citizen: {
    name: string;
    phone: string;
    email: string;
  };
  authority: Authority;
  category: string;
  subcategory?: string;
  title: string;
  description: string;
  locationName: string;
  landmark?: string;
  city?: string;
  district?: string;
  state?: string;
  latitude?: number | null;
  longitude?: number | null;
  urgency: string;
  duration?: string;
  publicSafetyImpact?: string;
  prayerAction?: string;
  beforeImageUrl?: string | null;
}

/**
 * Generates a formal Indian Municipal Grievance Petition PDF
 * Adheres to standard government representation format.
 */
export const generateComplaintPdf = (data: PdfComplaintPayload): { doc: jsPDF; filename: string; blob: Blob } => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const margin = 18;
  const contentWidth = pageWidth - margin * 2; // 174mm
  let y = 16;

  // 1. Top Decorative Bar
  doc.setFillColor(16, 110, 78); // Emerald #106e4e
  doc.rect(margin, y, contentWidth, 2.5, 'F');
  y += 7;

  // 2. Official Letterhead
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  doc.text('PUBLIC CITIZEN GRIEVANCE REPRESENTATION', pageWidth / 2, y, { align: 'center' });
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Submitted under the Tamil Nadu Public Grievance Redressal Framework & Citizen Charter', pageWidth / 2, y, { align: 'center' });
  y += 6;

  // Horizontal divider
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  // 3. Metadata Table Box (Ref No, Date, Urgency, Category)
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, contentWidth, 20, 2, 2, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, contentWidth, 20, 2, 2, 'D');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('DOCKET / REF NO:', margin + 4, y + 5.5);
  doc.text('DATE & TIME:', margin + 90, y + 5.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(16, 110, 78); // emerald
  doc.text(data.referenceNumber, margin + 4, y + 10.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(data.date, margin + 90, y + 10.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('CATEGORY:', margin + 4, y + 15.5);
  doc.text('PRIORITY / URGENCY:', margin + 90, y + 15.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`${data.category} ${data.subcategory ? `(${data.subcategory})` : ''}`, margin + 26, y + 15.5);

  // Urgency pill
  const isHighUrgency = data.urgency === 'High' || data.urgency === 'Critical';
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(isHighUrgency ? 185 : 30, isHighUrgency ? 28 : 41, isHighUrgency ? 28 : 59);
  doc.text(data.urgency.toUpperCase(), margin + 126, y + 15.5);

  y += 26;

  // 4. Addresses Grid ("To" & "From")
  const colWidth = (contentWidth - 6) / 2;

  // "TO" Box
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(margin, y, colWidth, 34, 2, 2, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, colWidth, 34, 2, 2, 'D');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('TO (RESPONSIBLE PUBLIC AUTHORITY):', margin + 3.5, y + 5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(30, 41, 59);
  const destTitle = data.authority.officialDesignation || data.authority.name;
  doc.text(destTitle, margin + 3.5, y + 10, { maxWidth: colWidth - 7 });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  const authAddr = data.authority.officialPostalAddress || `${data.authority.name}, ${data.authority.cities[0] || 'Tamil Nadu'}`;
  doc.text(authAddr, margin + 3.5, y + 15, { maxWidth: colWidth - 7 });

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(16, 110, 78);
  doc.text(`Official Email: ${data.authority.officialEmail || 'Not Listed'}`, margin + 3.5, y + 27);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(`Helpline: ${data.authority.helplinePhone}`, margin + 3.5, y + 31);

  // "FROM" Box
  const fromX = margin + colWidth + 6;
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(fromX, y, colWidth, 34, 2, 2, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(fromX, y, colWidth, 34, 2, 2, 'D');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('FROM (AGGRIEVED CITIZEN):', fromX + 3.5, y + 5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(30, 41, 59);
  doc.text(data.citizen.name || 'Concerned Citizen', fromX + 3.5, y + 10);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Resident of: ${data.locationName}`, fromX + 3.5, y + 15, { maxWidth: colWidth - 7 });
  doc.text(`Contact Phone: ${data.citizen.phone}`, fromX + 3.5, y + 23);
  doc.text(`Email Address: ${data.citizen.email}`, fromX + 3.5, y + 27);
  doc.text('Submission Method: CivicVoice Voice-Verified Portal', fromX + 3.5, y + 31);

  y += 40;

  // 5. Formal Subject & Reference
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  const subjectText = `SUBJECT: FORMAL CITIZEN REPRESENTATION REGARDING ${data.category.toUpperCase()} AT ${data.locationName.toUpperCase()}`;
  const splitSubject = doc.splitTextToSize(subjectText, contentWidth);
  doc.text(splitSubject, margin, y);
  y += splitSubject.length * 4.5 + 1;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(`Reference: CivicVoice Public Docket Record #${data.referenceNumber} • Citizen Redressal Request`, margin, y);
  y += 6;

  // 6. Salutation
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Respected Sir / Madam,', margin, y);
  y += 5;

  // 7. Structured Paragraphs
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(30, 41, 59);

  // Paragraph 1: Premise & Location
  const p1 = `1. Location Particulars: I am writing to formally bring to your urgent notice an acute civic grievance situated at ${data.locationName}${data.landmark ? ` (Landmark: ${data.landmark})` : ''}, falling under your statutory administrative jurisdiction. ${
    data.latitude && data.longitude ? `The exact GPS geocoordinates are recorded as: Latitude ${data.latitude.toFixed(5)}° N, Longitude ${data.longitude.toFixed(5)}° E.` : ''
  }`;
  const splitP1 = doc.splitTextToSize(p1, contentWidth);
  doc.text(splitP1, margin, y);
  y += splitP1.length * 3.8 + 3;

  // Paragraph 2: Nature of the Problem & Duration
  const durationDesc = data.duration ? `This grievance has persisted unaddressed for approximately ${data.duration}.` : 'This is an active and recurring hazard.';
  const p2 = `2. Nature of the Grievance: ${data.description} ${durationDesc} The ground situation continues to cause significant hardship and poses an unacceptable impediment to the day-to-day commute and safety of local residents.`;
  const splitP2 = doc.splitTextToSize(p2, contentWidth);
  doc.text(splitP2, margin, y);
  y += splitP2.length * 3.8 + 3;

  // Paragraph 3: Public Safety & Health Impact
  const impactText = data.publicSafetyImpact || 
    (data.category.includes('Road') 
      ? 'The broken road surface and deep potholes are leading to frequent skidding and near-fatal balance loss for two-wheelers, school transport vans, and auto-rickshaws, especially during morning school rush and night hours.'
      : data.category.includes('Drainage')
      ? 'The stagnant overflow of untreated sewage creates an acute bio-hazard, generating extreme stench and serving as a breeding ground for vector-borne diseases (Dengue, Malaria), directly impacting children and senior citizens.'
      : data.category.includes('Electrical')
      ? 'Exposed or fallen high-voltage cables pose a direct and imminent risk of fatal electrocution to pedestrians and stray animals.'
      : 'The condition poses severe sanitary risks and public disruption to the surrounding neighbourhood.');
  
  const p3 = `3. Public Safety & Resident Hardship Assessment: ${impactText}`;
  const splitP3 = doc.splitTextToSize(p3, contentWidth);
  doc.text(splitP3, margin, y);
  y += splitP3.length * 3.8 + 3;

  // Paragraph 4: Statutory Prayer & Requested Action
  const actionText = data.prayerAction ||
    `It is respectfully prayed that your esteemed office direct the concerned Ward Assistant Engineer and executive field staff to conduct an immediate on-site inspection and carry out permanent remedial repair works within the standard Citizen Charter SLA timeframe.`;
  
  const p4 = `4. Prayer / Statutory Action Requested: ${actionText}`;
  const splitP4 = doc.splitTextToSize(p4, contentWidth);
  doc.text(splitP4, margin, y);
  y += splitP4.length * 3.8 + 6;

  // 8. Solemn Affirmation
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, contentWidth, 12, 1.5, 1.5, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, contentWidth, 12, 1.5, 1.5, 'D');

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  const affirmation = 'Verification: I solemnly declare that the facts and particulars stated in this representation are true and accurate to the best of my personal knowledge and ground observation. This petition is submitted in public interest.';
  doc.text(doc.splitTextToSize(affirmation, contentWidth - 8), margin + 4, y + 4.5);
  y += 18;

  // 9. Signature Block
  const sigX = pageWidth - margin - 70;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('Yours faithfully,', sigX, y);
  y += 9;

  // Signature line
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(data.citizen.name || 'Concerned Citizen', sigX, y);
  y += 4;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Mobile: ${data.citizen.phone}`, sigX, y);
  y += 3.5;
  doc.text(`Email: ${data.citizen.email}`, sigX, y);
  y += 3.5;
  doc.text(`Date of Filing: ${data.date.split(',')[0]}`, sigX, y);

  // 10. Bottom Official Footer
  const footerY = doc.internal.pageSize.getHeight() - 10;
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(margin, footerY - 3, pageWidth - margin, footerY - 3);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `CivicVoice (Speak. Report. Resolve.) • Ref #${data.referenceNumber} • Official Citizen Grievance Record`,
    margin,
    footerY
  );
  doc.text('Page 1 of 1', pageWidth - margin, footerY, { align: 'right' });

  // Output
  const filename = `CivicVoice_Complaint_${data.referenceNumber.replace(/[^a-zA-Z0-9-_]/g, '_')}.pdf`;
  const blob = doc.output('blob');

  return { doc, filename, blob };
};
