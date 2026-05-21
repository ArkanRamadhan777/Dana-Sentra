const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { AppError } = require('./errorHandler');

require('dotenv').config();

const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return next(new AppError('Akses ditolak, token tidak tersedia', 401));
    }

    jwt.verify(token, process.env.JWT_SECRET || 'default_secret_key', async (err, decoded) => {
      if (err) {
        return next(new AppError('Token tidak valid atau kadaluarsa', 403));
      }

      // Fetch user from DB to verify they still exist and check latest info
      const [rows] = await db.query('SELECT id, name, email, role FROM users WHERE id = ?', [decoded.id]);
      
      if (rows.length === 0) {
        return next(new AppError('Pengguna tidak ditemukan', 404));
      }

      req.user = rows[0];
      
      // If user is a member, fetch their member details and attach to req.member
      if (req.user.role === 'anggota') {
        const [memberRows] = await db.query('SELECT id, member_number, status FROM members WHERE user_id = ?', [req.user.id]);
        if (memberRows.length > 0) {
          req.member = memberRows[0];
        }
      }

      next();
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Restrict access to specific roles
 * @param {...string} roles Valid role names ('admin', 'pengurus', 'bendahara', 'anggota')
 */
const requireRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Akses ditolak, silahkan login terlebih dahulu', 401));
    }

    if (!roles.includes(req.user.role)) {
      return next(new AppError('Anda tidak memiliki akses untuk tindakan ini', 403));
    }

    next();
  };
};

module.exports = {
  authenticateToken,
  requireRoles
};
