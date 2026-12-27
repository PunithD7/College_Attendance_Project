const db = require('../db');

/**
 * Demo-only notification logger.
 * This deliberately does not send real SMS/WhatsApp messages.
 * Integrate an approved provider here on the server side after credentials,
 * consent, and delivery handling have been configured.
 */
async function notifyGuardian({ studentId, attendanceRecordId, studentName, guardianPhone, subjectName, date }) {
  const message = `College attendance alert: ${studentName} was marked absent for ${subjectName} on ${date}. Please contact the college if needed.`;
  await db.execute(
    `INSERT INTO notification_log
      (student_id, attendance_record_id, channel, recipient, status, message_text)
     VALUES (?, ?, 'demo', ?, 'demo_only', ?)`,
    [studentId, attendanceRecordId, guardianPhone || null, message]
  );
  return { mode: 'demo_only', message };
}

module.exports = { notifyGuardian };
