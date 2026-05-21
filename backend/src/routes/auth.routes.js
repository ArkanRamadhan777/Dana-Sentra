const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const db = require('../config/db');
const { AppError } = require('../middleware/errorHandler');
const { authenticateToken } = require('../middleware/auth');
const { logAudit } = require('../utils/auditLogger');

// JWT configuration
const JWT_SECRET = process.env.JWT_SECRET || 'dana_sentra_super_secure_secret_key_2026_memphis_style';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

// Zod Validation Schemas
const registerSchema = z.object({
  name: z.string().min(1, 'Nama wajib diisi'),
  email: z.string().email('Format email tidak valid'),
  password: z.string().min(8, 'Password minimal 8 karakter'),
  confirmPassword: z.string().min(8, 'Konfirmasi password wajib diisi'),
  role: z.enum(['admin', 'pengurus', 'bendahara', 'anggota']).default('anggota')
}).refine((data) => data.password === data.confirmPassword, {
  message: "Konfirmasi password harus sama dengan password",
  path: ["confirmPassword"]
});

const loginSchema = z.object({
  email: z.string().email('Format email tidak valid'),
  password: z.string().min(1, 'Password wajib diisi')
});

// Register Endpoint
router.post('/register', async (req, res, next) => {
  try {
    const validatedData = registerSchema.parse(req.body);
    const { name, email, password, role } = validatedData;

    // Check if email already exists
    const [existingUsers] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existingUsers.length > 0) {
      return next(new AppError('Email sudah terdaftar', 400));
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Insert user
    const [result] = await db.query(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [name, email, hashedPassword, role]
    );

    const userId = result.insertId;

    // Log this action
    await logAudit(userId, 'REGISTER_USER', 'users', userId, null, { name, email, role }, req.ip);

    // Generate JWT token
    const token = jwt.sign({ id: userId, email, role }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN
    });

    res.status(201).json({
      status: 'success',
      message: 'Registrasi berhasil',
      token,
      user: {
        id: userId,
        name,
        email,
        role
      }
    });
  } catch (error) {
    next(error);
  }
});

// Login Endpoint
router.post('/login', async (req, res, next) => {
  try {
    const validatedData = loginSchema.parse(req.body);
    const { email, password } = validatedData;

    // Find user
    const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    if (users.length === 0) {
      return next(new AppError('Email atau password salah', 401));
    }

    const user = users[0];

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return next(new AppError('Email atau password salah', 401));
    }

    // Log the successful login
    await logAudit(user.id, 'LOGIN_USER', 'users', user.id, null, null, req.ip);

    // Generate JWT token
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN
    });

    // Check if user is linked to a member
    let memberId = null;
    let memberNumber = null;
    let memberStatus = null;
    if (user.role === 'anggota') {
      const [members] = await db.query('SELECT id, member_number, status FROM members WHERE user_id = ?', [user.id]);
      if (members.length > 0) {
        memberId = members[0].id;
        memberNumber = members[0].member_number;
        memberStatus = members[0].status;
      }
    }

    res.status(200).json({
      status: 'success',
      message: 'Login berhasil',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        memberId,
        memberNumber,
        memberStatus
      }
    });
  } catch (error) {
    next(error);
  }
});

// Get Current User Profile
router.get('/me', authenticateToken, async (req, res, next) => {
  try {
    let memberInfo = null;
    
    if (req.user.role === 'anggota') {
      const [members] = await db.query('SELECT * FROM members WHERE user_id = ?', [req.user.id]);
      if (members.length > 0) {
        memberInfo = members[0];
      }
    }

    res.status(200).json({
      status: 'success',
      user: {
        id: req.user.id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        member: memberInfo
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
