const ADMIN_SESSION_DURATION = 6 * 60 * 60 * 1000;
const ADMIN_FORMAT_RP = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  minimumFractionDigits: 0
});

let adminProsesCounter = 0;

function getAdminGasUrl() {
  return (window.CONFIG && window.CONFIG.GAS_URL) ? window.CONFIG.GAS_URL : '';
}

function getFreshAdminGasUrl() {
  const baseUrl = getAdminGasUrl();
  if (!baseUrl) return '';
  const sep = baseUrl.includes('?') ? '&' : '?';
  return `${baseUrl}${sep}_t=${Date.now()}`;
}

async function parseGasResponse_(res) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch (err) {
    console.error('Respons GAS bukan JSON valid:', text);
    throw new Error('Respons server tidak valid.');
  }
}

async function postGasAdmin(payload) {
  const url = getFreshAdminGasUrl();
  if (!url) throw new Error('CONFIG.GAS_URL belum ditemukan.');
  const res = await fetch(url, {
    method: 'POST',
    cache: 'no-store',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload)
  });
  return await parseGasResponse_(res);
}

async function fetchDataAdminGas() {
  const url = getFreshAdminGasUrl();
  if (!url) throw new Error('CONFIG.GAS_URL belum ditemukan.');
  const res = await fetch(url, { cache: 'no-store' });
  return await parseGasResponse_(res);
}

function getSesiAdmin() {
  const loginTime = parseInt(localStorage.getItem('tepak_admin_login_time') || '0', 10);
  const userId = localStorage.getItem('tepak_admin_user') || '';
  const nama = localStorage.getItem('tepak_admin_nama') || userId || 'Admin';
  const role = localStorage.getItem('tepak_admin_role') || '';
  const mustChangePass = localStorage.getItem('tepak_admin_must_change_pass') === 'true';
  const valid = Boolean(loginTime && (Date.now() - loginTime) < ADMIN_SESSION_DURATION && role);

  return { valid, userId, nama, role, mustChangePass };
}

function simpanSesiAdmin(json, fallbackUserId) {
  const rawRole = String(json.role || 'admin').trim().toLowerCase();
  const role = rawRole === 'superadmin' ? 'superadmin' : 'admin';
  const nama = json.nama || json.userId || fallbackUserId;
  localStorage.setItem('tepak_admin_user', json.userId || fallbackUserId);
  localStorage.setItem('tepak_admin_nama', nama);
  localStorage.setItem('tepak_admin_role', role);
  localStorage.setItem('tepak_admin_must_change_pass', json.mustChangePassword ? 'true' : 'false');
  localStorage.setItem('tepak_admin_login_time', Date.now().toString());
}

function hapusSesiAdmin() {
  localStorage.removeItem('tepak_admin_user');
  localStorage.removeItem('tepak_admin_nama');
  localStorage.removeItem('tepak_admin_role');
  localStorage.removeItem('tepak_admin_must_change_pass');
  localStorage.removeItem('tepak_admin_login_time');
}

function isSuperadminRole(role = null) {
  const activeRole = role || localStorage.getItem('tepak_admin_role') || '';
  return activeRole === 'superadmin';
}

function mulaiProsesAdmin(pesan = 'Sedang memproses...') {
  adminProsesCounter++;
  const bar = document.getElementById('prosesIndicatorBar');
  const txt = document.getElementById('prosesIndicatorText');
  if (txt) txt.innerText = pesan;
  if (bar) {
    bar.classList.remove('hidden');
    bar.classList.add('flex');
  }
}

function selesaiProsesAdmin() {
  adminProsesCounter = Math.max(0, adminProsesCounter - 1);
  if (adminProsesCounter === 0) {
    const bar = document.getElementById('prosesIndicatorBar');
    if (bar) {
      bar.classList.add('hidden');
      bar.classList.remove('flex');
    }
  }
}

async function jalankanProsesAdmin(btn, labelProses, pesanBar, fn) {
  const teksAsli = btn ? btn.innerText : '';
  const disabledAsli = btn ? btn.disabled : false;
  if (btn) {
    btn.innerText = labelProses;
    btn.disabled = true;
  }
  mulaiProsesAdmin(pesanBar);
  try {
    return await fn();
  } finally {
    selesaiProsesAdmin();
    if (btn) {
      btn.innerText = teksAsli;
      btn.disabled = disabledAsli;
    }
  }
}

function tampilkanNotifAdmin(judul, deskripsi) {
  const modal = document.getElementById('customModal');
  if (!modal) {
    alert(`${judul}: ${deskripsi}`);
    return;
  }
  document.getElementById('modalTitle').innerText = judul;
  document.getElementById('modalDesc').innerText = deskripsi;
  const btnConfirm = document.getElementById('modalBtnConfirm');
  const btnCancel = document.getElementById('modalBtnCancel');
  btnConfirm.innerText = 'OK';
  const isGagal = /gagal|error|validasi/i.test(judul);
  btnConfirm.className = isGagal
    ? 'flex-1 font-bold text-xs py-2.5 px-3 rounded-xl transition text-white bg-rose-600 hover:bg-rose-700'
    : 'flex-1 font-bold text-xs py-2.5 px-3 rounded-xl transition text-white bg-blue-600 hover:bg-blue-700';
  btnCancel.classList.add('hidden');
  modal.classList.remove('hidden');

  const baru = btnConfirm.cloneNode(true);
  btnConfirm.parentNode.replaceChild(baru, btnConfirm);
  baru.addEventListener('click', () => {
    modal.classList.add('hidden');
    btnCancel.classList.remove('hidden');
  });
}

function tampilkanKonfirmasiAdmin(judul, deskripsi, teksTombol, kelasTombol, onConfirm) {
  const modal = document.getElementById('customModal');
  if (!modal) {
    if (confirm(`${judul}\n${deskripsi}`)) onConfirm();
    return;
  }
  document.getElementById('modalTitle').innerText = judul;
  document.getElementById('modalDesc').innerText = deskripsi;
  const btnConfirm = document.getElementById('modalBtnConfirm');
  const btnCancel = document.getElementById('modalBtnCancel');
  btnConfirm.innerText = teksTombol;
  btnConfirm.className = 'flex-1 font-bold text-xs py-2.5 px-3 rounded-xl transition text-white ' + kelasTombol;
  btnCancel.classList.remove('hidden');
  modal.classList.remove('hidden');

  const baruConfirm = btnConfirm.cloneNode(true);
  const baruCancel = btnCancel.cloneNode(true);
  btnConfirm.parentNode.replaceChild(baruConfirm, btnConfirm);
  btnCancel.parentNode.replaceChild(baruCancel, btnCancel);

  baruConfirm.addEventListener('click', () => {
    modal.classList.add('hidden');
    onConfirm();
  });
  baruCancel.addEventListener('click', () => {
    modal.classList.add('hidden');
  });
}

function renderPillNavAdmin(containerId, activeKey, role) {
  const nav = document.getElementById(containerId);
  if (!nav) return;

  if (role !== 'superadmin') {
    nav.classList.add('hidden');
    nav.classList.remove('flex');
    nav.innerHTML = '';
    return;
  }

  const menus = [
    { key: 'hub', label: '🏠 Hub', href: 'admin.html' },
    { key: 'jadwal', label: '📅 Jadwal', href: 'admin-jadwal.html' },
    { key: 'peserta', label: '🏅 Peserta', href: 'admin-peserta.html' },
    { key: 'voucher', label: '🎁 Voucher', href: 'admin-voucher.html' },
    { key: 'users', label: '👥 Users', href: 'admin-users.html' }
  ];

  nav.innerHTML = menus.map(item => {
    const aktif = item.key === activeKey;
    const cls = aktif
      ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200';
    return `<a href="${item.href}" class="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border text-[11px] font-bold transition whitespace-nowrap shrink-0 ${cls}">${item.label}</a>`;
  }).join('');

  nav.classList.remove('hidden');
  nav.classList.add('flex');
}

function escapeHtmlAdmin(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isPesertaAktifAdmin(p) {
  const st = String(p?.status || '').toLowerCase();
  return Boolean(st) && !st.includes('dihapus') && !st.includes('expired');
}

function bersihkanKodeVoucherAdmin(raw) {
  if (!raw) return '';
  return String(raw)
    .replace(/voucher\s*digunakan\s*:/i, '')
    .trim()
    .toUpperCase();
}