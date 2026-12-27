async function api(url, options = {}) {
  const response = await fetch(url, { ...options, headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed.');
  return data;
}
function cell(text) { const td = document.createElement('td'); td.textContent = text ?? ''; return td; }
function row(target, values) { const tr = document.createElement('tr'); values.forEach(v => tr.appendChild(cell(v))); target.appendChild(tr); }
async function loadStudent() {
  try {
    const me = await api('/api/me');
    if (me.user.role !== 'student') { window.location.href = '/attendance.html'; return; }
    document.querySelector('#welcome').textContent = `Welcome, ${me.user.fullName} (${me.user.userCode})`;
    const data = await api('/api/student/summary');
    const summary = document.querySelector('#summaryRows');
    const history = document.querySelector('#historyRows');
    const marks = document.querySelector('#marksRows');
    summary.replaceChildren(); history.replaceChildren(); marks.replaceChildren();
    data.summary.forEach(s => row(summary, [s.subjectName, s.attended, s.missed, s.totalClasses, `${s.percentage}%`]));
    data.history.forEach(h => {
      const tr = document.createElement('tr');
      tr.appendChild(cell(h.classDate)); tr.appendChild(cell(h.subjectName));
      const status = cell(h.status); status.className = h.status === 'present' ? 'status-present' : 'status-absent'; tr.appendChild(status); history.appendChild(tr);
    });
    data.marks.forEach(m => row(marks, [m.subjectName, m.assessmentName, `${m.marksObtained} / ${m.maxMarks}`]));
    if (!data.summary.length) row(summary, ['No subjects assigned yet', '—', '—', '—', '—']);
    if (!data.history.length) row(history, ['No attendance records yet', '—', '—']);
    if (!data.marks.length) row(marks, ['No internal marks entered yet', '—', '—']);
  } catch (e) {
    const m = document.querySelector('#message'); m.textContent = e.message; m.classList.add('error');
    if (e.message.toLowerCase().includes('log in')) window.location.href = '/attendance.html';
  }
}
document.querySelector('#logoutBtn').addEventListener('click', async () => { await fetch('/api/logout', { method: 'POST' }); window.location.href = '/attendance.html'; });
loadStudent();
