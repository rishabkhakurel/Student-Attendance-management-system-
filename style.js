const apiBase = '/api';

async function fetchJSON(url, options) {
	const res = await fetch(url, options);
	if (!res.ok) {
		const err = await res.json().catch(() => ({}));
		throw new Error(err.error || `${res.status} ${res.statusText}`);
	}
	return res.json();
}

async function loadStudents() {
	const list = document.getElementById('students-list');
	try {
		const students = await fetchJSON(`${apiBase}/students`);
		if (students.length === 0) {
			list.innerHTML = '<div>No students yet. Add one above.</div>';
			return;
		}
		const html = students.map(s => `
			<div class="student-row" data-id="${s.id}">
				<div class="student-name">${escapeHtml(s.name)}</div>
				<div>
					<button class="att-btn att-present" data-id="${s.id}" data-status="present">Present</button>
					<button class="att-btn att-absent" data-id="${s.id}" data-status="absent">Absent</button>
				</div>
			</div>
		`).join('');
		list.innerHTML = html;
		list.querySelectorAll('.att-btn').forEach(btn => btn.addEventListener('click', markAttendance));
	} catch (err) {
		list.innerHTML = `<div style="color:red">Error loading students: ${err.message}.<br>Please ensure the server is running and you opened the app via <code>http://localhost:3000</code>.<br><button id="retry-btn">Retry</button></div>`;
		const retry = document.getElementById('retry-btn');
		if (retry) retry.addEventListener('click', () => { list.innerHTML = 'Loading...'; loadStudents(); });
	}
}

function escapeHtml(text) {
	return (text + '').replace(/[&<>\"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

async function markAttendance(e) {
	const btn = e.currentTarget;
	const student_id = btn.dataset.id;
	const status = btn.dataset.status;
	try {
		await fetchJSON(`${apiBase}/attendance`, {
			method: 'POST',
			headers: {'Content-Type':'application/json'},
			body: JSON.stringify({student_id, status})
		});
		btn.textContent = status === 'present' ? 'Present ✓' : 'Absent ✓';
		setTimeout(() => loadStudents(), 400);
	} catch (err) {
		alert('Error: ' + err.message);
	}
}

document.getElementById('add-student-form').addEventListener('submit', async (ev) => {
	ev.preventDefault();
	const input = document.getElementById('student-name');
	const name = input.value.trim();
	if (!name) return;
	try {
		await fetchJSON(`${apiBase}/students`, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({name}) });
		input.value = '';
		loadStudents();
	} catch (err) {
		alert('Failed to add student: ' + err.message);
	}
});

document.getElementById('view-button').addEventListener('click', async () => {
	const date = document.getElementById('view-date').value;
	const target = document.getElementById('attendance-table');
	if (!date) return alert('Pick a date');
	target.innerHTML = 'Loading...';
	try {
		const rows = await fetchJSON(`${apiBase}/attendance?date=${date}`);
		if (rows.length === 0) {
			target.innerHTML = '<div>No records for this date.</div>';
			return;
		}
		const table = ['<table><thead><tr><th>Name</th><th>Status</th><th>Date</th></tr></thead><tbody>'];
		for (const r of rows) {
			table.push(`<tr><td>${escapeHtml(r.name)}</td><td>${escapeHtml(r.status)}</td><td>${escapeHtml(r.date)}</td></tr>`);
		}
		table.push('</tbody></table>');
		target.innerHTML = table.join('');
	} catch (err) {
		target.innerHTML = `<div style="color:red">Error: ${err.message}</div>`;
	}
});

document.getElementById('export-button').addEventListener('click', async () => {
	const date = document.getElementById('view-date').value;
	if (!date) return alert('Pick a date to export');

	try {
		const res = await fetch(`/api/attendance/export?date=${date}`);
		if (!res.ok) {
			const err = await res.json().catch(() => ({}));
			throw new Error(err.error || `${res.status} ${res.statusText}`);
		}
		const blob = await res.blob();
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `attendance-${date}.csv`;
		document.body.appendChild(a);
		a.click();
		a.remove();
		URL.revokeObjectURL(url);
	} catch (err) {
		alert('Export failed: ' + err.message);
	}
});

// Server health check and status indicator
const statusEl = document.getElementById('server-status');
async function checkServer() {
	try {
		const res = await fetch('/api/ping');
		if (!res.ok) throw new Error('no');
		statusEl.textContent = 'Server: online';
		statusEl.style.color = '#10b981';
		return true;
	} catch (e) {
		statusEl.textContent = 'Server: offline';
		statusEl.style.color = '#ef4444';
		return false;
	}
}

// Initialize
const todayInput = document.getElementById('view-date');
todayInput.value = new Date().toISOString().slice(0,10);

(async function init() {
	const ok = await checkServer();
	if (ok) loadStudents();
	setInterval(checkServer, 5000);
})();
