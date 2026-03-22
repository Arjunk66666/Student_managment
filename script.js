// ── DATA ──
let students = JSON.parse(localStorage.getItem('sms_students') || '[]');
let attendance = JSON.parse(localStorage.getItem('sms_attendance') || '[]');
let marks = JSON.parse(localStorage.getItem('sms_marks') || '[]');
let deleteCallback = null;

function save() {
  localStorage.setItem('sms_students', JSON.stringify(students));
  localStorage.setItem('sms_attendance', JSON.stringify(attendance));
  localStorage.setItem('sms_marks', JSON.stringify(marks));
}

// ── TOAST ──
function showToast(msg, type = 'success') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `toast ${type} show`;
  setTimeout(() => t.classList.remove('show'), 3000);
}

// ── NAVIGATION ──
document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', e => {
    e.preventDefault();
    const sec = item.dataset.section;
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    item.classList.add('active');
    document.getElementById(sec).classList.add('active');
    document.getElementById('pageTitle').textContent =
      sec.charAt(0).toUpperCase() + sec.slice(1);
    if (sec === 'dashboard') renderDashboard();
    if (sec === 'students') renderStudents();
    if (sec === 'attendance') renderAttendance();
    if (sec === 'marks') renderMarks();
    // close sidebar on mobile
    document.getElementById('sidebar').classList.remove('open');
  });
});

// Mobile menu
document.getElementById('menuBtn').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('open');
});

// ── MODAL HELPERS ──
function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

document.querySelectorAll('[data-close]').forEach(btn => {
  btn.addEventListener('click', () => closeModal(btn.dataset.close));
});

document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', e => {
    if (e.target === overlay) overlay.classList.remove('open');
  });
});

// ── GRADE HELPER ──
function getGrade(obtained, total) {
  const pct = (obtained / total) * 100;
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B';
  if (pct >= 60) return 'C';
  if (pct >= 50) return 'D';
  return 'F';
}

// ── DASHBOARD ──
function renderDashboard() {
  document.getElementById('totalStudents').textContent = students.length;

  // Avg attendance
  if (attendance.length > 0) {
    const present = attendance.filter(a => a.status === 'Present').length;
    document.getElementById('avgAttendance').textContent =
      Math.round((present / attendance.length) * 100) + '%';
  } else {
    document.getElementById('avgAttendance').textContent = '0%';
  }

  // Avg marks
  if (marks.length > 0) {
    const avg = marks.reduce((s, m) => s + Math.round((m.obtained / m.total) * 100), 0) / marks.length;
    document.getElementById('avgMarks').textContent = Math.round(avg) + '%';
  } else {
    document.getElementById('avgMarks').textContent = '0%';
  }

  // Low attendance students
  const lowCount = students.filter(s => {
    const sAtt = attendance.filter(a => a.rollNo === s.rollNo);
    if (!sAtt.length) return false;
    const pct = (sAtt.filter(a => a.status === 'Present').length / sAtt.length) * 100;
    return pct < 75;
  }).length;
  document.getElementById('lowAttendance').textContent = lowCount;

  // Recent students
  const recentList = document.getElementById('recentList');
  if (students.length === 0) {
    recentList.innerHTML = '<p class="empty-msg">No students added yet.</p>';
  } else {
    recentList.innerHTML = students.slice(-5).reverse().map(s => `
      <div class="recent-item">
        <div>
          <div class="name">${s.name}</div>
          <div class="roll">${s.rollNo} · ${s.course}</div>
        </div>
        <span class="badge badge-b">${s.year}</span>
      </div>`).join('');
  }

  // Top performers by marks
  const topList = document.getElementById('topList');
  if (marks.length === 0) {
    topList.innerHTML = '<p class="empty-msg">No data yet.</p>';
  } else {
    const avgByStudent = {};
    marks.forEach(m => {
      if (!avgByStudent[m.rollNo]) avgByStudent[m.rollNo] = { total: 0, count: 0, name: m.name };
      avgByStudent[m.rollNo].total += Math.round((m.obtained / m.total) * 100);
      avgByStudent[m.rollNo].count++;
    });
    const sorted = Object.entries(avgByStudent)
      .map(([roll, d]) => ({ roll, name: d.name, avg: Math.round(d.total / d.count) }))
      .sort((a, b) => b.avg - a.avg).slice(0, 5);
    topList.innerHTML = sorted.map((s, i) => `
      <div class="top-item">
        <div>
          <div class="name">#${i+1} ${s.name}</div>
          <div class="roll">${s.roll}</div>
        </div>
        <span class="score">${s.avg}%</span>
      </div>`).join('');
  }
}

// ── STUDENTS ──
function renderStudents(filter = '') {
  const tbody = document.getElementById('studentTableBody');
  const list = filter
    ? students.filter(s =>
        s.name.toLowerCase().includes(filter.toLowerCase()) ||
        s.rollNo.toLowerCase().includes(filter.toLowerCase()))
    : students;

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-msg">No students found.</td></tr>`;
    return;
  }
  tbody.innerHTML = list.map((s, i) => `
    <tr>
      <td><span style="font-family:'JetBrains Mono',monospace;font-size:12px;color:#94a3b8">${s.rollNo}</span></td>
      <td><strong>${s.name}</strong></td>
      <td>${s.course} · ${s.year}</td>
      <td>${s.email || '-'}</td>
      <td>${s.phone || '-'}</td>
      <td>
        <button class="btn-icon btn-edit" onclick="editStudent(${students.indexOf(s)})"><i class="fas fa-pen"></i></button>
        <button class="btn-icon btn-del" onclick="confirmDelete('student', ${students.indexOf(s)})"><i class="fas fa-trash"></i></button>
      </td>
    </tr>`).join('');
}

// Add student
document.getElementById('openAddModal').addEventListener('click', () => {
  document.getElementById('studentModalTitle').textContent = 'Add Student';
  document.getElementById('editIndex').value = -1;
  ['rollNo','studentName','course','email','phone'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('year').value = '1st Year';
  openModal('studentModal');
});

document.getElementById('saveStudent').addEventListener('click', () => {
  const rollNo = document.getElementById('rollNo').value.trim();
  const name = document.getElementById('studentName').value.trim();
  const course = document.getElementById('course').value.trim();
  const year = document.getElementById('year').value;
  const email = document.getElementById('email').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const editIdx = parseInt(document.getElementById('editIndex').value);

  if (!rollNo || !name || !course) { showToast('Please fill required fields!', 'error'); return; }

  if (editIdx === -1) {
    if (students.find(s => s.rollNo === rollNo)) { showToast('Roll number already exists!', 'error'); return; }
    students.push({ rollNo, name, course, year, email, phone });
    showToast('Student added successfully!');
  } else {
    students[editIdx] = { rollNo, name, course, year, email, phone };
    showToast('Student updated successfully!');
  }
  save(); closeModal('studentModal'); renderStudents(); renderDashboard();
});

function editStudent(idx) {
  const s = students[idx];
  document.getElementById('studentModalTitle').textContent = 'Edit Student';
  document.getElementById('editIndex').value = idx;
  document.getElementById('rollNo').value = s.rollNo;
  document.getElementById('studentName').value = s.name;
  document.getElementById('course').value = s.course;
  document.getElementById('year').value = s.year;
  document.getElementById('email').value = s.email || '';
  document.getElementById('phone').value = s.phone || '';
  openModal('studentModal');
}

// ── ATTENDANCE ──
function populateStudentSelects() {
  const opts = students.length
    ? students.map(s => `<option value="${s.rollNo}">${s.name} (${s.rollNo})</option>`).join('')
    : '<option value="">No students added</option>';
  document.getElementById('attStudent').innerHTML = opts;
  document.getElementById('marksStudent').innerHTML = opts;
}

document.getElementById('openAttModal').addEventListener('click', () => {
  populateStudentSelects();
  document.getElementById('attDate').value = new Date().toISOString().split('T')[0];
  openModal('attModal');
});

document.getElementById('saveAtt').addEventListener('click', () => {
  const rollNo = document.getElementById('attStudent').value;
  const date = document.getElementById('attDate').value;
  const status = document.querySelector('input[name="attStatus"]:checked').value;
  if (!rollNo || !date) { showToast('Please fill all fields!', 'error'); return; }
  const student = students.find(s => s.rollNo === rollNo);
  attendance.push({ rollNo, name: student.name, date, status });
  save(); closeModal('attModal'); renderAttendance(); renderDashboard();
  showToast('Attendance marked!');
});

function renderAttendance(filter = '') {
  const tbody = document.getElementById('attTableBody');
  const list = filter
    ? attendance.filter(a => a.name.toLowerCase().includes(filter.toLowerCase()) || a.rollNo.toLowerCase().includes(filter.toLowerCase()))
    : attendance;

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="empty-msg">No attendance records.</td></tr>`;
    return;
  }
  tbody.innerHTML = [...list].reverse().map((a, i) => {
    const realIdx = attendance.length - 1 - i;
    return `<tr>
      <td><span style="font-family:'JetBrains Mono',monospace;font-size:12px;color:#94a3b8">${a.rollNo}</span></td>
      <td><strong>${a.name}</strong></td>
      <td>${a.date}</td>
      <td><span class="badge badge-${a.status.toLowerCase()}">${a.status}</span></td>
      <td><button class="btn-icon btn-del" onclick="confirmDelete('att', ${realIdx})"><i class="fas fa-trash"></i></button></td>
    </tr>`;
  }).join('');
}

// ── MARKS ──
document.getElementById('openMarksModal').addEventListener('click', () => {
  populateStudentSelects();
  document.getElementById('subject').value = '';
  document.getElementById('marksObtained').value = '';
  document.getElementById('totalMarks').value = '100';
  openModal('marksModal');
});

document.getElementById('saveMarks').addEventListener('click', () => {
  const rollNo = document.getElementById('marksStudent').value;
  const subject = document.getElementById('subject').value.trim();
  const obtained = parseInt(document.getElementById('marksObtained').value);
  const total = parseInt(document.getElementById('totalMarks').value);
  if (!rollNo || !subject || isNaN(obtained) || isNaN(total)) { showToast('Please fill all fields!', 'error'); return; }
  if (obtained > total) { showToast('Obtained marks cannot exceed total!', 'error'); return; }
  const student = students.find(s => s.rollNo === rollNo);
  marks.push({ rollNo, name: student.name, subject, obtained, total });
  save(); closeModal('marksModal'); renderMarks(); renderDashboard();
  showToast('Marks added!');
});

function renderMarks(filter = '') {
  const tbody = document.getElementById('marksTableBody');
  const list = filter
    ? marks.filter(m => m.name.toLowerCase().includes(filter.toLowerCase()) || m.rollNo.toLowerCase().includes(filter.toLowerCase()))
    : marks;

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-msg">No marks records.</td></tr>`;
    return;
  }
  tbody.innerHTML = [...list].reverse().map((m, i) => {
    const grade = getGrade(m.obtained, m.total);
    const realIdx = marks.length - 1 - i;
    return `<tr>
      <td><span style="font-family:'JetBrains Mono',monospace;font-size:12px;color:#94a3b8">${m.rollNo}</span></td>
      <td><strong>${m.name}</strong></td>
      <td>${m.subject}</td>
      <td>${m.obtained}/${m.total}</td>
      <td><span class="badge badge-${grade[0].toLowerCase()}">${grade}</span></td>
      <td><button class="btn-icon btn-del" onclick="confirmDelete('marks', ${realIdx})"><i class="fas fa-trash"></i></button></td>
    </tr>`;
  }).join('');
}

// ── DELETE ──
function confirmDelete(type, idx) {
  const msgs = { student: 'Delete this student? Their attendance and marks will remain.', att: 'Delete this attendance record?', marks: 'Delete this marks record?' };
  document.getElementById('confirmMsg').textContent = msgs[type];
  deleteCallback = () => {
    if (type === 'student') { students.splice(idx, 1); renderStudents(); }
    if (type === 'att') { attendance.splice(idx, 1); renderAttendance(); }
    if (type === 'marks') { marks.splice(idx, 1); renderMarks(); }
    save(); renderDashboard();
    closeModal('confirmModal');
    showToast('Deleted successfully!');
  };
  openModal('confirmModal');
}

document.getElementById('confirmDeleteBtn').addEventListener('click', () => {
  if (deleteCallback) deleteCallback();
});

// ── GLOBAL SEARCH ──
document.getElementById('globalSearch').addEventListener('input', e => {
  const val = e.target.value;
  const active = document.querySelector('.section.active').id;
  if (active === 'students') renderStudents(val);
  if (active === 'attendance') renderAttendance(val);
  if (active === 'marks') renderMarks(val);
});

// ── INIT ──
renderDashboard();
renderStudents();
