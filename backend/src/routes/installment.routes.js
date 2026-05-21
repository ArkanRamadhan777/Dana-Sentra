const express = require('express');
const router = express.Router();
const { z } = require('zod');
const db = require('../config/db');
const { AppError } = require('../middleware/errorHandler');
const { authenticateToken, requireRoles } = require('../middleware/auth');
const { logAudit } = require('../utils/auditLogger');

// Helper: Get cooperative settings
const getCooperativeSettings = async (connection = db) => {
  const [rows] = await connection.query('SELECT setting_key, setting_value FROM cooperative_settings');
  const settings = {};
  rows.forEach(r => {
    settings[r.setting_key] = r.setting_value;
  });
  return settings;
};

// Helper: Calculate late fees/penalties dynamically for an installment
const calculateInstallmentPenalty = (installment, settings, calcDate = new Date()) => {
  const dueDate = new Date(installment.due_date);
  const calculationDate = new Date(calcDate);
  
  // Strip hours for pure date comparison
  dueDate.setHours(0,0,0,0);
  calculationDate.setHours(0,0,0,0);

  if (calculationDate <= dueDate || installment.status === 'lunas') {
    return { daysLate: 0, penaltyAmount: 0 };
  }

  const diffTime = Math.abs(calculationDate - dueDate);
  const daysLate = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (daysLate <= 0) return { daysLate: 0, penaltyAmount: 0 };

  let penaltyAmount = 0;
  const usePercent = settings.penalty_use_percent === '1';

  if (usePercent) {
    const ratePercent = parseFloat(settings.penalty_rate_percent_monthly || '0.01');
    const monthsLate = Math.ceil(daysLate / 30);
    // 1% of installment amount per month late
    penaltyAmount = Math.round(monthsLate * ratePercent * installment.total_amount);
  } else {
    const rateFlat = parseFloat(settings.penalty_rate_per_day || '2000');
    penaltyAmount = Math.round(daysLate * rateFlat);
  }

  return { daysLate, penaltyAmount };
};

// Zod Validations
const payInstallmentSchema = z.object({
  amountPaid: z.number().positive('Nominal pembayaran harus lebih dari 0'),
  penaltyPaid: z.number().min(0, 'Denda dibayar tidak boleh negatif').default(0),
  paymentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD'),
  paymentMethod: z.string().min(1, 'Metode pembayaran wajib diisi').default('cash'),
  notes: z.string().optional()
});

// 1. Get Installment Repayments List (Filter status, Search member, etc.)
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page || '1');
    const limit = parseInt(req.query.limit || '10');
    const search = req.query.search || '';
    const status = req.query.status || ''; // 'belum_bayar', 'sebagian', 'lunas', 'telat'
    const loanId = req.query.loanId || '';

    const offset = (page - 1) * limit;

    // Permissions: Anggota can only view their own installments
    let memberIdConstraint = '';
    const queryParams = [];

    if (req.user.role === 'anggota') {
      const [members] = await db.query('SELECT id FROM members WHERE user_id = ?', [req.user.id]);
      if (members.length === 0) {
        return next(new AppError('Data keanggotaan Anda tidak ditemukan', 404));
      }
      memberIdConstraint = ' AND l.member_id = ?';
      queryParams.push(members[0].id);
    }

    let query = `
      SELECT li.*, l.member_id, l.amount as loan_amount, l.tenor_months,
             m.full_name, m.member_number
      FROM loan_installments li
      JOIN loans l ON li.loan_id = l.id
      JOIN members m ON l.member_id = m.id
      WHERE 1=1 ${memberIdConstraint}
    `;

    if (loanId) {
      query += ' AND li.loan_id = ?';
      queryParams.push(loanId);
    }

    if (search && req.user.role !== 'anggota') {
      query += ' AND (m.full_name LIKE ? OR m.member_number LIKE ?)';
      const searchVal = `%${search}%`;
      queryParams.push(searchVal, searchVal);
    }

    if (status) {
      if (status === 'telat') {
        query += ' AND li.status != \'lunas\' AND li.due_date < CURRENT_DATE';
      } else {
        query += ' AND li.status = ?';
        queryParams.push(status);
      }
    }

    // Get count
    let countQuery = `
      SELECT COUNT(*) as total
      FROM loan_installments li
      JOIN loans l ON li.loan_id = l.id
      JOIN members m ON l.member_id = m.id
      WHERE 1=1 ${memberIdConstraint}
    `;
    const countParams = [...queryParams];
    if (loanId) {
      countQuery += ' AND li.loan_id = ?';
    }
    if (search && req.user.role !== 'anggota') {
      countQuery += ' AND (m.full_name LIKE ? OR m.member_number LIKE ?)';
    }
    if (status) {
      if (status === 'telat') {
        countQuery += ' AND li.status != \'lunas\' AND li.due_date < CURRENT_DATE';
      } else {
        countQuery += ' AND li.status = ?';
      }
    }

    const [countRows] = await db.query(countQuery, countParams);
    const total = countRows[0].total;

    query += ' ORDER BY li.due_date ASC, li.installment_number ASC LIMIT ? OFFSET ?';
    queryParams.push(limit, offset);

    const [installments] = await db.query(query, queryParams);

    // Calculate dynamic live late fees
    const settings = await getCooperativeSettings();
    const formattedInstallments = installments.map(inst => {
      const { daysLate, penaltyAmount } = calculateInstallmentPenalty(inst, settings, new Date());
      let liveStatus = inst.status;
      
      // On-the-fly late status calculation
      if (inst.status !== 'lunas' && new Date(inst.due_date) < new Date()) {
        liveStatus = 'telat';
      }

      return {
        ...inst,
        daysLate,
        calculatedPenalty: penaltyAmount,
        status: liveStatus
      };
    });

    res.status(200).json({
      status: 'success',
      data: formattedInstallments,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
});

// 2. Pay Installment
router.post('/:id/pay', authenticateToken, requireRoles('admin', 'bendahara'), async (req, res, next) => {
  const connection = await db.getConnection();
  await connection.beginTransaction();

  try {
    const { id } = req.params;
    const validatedData = payInstallmentSchema.parse(req.body);
    const { amountPaid, penaltyPaid, paymentDate, paymentMethod, notes } = validatedData;

    // Fetch installment details
    const [installments] = await connection.query(
      `SELECT li.*, l.member_id, l.status as loan_status 
       FROM loan_installments li 
       JOIN loans l ON li.loan_id = l.id 
       WHERE li.id = ?`,
      [id]
    );

    if (installments.length === 0) {
      throw new AppError('Jadwal angsuran tidak ditemukan', 404);
    }

    const inst = installments[0];
    if (inst.status === 'lunas') {
      throw new AppError('Tindakan ditolak. Angsuran ini sudah lunas sebelumnya', 400);
    }

    const settings = await getCooperativeSettings(connection);

    // Calculate live penalty at payment date
    const { daysLate, penaltyAmount } = calculateInstallmentPenalty(inst, settings, paymentDate);
    const livePenalty = penaltyAmount; // e.g. total penalty calculated

    // Update penalty amount in DB for tracking
    if (livePenalty > 0) {
      await connection.query(
        'UPDATE loan_installments SET penalty_amount = ? WHERE id = ?',
        [livePenalty, id]
      );
      // Also write to penalties table
      await connection.query(
        `INSERT INTO penalties (installment_id, amount, days_late, calculation_date, status)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE amount = ?, days_late = ?, calculation_date = ?`,
        [id, livePenalty, daysLate, paymentDate, penaltyPaid >= livePenalty ? 'paid' : 'unpaid', livePenalty, daysLate, paymentDate]
      );
    }

    // Process partial/full payment
    const newPaidAmount = inst.paid_amount + amountPaid;
    const newRemainingAmount = Math.max(0, inst.total_amount - newPaidAmount);
    
    let newStatus = 'sebagian';
    let paidDate = null;

    if (newRemainingAmount <= 0) {
      newStatus = 'lunas';
      paidDate = paymentDate;
    } else {
      // If overdue and still partially paid, it remains 'sebagian' or 'telat' depending on date
      if (new Date(inst.due_date) < new Date(paymentDate)) {
        newStatus = 'telat';
      }
    }

    // Update loan_installments
    await connection.query(
      `UPDATE loan_installments 
       SET paid_amount = ?, remaining_amount = ?, status = ?, paid_date = ?
       WHERE id = ?`,
      [newPaidAmount, newRemainingAmount, newStatus, paidDate, id]
    );

    // Record this payment log
    const [payResult] = await connection.query(
      `INSERT INTO loan_payments (installment_id, amount_paid, penalty_paid, payment_date, payment_method, notes, processed_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, amountPaid, penaltyPaid, paymentDate, paymentMethod, notes || '', req.user.id]
    );

    // Update penalty status if penalty is paid off
    if (livePenalty > 0 && penaltyPaid >= livePenalty) {
      await connection.query(
        'UPDATE penalties SET status = \'paid\' WHERE installment_id = ?',
        [id]
      );
    }

    // Edge Case: Check if ALL installments for this loan are now 'lunas'
    const [allInsts] = await connection.query(
      'SELECT id, status FROM loan_installments WHERE loan_id = ?',
      [inst.loan_id]
    );
    
    const allLunas = allInsts.every(item => item.status === 'lunas');

    if (allLunas) {
      // Mark loan as completed!
      await connection.query(
        'UPDATE loans SET status = \'completed\', completed_date = ? WHERE id = ?',
        [paymentDate, inst.loan_id]
      );
      // Audit log the loan completion
      await logAudit(req.user.id, 'COMPLETE_LOAN', 'loans', inst.loan_id, { status: inst.loan_status }, { status: 'completed', completed_date: paymentDate });
    }

    // Commit Transaction
    await connection.commit();

    // Log payment audit
    await logAudit(req.user.id, 'PAY_INSTALLMENT', 'loan_payments', payResult.insertId, null, { installmentId: id, amountPaid, penaltyPaid });

    res.status(200).json({
      status: 'success',
      message: `Pembayaran sebesar Rp ${amountPaid.toLocaleString('id-ID')} berhasil dicatat. Status angsuran saat ini: ${newStatus.toUpperCase()}`,
      data: {
        paymentId: payResult.insertId,
        newRemainingAmount,
        status: newStatus,
        loanCompleted: allLunas
      }
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
});

// 3. Get Payments History List
router.get('/payments-history', authenticateToken, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page || '1');
    const limit = parseInt(req.query.limit || '10');
    const offset = (page - 1) * limit;

    let memberIdConstraint = '';
    const queryParams = [];

    if (req.user.role === 'anggota') {
      const [members] = await db.query('SELECT id FROM members WHERE user_id = ?', [req.user.id]);
      if (members.length === 0) {
        return next(new AppError('Data keanggotaan Anda tidak ditemukan', 404));
      }
      memberIdConstraint = ' AND l.member_id = ?';
      queryParams.push(members[0].id);
    }

    let query = `
      SELECT lp.*, li.installment_number, li.loan_id, m.full_name, m.member_number, u.name as operator_name
      FROM loan_payments lp
      JOIN loan_installments li ON lp.installment_id = li.id
      JOIN loans l ON li.loan_id = l.id
      JOIN members m ON l.member_id = m.id
      JOIN users u ON lp.processed_by = u.id
      WHERE 1=1 ${memberIdConstraint}
    `;

    // Count
    let countQuery = `
      SELECT COUNT(*) as total
      FROM loan_payments lp
      JOIN loan_installments li ON lp.installment_id = li.id
      JOIN loans l ON li.loan_id = l.id
      JOIN members m ON l.member_id = m.id
      WHERE 1=1 ${memberIdConstraint}
    `;

    const [countRows] = await db.query(countQuery, queryParams);
    const total = countRows[0].total;

    query += ' ORDER BY lp.id DESC LIMIT ? OFFSET ?';
    queryParams.push(limit, offset);

    const [payments] = await db.query(query, queryParams);

    res.status(200).json({
      status: 'success',
      data: payments,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
module.exports.calculateInstallmentPenalty = calculateInstallmentPenalty;
