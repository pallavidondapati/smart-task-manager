/* ============================================================
   dashboard.js — Full task management + analytics + WebSocket
   ============================================================ */

let allTasks = [];
let socket;

// ────────────────────── INIT ──────────────────────
document.addEventListener('DOMContentLoaded', () => {
    initWebSocket();
    loadTasks();
    showSection('tasks');
});

// ────────────────────── WEBSOCKET ──────────────────────
function initWebSocket() {
    socket = io();
    const badge = document.getElementById('wsStatus');

    socket.on('connect', () => {
        badge.textContent = '● Live';
        badge.className = 'ws-badge connected';
    });

    socket.on('disconnect', () => {
        badge.textContent = '● Offline';
        badge.className = 'ws-badge disconnected';
    });

    socket.on('connected', data => {
        showToast(data.message, 'success');
    });

    socket.on('task_added', data => {
        showToast(`📌 ${data.message}`, 'info');
        loadTasks(false);
    });

    socket.on('task_updated', data => {
        showToast(`✏️ ${data.message}`, 'info');
        loadTasks(false);
    });

    socket.on('task_deleted', data => {
        showToast(`🗑️ ${data.message}`, 'info');
        loadTasks(false);
    });
}

// ────────────────────── NAVIGATION ──────────────────────
function showSection(name) {
    document.querySelectorAll('section[id^="section-"]').forEach(s => s.classList.add('hidden'));
    document.querySelectorAll('.nav-item').forEach(a => a.classList.remove('active'));
    document.getElementById(`section-${name}`).classList.remove('hidden');
    event?.target?.classList.add('active');

    if (name === 'analytics') loadAnalytics();
}

// ────────────────────── TASKS ──────────────────────
async function loadTasks(showLoader = true) {
    const grid = document.getElementById('taskGrid');
    if (showLoader) grid.innerHTML = '<div class="loading-state">Loading tasks...</div>';

    const data = await apiCall('/api/tasks/');
    if (!data.success) { grid.innerHTML = `<div class="loading-state">Error: ${data.message}</div>`; return; }

    allTasks = data.tasks;
    renderTasks(allTasks);
}

function renderTasks(tasks) {
    const grid = document.getElementById('taskGrid');
    if (!tasks.length) {
        grid.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">📭</div>
                <h3>No tasks yet</h3>
                <p>Click "Add Task" to get started.</p>
            </div>`;
        return;
    }

    grid.innerHTML = tasks.map(t => {
        const due = t.due_date ? new Date(t.due_date) : null;
        const isOverdue = due && due < new Date() && !['completed', 'cancelled'].includes(t.status);
        const dueStr = due ? due.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
        const isDone = t.status === 'completed';

        return `
        <div class="task-card priority-${t.priority}" id="card-${t.id}">
            <div class="task-card-header">
                <span class="task-title ${isDone ? 'done' : ''}">${escHtml(t.title)}</span>
                <div class="task-actions">
                    <button onclick="openEditModal(${t.id})" title="Edit">✏️</button>
                    <button onclick="deleteTask(${t.id})" title="Delete">🗑️</button>
                </div>
            </div>
            ${t.description ? `<p class="task-desc">${escHtml(t.description)}</p>` : ''}
            <div class="task-meta">
                <span class="badge badge-status-${t.status}">${statusLabel(t.status)}</span>
                <span class="badge badge-priority-${t.priority}">${t.priority}</span>
                ${dueStr ? `<span class="task-due ${isOverdue ? 'overdue' : ''}">${isOverdue ? '⚠️ ' : '📅 '}${dueStr}</span>` : ''}
            </div>
        </div>`;
    }).join('');
}

function filterTasks() {
    const search = document.getElementById('searchInput').value.toLowerCase();
    const status = document.getElementById('filterStatus').value;
    const priority = document.getElementById('filterPriority').value;

    const filtered = allTasks.filter(t => {
        const matchSearch = t.title.toLowerCase().includes(search) || (t.description || '').toLowerCase().includes(search);
        const matchStatus = !status || t.status === status;
        const matchPriority = !priority || t.priority === priority;
        return matchSearch && matchStatus && matchPriority;
    });
    renderTasks(filtered);
}

async function addTask() {
    const title = document.getElementById('taskTitle').value.trim();
    if (!title) { showToast('Title is required.', 'error'); return; }

    const body = {
        title,
        description: document.getElementById('taskDescription').value.trim(),
        priority: document.getElementById('taskPriority').value,
        status: document.getElementById('taskStatus').value,
        due_date: document.getElementById('taskDueDate').value || null,
    };

    const data = await apiCall('/api/tasks/', 'POST', body);
    if (data.success) {
        closeModal('addTaskModal');
        clearAddForm();
        showToast('Task created! 🎉', 'success');
        loadTasks(false);
    } else {
        showToast(data.message, 'error');
    }
}

function openEditModal(id) {
    const task = allTasks.find(t => t.id === id);
    if (!task) return;

    document.getElementById('editTaskId').value = task.id;
    document.getElementById('editTaskTitle').value = task.title;
    document.getElementById('editTaskDescription').value = task.description || '';
    document.getElementById('editTaskPriority').value = task.priority;
    document.getElementById('editTaskStatus').value = task.status;
    document.getElementById('editTaskDueDate').value = task.due_date ? task.due_date.slice(0, 16) : '';
    openModal('editTaskModal');
}

async function updateTask() {
    const id = document.getElementById('editTaskId').value;
    const title = document.getElementById('editTaskTitle').value.trim();
    if (!title) { showToast('Title is required.', 'error'); return; }

    const body = {
        title,
        description: document.getElementById('editTaskDescription').value.trim(),
        priority: document.getElementById('editTaskPriority').value,
        status: document.getElementById('editTaskStatus').value,
        due_date: document.getElementById('editTaskDueDate').value || null,
    };

    const data = await apiCall(`/api/tasks/${id}`, 'PUT', body);
    if (data.success) {
        closeModal('editTaskModal');
        showToast('Task updated! ✅', 'success');
        loadTasks(false);
    } else {
        showToast(data.message, 'error');
    }
}

async function deleteTask(id) {
    if (!confirm('Delete this task?')) return;
    const data = await apiCall(`/api/tasks/${id}`, 'DELETE');
    if (data.success) {
        showToast(data.message, 'success');
        loadTasks(false);
    } else {
        showToast(data.message, 'error');
    }
}

// ────────────────────── ANALYTICS ──────────────────────
async function loadAnalytics() {
    const el = document.getElementById('analyticsContent');
    el.innerHTML = '<div class="loading-state">Crunching numbers...</div>';

    const data = await apiCall('/api/analytics/summary');
    if (!data.success) { el.innerHTML = `<div class="loading-state">Error loading analytics.</div>`; return; }

    const a = data.analytics;
    const pct = a.completion_percentage;

    // Priority colours
    const pColors = { critical: '#ef4444', high: '#f59e0b', medium: '#7c6af7', low: '#22c55e' };

    // Build weekly trend bars
    let trendBars = '';
    const trend = a.weekly_trend || {};
    const trendVals = Object.values(trend);
    const maxVal = Math.max(...trendVals, 1);
    Object.entries(trend).forEach(([date, count]) => {
        const h = Math.max(8, (count / maxVal) * 70);
        const d = new Date(date);
        const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
        trendBars += `<div class="bar-col"><div class="bar" style="height:${h}px"></div><span class="bar-label">${label}<br>${count}</span></div>`;
    });
    if (!trendBars) trendBars = '<p style="color:var(--text-muted);font-size:0.85rem">No recent activity</p>';

    // Priority breakdown bars
    let priorityBars = '';
    Object.entries(a.priority_breakdown || {}).forEach(([p, count]) => {
        const pct2 = a.total_tasks ? Math.round((count / a.total_tasks) * 100) : 0;
        priorityBars += `
            <div class="progress-bar-wrap">
                <div class="progress-bar-label"><span>${p}</span><span>${count} (${pct2}%)</span></div>
                <div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${pct2}%;background:${pColors[p]||'#7c6af7'}"></div></div>
            </div>`;
    });

    el.innerHTML = `
        <div class="stats-grid">
            <div class="stat-card accent"><div class="stat-number">${a.total_tasks}</div><div class="stat-label">Total Tasks</div></div>
            <div class="stat-card success"><div class="stat-number">${a.completed_tasks}</div><div class="stat-label">Completed</div></div>
            <div class="stat-card warning"><div class="stat-number">${a.pending_tasks}</div><div class="stat-label">To Do</div></div>
            <div class="stat-card info"><div class="stat-number">${a.in_progress_tasks}</div><div class="stat-label">In Progress</div></div>
            <div class="stat-card danger"><div class="stat-number">${a.overdue_tasks}</div><div class="stat-label">Overdue</div></div>
            <div class="stat-card"><div class="stat-number" style="color:var(--accent-light)">${pct}%</div><div class="stat-label">Completion Rate</div></div>
        </div>

        <div class="progress-section">
            <h4>Overall Completion</h4>
            <div class="progress-bar-wrap">
                <div class="progress-bar-label"><span>Progress</span><span>${pct}%</span></div>
                <div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${pct}%;background:linear-gradient(90deg,#7c6af7,#22c55e)"></div></div>
            </div>
        </div>

        <div class="analytics-row">
            <div class="mini-chart">
                <h4>Priority Breakdown</h4>
                ${priorityBars || '<p style="color:var(--text-muted);font-size:0.85rem">No data</p>'}
            </div>
            <div class="mini-chart">
                <h4>7-Day Task Trend</h4>
                <div class="bar-chart">${trendBars}</div>
            </div>
        </div>

        <div style="margin-top:16px;background:var(--bg2);border:1px solid var(--border);border-radius:12px;padding:20px;display:flex;gap:24px;flex-wrap:wrap">
            <div><span style="color:var(--text-muted);font-size:0.82rem;text-transform:uppercase;letter-spacing:.5px">Avg Tasks/Day</span><div style="font-size:1.4rem;font-weight:700;color:var(--accent-light)">${a.avg_tasks_per_day}</div></div>
            <div><span style="color:var(--text-muted);font-size:0.82rem;text-transform:uppercase;letter-spacing:.5px">Top Priority</span><div style="font-size:1.4rem;font-weight:700;color:${pColors[a.most_common_priority]||'#fff'}">${a.most_common_priority}</div></div>
        </div>`;
}

// ────────────────────── MODAL HELPERS ──────────────────────
function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

document.addEventListener('click', e => {
    if (e.target.classList.contains('modal-overlay')) {
        e.target.classList.add('hidden');
    }
});

function clearAddForm() {
    ['taskTitle', 'taskDescription', 'taskDueDate'].forEach(id => document.getElementById(id).value = '');
    document.getElementById('taskPriority').value = 'medium';
    document.getElementById('taskStatus').value = 'todo';
}

// ────────────────────── UTIL ──────────────────────
function statusLabel(s) {
    return { todo: 'To Do', in_progress: 'In Progress', completed: 'Completed', cancelled: 'Cancelled' }[s] || s;
}

function escHtml(str) {
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
