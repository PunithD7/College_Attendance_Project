require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./db');

async function main() {
  const studentHash = await bcrypt.hash('Student@123', 12);
  const lecturerHash = await bcrypt.hash('Lecturer@123', 12);

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    await conn.execute(
      `INSERT INTO users (user_code, full_name, role, password_hash, course, semester, guardian_phone)
       VALUES ('STU001','Demo Student','student',?,'BCA',3,'9000000000')
       ON DUPLICATE KEY UPDATE full_name=VALUES(full_name)`,
      [studentHash]
    );
    await conn.execute(
      `INSERT INTO users (user_code, full_name, role, password_hash)
       VALUES ('LEC001','Demo Lecturer','lecturer',?)
       ON DUPLICATE KEY UPDATE full_name=VALUES(full_name)`,
      [lecturerHash]
    );

    const [[student]] = await conn.query("SELECT id FROM users WHERE user_code='STU001'");
    const [[lecturer]] = await conn.query("SELECT id FROM users WHERE user_code='LEC001'");

    await conn.execute(
      `INSERT INTO subjects (subject_code, subject_name, semester, lecturer_id)
       VALUES ('BCA301','Data Structures',3,?)
       ON DUPLICATE KEY UPDATE subject_name=VALUES(subject_name), lecturer_id=VALUES(lecturer_id)`,
      [lecturer.id]
    );
    const [[subject]] = await conn.query("SELECT id FROM subjects WHERE subject_code='BCA301'");
    await conn.execute(
      `INSERT IGNORE INTO subject_students (subject_id, student_id) VALUES (?,?)`,
      [subject.id, student.id]
    );

    await conn.commit();
    console.log('Demo accounts created: STU001 / Student@123 and LEC001 / Lecturer@123');
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
    await db.end();
  }
}
main().catch(err => { console.error(err); process.exit(1); });
