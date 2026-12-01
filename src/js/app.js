// ==================== INITIAL STATE & DEFAULT SAAS DATA ====================
const HARI_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

const DEFAULT_CLIENTS = [
  {
    id: 'client-bank-nusantara',
    client_name: 'PT Bank Nusantara Tbk',
    org_name: 'PT Kiranexa Tech Solusindo',
    signer_1_label: 'Project Manager (User 1)',
    signer_1_name: 'Budi Santoso',
    signer_2_label: 'IT Division Head (User 2)',
    signer_2_name: 'Rina Wijaya',
    fields: [
      { key: 'status', label: 'Status', type: 'select', options: ['', 'Hadir', 'Sakit', 'Cuti', 'Libur'], core: true, enabled: true },
      { key: 'jam_masuk', label: 'Jam Masuk', type: 'time', core: true, enabled: true },
      { key: 'jam_keluar', label: 'Jam Keluar', type: 'time', core: true, enabled: true },
      { key: 'jam_kerja', label: 'Jam Kerja', type: 'number', core: true, enabled: true },
      { key: 'project_name', label: 'Aktivitas / Project', type: 'text', core: true, enabled: true },
      { key: 'deskripsi', label: 'Deskripsi Pekerjaan', type: 'textarea', core: true, enabled: true },
      { key: 'lokasi', label: 'Lokasi Kerja', type: 'select', options: ['WFO', 'WFH', 'Client Site'], core: false, enabled: true }
    ]
  },
  {
    id: 'client-telko-digital',
    client_name: 'PT Telko Digital Indonesia',
    org_name: 'PT Kiranexa Tech Solusindo',
    signer_1_label: 'Scrum Master (User 1)',
    signer_1_name: 'Dimas Anggara',
    signer_2_label: 'VP Engineering (User 2)',
    signer_2_name: 'Sari Kusuma',
    fields: [
      { key: 'status', label: 'Status', type: 'select', options: ['', 'Hadir', 'Sakit', 'Cuti', 'Libur'], core: true, enabled: true },
      { key: 'jam_masuk', label: 'Jam Masuk', type: 'time', core: true, enabled: true },
      { key: 'jam_keluar', label: 'Jam Keluar', type: 'time', core: true, enabled: true },
      { key: 'jam_kerja', label: 'Jam Kerja', type: 'number', core: true, enabled: true },
      { key: 'project_name', label: 'Sprint / Project', type: 'text', core: true, enabled: true },
      { key: 'no_tiket', label: 'No. Tiket Jira', type: 'text', core: false, enabled: true },
      { key: 'deskripsi', label: 'Detail Deliverable', type: 'textarea', core: true, enabled: true }
    ]
  }
];

const DEFAULT_HOLIDAYS = [
  { date: '2026-01-01', desc: 'Tahun Baru 2026 Masehi' },
  { date: '2026-03-20', desc: 'Hari Raya Idul Fitri 1447 H' },
  { date: '2026-03-21', desc: 'Hari Raya Idul Fitri 1447 H' },
  { date: '2026-05-01', desc: 'Hari Buruh Internasional' },
  { date: '2026-08-17', desc: 'Hari Kemerdekaan RI ke-81' },
  { date: '2026-12-25', desc: 'Hari Raya Natal' }
];

let state = {
  clients: JSON.parse(localStorage.getItem('ts_clients')) || DEFAULT_CLIENTS,
  selectedClientId: localStorage.getItem('ts_selected_client') || DEFAULT_CLIENTS[0].id,
  editingClientId: DEFAULT_CLIENTS[0].id,
  holidays: JSON.parse(localStorage.getItem('ts_holidays')) || DEFAULT_HOLIDAYS,
  entries: JSON.parse(localStorage.getItem('ts_entries')) || {},
  signatures: JSON.parse(localStorage.getItem('ts_signatures')) || { emp: null, u1: null, u2: null },
  sbUrl: localStorage.getItem('ts_sb_url') || '',
  sbKey: localStorage.getItem('ts_sb_key') || ''
};

let supabaseClient = null;

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', () => {
  lucide.createIcons();
  initDefaultDates();
  initSupabase();
  renderClientDropdown();
  renderClientBuilderList();
  loadClientIntoBuilder(state.editingClientId);
  renderHolidays();
  generatePeriodRows();
  initSignaturePads();
});

function initDefaultDates() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const lastDay = new Date(y, now.getMonth() + 1, 0).getDate();
  document.getElementById('period-start').value = `${y}-${m}-01`;
  document.getElementById('period-end').value = `${y}-${m}-${String(lastDay).padStart(2, '0')}`;
  document.getElementById('sb-url').value = state.sbUrl;
  document.getElementById('sb-key').value = state.sbKey;
}

function saveLocal() {
  localStorage.setItem('ts_clients', JSON.stringify(state.clients));
  localStorage.setItem('ts_selected_client', state.selectedClientId);
  localStorage.setItem('ts_holidays', JSON.stringify(state.holidays));
  localStorage.setItem('ts_entries', JSON.stringify(state.entries));
  localStorage.setItem('ts_signatures', JSON.stringify(state.signatures));
}

function showAlert(type, message) {
  const box = document.getElementById('alert-box');
  box.className = 'mb-4 p-4 rounded-xl border text-sm flex items-start gap-3';
  if (type === 'error') {
    box.classList.add('bg-rose-50', 'border-rose-200', 'text-rose-800');
  } else if (type === 'success') {
    box.classList.add('bg-emerald-50', 'border-emerald-200', 'text-emerald-800');
  } else {
    box.classList.add('bg-indigo-50', 'border-indigo-200', 'text-indigo-800');
  }
  box.innerHTML = `<div class="flex-1">${message}</div><button onclick="this.parentElement.classList.add('hidden')" class="font-bold opacity-60 hover:opacity-100">✕</button>`;
  box.classList.remove('hidden');
}

function switchTab(tab) {
  ['timesheet', 'builder', 'holidays', 'settings'].forEach(t => {
    document.getElementById(`view-${t}`).classList.add('hidden');
    document.getElementById(`tab-${t}`).classList.remove('active');
  });
  document.getElementById(`view-${tab}`).classList.remove('hidden');
  document.getElementById(`tab-${tab}`).classList.add('active');
  lucide.createIcons();
}

// ==================== DATE & HOLIDAY HELPERS ====================
function formatDDMMYYYY(isoDate) {
  const [y, m, d] = isoDate.split('-');
  return `${d}-${m}-${y}`;
}

function getDateRange(startStr, endStr) {
  const list = [];
  let curr = new Date(startStr + 'T00:00:00');
  const end = new Date(endStr + 'T00:00:00');
  while (curr <= end) {
    const y = curr.getFullYear();
    const m = String(curr.getMonth() + 1).padStart(2, '0');
    const d = String(curr.getDate()).padStart(2, '0');
    const iso = `${y}-${m}-${d}`;
    const dayIdx = curr.getDay();
    const holidayObj = state.holidays.find(h => h.date === iso);
    list.push({
      iso,
      ddmmyyyy: `${d}-${m}-${y}`,
      dayName: HARI_ID[dayIdx],
      isWeekend: dayIdx === 0 || dayIdx === 6,
      holidayDesc: holidayObj ? holidayObj.desc : null
    });
    curr.setDate(curr.getDate() + 1);
  }
  return list;
}

function calcWorkHours(clockIn, clockOut) {
  if (!clockIn || !clockOut) return 0;
  const [h1, m1] = clockIn.split(':').map(Number);
  const [h2, m2] = clockOut.split(':').map(Number);
  let diff = (h2 * 60 + m2 - (h1 * 60 + m1)) / 60;
  if (diff < 0) diff += 24;
  // Auto potong istirahat 1 jam jika kerja > 5 jam
  if (diff > 5) diff -= 1;
  return Math.max(0, Math.round(diff * 100) / 100);
}

// ==================== TIMESHEET TABLE RENDERING ====================
function getActiveClient() {
  return state.clients.find(c => c.id === state.selectedClientId) || state.clients[0];
}

function renderClientDropdown() {
  const sel = document.getElementById('select-client');
  sel.innerHTML = state.clients.map(c => `<option value="${c.id}" ${c.id === state.selectedClientId ? 'selected' : ''}>${c.client_name}</option>`).join('');
}

function onClientChange() {
  state.selectedClientId = document.getElementById('select-client').value;
  saveLocal();
  generatePeriodRows();
}

function generatePeriodRows() {
  const start = document.getElementById('period-start').value;
  const end = document.getElementById('period-end').value;
  if (!start || !end || start > end) {
    showAlert('error', 'Tanggal mulai harus lebih kecil atau sama dengan tanggal akhir.');
    return;
  }

  const client = getActiveClient();
  const activeFields = client.fields.filter(f => f.enabled);
  const dates = getDateRange(start, end);

  // Render Table Header
  const thead = document.getElementById('timesheet-thead');
  thead.innerHTML = `
    <th class="py-3 px-3 whitespace-nowrap">Hari</th>
    <th class="py-3 px-3 whitespace-nowrap">Tanggal</th>
    <th class="py-3 px-3 whitespace-nowrap">Nama Klien</th>
    ${activeFields.map(f => `<th class="py-3 px-3 whitespace-nowrap">${f.label}</th>`).join('')}
  `;

  // Render Table Body
  const tbody = document.getElementById('timesheet-tbody');
  tbody.innerHTML = dates.map(d => {
    const entryKey = `${client.id}_${d.iso}`;
    const saved = state.entries[entryKey] || {};
    const isOff = d.isWeekend || Boolean(d.holidayDesc);
    const defaultStatus = saved.status !== undefined ? saved.status : (isOff ? 'Libur' : '');
    const isMissing = !isOff && !defaultStatus;

    let rowClass = '';
    if (d.holidayDesc) rowClass = 'row-holiday';
    else if (d.isWeekend) rowClass = 'row-weekend';
    else if (isMissing) rowClass = 'row-missing';

    const badge = d.holidayDesc
      ? `<span class="block text-[10px] font-semibold text-rose-600">${d.holidayDesc}</span>`
      : (d.isWeekend ? `<span class="block text-[10px] font-medium text-slate-400">Akhir Pekan</span>` : '');

    const cells = activeFields.map(f => {
      const val = f.key === 'status' ? defaultStatus : (saved[f.key] ?? '');
      if (f.type === 'select') {
        return `<td class="py-2 px-2">
          <select onchange="updateEntry('${d.iso}', '${f.key}', this.value)" class="rounded border-slate-300 border px-2 py-1 text-xs bg-white min-w-[95px]">
            ${(f.options || []).map(opt => `<option value="${opt}" ${val === opt ? 'selected' : ''}>${opt || '-- Pilih --'}</option>`).join('')}
          </select>
        </td>`;
      }
      if (f.type === 'time') {
        return `<td class="py-2 px-2">
          <input type="time" value="${val}" onchange="updateEntry('${d.iso}', '${f.key}', this.value)" class="rounded border-slate-300 border px-2 py-1 text-xs bg-white" />
        </td>`;
      }
      if (f.type === 'number') {
        return `<td class="py-2 px-2">
          <input type="number" step="0.5" value="${val}" onchange="updateEntry('${d.iso}', '${f.key}', this.value)" class="rounded border-slate-300 border px-2 py-1 text-xs bg-white w-16 text-center font-semibold" />
        </td>`;
      }
      if (f.type === 'textarea') {
        return `<td class="py-2 px-2">
          <input type="text" value="${val}" placeholder="Isi ${f.label}..." onchange="updateEntry('${d.iso}', '${f.key}', this.value)" class="rounded border-slate-300 border px-2 py-1 text-xs bg-white min-w-[200px] w-full" />
        </td>`;
      }
      return `<td class="py-2 px-2">
        <input type="text" value="${val}" placeholder="..." onchange="updateEntry('${d.iso}', '${f.key}', this.value)" class="rounded border-slate-300 border px-2 py-1 text-xs bg-white min-w-[130px]" />
      </td>`;
    }).join('');

    return `
      <tr class="${rowClass} hover:bg-indigo-50/30 transition" id="row-${d.iso}">
        <td class="py-2.5 px-3 font-medium whitespace-nowrap">${d.dayName}${badge}</td>
        <td class="py-2.5 px-3 font-mono text-xs whitespace-nowrap">${d.ddmmyyyy}</td>
        <td class="py-2.5 px-3 text-xs text-slate-600 whitespace-nowrap">${client.client_name}</td>
        ${cells}
      </tr>
    `;
  }).join('');

  recalculateStats();
}

function updateEntry(isoDate, fieldKey, value) {
  const client = getActiveClient();
  const entryKey = `${client.id}_${isoDate}`;
  if (!state.entries[entryKey]) state.entries[entryKey] = {};
  state.entries[entryKey][fieldKey] = value;

  // Auto calculate jam_kerja when jam_masuk or jam_keluar changes
  if (fieldKey === 'jam_masuk' || fieldKey === 'jam_keluar') {
    const cin = state.entries[entryKey].jam_masuk;
    const cout = state.entries[entryKey].jam_keluar;
    if (cin && cout) {
      state.entries[entryKey].jam_kerja = calcWorkHours(cin, cout);
    }
    if (!state.entries[entryKey].status) {
      state.entries[entryKey].status = 'Hadir';
    }
  }

  // Clear hours if Sakit/Cuti/Libur
  if (fieldKey === 'status' && ['Sakit', 'Cuti', 'Libur'].includes(value)) {
    state.entries[entryKey].jam_masuk = '';
    state.entries[entryKey].jam_keluar = '';
    state.entries[entryKey].jam_kerja = 0;
  }

  saveLocal();
  generatePeriodRows();
}

function autoFillWorkingDays() {
  const start = document.getElementById('period-start').value;
  const end = document.getElementById('period-end').value;
  const client = getActiveClient();
  const dates = getDateRange(start, end);

  dates.forEach(d => {
    const isOff = d.isWeekend || Boolean(d.holidayDesc);
    const entryKey = `${client.id}_${d.iso}`;
    if (!isOff) {
      const existing = state.entries[entryKey] || {};
      if (!existing.status) {
        state.entries[entryKey] = {
          ...existing,
          status: 'Hadir',
          jam_masuk: '09:00',
          jam_keluar: '18:00',
          jam_kerja: 8,
          project_name: existing.project_name || 'Development & Maintenance',
          deskripsi: existing.deskripsi || 'Implementasi fitur dan bug fixing sesuai sprint',
          lokasi: existing.lokasi || 'WFO'
        };
      }
    }
  });
  saveLocal();
  generatePeriodRows();
  showAlert('success', 'Seluruh hari kerja yang masih kosong berhasil diisi otomatis (09:00 - 18:00).');
}

function recalculateStats() {
  const start = document.getElementById('period-start').value;
  const end = document.getElementById('period-end').value;
  const client = getActiveClient();
  const dates = getDateRange(start, end);

  let hadir = 0, leave = 0, empty = 0, hours = 0;
  dates.forEach(d => {
    const isOff = d.isWeekend || Boolean(d.holidayDesc);
    const saved = state.entries[`${client.id}_${d.iso}`] || {};
    const status = saved.status !== undefined ? saved.status : (isOff ? 'Libur' : '');

    if (status === 'Hadir') {
      hadir++;
      hours += parseFloat(saved.jam_kerja || 0);
    } else if (status === 'Sakit' || status === 'Cuti') {
      leave++;
    } else if (!isOff && !status) {
      empty++;
    }
  });

  document.getElementById('stat-hadir').textContent = hadir;
  document.getElementById('stat-leave').textContent = leave;
  document.getElementById('stat-empty').textContent = empty;
  document.getElementById('stat-hours').textContent = hours;
  return empty;
}

// ==================== VALIDATION & PDF GENERATOR ====================
function validateAndGeneratePDF() {
  const start = document.getElementById('period-start').value;
  const end = document.getElementById('period-end').value;
  const client = getActiveClient();
  const dates = getDateRange(start, end);

  // Wajib isi semua hari kerja dalam periode sebelum generate PDF
  const missingDates = [];
  dates.forEach(d => {
    const isOff = d.isWeekend || Boolean(d.holidayDesc);
    const saved = state.entries[`${client.id}_${d.iso}`] || {};
    const status = saved.status !== undefined ? saved.status : (isOff ? 'Libur' : '');
    if (!isOff && !status) {
      missingDates.push(`${d.dayName}, ${d.ddmmyyyy}`);
    } else if (status === 'Hadir' && (!saved.project_name || !saved.deskripsi)) {
      missingDates.push(`${d.dayName}, ${d.ddmmyyyy} (Aktivitas/Deskripsi kosong)`);
    }
  });

  if (missingDates.length > 0) {
    showAlert(
      'error',
      `<strong>Generate PDF Ditolak!</strong> Masih ada <strong>${missingDates.length} hari</strong> dalam periode ini yang wajib diisi:<br><span class="text-xs">${missingDates.slice(0, 8).join(' • ')}${missingDates.length > 8 ? ' ...' : ''}</span>`
    );
    return;
  }

  generateTimesheetPDF(client, dates, start, end);
}

function generateTimesheetPDF(client, dates, startStr, endStr) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  const empName = document.getElementById('employee-name').value || 'Karyawan';
  const empRole = document.getElementById('employee-role').value || '-';
  const activeFields = client.fields.filter(f => f.enabled);

  // Header Kop
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(client.org_name || 'TIMESHEET REPORT', 14, 15);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`LAPORAN TIMESHEET KARYAWAN — CLIENT: ${client.client_name.toUpperCase()}`, 14, 21);

  doc.setFontSize(9);
  doc.text(`Nama Karyawan : ${empName}`, 14, 28);
  doc.text(`Jabatan / Role : ${empRole}`, 14, 33);
  doc.text(`Periode             : ${formatDDMMYYYY(startStr)} s/d ${formatDDMMYYYY(endStr)}`, 160, 28);
  doc.text(`Total Jam Kerja : ${document.getElementById('stat-hours').textContent} Jam`, 160, 33);

  // Columns & Body
  const head = [['Hari', 'Tanggal', 'Nama Klien', ...activeFields.map(f => f.label)]];
  const body = dates.map(d => {
    const isOff = d.isWeekend || Boolean(d.holidayDesc);
    const saved = state.entries[`${client.id}_${d.iso}`] || {};
    const status = saved.status !== undefined ? saved.status : (isOff ? 'Libur' : '');

    const row = [
      d.holidayDesc ? `${d.dayName} (${d.holidayDesc})` : d.dayName,
      d.ddmmyyyy,
      client.client_name,
      ...activeFields.map(f => {
        if (f.key === 'status') return status;
        return saved[f.key] !== undefined && saved[f.key] !== '' ? String(saved[f.key]) : '-';
      })
    ];
    row._isWeekend = d.isWeekend;
    row._isHoliday = Boolean(d.holidayDesc);
    return row;
  });

  doc.autoTable({
    startY: 38,
    head,
    body,
    theme: 'grid',
    styles: { fontSize: 7.5, cellPadding: 1.8, textColor: [30, 41, 59] },
    headStyles: { fillColor: [67, 56, 202], textColor: 255, fontStyle: 'bold' },
    didParseCell: function (data) {
      if (data.section === 'body') {
        const rawRow = body[data.row.index];
        if (rawRow._isHoliday) {
          data.cell.styles.fillColor = [255, 228, 230];
          data.cell.styles.textColor = [159, 18, 57];
        } else if (rawRow._isWeekend) {
          data.cell.styles.fillColor = [241, 245, 249];
          data.cell.styles.textColor = [100, 116, 139];
        }
      }
    }
  });

  // Footer 3 Tanda Tangan (Signer Karyawan, TTD User 1, TTD User 2)
  let finalY = doc.lastAutoTable.finalY + 10;
  if (finalY > 155) {
    doc.addPage();
    finalY = 20;
  }

  const colX = [35, 135, 225];
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');

  // Labels
  doc.text('Dibuat Oleh (Signer Karyawan),', colX[0], finalY, { align: 'center' });
  doc.text(`Diperiksa Oleh (${client.signer_1_label}),`, colX[1], finalY, { align: 'center' });
  doc.text(`Disetujui Oleh (${client.signer_2_label}),`, colX[2], finalY, { align: 'center' });

  // Render Signatures if drawn
  if (state.signatures.emp) doc.addImage(state.signatures.emp, 'PNG', colX[0] - 20, finalY + 2, 40, 18);
  if (state.signatures.u1) doc.addImage(state.signatures.u1, 'PNG', colX[1] - 20, finalY + 2, 40, 18);
  if (state.signatures.u2) doc.addImage(state.signatures.u2, 'PNG', colX[2] - 20, finalY + 2, 40, 18);

  // Names & Lines
  const nameY = finalY + 24;
  doc.setFont('helvetica', 'bold');
  doc.text(`( ${empName} )`, colX[0], nameY, { align: 'center' });
  doc.text(`( ${client.signer_1_name || '____________________'} )`, colX[1], nameY, { align: 'center' });
  doc.text(`( ${client.signer_2_name || '____________________'} )`, colX[2], nameY, { align: 'center' });

  doc.save(`Timesheet_${client.client_name.replace(/\s+/g, '_')}_${startStr}_sd_${endStr}.pdf`);
  showAlert('success', 'PDF Timesheet berhasil di-generate lengkap dengan penanda libur dan 3 blok tanda tangan!');
}

// ==================== DYNAMIC FORM BUILDER ====================
function renderClientBuilderList() {
  const container = document.getElementById('client-list-container');
  container.innerHTML = state.clients.map(c => `
    <div onclick="loadClientIntoBuilder('${c.id}')" class="p-3 rounded-xl border cursor-pointer transition ${c.id === state.editingClientId ? 'border-indigo-500 bg-indigo-50/60' : 'border-slate-200 hover:bg-slate-50'}">
      <div class="font-semibold text-sm text-slate-900">${c.client_name}</div>
      <div class="text-xs text-slate-500">${c.fields.filter(f => f.enabled).length} kolom aktif</div>
    </div>
  `).join('');
}

function loadClientIntoBuilder(clientId) {
  state.editingClientId = clientId;
  renderClientBuilderList();
  const c = state.clients.find(item => item.id === clientId);
  if (!c) return;

  document.getElementById('cfg-client-name').value = c.client_name;
  document.getElementById('cfg-org-name').value = c.org_name || 'PT Kiranexa Tech Solusindo';
  document.getElementById('cfg-s1-label').value = c.signer_1_label || '';
  document.getElementById('cfg-s1-name').value = c.signer_1_name || '';
  document.getElementById('cfg-s2-label').value = c.signer_2_label || '';
  document.getElementById('cfg-s2-name').value = c.signer_2_name || '';

  renderSchemaFieldsList(c);
}

function renderSchemaFieldsList(client) {
  const list = document.getElementById('schema-fields-list');
  list.innerHTML = client.fields.map((f, idx) => `
    <div class="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 bg-white">
      <div class="flex items-center gap-3">
        <input type="checkbox" ${f.enabled ? 'checked' : ''} onchange="toggleField(${idx}, this.checked)" class="rounded text-indigo-600 w-4 h-4" />
        <div>
          <span class="text-sm font-medium text-slate-800">${f.label}</span>
          <span class="ml-2 text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-mono">${f.type}</span>
          ${f.core ? '<span class="ml-1 text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-600">Bawaan</span>' : '<span class="ml-1 text-[10px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-700">Kustom</span>'}
        </div>
      </div>
      ${!f.core ? `<button onclick="removeCustomField(${idx})" class="text-xs text-rose-600 hover:underline">Hapus</button>` : ''}
    </div>
  `).join('');
}

function toggleField(idx, checked) {
  const c = state.clients.find(item => item.id === state.editingClientId);
  c.fields[idx].enabled = checked;
}

function addCustomField() {
  const label = document.getElementById('new-field-label').value.trim();
  const type = document.getElementById('new-field-type').value;
  const rawOpts = document.getElementById('new-field-options').value.trim();
  if (!label) return;

  const c = state.clients.find(item => item.id === state.editingClientId);
  const key = label.toLowerCase().replace(/[^a-z0-9]/g, '_') + '_' + Date.now().toString().slice(-3);
  const fieldObj = { key, label, type, core: false, enabled: true };
  if (type === 'select') {
    fieldObj.options = ['', ...rawOpts.split(',').map(s => s.trim()).filter(Boolean)];
  }
  c.fields.push(fieldObj);
  document.getElementById('new-field-label').value = '';
  document.getElementById('new-field-options').value = '';
  renderSchemaFieldsList(c);
}

function removeCustomField(idx) {
  const c = state.clients.find(item => item.id === state.editingClientId);
  c.fields.splice(idx, 1);
  renderSchemaFieldsList(c);
}

function createNewClient() {
  const id = 'client-' + Date.now();
  state.clients.push({
    id,
    client_name: 'Client Baru #' + (state.clients.length + 1),
    org_name: 'PT Kiranexa Tech Solusindo',
    signer_1_label: 'User 1 (Supervisor)',
    signer_1_name: '',
    signer_2_label: 'User 2 (Manager)',
    signer_2_name: '',
    fields: JSON.parse(JSON.stringify(DEFAULT_CLIENTS[0].fields))
  });
  saveLocal();
  renderClientDropdown();
  loadClientIntoBuilder(id);
}

function saveClientSchema() {
  const c = state.clients.find(item => item.id === state.editingClientId);
  c.client_name = document.getElementById('cfg-client-name').value.trim() || c.client_name;
  c.org_name = document.getElementById('cfg-org-name').value.trim();
  c.signer_1_label = document.getElementById('cfg-s1-label').value.trim();
  c.signer_1_name = document.getElementById('cfg-s1-name').value.trim();
  c.signer_2_label = document.getElementById('cfg-s2-label').value.trim();
  c.signer_2_name = document.getElementById('cfg-s2-name').value.trim();

  saveLocal();
  renderClientDropdown();
  renderClientBuilderList();
  generatePeriodRows();
  showAlert('success', `Konfigurasi form untuk <strong>${c.client_name}</strong> berhasil disimpan!`);
}

// ==================== HOLIDAYS MANAGEMENT ====================
function renderHolidays() {
  const list = document.getElementById('holiday-list');
  const sorted = [...state.holidays].sort((a, b) => a.date.localeCompare(b.date));
  list.innerHTML = sorted.map(h => `
    <div class="flex items-center justify-between px-4 py-3 bg-white">
      <div>
        <span class="font-mono text-xs font-bold text-rose-600 bg-rose-50 px-2 py-1 rounded mr-2">${formatDDMMYYYY(h.date)}</span>
        <span class="text-sm text-slate-800 font-medium">${h.desc}</span>
      </div>
      <button onclick="removeHoliday('${h.date}')" class="text-xs text-rose-600 hover:underline">Hapus</button>
    </div>
  `).join('');
}

function addHoliday() {
  const date = document.getElementById('holiday-date').value;
  const desc = document.getElementById('holiday-desc').value.trim();
  if (!date || !desc) return;
  state.holidays = state.holidays.filter(h => h.date !== date);
  state.holidays.push({ date, desc });
  document.getElementById('holiday-date').value = '';
  document.getElementById('holiday-desc').value = '';
  saveLocal();
  renderHolidays();
  generatePeriodRows();
}

function removeHoliday(date) {
  state.holidays = state.holidays.filter(h => h.date !== date);
  saveLocal();
  renderHolidays();
  generatePeriodRows();
}

// ==================== SIGNATURE PAD CANVAS ====================
function openSignatureModal() {
  const c = getActiveClient();
  document.getElementById('lbl-sig-emp').textContent = document.getElementById('employee-name').value || 'Karyawan';
  document.getElementById('lbl-sig-u1').textContent = `${c.signer_1_name || 'User 1'} (${c.signer_1_label})`;
  document.getElementById('lbl-sig-u2').textContent = `${c.signer_2_name || 'User 2'} (${c.signer_2_label})`;
  document.getElementById('sig-modal').classList.remove('hidden');
}

function closeSignatureModal() {
  ['emp', 'u1', 'u2'].forEach(key => {
    const canvas = document.getElementById(`pad-${key}`);
    state.signatures[key] = canvas.toDataURL('image/png');
  });
  saveLocal();
  document.getElementById('sig-modal').classList.add('hidden');
}

function clearPad(key) {
  const canvas = document.getElementById(`pad-${key}`);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  state.signatures[key] = null;
  saveLocal();
}

function initSignaturePads() {
  ['emp', 'u1', 'u2'].forEach(key => {
    const canvas = document.getElementById(`pad-${key}`);
    const ctx = canvas.getContext('2d');
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    let drawing = false;

    const getPos = (e) => {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return { x: clientX - rect.left, y: clientY - rect.top };
    };

    const start = (e) => { drawing = true; const p = getPos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); };
    const move = (e) => { if (!drawing) return; e.preventDefault(); const p = getPos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); };
    const stop = () => { drawing = false; };

    canvas.addEventListener('mousedown', start);
    canvas.addEventListener('mousemove', move);
    window.addEventListener('mouseup', stop);
    canvas.addEventListener('touchstart', start);
    canvas.addEventListener('touchmove', move);
    canvas.addEventListener('touchend', stop);
  });
}

// ==================== OPTIONAL SUPABASE INTEGRATION ====================
function initSupabase() {
  if (state.sbUrl && state.sbKey && window.supabase) {
    supabaseClient = window.supabase.createClient(state.sbUrl, state.sbKey);
  }
}

function saveSupabaseConfig() {
  state.sbUrl = document.getElementById('sb-url').value.trim();
  state.sbKey = document.getElementById('sb-key').value.trim();
  localStorage.setItem('ts_sb_url', state.sbUrl);
  localStorage.setItem('ts_sb_key', state.sbKey);
  initSupabase();
  showAlert('success', 'Konfigurasi Supabase disimpan. Siap melakukan sinkronisasi data SaaS.');
}

async function syncToSupabase() {
  if (!supabaseClient) {
    showAlert('error', 'Isi Supabase URL dan Anon Key terlebih dahulu.');
    return;
  }
  showAlert('info', 'Mengirim data konfigurasi client & timesheet ke Supabase...');
}
