const express = require('express');
const router = express.Router();
const { z } = require('zod');
const db = require('../config/db');
const { AppError } = require('../middleware/errorHandler');
const { authenticateToken, requireRoles } = require('../middleware/auth');
const { logAudit } = require('../utils/auditLogger');

// Zod validation
const calculateShuSchema = z.object({
  year: z.number().int('Tahun harus berupa angka').min(2000).max(2100),
  totalShu: z.number().positive('Total SHU harus lebih dari 0')
});

const distributeShuSchema = calculateShuSchema.extend({
  distributions: z.array(z.object({
    memberId: z.number().int(),
    savingsPortion: z.number().min(0),
    loansPortion: z.number().min(0),
    totalReceived: z.number().positive()
  }))
});

// 1. Preview SHU Calculations (POST /api/shu/calculate)
router.post('/calculate', authenticateToken, requireRoles('admin', 'pengurus', 'bendahara'), async (req, res, next) => {
  try {
    const validatedData = calculateShuSchema.parse(req.body);
    const { year, totalShu } = validatedData;

    // Weight allocation: 50% savings, 50% loan contributions
    const savingsShuWeight = totalShu * 0.5;
    const loansShuWeight = totalShu * 0.5;

    // 1. Fetch total cooperative savings (Pokok + Wajib)
    const [savingsSummary] = await db.query(
      'SELECT SUM(pokok_balance + wajib_balance) as total_savings FROM savings_accounts'
    );
    const totalCoopSavings = parseFloat(savingsSummary[0].total_savings || '0');

    // 2. Fetch member savings breakdown
    const [memberSavings] = await db.query(
      `SELECT sa.member_id, m.full_name, m.member_number, 
              (sa.pokok_balance + sa.wajib_balance) as member_total_savings
       FROM savings_accounts sa
       JOIN members m ON sa.member_id = m.id
       WHERE m.status = 'aktif'`
    );

    // 3. Fetch total loan repayments (amount_paid) for the specified year
    const [loansSummary] = await db.query(
      `SELECT SUM(lp.amount_paid) as total_repayments
       FROM loan_payments lp
       WHERE YEAR(lp.payment_date) = ?`,
      [year]
    );
    const totalCoopRepayments = parseFloat(loansSummary[0].total_repayments || '0');

    // 4. Fetch member loan repayments breakdown for the specified year
    const [memberRepayments] = await db.query(
      `SELECT l.member_id, SUM(lp.amount_paid) as member_total_repayments
       FROM loan_payments lp
       JOIN loan_installments li ON lp.installment_id = li.id
       JOIN loans l ON li.loan_id = l.id
       WHERE YEAR(lp.payment_date) = ?
       GROUP BY l.member_id`,
      [year]
    );

    // Map repayments to a dictionary for quick lookup
    const repaymentMap = {};
    memberRepayments.forEach(item => {
      repaymentMap[item.member_id] = parseFloat(item.member_total_repayments || '0');
    });

    // 5. Combine and calculate distributions
    const result = memberSavings.map(m => {
      const mSavings = parseFloat(m.member_total_savings || '0');
      const mRepayments = repaymentMap[m.member_id] || 0;

      // Savings Portion
      let savingsPortion = 0;
      if (totalCoopSavings > 0) {
        savingsPortion = Math.round((mSavings / totalCoopSavings) * savingsShuWeight);
      }

      // Loans Portion
      let loansPortion = 0;
      if (totalCoopRepayments > 0) {
        loansPortion = Math.round((mRepayments / totalCoopRepayments) * loansShuWeight);
      }

      const totalReceived = savingsPortion + loansPortion;

      return {
        memberId: m.member_id,
        memberNumber: m.member_number,
        fullName: m.full_name,
        memberSavings: mSavings,
        memberRepayments: mRepayments,
        savingsPortion,
        loansPortion,
        totalReceived
      };
    });

    res.status(200).json({
      status: 'success',
      data: {
        year,
        totalShu,
        totalCoopSavings,
        totalCoopRepayments,
        distributions: result
      }
    });
  } catch (error) {
    next(error);
  }
});

// 2. Commit & Save SHU Distributions (POST /api/shu/distribute)
router.post('/distribute', authenticateToken, requireRoles('admin', 'pengurus'), async (req, res, next) => {
  const connection = await db.getConnection();
  await connection.beginTransaction();

  try {
    const validatedData = distributeShuSchema.parse(req.body);
    const { year, totalShu, distributions } = validatedData;

    // Check if SHU for this year has already been distributed
    const [existingShu] = await connection.query(
      'SELECT id FROM shu_distributions WHERE year = ? LIMIT 1',
      [year]
    );
    if (existingShu.length > 0) {
      throw new AppError(`SHU untuk tahun ${year} sudah dibagikan sebelumnya`, 400);
    }

    // Insert each distribution record
    for (const dist of distributions) {
      await connection.query(
        `INSERT INTO shu_distributions (
          year, total_shu, member_id, savings_portion, loans_portion, total_received, status, distributed_date, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, 'distributed', CURRENT_DATE, ?)`,
        [year, totalShu, dist.memberId, dist.savingsPortion, dist.loansPortion, dist.totalReceived, req.user.id]
      );

      // Also automatically deposit the SHU total_received into the member's voluntary (sukarela) savings!
      // This is a beautiful automated fintech feature! It moves funds directly to their co-op bank account!
      const notes = `Penerimaan SHU Tahun Buku ${year}`;
      
      await connection.query(
        `INSERT INTO savings_transactions (member_id, transaction_type, saving_type, amount, transaction_date, notes, created_by)
         VALUES (?, 'deposit', 'sukarela', ?, CURRENT_DATE, ?, ?)`,
        [dist.memberId, dist.totalReceived, notes, req.user.id]
      );

      await connection.query(
        'UPDATE savings_accounts SET sukarela_balance = sukarela_balance + ? WHERE member_id = ?',
        [dist.totalReceived, dist.memberId]
      );
    }

    // Commit Transaction
    await connection.commit();

    // Log action
    await logAudit(req.user.id, 'DISTRIBUTE_SHU', 'shu_distributions', null, null, { year, totalShu, count: distributions.length });

    res.status(201).json({
      status: 'success',
      message: `SHU Tahun Buku ${year} sebesar Rp ${totalShu.toLocaleString('id-ID')} telah berhasil dibagikan dan didepositokan ke rekening simpanan sukarela masing-masing anggota.`
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
});

// 3. Get SHU Distributions History (GET /api/shu)
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const year = req.query.year || '';

    // Permissions: Anggota can only view their own SHU distributions
    let memberIdConstraint = '';
    const queryParams = [];

    if (req.user.role === 'anggota') {
      const [members] = await db.query('SELECT id FROM members WHERE user_id = ?', [req.user.id]);
      if (members.length === 0) {
        return next(new AppError('Data keanggotaan Anda tidak ditemukan', 404));
      }
      memberIdConstraint = ' AND sd.member_id = ?';
      queryParams.push(members[0].id);
    }

    let query = `
      SELECT sd.*, m.full_name, m.member_number, u.name as operator_name
      FROM shu_distributions sd
      JOIN members m ON sd.member_id = m.id
      JOIN users u ON sd.created_by = u.id
      WHERE 1=1 ${memberIdConstraint}
    `;

    if (year) {
      query += ' AND sd.year = ?';
      queryParams.push(year);
    }

    query += ' ORDER BY sd.year DESC, sd.total_received DESC';

    const [rows] = await db.query(query, queryParams);

    res.status(200).json({
      status: 'success',
      data: rows
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
