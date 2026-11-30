/*
 * Create (or reset) a dashboard admin account directly in the SFA database - no SAP needed.
 *
 *   cd backend
 *   node scripts/create_admin.js <email-or-login> <password> ["Full Name"]
 *
 * Use it to get into the web admin dashboard (/admin/) when the users table is empty or nobody has a password yet.
 * The password is stored as a bcrypt hash and never printed.
 */
const path = require('path');
try { require('dotenv').config({ path: path.join(__dirname, '..', '.env') }); } catch (_) {}
const bcrypt = require('bcrypt');
const pool = require('../src/db');

(async () => {
  const login = String(process.argv[2] || '').trim();
  const pw = String(process.argv[3] || '');
  const name = String(process.argv[4] || 'Administrator').trim();
  if (!login || pw.length < 6) {
    console.log('Usage: node scripts/create_admin.js <email-or-login> <password (6+ chars)> ["Full Name"]');
    process.exit(1);
  }
  try {
    const hash = await bcrypt.hash(pw, 10);
    const { rows } = await pool.query(
      'SELECT id FROM users WHERE LOWER(email) = LOWER($1) OR LOWER(sap_user_code) = LOWER($1) LIMIT 1', [login]);
    const hasActive = (await pool.query(
      `SELECT 1 FROM information_schema.columns WHERE table_name='users' AND column_name='is_active'`)).rows.length > 0;
    if (rows.length) {
      await pool.query(`UPDATE users SET password_hash = $1, role = 'admin'${hasActive ? ', is_active = TRUE' : ''} WHERE id = $2`,
        [hash, rows[0].id]);
      console.log('Updated existing account "' + login + '": password reset, role = admin.');
    } else {
      const email = login.includes('@') ? login : login.toLowerCase() + '@sfa.local';
      await pool.query(
        `INSERT INTO users (name, email, password_hash, role${hasActive ? ', is_active' : ''}) VALUES ($1,$2,$3,'admin'${hasActive ? ',TRUE' : ''})`,
        [name, email, hash]);
      console.log('Created admin account. Log in to the dashboard with:  ' + email);
    }
  } catch (e) {
    console.error('Could not create the admin:', e.message);
    process.exit(2);
  } finally {
    await pool.end();
  }
})();