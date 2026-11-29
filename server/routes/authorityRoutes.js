const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken, requireRole } = require('../middleware/auth');

/**
 * List all verified authorities
 */
router.get('/', (req, res) => {
  try {
    const { district, category, isNgo, search } = req.query;
    const authorities = db.listAuthorities({
      district,
      category,
      isNgo: isNgo !== undefined ? isNgo === 'true' : undefined,
      search
    });
    res.json({ authorities });
  } catch (err) {
    console.error('List authorities error:', err);
    res.status(500).json({ error: 'Failed to fetch authorities directory' });
  }
});

/**
 * Get single authority
 */
router.get('/:id', (req, res) => {
  try {
    const authority = db.getAuthorityById(req.params.id);
    if (!authority) {
      return res.status(404).json({ error: 'Authority not found' });
    }
    res.json({ authority });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch authority details' });
  }
});

/**
 * Admin: Add new authority
 */
router.post('/', authenticateToken, requireRole(['admin']), (req, res) => {
  try {
    const {
      name,
      classification,
      isNgo,
      problemCategories,
      subcategories,
      state,
      districts,
      cities,
      officialWebsite,
      complaintPortalUrl,
      helplinePhone,
      safetyWarning,
      instructions,
      keepReadyChecklist
    } = req.body;

    if (!name || !officialWebsite) {
      return res.status(400).json({ error: 'Authority name and official website URL are required' });
    }

    const newAuth = db.createAuthority({
      name,
      classification,
      isNgo,
      problemCategories,
      subcategories,
      state,
      districts,
      cities,
      officialWebsite,
      complaintPortalUrl,
      helplinePhone,
      safetyWarning,
      instructions,
      keepReadyChecklist
    });

    res.status(201).json({
      message: 'Authority added successfully',
      authority: newAuth
    });
  } catch (err) {
    console.error('Create authority error:', err);
    res.status(500).json({ error: 'Failed to add authority' });
  }
});

/**
 * Admin: Update authority details
 */
router.patch('/:id', authenticateToken, requireRole(['admin']), (req, res) => {
  try {
    const updated = db.updateAuthority(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({ error: 'Authority not found' });
    }
    res.json({
      message: 'Authority details updated',
      authority: updated
    });
  } catch (err) {
    console.error('Update authority error:', err);
    res.status(500).json({ error: 'Failed to update authority' });
  }
});

/**
 * Admin: Delete authority
 */
router.delete('/:id', authenticateToken, requireRole(['admin']), (req, res) => {
  try {
    const success = db.deleteAuthority(req.params.id);
    if (!success) {
      return res.status(404).json({ error: 'Authority not found' });
    }
    res.json({ message: 'Authority removed successfully' });
  } catch (err) {
    console.error('Delete authority error:', err);
    res.status(500).json({ error: 'Failed to delete authority' });
  }
});

module.exports = router;
