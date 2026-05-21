const express = require('express');
const router = express.Router();
const { z } = require('zod');
const db = require('../config/db');
const { AppError } = require('../middleware/errorHandler');
const { authenticateToken, requireRoles } = require('../middleware/auth');
const { logAudit } = require('../utils/auditLogger');

// Helper: Get system settings as an object
const getCooperativeSettings = async (connection = db) => {
  const [rows] = await connection.query('SELECT setting_key, setting_value FROM cooperative_settings');
  const settings = {};
  rows.forEach(r => {
    settings[r.setting_key] = r.setting_value;
  });
  return settings;
};

// Zod Validations
const loanApplySchema = z.object({
  memberId: z.number().int('ID Anggota harus berupa angka'),
  amount: z.number().positive('Jumlah pinjaman harus lebih dari 0'),
  tenorMonths: z.enum([3, 6, 12] /*, { invalid_type_error: 'Tenor harus 3, 6, atau 12 bulan' } */),
  interestRate: z.number().min(1, 'Bunga minimal 1%').max(2, 'Bunga maksimal 2%'),
  guarantorName: z.string().min(1, 'Nama penjamin wajib diisi'),
  guarantorNik: z.string().length(16, 'NIK penjamin harus 16 digit'),
  guarantorPhone: z.string().min(10, 'Nomor HP penjamin minimal 10 digit'),
  guarantorRelationship: z.string().min(1, 'Hubungan dengan penjamin wajib diisi'),
  purpose: z.string().optional()
});

const rejectSchema = z.object({
  rejectionReason: z.string().min(1, 'Alasan penolakan wajib diisi')
});

// 1. Simulate Loan Repayments (GET or POST, let's use POST for body parameters)
router.post('/simulate', authenticateToken, async (req, res, next) => {
  try {
    const { amount, tenorMonths, interestRate } = req.body;
    
    if (!amount || !tenorMonths || !interestRate) {
      return next(new AppError('Parameter simulasi tidak lengkap', 400));
    }

    const principal = parseFloat(amount);
    const tenor = parseInt(tenorMonths);
    const rate = parseFloat(interestRate) / 100; // Flat monthly rate

    const monthlyPrincipal = Math.round(principal / tenor);
    const monthlyInterest = Math.round(principal * rate);
    const monthlyInstallment = monthlyPrincipal + monthlyInterest;
    const totalPayable = monthlyInstallment * tenor;

    res.status(200).json({
      status: 'success',
      data: {
        principal,
        tenorMonths: tenor,
        interestRate: parseFloat(interestRate),
        monthlyPrincipal,
        monthlyInterest,
        monthlyInstallment,
        totalPayable
      }
    });
  } catch (error) {
    next(error);
  }
});

// 2. Apply for a Loan
router.post('/apply', authenticateToken, requireRoles('admin', 'bendahara', 'anggota'), async (req, res, next) => {
  const connection = await db.getConnection();
  await connection.beginTransaction();

  try {
    const validatedData = loanApplySchema.parse(req.body);
    const { 
      memberId, amount, tenorMonths, interestRate, 
      guarantorName, guarantorNik, guarantorPhone, guarantorRelationship, purpose 
    } = validatedData;

    // If role is anggota, verify they are applying for themselves
    if (req.user.role === 'anggota') {
      const [ownMember] = await connection.query('SELECT id FROM members WHERE user_id = ?', [req.user.id]);
      if (ownMember.length === 0 || ownMember[0].id !== memberId) {
        throw new AppError('Anda hanya dapat mengajukan pinjaman atas nama Anda sendiri', 403);
      }
    }

    // Verify member is active
    const [memberRows] = await connection.query('SELECT status, joined_date, full_name FROM members WHERE id = ?', [memberId]);
    if (memberRows.length === 0) {
      throw new AppError('Anggota tidak ditemukan', 404);
    }
    const member = memberRows[0];
    if (member.status !== 'aktif') {
      throw new AppError('Tindakan ditolak. Anggota dalam status nonaktif', 400);
    }

    // Rule: Check if there is already an active loan
    // Active loans = status is 'pending', 'approved', 'disbursed', or 'defaulted'
    const [activeLoans] = await connection.query(
      `SELECT id FROM loans WHERE member_id = ? AND status IN ('pending', 'approved', 'disbursed', 'defaulted')`,
      [memberId]
    );
    if (activeLoans.length > 0) {
      throw new AppError('Tindakan ditolak. Anggota masih memiliki pinjaman aktif yang belum lunas', 400);
    }

    // Fetch cooperative settings & member savings balances
    const settings = await getCooperativeSettings(connection);
    const [savingsRows] = await connection.query(
      'SELECT pokok_balance, wajib_balance FROM savings_accounts WHERE member_id = ?',
      [memberId]
    );
    if (savingsRows.length === 0) {
      throw new AppError('Rekening simpanan anggota tidak ditemukan', 404);
    }
    
    const { pokok_balance, wajib_balance } = savingsRows[0];
    const totalSavings = pokok_balance + wajib_balance;

    // Rule: Check minimal membership duration (months)
    const minMonths = parseInt(settings.min_member_months_for_loan || '1');
    const [durationRows] = await connection.query(
      'SELECT PERIOD_DIFF(EXTRACT(YEAR_MONTH FROM CURRENT_DATE), EXTRACT(YEAR_MONTH FROM ?)) AS months',
      [member.joined_date]
    );
    const membershipMonths = durationRows[0].months || 0;
    if (membershipMonths < minMonths) {
      throw new AppError(`Tindakan ditolak. Minimal masa keanggotaan untuk pinjaman adalah ${minMonths} bulan. Keanggotaan saat ini baru ${membershipMonths} bulan`, 400);
    }

    // Rule: Check loan ceiling limits
    let maxAllowedLoan = 0;
    const useFixedLimit = settings.loan_use_fixed_limit === '1';
    
    if (useFixedLimit) {
      maxAllowedLoan = parseFloat(settings.loan_max_fixed_limit || '5000000');
    } else {
      const multiplier = parseFloat(settings.loan_multiplier || '3');
      maxAllowedLoan = totalSavings * multiplier;
    }

    if (amount > maxAllowedLoan) {
      throw new AppError(`Tindakan ditolak. Jumlah pinjaman melebihi batas maksimal yang diperbolehkan (Rp ${maxAllowedLoan.toLocaleString('id-ID')})`, 400);
    }

    // Calculations
    const tenor = parseInt(tenorMonths);
    const rate = parseFloat(interestRate) / 100;
    const monthlyPrincipal = Math.round(amount / tenor);
    const monthlyInterest = Math.round(amount * rate);
    const monthlyInstallment = monthlyPrincipal + monthlyInterest;
    const totalPayable = monthlyInstallment * tenor;

    // Insert loan request
    const [loanResult] = await connection.query(
      `INSERT INTO loans (
        member_id, amount, tenor_months, interest_rate,
        monthly_principal, monthly_interest, monthly_installment, total_payable,
        purpose, status, applied_date, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', CURRENT_DATE, ?)`,
      [memberId, amount, tenor, interestRate, monthlyPrincipal, monthlyInterest, monthlyInstallment, totalPayable, purpose || '', req.user.id]
    );

    const loanId = loanResult.insertId;

    // Insert guarantor details
    await connection.query(
      `INSERT INTO guarantors (loan_id, name, nik, phone, relationship) VALUES (?, ?, ?, ?, ?)`,
      [loanId, guarantorName, guarantorNik, guarantorPhone, guarantorRelationship]
    );

    // Commit Transaction
    await connection.commit();

    // Log action
    await logAudit(req.user.id, 'APPLY_LOAN', 'loans', loanId, null, { memberId, amount, tenorMonths });

    res.status(201).json({
      status: 'success',
      message: 'Pengajuan pinjaman berhasil diajukan dan sedang menunggu persetujuan pengurus',
      data: {
        loanId,
        memberId,
        amount,
        tenorMonths,
        monthlyInstallment
      }
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
});

// 3. Get Loans (Search, Filter status, Pagination)
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page || '1');
    const limit = parseInt(req.query.limit || '10');
    const search = req.query.search || '';
    const status = req.query.status || '';

    const offset = (page - 1) * limit;

    // Permissions: Anggota can only see their own loans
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
      SELECT l.*, m.full_name, m.member_number, g.name as guarantor_name
      FROM loans l
      JOIN members m ON l.member_id = m.id
      LEFT JOIN guarantors g ON l.id = g.loan_id
      WHERE 1=1 ${memberIdConstraint}
    `;

    if (search && req.user.role !== 'anggota') {
      query += ' AND (m.full_name LIKE ? OR m.member_number LIKE ?)';
      const searchVal = `%${search}%`;
      queryParams.push(searchVal, searchVal);
    }

    if (status) {
      query += ' AND l.status = ?';
      queryParams.push(status);
    }

    // Get count
    let countQuery = `
      SELECT COUNT(*) as total
      FROM loans l
      JOIN members m ON l.member_id = m.id
      WHERE 1=1 ${memberIdConstraint}
    `;
    const countParams = [...queryParams];
    if (search && req.user.role !== 'anggota') {
      countQuery += ' AND (m.full_name LIKE ? OR m.member_number LIKE ?)';
    }
    if (status) {
      countQuery += ' AND l.status = ?';
    }

    const [countRows] = await db.query(countQuery, countParams);
    const total = countRows[0].total;

    query += ' ORDER BY l.id DESC LIMIT ? OFFSET ?';
    queryParams.push(limit, offset);

    const [loans] = await db.query(query, queryParams);

    res.status(200).json({
      status: 'success',
      data: loans,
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

// 4. Get Loan Details
router.get('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;

    // Retrieve loan + member details + guarantor
    const [loans] = await db.query(
      `SELECT l.*, m.full_name, m.member_number, m.phone as member_phone, m.address as member_address,
              g.name as guarantor_name, g.nik as guarantor_nik, g.phone as guarantor_phone, g.relationship as guarantor_relationship
       FROM loans l
       JOIN members m ON l.member_id = m.id
       LEFT JOIN guarantors g ON l.id = g.loan_id
       WHERE l.id = ?`,
      [id]
    );

    if (loans.length === 0) {
      return next(new AppError('Pinjaman tidak ditemukan', 404));
    }

    const loan = loans[0];

    // Verify role can view this
    if (req.user.role === 'anggota') {
      const [members] = await db.query('SELECT id FROM members WHERE user_id = ?', [req.user.id]);
      if (members.length === 0 || members[0].id !== loan.member_id) {
        return next(new AppError('Anda tidak memiliki izin untuk melihat detail pinjaman orang lain', 403));
      }
    }

    // Retrieve repayments schedule
    const [installments] = await db.query(
      'SELECT * FROM loan_installments WHERE loan_id = ? ORDER BY installment_number ASC',
      [id]
    );

    res.status(200).json({
      status: 'success',
      data: {
        loan,
        installments
      }
    });
  } catch (error) {
    next(error);
  }
});

// 5. Approve Loan Request (Pengurus Role)
router.patch('/:id/approve', authenticateToken, requireRoles('admin', 'pengurus'), async (req, res, next) => {
  try {
    const { id } = req.params;

    const [loans] = await db.query('SELECT status, amount, member_id FROM loans WHERE id = ?', [id]);
    if (loans.length === 0) {
      return next(new AppError('Pinjaman tidak ditemukan', 404));
    }

    const loan = loans[0];
    if (loan.status !== 'pending') {
      return next(new AppError('Pinjaman ini sudah diproses dan tidak bisa disetujui kembali', 400));
    }

    // Update status to approved
    await db.query(
      'UPDATE loans SET status = \'approved\', created_by = ? WHERE id = ?',
      [req.user.id, id]
    );

    // Log action
    await logAudit(req.user.id, 'APPROVE_LOAN', 'loans', id, { status: 'pending' }, { status: 'approved' });

    res.status(200).json({
      status: 'success',
      message: 'Pinjaman berhasil disetujui oleh Pengurus. Dana siap dicairkan oleh Bendahara.'
    });
  } catch (error) {
    next(error);
  }
});

// 6. Reject Loan Request (Pengurus Role)
router.patch('/:id/reject', authenticateToken, requireRoles('admin', 'pengurus'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const validatedData = rejectSchema.parse(req.body);
    const { rejectionReason } = validatedData;

    const [loans] = await db.query('SELECT status FROM loans WHERE id = ?', [id]);
    if (loans.length === 0) {
      return next(new AppError('Pinjaman tidak ditemukan', 404));
    }

    const loan = loans[0];
    if (loan.status !== 'pending') {
      return next(new AppError('Pinjaman ini sudah diproses dan tidak bisa ditolak', 400));
    }

    // Update status to rejected
    await db.query(
      'UPDATE loans SET status = \'rejected\', rejection_reason = ?, created_by = ? WHERE id = ?',
      [rejectionReason, req.user.id, id]
    );

    // Log action
    await logAudit(req.user.id, 'REJECT_LOAN', 'loans', id, { status: 'pending' }, { status: 'rejected', rejectionReason });

    res.status(200).json({
      status: 'success',
      message: 'Pinjaman telah berhasil ditolak.'
    });
  } catch (error) {
    next(error);
  }
});

// 7. Disburse Loan (Bendahara Role) - Creates repyament installments schedule
router.post('/:id/disburse', authenticateToken, requireRoles('admin', 'bendahara'), async (req, res, next) => {
  const connection = await db.getConnection();
  await connection.beginTransaction();

  try {
    const { id } = req.params;

    const [loans] = await connection.query(
      'SELECT * FROM loans WHERE id = ?', 
      [id]
    );

    if (loans.length === 0) {
      throw new AppError('Pinjaman tidak ditemukan', 404);
    }

    const loan = loans[0];
    if (loan.status !== 'approved') {
      throw new AppError('Hanya pinjaman dengan status disetujui (approved) yang dapat dicairkan', 400);
    }

    // Update loan status to disbursed
    await connection.query(
      `UPDATE loans 
       SET status = 'disbursed', disbursed_date = CURRENT_DATE, created_by = ?
       WHERE id = ?`,
      [req.user.id, id]
    );

    // Generate installments
    const tenor = loan.tenor_months;
    const monthlyPrincipal = loan.monthly_principal;
    const monthlyInterest = loan.monthly_interest;
    const monthlyInstallment = loan.monthly_installment;

    for (let i = 1; i <= tenor; i++) {
      // Calculate installment due date (exactly i months after current date)
      const [dateRows] = await connection.query(
        'SELECT DATE_ADD(CURRENT_DATE, INTERVAL ? MONTH) as due_date',
        [i]
      );
      const dueDate = dateRows[0].due_date;

      await connection.query(
        `INSERT INTO loan_installments (
          loan_id, installment_number, due_date, principal_amount, interest_amount, total_amount, remaining_amount, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'belum_bayar')`,
        [id, i, dueDate, monthlyPrincipal, monthlyInterest, monthlyInstallment, monthlyInstallment]
      );
    }

    // Commit Transaction
    await connection.commit();

    // Log action
    await logAudit(req.user.id, 'DISBURSE_LOAN', 'loans', id, { status: 'approved' }, { status: 'disbursed' });

    res.status(200).json({
      status: 'success',
      message: `Dana pinjaman sebesar Rp ${loan.amount.toLocaleString('id-ID')} berhasil dicairkan. Jadwal angsuran sebanyak ${tenor} bulan telah dibuat.`
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
});

// 8. Early Settlement Preview (GET /api/loans/:id/early-settlement/preview)
router.get('/:id/early-settlement/preview', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;

    const [loans] = await db.query('SELECT * FROM loans WHERE id = ?', [id]);
    if (loans.length === 0) {
      return next(new AppError('Pinjaman tidak ditemukan', 404));
    }
    const loan = loans[0];

    if (loan.status !== 'disbursed' && loan.status !== 'defaulted') {
      return next(new AppError('Pinjaman tidak dalam masa aktif pembayaran angsuran', 400));
    }

    const settings = await getCooperativeSettings();

    // Fetch all installments for this loan
    const [installments] = await db.query(
      'SELECT * FROM loan_installments WHERE loan_id = ? ORDER BY installment_number ASC',
      [id]
    );

    let unpaidPrincipalSum = 0;
    let unpaidAccruedInterestSum = 0; // Past due date, unpaid
    let futureInterestSum = 0;        // Future due date
    let unpaidPenaltySum = 0;          // Unpaid late penalty charges

    const today = new Date();
    today.setHours(0,0,0,0);

    // Calculate installment-by-installment outstanding amounts
    installments.forEach(inst => {
      if (inst.status !== 'lunas') {
        const principalRatio = inst.principal_amount / inst.total_amount;
        const interestRatio = inst.interest_amount / inst.total_amount;

        // Unpaid principal portion
        const unpaidPrincipal = inst.principal_amount - (inst.paid_amount * principalRatio);
        unpaidPrincipalSum += unpaidPrincipal;

        const dueDate = new Date(inst.due_date);
        dueDate.setHours(0,0,0,0);

        if (dueDate <= today) {
          // Elapsed / past due date: we must pay the interest
          const unpaidInterest = inst.interest_amount - (inst.paid_amount * interestRatio);
          unpaidAccruedInterestSum += unpaidInterest;
          unpaidPenaltySum += inst.penalty_amount;
        } else {
          // Future due date: interest might be waived or charged
          const unpaidInterest = inst.interest_amount - (inst.paid_amount * interestRatio);
          futureInterestSum += unpaidInterest;
        }
      }
    });

    // Early settlement penalty (usually 1% of remaining principal)
    const penaltyRate = parseFloat(settings.early_settlement_penalty_percent || '0.01');
    const settlementPenalty = Math.round(unpaidPrincipalSum * penaltyRate);

    // Dynamic future interest charging rule
    const chargeFutureInterest = settings.early_settlement_charge_interest === '1';
    const totalToPay = Math.round(
      unpaidPrincipalSum + 
      unpaidAccruedInterestSum + 
      unpaidPenaltySum + 
      settlementPenalty + 
      (chargeFutureInterest ? futureInterestSum : 0)
    );

    res.status(200).json({
      status: 'success',
      data: {
        loanId: loan.id,
        originalAmount: loan.amount,
        remainingPrincipal: Math.round(unpaidPrincipalSum),
        elapsedUnpaidInterest: Math.round(unpaidAccruedInterestSum),
        futureInterest: Math.round(futureInterestSum),
        accruedLatePenalties: Math.round(unpaidPenaltySum),
        earlySettlementPenalty: settlementPenalty,
        earlySettlementPenaltyRateText: `${(penaltyRate * 100).toFixed(1)}%`,
        chargeFutureInterest,
        totalSettlementAmount: totalToPay
      }
    });
  } catch (error) {
    next(error);
  }
});

// 9. Process Early Settlement (POST /api/loans/:id/early-settlement)
router.post('/:id/early-settlement', authenticateToken, requireRoles('admin', 'bendahara'), async (req, res, next) => {
  const connection = await db.getConnection();
  await connection.beginTransaction();

  try {
    const { id } = req.params;
    const { paymentDate, notes } = req.body;
    
    const payDate = paymentDate || new Date().toISOString().split('T')[0];

    const [loans] = await connection.query('SELECT * FROM loans WHERE id = ?', [id]);
    if (loans.length === 0) {
      throw new AppError('Pinjaman tidak ditemukan', 404);
    }
    const loan = loans[0];

    if (loan.status !== 'disbursed' && loan.status !== 'defaulted') {
      throw new AppError('Pinjaman tidak dalam masa aktif pembayaran angsuran', 400);
    }

    const settings = await getCooperativeSettings(connection);

    // Fetch all installments
    const [installments] = await connection.query(
      'SELECT * FROM loan_installments WHERE loan_id = ? ORDER BY installment_number ASC',
      [id]
    );

    let unpaidPrincipalSum = 0;
    let unpaidAccruedInterestSum = 0;
    let futureInterestSum = 0;
    let unpaidPenaltySum = 0;

    const today = new Date(payDate);
    today.setHours(0,0,0,0);

    installments.forEach(inst => {
      if (inst.status !== 'lunas') {
        const principalRatio = inst.principal_amount / inst.total_amount;
        const interestRatio = inst.interest_amount / inst.total_amount;

        const unpaidPrincipal = inst.principal_amount - (inst.paid_amount * principalRatio);
        unpaidPrincipalSum += unpaidPrincipal;

        const dueDate = new Date(inst.due_date);
        dueDate.setHours(0,0,0,0);

        if (dueDate <= today) {
          const unpaidInterest = inst.interest_amount - (inst.paid_amount * interestRatio);
          unpaidAccruedInterestSum += unpaidInterest;
          unpaidPenaltySum += inst.penalty_amount;
        } else {
          const unpaidInterest = inst.interest_amount - (inst.paid_amount * interestRatio);
          futureInterestSum += unpaidInterest;
        }
      }
    });

    const penaltyRate = parseFloat(settings.early_settlement_penalty_percent || '0.01');
    const settlementPenalty = Math.round(unpaidPrincipalSum * penaltyRate);
    const chargeFutureInterest = settings.early_settlement_charge_interest === '1';
    
    const totalToPay = Math.round(
      unpaidPrincipalSum + 
      unpaidAccruedInterestSum + 
      unpaidPenaltySum + 
      settlementPenalty + 
      (chargeFutureInterest ? futureInterestSum : 0)
    );

    // Mark ALL installments as 'lunas'
    await connection.query(
      `UPDATE loan_installments 
       SET status = 'lunas', paid_amount = total_amount, remaining_amount = 0, paid_date = ?
       WHERE loan_id = ? AND status != 'lunas'`,
      [payDate, id]
    );

    // Mark penalties as paid
    await connection.query(
      'UPDATE penalties SET status = \'paid\' WHERE installment_id IN (SELECT id FROM loan_installments WHERE loan_id = ?)',
      [id]
    );

    // Mark loan as completed
    await connection.query(
      `UPDATE loans 
       SET status = 'completed', completed_date = ?, created_by = ?
       WHERE id = ?`,
      [payDate, req.user.id, id]
    );

    // Insert a master loan payment record representing the early settlement
    const paymentNotes = notes || `Pelunasan dipercepat. Sisa Pokok: Rp ${unpaidPrincipalSum.toLocaleString('id-ID')}, Denda Pelunasan: Rp ${settlementPenalty.toLocaleString('id-ID')}`;
    
    const [payResult] = await connection.query(
      `INSERT INTO loan_payments (installment_id, amount_paid, penalty_paid, payment_date, payment_method, notes, processed_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [installments[installments.length - 1].id, totalToPay, settlementPenalty, payDate, 'transfer', paymentNotes, req.user.id]
    );

    // Commit Transaction
    await connection.commit();

    // Log audit
    await logAudit(req.user.id, 'EARLY_SETTLEMENT', 'loans', id, { status: loan.status }, { status: 'completed', totalPaid: totalToPay, settlementPenalty });

    res.status(200).json({
      status: 'success',
      message: `Pelunasan dipercepat berhasil diproses! Pinjaman dinyatakan lunas sepenuhnya. Total pembayaran yang diterima: Rp ${totalToPay.toLocaleString('id-ID')}`,
      data: {
        loanId: id,
        totalPaid: totalToPay,
        penaltyPaid: settlementPenalty
      }
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
});

module.exports = router;
