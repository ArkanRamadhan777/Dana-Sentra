const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, requireRoles } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const { logAudit } = require('../utils/auditLogger');

// 1. Get Cooperative Settings List (Available to staff)
router.get('/', authenticateToken, requireRoles('admin', 'pengurus', 'bendahara'), async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT * FROM cooperative_settings ORDER BY id ASC');
    
    // Format into a clean key-value object as well as array
    const settingsObj = {};
    rows.forEach(r => {
      settingsObj[r.setting_key] = r.setting_value;
    });

    res.status(200).json({
      status: 'success',
      data: {
        list: rows,
        config: settingsObj
      }
    });
  } catch (error) {
    next(error);
  }
});

// 2. Update Specific Settings Key (Admin only)
router.put('/', authenticateToken, requireRoles('admin'), async (req, res, next) => {
  const connection = await db.getConnection();
  await connection.beginTransaction();

  try {
    const settingsPayload = req.body; // e.g. { min_member_months_for_loan: '3', loan_multiplier: '4' }

    if (Object.keys(settingsPayload).length === 0) {
      throw new AppError('Payload pengaturan tidak boleh kosong', 400);
    }

    // Fetch existing settings for audit logging comparison
    const [existingRows] = await connection.query('SELECT setting_key, setting_value FROM cooperative_settings');
    const existingMap = {};
    existingRows.forEach(r => {
      existingMap[r.setting_key] = r.setting_value;
    });

    for (const [key, value] of Object.entries(settingsPayload)) {
      // Check if key exists
      const [keyExists] = await connection.query('SELECT id FROM cooperative_settings WHERE setting_key = ?', [key]);
      if (keyExists.length === 0) {
        throw new AppError(`Kunci pengaturan '${key}' tidak dikenali oleh sistem`, 400);
      }

      // Update setting value
      await connection.query(
        'UPDATE cooperative_settings SET setting_value = ?, updated_by = ? WHERE setting_key = ?',
        [String(value), req.user.id, key]
      );

      // Audit log if value changed
      if (existingMap[key] !== String(value)) {
        await logAudit(req.user.id, `UPDATE_SETTING_${key.toUpperCase()}`, 'cooperative_settings', keyExists[0].id, { value: existingMap[key] }, { value: String(value) });
      }
    }

    await connection.commit();

    res.status(200).json({
      status: 'success',
      message: 'Pengaturan koperasi berhasil diperbarui'
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
});

module.exports = router;
