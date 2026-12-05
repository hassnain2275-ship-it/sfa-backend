const pool = require('../db');
const TZ = process.env.REPORT_TZ || 'Asia/Karachi';

// Has this employee checked in today? Orders and expenses booked online need it.
// Set REQUIRE_CHECKIN=off in .env to switch the rule off.
async function hasCheckedInToday(userId) {
  if (String(process.env.REQUIRE_CHECKIN || 'on').toLowerCase() !== 'on') return true;
  const { rows } = await pool.query(
    `SELECT 1 FROM attendance
      WHERE user_id = $1 AND (marked_at AT TIME ZONE $2)::date = (NOW() AT TIME ZONE $2)::date
      LIMIT 1`, [userId, TZ]);
  return rows.length > 0;
}

const CHECKIN_REQUIRED_MESSAGE = 'Please check in first (Attendance) before booking orders or expenses.';
module.exports = { hasCheckedInToday, CHECKIN_REQUIRED_MESSAGE };