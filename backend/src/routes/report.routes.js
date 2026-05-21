const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, requireRoles } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

// Middleware to restrict reports to administrative roles only
const requireStaff = requireRoles('admin', 'pengurus', 'bendahara');

// 1. Savings Ledger Report
router.get('/savings', authenticateToken, requireStaff, async (req, res, next) => {
  try {
    const { startDate, endDate, savingType, transactionType } = req.query;
    
    let query = `
      SELECT st.*, m.full_name, m.member_number, u.name as operator_name
      FROM savings_transactions st
      JOIN members m ON st.member_id = m.id
      JOIN users u ON st.created_by = u.id
      WHERE 1=1
    `;
    const queryParams = [];

    if (startDate) {
      query += ' AND st.transaction_date >= ?';
      queryParams.push(startDate);
    }
    if (endDate) {
      query += ' AND st.transaction_date <= ?';
      queryParams.push(endDate);
    }
    if (savingType) {
      query += ' AND st.saving_type = ?';
      queryParams.push(savingType);
    }
    if (transactionType) {
      query += ' AND st.transaction_type = ?';
      queryParams.push(transactionType);
    }

    query += ' ORDER BY st.transaction_date DESC, st.id DESC';

    const [rows] = await db.query(query, queryParams);

    res.status(200).json({
      status: 'success',
      data: rows
    });
  } catch (error) {
    next(error);
  }
});

// 2. Loans Disbursement Report
router.get('/loans', authenticateToken, requireStaff, async (req, res, next) => {
  try {
    const { startDate, endDate, status } = req.query;

    let query = `
      SELECT l.*, m.full_name, m.member_number, u.name as operator_name
      FROM loans l
      JOIN members m ON l.member_id = m.id
      JOIN users u ON l.created_by = u.id
      WHERE 1=1
    `;
    const queryParams = [];

    if (startDate) {
      query += ' AND l.applied_date >= ?';
      queryParams.push(startDate);
    }
    if (endDate) {
      query += ' AND l.applied_date <= ?';
      queryParams.push(endDate);
    }
    if (status) {
      query += ' AND l.status = ?';
      queryParams.push(status);
    }

    query += ' ORDER BY l.applied_date DESC, l.id DESC';

    const [rows] = await db.query(query, queryParams);

    res.status(200).json({
      status: 'success',
      data: rows
    });
  } catch (error) {
    next(error);
  }
});

// 3. Collections & Payments Report
router.get('/payments', authenticateToken, requireStaff, async (req, res, next) => {
  try {
    const { startDate, endDate, paymentMethod } = req.query;

    let query = `
      SELECT lp.*, li.installment_number, li.due_date, l.amount as original_loan,
             m.full_name, m.member_number, u.name as operator_name
      FROM loan_payments lp
      JOIN loan_installments li ON lp.installment_id = li.id
      JOIN loans l ON li.loan_id = l.id
      JOIN members m ON l.member_id = m.id
      JOIN users u ON lp.processed_by = u.id
      WHERE 1=1
    `;
    const queryParams = [];

    if (startDate) {
      query += ' AND lp.payment_date >= ?';
      queryParams.push(startDate);
    }
    if (endDate) {
      query += ' AND lp.payment_date <= ?';
      queryParams.push(endDate);
    }
    if (paymentMethod) {
      query += ' AND lp.payment_method = ?';
      queryParams.push(paymentMethod);
    }

    query += ' ORDER BY lp.payment_date DESC, lp.id DESC';

    const [rows] = await db.query(query, queryParams);

    res.status(200).json({
      status: 'success',
      data: rows
    });
  } catch (error) {
    next(error);
  }
});

// 4. Overdue Penalties Audit Report
router.get('/penalties', authenticateToken, requireStaff, async (req, res, next) => {
  try {
    const { startDate, endDate, status } = req.query;

    let query = `
      SELECT p.*, li.installment_number, li.due_date, l.id as loan_id,
             m.full_name, m.member_number
      FROM penalties p
      JOIN loan_installments li ON p.installment_id = li.id
      JOIN loans l ON li.loan_id = l.id
      JOIN members m ON l.member_id = m.id
      WHERE 1=1
    `;
    const queryParams = [];

    if (startDate) {
      query += ' AND p.calculation_date >= ?';
      queryParams.push(startDate);
    }
    if (endDate) {
      query += ' AND p.calculation_date <= ?';
      queryParams.push(endDate);
    }
    if (status) {
      query += ' AND p.status = ?';
      queryParams.push(status);
    }

    query += ' ORDER BY p.calculation_date DESC';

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
