const db = require('../config/db');

/**
 * Log an action in the database audit log.
 * @param {number|null} userId ID of user performing the action
 * @param {string} action Description of action (e.g., 'CREATE_MEMBER', 'APPROVE_LOAN')
 * @param {string|null} tableName Target table name
 * @param {number|null} recordId ID of target record
 * @param {object|null} oldValues Previous values before update
 * @param {object|null} newValues Current values after update/create
 * @param {string|null} ipAddress IP address of client
 */
const logAudit = async (userId, action, tableName = null, recordId = null, oldValues = null, newValues = null, ipAddress = null) => {
  try {
    const sql = `
      INSERT INTO audit_logs (user_id, action, table_name, record_id, old_values, new_values, ip_address)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    await db.query(sql, [
      userId,
      action,
      tableName,
      recordId,
      oldValues ? JSON.stringify(oldValues) : null,
      newValues ? JSON.stringify(newValues) : null,
      ipAddress
    ]);
  } catch (error) {
    console.error('FAILED TO LOG AUDIT:', error);
  }
};

module.exports = {
  logAudit
};
