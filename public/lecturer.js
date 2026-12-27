
async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Request failed.');
  }

  return data;
}

let roster = [];

function setMessage(id, text, error = false) {
  const el = document.querySelector(id);
  el.textContent = text;
  el.classList.toggle('error', error);
}

function fillSubjects(subjects) {
  for (const id of ['#subject', '#marksSubject']) {
    const select = document.querySelector(id);
    select.replaceChildren();

    const blank = document.createElement('option');
    blank.value = '';
    blank.textContent = 'Select subject';
    select.appendChild(blank);

    subjects.forEach(s => {
      const option = document.createElement('option');
      option.value = s.id;
      option.textContent = s.subjectName;
      select.appendChild(option);
    });
  }
}

async function loadSubjects() {
  const me = await api('/api/me');

  if (me.user.role !== 'lecturer') {
    window.location.href = '/attendance.html';
    return;
  }

  const data = await api('/api/lecturer/subjects');
  fillSubjects(data.subjects);
}

document.querySelector('#classDate').value =
  new Date().toLocaleDateString('en-CA');


// LOAD STUDENT LIST

document.querySelector('#loadRosterBtn')
  .addEventListener('click', async () => {
    try {
      const subjectId = document.querySelector('#subject').value;

      if (!subjectId) {
        throw new Error('Choose a subject first.');
      }

      const data = await api(
        `/api/lecturer/roster?subjectId=${encodeURIComponent(subjectId)}`
      );

      roster = data.students;

      const tbody = document.querySelector('#rosterRows');
      tbody.replaceChildren();

      const studentSelect = document.querySelector('#studentId');
      studentSelect.replaceChildren();

      const blank = document.createElement('option');
      blank.value = '';
      blank.textContent = 'Select student';
      studentSelect.appendChild(blank);

      roster.forEach(s => {
        const tr = document.createElement('tr');

        const idCell = document.createElement('td');
        idCell.textContent = s.userCode;
        tr.appendChild(idCell);

        const nameCell = document.createElement('td');
        nameCell.textContent = s.fullName;
        tr.appendChild(nameCell);

        const td = document.createElement('td');
        const select = document.createElement('select');

        select.dataset.studentId = s.studentId;

        [['present', 'Present'], ['absent', 'Absent']]
          .forEach(([value, label]) => {
            const opt = document.createElement('option');
            opt.value = value;
            opt.textContent = label;
            select.appendChild(opt);
          });

        // Default attendance: Present
        select.value = 'present';

        td.appendChild(select);
        tr.appendChild(td);
        tbody.appendChild(tr);

        const option = document.createElement('option');
        option.value = s.studentId;
        option.textContent = `${s.fullName} (${s.userCode})`;
        studentSelect.appendChild(option);
      });

      if (!roster.length) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');

        td.colSpan = 3;
        td.textContent = 'No students assigned to this subject.';

        tr.appendChild(td);
        tbody.appendChild(tr);
      }

      document.querySelector('#studentSearch').value = '';

      setMessage('#attendanceMessage',
        `Loaded ${roster.length} students. All marked Present by default.`);

    } catch (e) {
      setMessage('#attendanceMessage', e.message, true);
    }
  });


// MARK EVERYONE PRESENT

document.querySelector('#allPresentBtn')
  .addEventListener('click', () => {
    document.querySelectorAll(
      '#rosterRows select[data-student-id]'
    ).forEach(select => {
      select.value = 'present';
    });

    setMessage('#attendanceMessage',
      'All students marked Present.');
  });


// MARK EVERYONE ABSENT

document.querySelector('#allAbsentBtn')
  .addEventListener('click', () => {
    document.querySelectorAll(
      '#rosterRows select[data-student-id]'
    ).forEach(select => {
      select.value = 'absent';
    });

    setMessage('#attendanceMessage',
      'All students marked Absent.');
  });


// SEARCH STUDENTS

document.querySelector('#studentSearch')
  .addEventListener('input', event => {
    const search = event.target.value.toLowerCase().trim();

    document.querySelectorAll('#rosterRows tr').forEach(row => {
      const text = row.textContent.toLowerCase();

      row.hidden = !text.includes(search);
    });
  });


// SUBMIT ATTENDANCE

document.querySelector('#attendanceForm')
  .addEventListener('submit', async event => {
    event.preventDefault();

    try {
      const subjectId =
        document.querySelector('#subject').value;

      const classDate =
        document.querySelector('#classDate').value;

      const records = [
        ...document.querySelectorAll(
          '#rosterRows select[data-student-id]'
        )
      ].map(s => ({
        studentId: Number(s.dataset.studentId),
        status: s.value
      }));

      if (!records.length) {
        throw new Error('Load the student list first.');
      }

      const data = await api('/api/lecturer/attendance', {
        method: 'POST',
        body: JSON.stringify({
          subjectId: Number(subjectId),
          classDate,
          records
        })
      });

      setMessage('#attendanceMessage', data.message);

    } catch (e) {
      setMessage('#attendanceMessage', e.message, true);
    }
  });


// SAVE INTERNAL MARKS

document.querySelector('#marksForm')
  .addEventListener('submit', async event => {
    event.preventDefault();

    try {
      const data = await api('/api/lecturer/marks', {
        method: 'POST',
        body: JSON.stringify({
          subjectId: Number(
            document.querySelector('#marksSubject').value
          ),
          studentId: Number(
            document.querySelector('#studentId').value
          ),
          assessmentName:
            document.querySelector('#assessmentName').value,
          marksObtained: Number(
            document.querySelector('#marksObtained').value
          ),
          maxMarks: Number(
            document.querySelector('#maxMarks').value
          )
        })
      });

      setMessage('#marksMessage', data.message);

    } catch (e) {
      setMessage('#marksMessage', e.message, true);
    }
  });


// LOGOUT

document.querySelector('#logoutBtn')
  .addEventListener('click', async () => {
    await fetch('/api/logout', { method: 'POST' });
    window.location.href = '/attendance.html';
  });


loadSubjects().catch(e => {
  setMessage('#attendanceMessage', e.message, true);

  if (e.message.toLowerCase().includes('log in')) {
    window.location.href = '/attendance.html';
  }
});
