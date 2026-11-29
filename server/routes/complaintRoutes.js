const express = require('express');
const router = express.Router();
const path = require('path');
const multer = require('multer');
const db = require('../db');
const { extractComplaintDetails } = require('../services/nlpExtractor');
const { authenticateToken, requireRole } = require('../middleware/auth');

// Multer storage for resolution proof and citizen uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../public/uploads');
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, 'evidence-' + uniqueSuffix + ext);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

/**
 * 1. EXTRACT FROM WISPR FLOW DICTATION
 * Processes raw text dictated via Wispr Flow into structured fields,
 * detects missing information, and asks clarification questions.
 */
router.post('/extract', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return res.status(400).json({ error: 'Dictated text is required.' });
    }

    const extraction = await extractComplaintDetails(text);
    res.json(extraction);
  } catch (err) {
    console.error('Extraction error:', err);
    res.status(500).json({ error: 'Failed to extract details from dictated text: ' + err.message });
  }
});

/**
 * 2. SUBMIT COMPLAINT (CITIZEN CONFIRMATION)
 * Persists the complaint only after the citizen reviews and confirms.
 */
router.post('/', authenticateToken, async (req, res) => {
  try {
    const {
      title,
      category,
      subcategory,
      rawDictation,
      languageDetected,
      description,
      locationName,
      landmark,
      city,
      district,
      state,
      latitude,
      longitude,
      urgency,
      duration,
      status,
      recommendedAuthority,
      officialEmail,
      whyAppropriate,
      safetyWarning,
      emailSubject,
      emailBody,
      emailPreparedAt,
      beforeImageUrl,
      clarifications
    } = req.body;

    if (!category || !description || !locationName) {
      return res.status(400).json({
        error: 'Category, description, and location are required to register a complaint.'
      });
    }

    const complaint = db.createComplaint({
      citizenId: req.user.id,
      citizenName: req.user.name,
      citizenPhone: req.user.phone || '+91 98401 23456',
      citizenEmail: req.user.email || 'citizen@civicvoice.org',
      title: title || `${category} at ${locationName}`,
      category,
      subcategory: subcategory || '',
      rawDictation,
      languageDetected: languageDetected || 'English',
      description,
      locationName,
      landmark: landmark || '',
      city: city || '',
      district: district || '',
      state: state || 'Tamil Nadu',
      latitude: latitude ? parseFloat(latitude) : null,
      longitude: longitude ? parseFloat(longitude) : null,
      urgency: urgency || 'Medium',
      duration: duration || 'Not specified',
      status: status || 'Submitted',
      recommendedAuthority: recommendedAuthority || null,
      officialEmail: officialEmail || '',
      whyAppropriate: whyAppropriate || '',
      safetyWarning: safetyWarning || null,
      emailSubject: emailSubject || '',
      emailBody: emailBody || '',
      emailPreparedAt: emailPreparedAt || null,
      beforeImageUrl: beforeImageUrl || null,
      clarifications: clarifications || []
    });

    res.status(201).json({
      message: 'Complaint submitted successfully',
      complaint
    });
  } catch (err) {
    console.error('Create complaint error:', err);
    res.status(500).json({ error: 'Failed to submit complaint: ' + err.message });
  }
});

/**
 * 3. LIST COMPLAINTS
 * Citizen sees their own; Officer sees assigned or unassigned in department; Admin sees all.
 */
router.get('/', authenticateToken, (req, res) => {
  try {
    const { status, category, urgency, search } = req.query;

    const complaints = db.listComplaints({
      role: req.user.role,
      userId: req.user.id,
      status,
      category,
      urgency,
      search
    });

    res.json({ complaints });
  } catch (err) {
    console.error('List complaints error:', err);
    res.status(500).json({ error: 'Failed to fetch complaints' });
  }
});

/**
 * 4. GET OFFICERS LIST (FOR ADMIN ASSIGNMENTS)
 */
router.get('/officers', authenticateToken, requireRole(['admin']), (req, res) => {
  try {
    const officers = db.getOfficers().map(o => ({
      id: o.id,
      name: o.name,
      email: o.email,
      phone: o.phone,
      department: o.department,
      ward: o.ward
    }));
    res.json({ officers });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch officers' });
  }
});

/**
 * 5. GET SINGLE COMPLAINT DETAILS WITH TIMELINE
 */
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const complaint = db.getComplaintById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ error: 'Complaint not found' });
    }

    // Role check: Citizen can only view their own unless officer/admin
    if (req.user.role === 'citizen' && complaint.citizenId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied to this complaint' });
    }

    const timeline = db.getTimeline(complaint.id);

    res.json({
      complaint,
      timeline
    });
  } catch (err) {
    console.error('Get complaint error:', err);
    res.status(500).json({ error: 'Failed to fetch complaint' });
  }
});

/**
 * 6. UPDATE COMPLAINT STATUS & REMARKS (OFFICER / ADMIN)
 * Status transitions: Submitted -> Verified -> Assigned -> In Progress -> Resolved / Rejected
 */
router.patch('/:id/status', authenticateToken, requireRole(['officer', 'admin']), (req, res) => {
  try {
    const { status, remarks, evidenceImageUrl, afterImageUrl } = req.body;
    const complaint = db.getComplaintById(req.params.id);

    if (!complaint) {
      return res.status(404).json({ error: 'Complaint not found' });
    }

    const validStatuses = [
      'Submitted', 
      'Verified', 
      'Assigned', 
      'In Progress', 
      'Resolved', 
      'Rejected',
      'Email Draft Prepared',
      'Sent to Authority'
    ];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }

    const updates = {};
    if (status) updates.status = status;
    if (remarks) updates.resolutionRemarks = remarks;
    if (afterImageUrl) updates.afterImageUrl = afterImageUrl;
    if (status === 'Resolved') {
      updates.resolvedAt = new Date().toISOString();
    }

    const updated = db.updateComplaint(complaint.id, updates);

    // Record timeline audit entry
    db.addTimelineEvent({
      complaintId: complaint.id,
      status: status || complaint.status,
      actionById: req.user.id,
      actionByName: req.user.name,
      actionByRole: req.user.role,
      notes: remarks || `Status updated to ${status} by ${req.user.name} (${req.user.role}).`,
      evidenceImageUrl: evidenceImageUrl || afterImageUrl || null
    });

    const timeline = db.getTimeline(complaint.id);

    res.json({
      message: 'Status updated successfully',
      complaint: updated,
      timeline
    });
  } catch (err) {
    console.error('Update status error:', err);
    res.status(500).json({ error: 'Failed to update complaint status' });
  }
});

/**
 * 6B. CITIZEN DISPATCH STATUS UPDATE (GMAIL DRAFT PREPARED / SENT TO AUTHORITY)
 */
router.patch('/:id/citizen-dispatch', authenticateToken, (req, res) => {
  try {
    const { status, notes, officialEmail } = req.body;
    const complaint = db.getComplaintById(req.params.id);

    if (!complaint) {
      return res.status(404).json({ error: 'Complaint not found' });
    }

    if (req.user.role === 'citizen' && complaint.citizenId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied to this complaint' });
    }

    const updates = {};
    if (status) updates.status = status;
    if (officialEmail) updates.officialEmail = officialEmail;
    if (status === 'Sent to Authority') {
      updates.updatedAt = new Date().toISOString();
    }

    const updated = db.updateComplaint(complaint.id, updates);

    db.addTimelineEvent({
      complaintId: complaint.id,
      status: status || complaint.status,
      actionById: req.user.id,
      actionByName: req.user.name,
      actionByRole: req.user.role,
      notes: notes || (status === 'Sent to Authority'
        ? `Citizen confirmed sending email with attached PDF to ${officialEmail || complaint.officialEmail || 'official authority'}.`
        : `Email draft prepared in Gmail addressed to ${officialEmail || complaint.officialEmail || 'official authority'}.`),
      evidenceImageUrl: null
    });

    res.json({
      message: 'Citizen dispatch status updated',
      complaint: updated,
      timeline: db.getTimeline(complaint.id)
    });
  } catch (err) {
    console.error('Citizen dispatch error:', err);
    res.status(500).json({ error: 'Failed to update dispatch status: ' + err.message });
  }
});

/**
 * 7. ASSIGN COMPLAINT TO OFFICER (ADMIN)
 */
router.post('/:id/assign', authenticateToken, requireRole(['admin']), (req, res) => {
  try {
    const { officerId } = req.body;
    const complaint = db.getComplaintById(req.params.id);

    if (!complaint) {
      return res.status(404).json({ error: 'Complaint not found' });
    }

    const officer = db.findUserById(officerId);
    if (!officer || officer.role !== 'officer') {
      return res.status(400).json({ error: 'Valid officer must be selected' });
    }

    const updated = db.updateComplaint(complaint.id, {
      status: 'Assigned',
      assignedOfficerId: officer.id,
      assignedOfficerName: officer.name,
      assignedOfficerDept: officer.department || 'General Administration',
      assignedAt: new Date().toISOString()
    });

    db.addTimelineEvent({
      complaintId: complaint.id,
      status: 'Assigned',
      actionById: req.user.id,
      actionByName: req.user.name,
      actionByRole: 'admin',
      notes: `Assigned to ${officer.name} (${officer.department || 'Municipal Officer'}).`,
      evidenceImageUrl: null
    });

    res.json({
      message: `Complaint assigned to ${officer.name}`,
      complaint: updated,
      timeline: db.getTimeline(complaint.id)
    });
  } catch (err) {
    console.error('Assignment error:', err);
    res.status(500).json({ error: 'Failed to assign complaint' });
  }
});

/**
 * 8. CITIZEN / OFFICER ADDS A REMARK OR UPDATE TO TIMELINE
 */
router.post('/:id/timeline', authenticateToken, (req, res) => {
  try {
    const { notes, evidenceImageUrl } = req.body;
    const complaint = db.getComplaintById(req.params.id);

    if (!complaint) {
      return res.status(404).json({ error: 'Complaint not found' });
    }

    if (!notes || notes.trim().length === 0) {
      return res.status(400).json({ error: 'Note content is required' });
    }

    const event = db.addTimelineEvent({
      complaintId: complaint.id,
      status: complaint.status,
      actionById: req.user.id,
      actionByName: req.user.name,
      actionByRole: req.user.role,
      notes: notes.trim(),
      evidenceImageUrl: evidenceImageUrl || null
    });

    res.status(201).json({
      message: 'Update posted to timeline',
      timelineEvent: event,
      timeline: db.getTimeline(complaint.id)
    });
  } catch (err) {
    console.error('Add timeline note error:', err);
    res.status(500).json({ error: 'Failed to add timeline note' });
  }
});

/**
 * 9. UPLOAD EVIDENCE IMAGE
 */
router.post('/upload', authenticateToken, upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file uploaded' });
    }
    const imageUrl = `/uploads/${req.file.filename}`;
    res.json({ imageUrl, filename: req.file.filename });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: 'File upload failed' });
  }
});

module.exports = router;
