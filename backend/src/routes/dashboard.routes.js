const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

// GET /api/dashboard/summary
router.get('/summary', authenticateToken, async (req, res, next) => {
  try {
    let memberConstraint = '';
    let savingConstraint = '';
    let loanConstraint = '';
    const queryParams = [];

    // If logged in as a normal member, they should only see their own metrics!
    if (req.user.role === 'anggota') {
      const [members] = await db.query('SELECT id FROM members WHERE user_id = ?', [req.user.id]);
      if (members.length === 0) {
        return next(new AppError('Data keanggotaan Anda tidak ditemukan', 404));
      }
      const memberId = members[0].id;
      memberConstraint = ` AND id = ${memberId}`;
      savingConstraint = ` WHERE member_id = ${memberId}`;
      loanConstraint = ` AND member_id = ${memberId}`;
    }

    // 1. Total Members (If admin/pengurus, count all active members, if normal member, always 1)
    const [memberRows] = await db.query(
      `SELECT COUNT(*) as total FROM members WHERE status = 'aktif' ${memberConstraint}`
    );
    const totalMembers = memberRows[0].total;

    // 2. Savings Reserves
    const [savingsRows] = await db.query(
      `SELECT SUM(pokok_balance) as total_pokok,
              SUM(wajib_balance) as total_wajib,
              SUM(sukarela_balance) as total_sukarela
       FROM savings_accounts ${savingConstraint}`
    );
    const totalPokok = parseFloat(savingsRows[0].total_pokok || '0');
    const totalWajib = parseFloat(savingsRows[0].total_wajib || '0');
    const totalSukarela = parseFloat(savingsRows[0].total_sukarela || '0');
    const grandTotalSavings = totalPokok + totalWajib + totalSukarela;

    // 3. Active Outstanding Loans
    const [loanRows] = await db.query(
      `SELECT COUNT(*) as count, SUM(amount) as total_amount 
       FROM loans 
       WHERE status IN ('disbursed', 'defaulted') ${loanConstraint}`
    );
    const activeLoansCount = loanRows[0].count || 0;
    const activeLoansAmount = parseFloat(loanRows[0].total_amount || '0');

    // 4. Repayments/Installments due this current month
    const [installmentRows] = await db.query(
      `SELECT SUM(li.total_amount) as total_due,
              SUM(li.paid_amount) as total_collected
       FROM loan_installments li
       JOIN loans l ON li.loan_id = l.id
       WHERE YEAR(li.due_date) = YEAR(CURRENT_DATE) 
         AND MONTH(li.due_date) = MONTH(CURRENT_DATE)
         ${loanConstraint ? 'AND l.member_id = ' + loanConstraint.split('= ')[1] : ''}`
    );
    const totalDueThisMonth = parseFloat(installmentRows[0].total_due || '0');
    const totalCollectedThisMonth = parseFloat(installmentRows[0].total_collected || '0');

    // 5. Overdue / Defaulted Loans
    const [overdueRows] = await db.query(
      `SELECT COUNT(DISTINCT l.id) as count 
       FROM loans l
       JOIN loan_installments li ON l.id = li.loan_id
       WHERE li.status != 'lunas' 
         AND li.due_date < CURRENT_DATE 
         ${loanConstraint ? 'AND l.member_id = ' + loanConstraint.split('= ')[1] : ''}`
    );
    const overdueLoansCount = overdueRows[0].count || 0;

    // 6. Estimated SHU (Accumulated interest payments + late fee collections so far for the current year)
    // The cooperative earns surplus from loan interest collected + penalties collected
    let shuQuery = `
      SELECT SUM(lp.penalty_paid) as total_penalties_collected,
             SUM(lp.amount_paid * (li.interest_amount / li.total_amount)) as total_interest_collected
      FROM loan_payments lp
      JOIN loan_installments li ON lp.installment_id = li.id
      JOIN loans l ON li.loan_id = l.id
      WHERE YEAR(lp.payment_date) = YEAR(CURRENT_DATE)
        ${loanConstraint ? 'AND l.member_id = ' + loanConstraint.split('= ')[1] : ''}
    `;
    const [shuRows] = await db.query(shuQuery);
    const totalPenalties = parseFloat(shuRows[0].total_penalties_collected || '0');
    const totalInterest = parseFloat(shuRows[0].total_interest_collected || '0');
    const estimatedShu = Math.round(totalInterest + totalPenalties);

    // 7. Recent Transactions (mix of savings & payments for audit timeline)
    let recentSavingsQuery = `
      SELECT 'simpanan' as tx_type, st.transaction_type as action, st.saving_type as detail, 
             st.amount, st.transaction_date as date, m.full_name
      FROM savings_transactions st
      JOIN members m ON st.member_id = m.id
      WHERE 1=1 ${loanConstraint ? 'AND st.member_id = ' + loanConstraint.split('= ')[1] : ''}
      ORDER BY st.id DESC LIMIT 5
    `;
    const [recentSavings] = await db.query(recentSavingsQuery);

    res.status(200).json({
      status: 'success',
      data: {
        summary: {
          totalMembers,
          savings: {
            pokok: totalPokok,
            wajib: totalWajib,
            sukarela: totalSukarela,
            total: grandTotalSavings
          },
          loans: {
            activeCount: activeLoansCount,
            activeOutstandingAmount: activeLoansAmount,
            overdueCount: overdueLoansCount
          },
          collections: {
            dueThisMonth: totalDueThisMonth,
            collectedThisMonth: totalCollectedThisMonth
          },
          estimatedShu
        },
        recentTransactions: recentSavings
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
