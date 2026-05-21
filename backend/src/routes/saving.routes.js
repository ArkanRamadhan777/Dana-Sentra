const express = require('express');
const router = express.Router();
const { z } = require('zod');
const db = require('../config/db');
const { AppError } = require('../middleware/errorHandler');
const { authenticateToken, requireRoles } = require('../middleware/auth');
const { logAudit } = require('../utils/auditLogger');

// Zod validations
const depositSchema = z.object({
  memberId: z.number().int('ID Anggota harus berupa angka'),
  savingType: z.enum(['pokok', 'wajib', 'sukarela']),
  amount: z.number().positive('Nominal setoran harus lebih dari 0'),
  transactionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD'),
  notes: z.string().optional()
});

const withdrawSchema = z.object({
  memberId: z.number().int('ID Anggota harus berupa angka'),
  amount: z.number().positive('Nominal penarikan harus lebih dari 0'),
  transactionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD'),
  notes: z.string().optional()
});

// 1. Get Savings Balance List (All members' savings summaries)
router.get('/', authenticateToken, requireRoles('admin', 'pengurus', 'bendahara'), async (req, res, next) => {
  try {
    const page = parseInt(req.query.page || '1');
    const limit = parseInt(req.query.limit || '10');
    const search = req.query.search || '';

    const offset = (page - 1) * limit;

    let query = `
      SELECT sa.*, m.full_name, m.member_number, m.status,
             (sa.pokok_balance + sa.wajib_balance + sa.sukarela_balance) as total_balance
      FROM savings_accounts sa
      JOIN members m ON sa.member_id = m.id
      WHERE 1=1
    `;
    const queryParams = [];

    if (search) {
      query += ' AND (m.full_name LIKE ? OR m.member_number LIKE ?)';
      const searchVal = `%${search}%`;
      queryParams.push(searchVal, searchVal);
    }

    // Get total count
    let countQuery = `
      SELECT COUNT(*) as total
      FROM savings_accounts sa
      JOIN members m ON sa.member_id = m.id
      WHERE 1=1
    `;
    if (search) {
      countQuery += ' AND (m.full_name LIKE ? OR m.member_number LIKE ?)';
    }

    const [countRows] = await db.query(countQuery, search ? [queryParams[0], queryParams[1]] : []);
    const total = countRows[0].total;

    query += ' ORDER BY m.member_number ASC LIMIT ? OFFSET ?';
    queryParams.push(limit, offset);

    const [accounts] = await db.query(query, queryParams);

    res.status(200).json({
      status: 'success',
      data: accounts,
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

// 2. Get Savings Transactions Ledger (Filterable, Paginated)
router.get('/transactions', authenticateToken, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page || '1');
    const limit = parseInt(req.query.limit || '10');
    const search = req.query.search || '';
    const savingType = req.query.savingType || ''; // 'pokok', 'wajib', 'sukarela'
    const transactionType = req.query.transactionType || ''; // 'deposit', 'withdrawal'

    const offset = (page - 1) * limit;

    // Permissions: Anggota can only view their own ledger transactions
    let memberIdConstraint = '';
    const queryParams = [];

    if (req.user.role === 'anggota') {
      const [members] = await db.query('SELECT id FROM members WHERE user_id = ?', [req.user.id]);
      if (members.length === 0) {
        return next(new AppError('Data keanggotaan Anda tidak ditemukan', 404));
      }
      memberIdConstraint = ' AND st.member_id = ?';
      queryParams.push(members[0].id);
    }

    let query = `
      SELECT st.*, m.full_name, m.member_number, u.name as operator_name
      FROM savings_transactions st
      JOIN members m ON st.member_id = m.id
      JOIN users u ON st.created_by = u.id
      WHERE 1=1 ${memberIdConstraint}
    `;

    if (search && req.user.role !== 'anggota') {
      query += ' AND (m.full_name LIKE ? OR m.member_number LIKE ?)';
      const searchVal = `%${search}%`;
      queryParams.push(searchVal, searchVal);
    }

    if (savingType) {
      query += ' AND st.saving_type = ?';
      queryParams.push(savingType);
    }

    if (transactionType) {
      query += ' AND st.transaction_type = ?';
      queryParams.push(transactionType);
    }

    // Get count
    let countQuery = `
      SELECT COUNT(*) as total
      FROM savings_transactions st
      JOIN members m ON st.member_id = m.id
      WHERE 1=1 ${memberIdConstraint}
    `;

    const countParams = [...queryParams];
    if (search && req.user.role !== 'anggota') {
      countQuery += ' AND (m.full_name LIKE ? OR m.member_number LIKE ?)';
    }
    if (savingType) {
      countQuery += ' AND st.saving_type = ?';
    }
    if (transactionType) {
      countQuery += ' AND st.transaction_type = ?';
    }

    const [countRows] = await db.query(countQuery, countParams);
    const total = countRows[0].total;

    query += ' ORDER BY st.id DESC LIMIT ? OFFSET ?';
    queryParams.push(limit, offset);

    const [transactions] = await db.query(query, queryParams);

    res.status(200).json({
      status: 'success',
      data: transactions,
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

// 3. Deposit savings (pokok, wajib, sukarela)
router.post('/deposit', authenticateToken, requireRoles('admin', 'bendahara'), async (req, res, next) => {
  const connection = await db.getConnection();
  await connection.beginTransaction();

  try {
    const validatedData = depositSchema.parse(req.body);
    const { memberId, savingType, amount, transactionDate, notes } = validatedData;

    // Verify member exists and is active
    const [memberRows] = await connection.query('SELECT status, full_name FROM members WHERE id = ?', [memberId]);
    if (memberRows.length === 0) {
      throw new AppError('Anggota tidak ditemukan', 404);
    }
    if (memberRows[0].status !== 'aktif') {
      throw new AppError('Transaksi ditolak. Anggota dalam status nonaktif', 400);
    }

    // Verify savings account exists
    const [accountRows] = await connection.query('SELECT * FROM savings_accounts WHERE member_id = ?', [memberId]);
    if (accountRows.length === 0) {
      throw new AppError('Rekening simpanan anggota tidak ditemukan', 404);
    }
    const account = accountRows[0];

    // Business Rules: Pokok only once
    if (savingType === 'pokok') {
      if (account.pokok_balance > 0) {
        throw new AppError('Transaksi ditolak. Simpanan pokok hanya dibayar sekali seumur hidup', 400);
      }
    }

    // Business Rules: Wajib only once per calendar month
    if (savingType === 'wajib') {
      const [existingWajib] = await connection.query(
        `SELECT id FROM savings_transactions 
         WHERE member_id = ? 
           AND transaction_type = 'deposit' 
           AND saving_type = 'wajib' 
           AND YEAR(transaction_date) = YEAR(?) 
           AND MONTH(transaction_date) = MONTH(?)`,
        [memberId, transactionDate, transactionDate]
      );
      if (existingWajib.length > 0) {
        throw new AppError('Transaksi ditolak. Simpanan wajib bulan ini sudah dibayar', 400);
      }
    }

    // Insert transaction record
    const [txResult] = await connection.query(
      `INSERT INTO savings_transactions (member_id, transaction_type, saving_type, amount, transaction_date, notes, created_by)
       VALUES (?, 'deposit', ?, ?, ?, ?, ?)`,
      [memberId, savingType, amount, transactionDate, notes || `Setoran simpanan ${savingType}`, req.user.id]
    );

    // Update account balances
    let updateField = '';
    if (savingType === 'pokok') updateField = 'pokok_balance';
    else if (savingType === 'wajib') updateField = 'wajib_balance';
    else if (savingType === 'sukarela') updateField = 'sukarela_balance';

    await connection.query(
      `UPDATE savings_accounts SET ${updateField} = ${updateField} + ? WHERE member_id = ?`,
      [amount, memberId]
    );

    // Commit transaction
    await connection.commit();

    // Log action
    await logAudit(req.user.id, 'DEPOSIT_SAVINGS', 'savings_transactions', txResult.insertId, null, { memberId, savingType, amount, transactionDate });

    res.status(201).json({
      status: 'success',
      message: `Setoran simpanan ${savingType} sebesar Rp ${amount.toLocaleString('id-ID')} berhasil disimpan`,
      data: {
        transactionId: txResult.insertId,
        memberId,
        savingType,
        amount
      }
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
});

// 4. Withdraw voluntary savings (sukarela)
router.post('/withdraw', authenticateToken, requireRoles('admin', 'bendahara'), async (req, res, next) => {
  const connection = await db.getConnection();
  await connection.beginTransaction();

  try {
    const validatedData = withdrawSchema.parse(req.body);
    const { memberId, amount, transactionDate, notes } = validatedData;

    // Verify member exists and is active
    const [memberRows] = await connection.query('SELECT status, full_name FROM members WHERE id = ?', [memberId]);
    if (memberRows.length === 0) {
      throw new AppError('Anggota tidak ditemukan', 404);
    }
    if (memberRows[0].status !== 'aktif') {
      throw new AppError('Transaksi ditolak. Anggota dalam status nonaktif', 400);
    }

    // Verify savings account balance
    const [accountRows] = await connection.query('SELECT sukarela_balance FROM savings_accounts WHERE member_id = ?', [memberId]);
    if (accountRows.length === 0) {
      throw new AppError('Rekening simpanan anggota tidak ditemukan', 404);
    }
    const currentSukarela = accountRows[0].sukarela_balance;

    // Business Rules: Min balance Rp 20.000 must remain
    if (currentSukarela - amount < 20000) {
      throw new AppError(`Transaksi ditolak. Saldo tabungan sukarela saat ini Rp ${currentSukarela.toLocaleString('id-ID')}. Minimal saldo mengendap setelah penarikan adalah Rp 20.000`, 400);
    }

    // Insert withdrawal transaction
    const [txResult] = await connection.query(
      `INSERT INTO savings_transactions (member_id, transaction_type, saving_type, amount, transaction_date, notes, created_by)
       VALUES (?, 'withdrawal', 'sukarela', ?, ?, ?, ?)`,
      [memberId, amount, transactionDate, notes || 'Penarikan simpanan sukarela', req.user.id]
    );

    // Update account balance
    await connection.query(
      'UPDATE savings_accounts SET sukarela_balance = sukarela_balance - ? WHERE member_id = ?',
      [amount, memberId]
    );

    // Commit transaction
    await connection.commit();

    // Log action
    await logAudit(req.user.id, 'WITHDRAW_SAVINGS', 'savings_transactions', txResult.insertId, null, { memberId, amount, transactionDate });

    res.status(200).json({
      status: 'success',
      message: `Penarikan simpanan sukarela sebesar Rp ${amount.toLocaleString('id-ID')} berhasil diproses`,
      data: {
        transactionId: txResult.insertId,
        memberId,
        amount,
        remainingBalance: currentSukarela - amount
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
