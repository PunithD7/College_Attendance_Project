
require('dotenv').config();

const readline = require('readline/promises');
const { stdin: input, stdout: output } = require('process');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const db = require('./db');

async function askRequired(rl, prompt, maxLength) {
  const value = (await rl.question(prompt)).trim();
  if (!value || value.length > maxLength) {
    throw new Error(`Enter a value between 1 and ${maxLength} characters.`);
  }
  return value;
}

async function collectAccounts(rl) {
  const countValue = await askRequired(rl, 'Number of student accounts to create (1-100): ', 3);
  const studentCount = Number(countValue);
  if (!/^\d+$/.test(countValue) || !Number.isInteger(studentCount) ||
      studentCount < 1 || studentCount > 100) {
    throw new Error('Student count must be a whole number from 1 to 100.');
  }

  const accounts = [];
  const usedCodes = new Set();
  async function addAccount(role, promptLabel) {
    const userCode = await askRequired(rl, `${promptLabel} login ID (max 30 characters): `, 30);
    const normalizedCode = userCode.toLocaleLowerCase();
    if (['stu001', 'lec001'].includes(normalizedCode)) {
      throw new Error('STU001 and LEC001 are reserved for the demo accounts.');
    }
    if (usedCodes.has(normalizedCode)) {
      throw new Error(`The login ID ${userCode} was entered more than once.`);
    }
    usedCodes.add(normalizedCode);
    const fullName = await askRequired(rl, `${promptLabel} full name (max 120 characters): `, 120);
    accounts.push({ userCode, fullName, role });
  }

  for (let index = 1; index <= studentCount; index += 1) {
    await addAccount('student', `Student ${index}`);
  }
  await addAccount('lecturer', 'Lecturer');
  return accounts;
}

async function main() {
  const rl = readline.createInterface({ input, output });
  const prepared = [];

  try {
    console.log('\nCollege account setup');
    console.log('Cryptography - Semester 5\n');

    const accounts = await collectAccounts(rl);
    for (const account of accounts) {
      let password = '';

      while (!password) {
        password = await rl.question(
          `Enter password for ${account.userCode}: `
        );
        if (!password) console.log('Password cannot be empty.');
      }

      prepared.push({
        ...account,
        passwordHash: await bcrypt.hash(password, 12)
      });

      password = '';
    }

    const confirm = await rl.question(
      '\nUpdate accounts, create Cryptography, enroll all students and disable old demo logins? Type YES: '
    );

    if (confirm.trim() !== 'YES') {
      console.log('Cancelled. No changes made.');
      return;
    }

    const conn = await db.getConnection();

    try {
      await conn.beginTransaction();

      // Check for account ID conflicts.
      for (const account of prepared) {
        const [existing] = await conn.execute(
          'SELECT id, role FROM users WHERE user_code=? FOR UPDATE',
          [account.userCode]
        );

        if (existing.length && existing[0].role !== account.role) {
          throw new Error(
            `Login ID ${account.userCode} already has a different role.`
          );
        }
      }

      // Find old demo accounts.
      const [[demoStudent]] = await conn.execute(
        "SELECT id FROM users WHERE user_code='STU001' AND role='student'"
      );

      const [[demoLecturer]] = await conn.execute(
        "SELECT id FROM users WHERE user_code='LEC001' AND role='lecturer'"
      );

      // Add or update the supplied student and lecturer accounts.
      for (const account of prepared) {
        const [existing] = await conn.execute(
          'SELECT id FROM users WHERE user_code=?',
          [account.userCode]
        );

        if (existing.length) {
          await conn.execute(
            'UPDATE users SET full_name=?, password_hash=? WHERE id=?',
            [
              account.fullName,
              account.passwordHash,
              existing[0].id
            ]
          );
        } else {
          await conn.execute(
            `INSERT INTO users
             (user_code, full_name, role, password_hash)
             VALUES (?, ?, ?, ?)`,
            [
              account.userCode,
              account.fullName,
              account.role,
              account.passwordHash
            ]
          );
        }
      }

      const lecturerAccount = prepared.find(account => account.role === 'lecturer');
      const [[lecturer]] = await conn.execute(
        'SELECT id FROM users WHERE user_code=? AND role=?',
        [lecturerAccount.userCode, lecturerAccount.role]
      );
      if (!lecturer) throw new Error('Could not find the lecturer account after saving it.');

      // Transfer any old demo lecturer subjects to the supplied lecturer.
      if (demoLecturer) {
        await conn.execute(
          'UPDATE subjects SET lecturer_id=? WHERE lecturer_id=?',
          [lecturer.id, demoLecturer.id]
        );
      }

      // Create or update Cryptography (Semester 5).
      await conn.execute(
        `INSERT INTO subjects
         (subject_code, subject_name, semester, lecturer_id)
         VALUES ('CRYPTO101', 'Cryptography', 5, ?)
         ON DUPLICATE KEY UPDATE
         subject_name=VALUES(subject_name),
         semester=VALUES(semester),
         lecturer_id=VALUES(lecturer_id)`,
        [lecturer.id]
      );

      const [[subject]] = await conn.execute(
        "SELECT id FROM subjects WHERE subject_code='CRYPTO101'"
      );

      // Enroll all supplied students in Cryptography.
      for (const student of accounts.filter(a => a.role === 'student')) {
        const [[studentRow]] = await conn.execute(
          "SELECT id FROM users WHERE user_code=? AND role='student'",
          [student.userCode]
        );

        await conn.execute(
          `INSERT IGNORE INTO subject_students
           (subject_id, student_id)
           VALUES (?, ?)`,
          [subject.id, studentRow.id]
        );
      }

      // Disable old demo logins WITHOUT deleting their records.
      if (demoStudent) {
        const randomPassword = crypto.randomBytes(32).toString('hex');
        const disabledHash = await bcrypt.hash(randomPassword, 12);

        await conn.execute(
          'UPDATE users SET password_hash=? WHERE id=?',
          [disabledHash, demoStudent.id]
        );
      }

      if (demoLecturer) {
        const randomPassword = crypto.randomBytes(32).toString('hex');
        const disabledHash = await bcrypt.hash(randomPassword, 12);

        await conn.execute(
          'UPDATE users SET password_hash=? WHERE id=?',
          [disabledHash, demoLecturer.id]
        );
      }

      await conn.commit();

      const students = prepared.filter(account => account.role === 'student');
      const lecturerName = prepared.find(account => account.role === 'lecturer').fullName;
      console.log('\nSUCCESS!');
      console.log(`${students.length} student accounts ready.`);
      console.log(`${lecturerName} lecturer account ready.`);
      console.log('Cryptography - Semester 5.');
      console.log(`All ${students.length} students enrolled.`);
      console.log('Old demo logins disabled.');
      console.log('Old attendance and marks history preserved.');

    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }

  } finally {
    rl.close();
    await db.end();
  }
}

main().catch(error => {
  console.error('\nSETUP STOPPED.');
  console.error(error.message);
  process.exitCode = 1;
});
