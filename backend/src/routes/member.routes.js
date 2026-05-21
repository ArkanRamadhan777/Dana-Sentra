const express = require('express');
const router = express.Router();
const { z } = require('zod');
const db = require('../config/db');
const { AppError } = require('../middleware/errorHandler');
const { authenticateToken, requireRoles } = require('../middleware/auth');
const { logAudit } = require('../utils/auditLogger');

// Zod validation for creating/updating members
const memberSchema = z.object({
  fullName: z.string().min(1, 'Nama lengkap wajib diisi'),
  nik: z.string().length(16, 'NIK harus 16 digit angka').regex(/^\d+$/, 'NIK hanya boleh berisi angka'),
  address: z.string().min(1, 'Alamat wajib diisi'),
  phone: z.string().min(10, 'Nomor HP minimal 10 digit').max(15, 'Nomor HP maksimal 15 digit'),
  email: z.string().email('Format email tidak valid').optional().nullable().or(z.literal('')),
  joinedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal bergabung harus YYYY-MM-DD'),
  status: z.enum(['aktif', 'nonaktif']).default('aktif'),
  userId: z.number().optional().nullable() // link to web user account if exists
});

// 1. Get Members List (Search, Filter status, Pagination)
router.get('/', authenticateToken, requireRoles('admin', 'pengurus', 'bendahara'), async (req, res, next) => {
  try {
    const page = parseInt(req.query.page || '1');
    const limit = parseInt(req.query.limit || '10');
    const search = req.query.search || '';
    const status = req.query.status || ''; // 'aktif', 'nonaktif', or all

    const offset = (page - 1) * limit;

    let query = 'SELECT m.*, sa.pokok_balance, sa.wajib_balance, sa.sukarela_balance FROM members m LEFT JOIN savings_accounts sa ON m.id = sa.member_id WHERE 1=1';
    const queryParams = [];

    if (search) {
      query += ' AND (m.full_name LIKE ? OR m.member_number LIKE ? OR m.nik LIKE ? OR m.phone LIKE ?)';
      const searchVal = `%${search}%`;
      queryParams.push(searchVal, searchVal, searchVal, searchVal);
    }

    if (status) {
      query += ' AND m.status = ?';
      queryParams.push(status);
    }

    // Get count for pagination
    let countQuery = query.replace('m.*, sa.pokok_balance, sa.wajib_balance, sa.sukarela_balance', 'COUNT(*) as total');
    // For pagination count, remove the LEFT JOIN to optimize if needed, but keeping it is fine as well
    const [countRows] = await db.query(countQuery, queryParams);
    const total = countRows[0].total;

    // Add order and limits
    query += ' ORDER BY m.member_number DESC LIMIT ? OFFSET ?';
    queryParams.push(limit, offset);

    const [members] = await db.query(query, queryParams);

    res.status(200).json({
      status: 'success',
      data: members,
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

// 2. Get Member Details (Includes calculated length of membership in months)
router.get('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;

    // Check permissions: Anggota can only view their own details
    if (req.user.role === 'anggota') {
      const [ownMember] = await db.query('SELECT id FROM members WHERE user_id = ?', [req.user.id]);
      if (ownMember.length === 0 || ownMember[0].id !== parseInt(id)) {
        return next(new AppError('Anda tidak memiliki izin untuk melihat detail anggota lain', 403));
      }
    }

    const query = `
      SELECT m.*, 
             sa.pokok_balance, sa.wajib_balance, sa.sukarela_balance,
             PERIOD_DIFF(EXTRACT(YEAR_MONTH FROM CURRENT_DATE), EXTRACT(YEAR_MONTH FROM m.joined_date)) AS membership_months
      FROM members m
      LEFT JOIN savings_accounts sa ON m.id = sa.member_id
      WHERE m.id = ?
    `;
    const [rows] = await db.query(query, [id]);

    if (rows.length === 0) {
      return next(new AppError('Anggota tidak ditemukan', 404));
    }

    // Format membership length text
    const member = rows[0];
    const months = member.membership_months || 0;
    if (months >= 12) {
      const years = Math.floor(months / 12);
      const remainingMonths = months % 12;
      member.membership_period = `${years} Tahun ${remainingMonths} Bulan`;
    } else {
      member.membership_period = `${months} Bulan`;
    }
    member.membership_months_count = months;

    res.status(200).json({
      status: 'success',
      data: member
    });
  } catch (error) {
    next(error);
  }
});

// Helper: Generate Automatic Member Number (DS-0001, DS-0002, etc.)
const generateMemberNumber = async () => {
  const [rows] = await db.query('SELECT member_number FROM members ORDER BY id DESC LIMIT 1');
  if (rows.length === 0) {
    return 'DS-0001';
  }
  
  const lastNumber = rows[0].member_number;
  const numPart = parseInt(lastNumber.split('-')[1]);
  const nextNum = numPart + 1;
  return `DS-${String(nextNum).padStart(4, '0')}`;
};

// 3. Create Member (With transaction)
router.post('/', authenticateToken, requireRoles('admin', 'pengurus'), async (req, res, next) => {
  const connection = await db.getConnection();
  await connection.beginTransaction();

  try {
    const validatedData = memberSchema.parse(req.body);
    const { fullName, nik, address, phone, email, joinedDate, userId } = validatedData;

    // Check duplicate NIK
    const [duplicateNik] = await connection.query('SELECT id FROM members WHERE nik = ?', [nik]);
    if (duplicateNik.length > 0) {
      throw new AppError('NIK sudah terdaftar', 400);
    }

    // Auto-generate member number
    const memberNumber = await generateMemberNumber();

    // Insert Member record
    const [memberResult] = await connection.query(
      `INSERT INTO members (user_id, member_number, full_name, nik, address, phone, email, joined_date, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'aktif')`,
      [userId || null, memberNumber, fullName, nik, address, phone, email || null, joinedDate]
    );

    const memberId = memberResult.insertId;

    // Initialize Savings Account for this member
    await connection.query(
      'INSERT INTO savings_accounts (member_id, pokok_balance, wajib_balance, sukarela_balance) VALUES (?, 0, 0, 0)',
      [memberId]
    );

    // Commit Transaction
    await connection.commit();

    // Log action
    await logAudit(req.user.id, 'CREATE_MEMBER', 'members', memberId, null, { memberNumber, fullName, nik });

    res.status(201).json({
      status: 'success',
      message: 'Anggota berhasil ditambahkan',
      data: {
        id: memberId,
        memberNumber,
        fullName,
        nik,
        status: 'aktif'
      }
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
});

// 4. Update Member Details
router.put('/:id', authenticateToken, requireRoles('admin', 'pengurus'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const validatedData = memberSchema.parse(req.body);
    const { fullName, nik, address, phone, email, joinedDate, status, userId } = validatedData;

    // Check if member exists
    const [existingMember] = await db.query('SELECT * FROM members WHERE id = ?', [id]);
    if (existingMember.length === 0) {
      return next(new AppError('Anggota tidak ditemukan', 404));
    }

    // Check duplicate NIK (excluding current member)
    const [duplicateNik] = await db.query('SELECT id FROM members WHERE nik = ? AND id != ?', [nik, id]);
    if (duplicateNik.length > 0) {
      return next(new AppError('NIK sudah terdaftar pada anggota lain', 400));
    }

    // Update details
    await db.query(
      `UPDATE members 
       SET user_id = ?, full_name = ?, nik = ?, address = ?, phone = ?, email = ?, joined_date = ?, status = ?
       WHERE id = ?`,
      [userId || null, fullName, nik, address, phone, email || null, joinedDate, status, id]
    );

    // Log action
    await logAudit(req.user.id, 'UPDATE_MEMBER', 'members', id, existingMember[0], validatedData);

    res.status(200).json({
      status: 'success',
      message: 'Data anggota berhasil diperbarui',
      data: {
        id,
        fullName,
        nik,
        status
      }
    });
  } catch (error) {
    next(error);
  }
});

// 5. Change Member Status (Activate / Deactivate)
router.patch('/:id/status', authenticateToken, requireRoles('admin', 'pengurus'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['aktif', 'nonaktif'].includes(status)) {
      return next(new AppError('Status tidak valid', 400));
    }

    // Fetch existing member
    const [existingMember] = await db.query('SELECT status, full_name, member_number FROM members WHERE id = ?', [id]);
    if (existingMember.length === 0) {
      return next(new AppError('Anggota tidak ditemukan', 404));
    }

    // Update status
    await db.query('UPDATE members SET status = ? WHERE id = ?', [status, id]);

    // Log action
    await logAudit(req.user.id, 'CHANGE_MEMBER_STATUS', 'members', id, { status: existingMember[0].status }, { status });

    res.status(200).json({
      status: 'success',
      message: `Status anggota ${existingMember[0].full_name} (${existingMember[0].member_number}) berhasil diubah menjadi ${status}`
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
