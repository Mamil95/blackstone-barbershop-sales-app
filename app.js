(() => {
  'use strict';

  const STORAGE_KEY = 'blackstone_barbershop_pos_v1';
  const TRANSPORT_FEE = 25000;
  const PLATFORM_FEE = 2000;
  const TIME_SLOTS = ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00', '19:00', '20:00'];

  const SERVICES = [
    {
      id: 1,
      name: 'Gentleman Cut',
      category: 'HAIRCUT',
      duration: 45,
      price: 150000,
      description: 'Konsultasi gaya rambut, haircut presisi, cuci rambut, pijat ringan, dan styling akhir.'
    },
    {
      id: 2,
      name: 'Beard Trim & Shape',
      category: 'SHAVING',
      duration: 20,
      price: 50000,
      description: 'Perapian jenggot & kumis simetris dengan handuk hangat serta aftershave balm.'
    },
    {
      id: 3,
      name: 'Pompadour Styling',
      category: 'TREATMENT',
      duration: 15,
      price: 35000,
      description: 'Blow-dry volume dan aplikasi pomade premium untuk tampilan formal tahan lama.'
    },
    {
      id: 4,
      name: 'Hair Coloring',
      category: 'COLORING',
      duration: 60,
      price: 180000,
      description: 'Pewarnaan rambut natural black atau ash tone tanpa merusak kelembapan rambut.'
    },
    {
      id: 5,
      name: 'Full Grooming Package',
      category: 'PACKAGE',
      duration: 75,
      price: 225000,
      description: 'Paket lengkap: Gentleman Cut + Beard Trim + Hot Towel + Hair Wash & Tonic.'
    },
    {
      id: 6,
      name: 'Executive Fade & Spa',
      category: 'TREATMENT',
      duration: 50,
      price: 175000,
      description: 'Skin fade presisi dipadukan perawatan kulit kepala anti-ketombe & relaksasi.'
    }
  ];

  const BARBERS = [
    { id: 1, name: 'Marco Veratti', role: 'Senior Stylist', exp: 8, rating: 4.9, reviews: 450, initials: 'MV' },
    { id: 2, name: 'Dimas Pratama', role: 'Fade Specialist', exp: 5, rating: 4.8, reviews: 280, initials: 'DP' },
    { id: 3, name: 'Raka Wijaya', role: 'Beard & Color Master', exp: 6, rating: 4.9, reviews: 310, initials: 'RW' }
  ];

  const AI_PROFILES = {
    OVAL: {
      summary: 'Bentuk wajah Oval memiliki proporsi dahi dan rahang yang seimbang. Hampir seluruh potongan klasik hingga modern cocok untuk Anda.',
      ratios: 'Rasio Panjang/Lebar 1.42 · Rahang Seimbang · Dahi Proporsional',
      recommendations: [
        { style: 'Executive Pompadour', match: 96, serviceId: 5, reason: 'Memberi volume elegan di bagian atas tanpa membuat wajah terlihat memanjang.' },
        { style: 'Classic Gentleman Side Part', match: 93, serviceId: 1, reason: 'Menegaskan kesan rapi untuk aktivitas profesional maupun acara formal.' },
        { style: 'Pompadour Finish & Tonic', match: 89, serviceId: 3, reason: 'Styling cepat sebelum meeting agar rambut bervolume dan berkilau alami.' }
      ]
    },
    SQUARE: {
      summary: 'Bentuk wajah Square menonjolkan garis rahang tegas. Potongan dengan sisi taper rapi akan mempertegas karakter maskulin Anda.',
      ratios: 'Rahang Tegas · Tulang Pipi Lebar · Sudut Dahi Lurus',
      recommendations: [
        { style: 'Textured Crop Mid Fade', match: 95, serviceId: 6, reason: 'Gradasi fade bersih memperhalus sudut pelipis sekaligus menonjolkan rahang.' },
        { style: 'Sharp Quiff & Beard Shape', match: 92, serviceId: 5, reason: 'Kombinasi volume atas dan garis jenggot tipis menciptakan harmoni vertikal.' }
      ]
    },
    ROUND: {
      summary: 'Bentuk wajah Round cocok dengan potongan bersudut di sisi dan bervolume di bagian atas untuk memberikan siluet lebih tirus.',
      ratios: 'Pipi Penuh · Rahang Lembut · Panjang ≈ Lebar',
      recommendations: [
        { style: 'High Fade Angular Quiff', match: 94, serviceId: 1, reason: 'Sisi samping tipis dan tinggi di puncak membantu memanjangkan proporsi wajah.' },
        { style: 'Boxed Beard Trim & Taper', match: 90, serviceId: 2, reason: 'Garis jenggot bersudut menciptakan ilusi rahang lebih tajam.' }
      ]
    },
    DIAMOND: {
      summary: 'Bentuk wajah Diamond memiliki tulang pipi menonjol dengan dahi dan dagu lebih ramping. Tekstur natural di bagian depan sangat ideal.',
      ratios: 'Tulang Pipi Dominan · Dahi & Dagu Ramping',
      recommendations: [
        { style: 'Textured Fringe & Layered Cut', match: 95, serviceId: 1, reason: 'Layer bagian depan menyeimbangkan lebar tulang pipi dan dahi.' },
        { style: 'Ash Tone Color & Full Grooming', match: 90, serviceId: 4, reason: 'Dimensi warna hangat menonjolkan tekstur layer agar rambut tampak lebih bervolume.' }
      ]
    }
  };

  const STATUS_META = {
    PENDING_PAYMENT: { label: 'Menunggu Bayar', next: 'BARBER_ASSIGNED', nextLabel: 'Konfirmasi Bayar' },
    BARBER_ASSIGNED: { label: 'Dijadwalkan', next: 'ON_THE_WAY', nextLabel: 'Berangkat / Siap' },
    ON_THE_WAY: { label: 'Menuju Lokasi', next: 'ARRIVED', nextLabel: 'Tiba / Mulai Cut' },
    ARRIVED: { label: 'Sedang Dikerjakan', next: 'COMPLETED', nextLabel: 'Selesaikan Order' },
    COMPLETED: { label: 'Selesai', next: null, nextLabel: null },
    CANCELLED: { label: 'Dibatalkan', next: null, nextLabel: null }
  };

  const PAYMENT_LABELS = {
    QRIS: 'QRIS',
    BANK_TRANSFER_VA: 'Transfer VA',
    EWALLET: 'E-Wallet',
    CASH: 'Tunai',
    COD: 'COD'
  };

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function toISODate(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
  }

  function shiftDate(daysDelta) {
    const d = new Date();
    d.setDate(d.getDate() + daysDelta);
    return toISODate(d);
  }

  function formatRupiah(amount) {
    const num = Math.round(Number(amount) || 0);
    return 'Rp ' + num.toLocaleString('id-ID');
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function createSeedState() {
    const seedOrders = [
      {
        code: 'BS-DEMO-1001',
        date: shiftDate(-6),
        time: '10:00',
        customerName: 'Budi Santoso',
        customerPhone: '081311223344',
        address: 'Cabang Sudirman Tower',
        notes: 'Classic side part rapi',
        barberId: 1,
        serviceIds: [1],
        serviceType: 'IN_STORE',
        paymentMethod: 'QRIS',
        status: 'COMPLETED',
        subtotal: 150000,
        transportFee: 0,
        platformFee: 2000,
        total: 152000
      },
      {
        code: 'BS-DEMO-1002',
        date: shiftDate(-5),
        time: '14:00',
        customerName: 'Siska Amelia',
        customerPhone: '081234567890',
        address: 'Sudirman Residence Tower B Unit 14A',
        notes: 'Suami minta Executive Pompadour',
        barberId: 1,
        serviceIds: [5],
        serviceType: 'HOME_SERVICE',
        paymentMethod: 'QRIS',
        status: 'COMPLETED',
        subtotal: 225000,
        transportFee: 25000,
        platformFee: 2000,
        total: 252000
      },
      {
        code: 'BS-DEMO-1003',
        date: shiftDate(-4),
        time: '16:00',
        customerName: 'Kevin Wijaya',
        customerPhone: '081599887766',
        address: 'Cabang Sudirman Tower',
        notes: 'Dark espresso color',
        barberId: 3,
        serviceIds: [4],
        serviceType: 'IN_STORE',
        paymentMethod: 'BANK_TRANSFER_VA',
        status: 'COMPLETED',
        subtotal: 180000,
        transportFee: 0,
        platformFee: 2000,
        total: 182000
      },
      {
        code: 'BS-DEMO-1004',
        date: shiftDate(-3),
        time: '11:00',
        customerName: 'Ahmad Fauzi',
        customerPhone: '081700112233',
        address: 'Cabang Sudirman Tower',
        notes: 'Beard trim + styling',
        barberId: 3,
        serviceIds: [2, 3],
        serviceType: 'IN_STORE',
        paymentMethod: 'CASH',
        status: 'COMPLETED',
        subtotal: 85000,
        transportFee: 0,
        platformFee: 2000,
        total: 87000
      },
      {
        code: 'BS-DEMO-1005',
        date: shiftDate(-2),
        time: '15:00',
        customerName: 'Rizky Ramadhan',
        customerPhone: '081298765432',
        address: 'Cabang Sudirman Tower',
        notes: 'Mid skin fade',
        barberId: 2,
        serviceIds: [6],
        serviceType: 'IN_STORE',
        paymentMethod: 'EWALLET',
        status: 'COMPLETED',
        subtotal: 175000,
        transportFee: 0,
        platformFee: 2000,
        total: 177000
      },
      {
        code: 'BS-DEMO-1006',
        date: shiftDate(-2),
        time: '19:00',
        customerName: 'Daniel Kusuma',
        customerPhone: '081877665544',
        address: 'SCBD Office Suite Lt. 9',
        notes: 'Full grooming sebelum dinner',
        barberId: 1,
        serviceIds: [5],
        serviceType: 'HOME_SERVICE',
        paymentMethod: 'QRIS',
        status: 'COMPLETED',
        subtotal: 225000,
        transportFee: 25000,
        platformFee: 2000,
        total: 252000
      },
      {
        code: 'BS-DEMO-1007',
        date: shiftDate(-1),
        time: '13:00',
        customerName: 'Fajar Nugroho',
        customerPhone: '081345678912',
        address: 'Cabang Sudirman Tower',
        notes: 'Gentleman cut standar',
        barberId: 2,
        serviceIds: [1],
        serviceType: 'IN_STORE',
        paymentMethod: 'CASH',
        status: 'COMPLETED',
        subtotal: 150000,
        transportFee: 0,
        platformFee: 2000,
        total: 152000
      },
      {
        code: 'BS-DEMO-1008',
        date: shiftDate(-1),
        time: '17:00',
        customerName: 'Bagas Prakoso',
        customerPhone: '081122334455',
        address: 'Kuningan City Residence',
        notes: 'Haircut + beard shape',
        barberId: 3,
        serviceIds: [1, 2],
        serviceType: 'HOME_SERVICE',
        paymentMethod: 'COD',
        status: 'COMPLETED',
        subtotal: 200000,
        transportFee: 25000,
        platformFee: 2000,
        total: 227000
      },
      {
        code: 'BS-DEMO-1009',
        date: shiftDate(0),
        time: '10:00',
        customerName: 'Aditya Mahendra',
        customerPhone: '081266778899',
        address: 'Cabang Sudirman Tower',
        notes: 'Walk-in pagi',
        barberId: 1,
        serviceIds: [1, 3],
        serviceType: 'IN_STORE',
        paymentMethod: 'QRIS',
        status: 'COMPLETED',
        subtotal: 185000,
        transportFee: 0,
        platformFee: 2000,
        total: 187000
      },
      {
        code: 'BS-DEMO-1010',
        date: shiftDate(0),
        time: '14:00',
        customerName: 'Reza Alamsyah',
        customerPhone: '081900223344',
        address: 'Senopati Suites 12C',
        notes: 'Tunggu konfirmasi lobi',
        barberId: 2,
        serviceIds: [6],
        serviceType: 'HOME_SERVICE',
        paymentMethod: 'EWALLET',
        status: 'BARBER_ASSIGNED',
        subtotal: 175000,
        transportFee: 25000,
        platformFee: 2000,
        total: 202000
      },
      {
        code: 'BS-DEMO-1011',
        date: shiftDate(0),
        time: '16:00',
        customerName: 'Hendra Gunawan',
        customerPhone: '081511224466',
        address: 'Cabang Sudirman Tower',
        notes: 'Batal mendadak keluar kota',
        barberId: 1,
        serviceIds: [1],
        serviceType: 'IN_STORE',
        paymentMethod: 'CASH',
        status: 'CANCELLED',
        subtotal: 150000,
        transportFee: 0,
        platformFee: 2000,
        total: 152000
      }
    ];

    return {
      orders: seedOrders,
      closedSlots: [`1|${shiftDate(0)}|19:00`]
    };
  }

  function loadState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createSeedState();
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.orders)) return createSeedState();
      return {
        orders: parsed.orders,
        closedSlots: Array.isArray(parsed.closedSlots) ? parsed.closedSlots : []
      };
    } catch {
      return createSeedState();
    }
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Safe fallback when storage is unavailable
    }
  }

  let state = loadState();

  const ui = {
    activeTab: 'catalog',
    catalogCategory: 'ALL',
    catalogSearch: '',
    bookingSelectedServices: [1],
    bookingSelectedTime: '11:00',
    aiFaceShape: 'OVAL',
    posStatusFilter: 'ALL',
    salesRange: 'ALL'
  };

  let toastTimer = null;
  function showToast(message) {
    const el = document.getElementById('app-toast');
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 3200);
  }

  function getServiceById(id) {
    return SERVICES.find(s => s.id === Number(id));
  }

  function getBarberById(id) {
    return BARBERS.find(b => b.id === Number(id)) || BARBERS[0];
  }

  function getServiceNames(serviceIds) {
    return (serviceIds || [])
      .map(id => getServiceById(id)?.name)
      .filter(Boolean)
      .join(' + ');
  }

  function isSlotUnavailable(barberId, dateStr, timeStr) {
    const key = `${barberId}|${dateStr}|${timeStr}`;
    if (state.closedSlots.includes(key)) return { blocked: true, reason: 'Tutup' };
    const booked = state.orders.some(
      o => Number(o.barberId) === Number(barberId) && o.date === dateStr && o.time === timeStr && o.status !== 'CANCELLED'
    );
    if (booked) return { blocked: true, reason: 'Terisi' };
    return { blocked: false, reason: '' };
  }

  function switchTab(tabName) {
    ui.activeTab = tabName;
    document.querySelectorAll('.tab-panel').forEach(panel => {
      const isTarget = panel.id === `tab-${tabName}`;
      panel.hidden = !isTarget;
      panel.classList.toggle('is-active', isTarget);
    });
    document.querySelectorAll('.nav-btn[data-tab]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.tab === tabName);
    });
    const mobileNav = document.getElementById('mobile-nav');
    const menuBtn = document.getElementById('btn-mobile-menu');
    mobileNav.hidden = true;
    menuBtn.setAttribute('aria-expanded', 'false');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderHeaderAndHero() {
    const activeCount = state.orders.filter(o => o.status !== 'COMPLETED' && o.status !== 'CANCELLED').length;
    document.getElementById('badge-active-orders').textContent = String(activeCount);

    const completed = state.orders.filter(o => o.status === 'COMPLETED');
    const totalRev = completed.reduce((acc, o) => acc + o.total, 0);
    document.getElementById('hero-revenue').textContent = formatRupiah(totalRev);
    document.getElementById('hero-orders').textContent = `${completed.length} Order`;
  }

  function renderCatalog() {
    const grid = document.getElementById('services-grid');
    const q = ui.catalogSearch.trim().toLowerCase();
    const list = SERVICES.filter(s => {
      const catOk = ui.catalogCategory === 'ALL' || s.category === ui.catalogCategory;
      const searchOk = !q || s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q);
      return catOk && searchOk;
    });

    if (list.length === 0) {
      grid.innerHTML = `<div class="card"><p class="muted-note">Tidak ada layanan yang cocok dengan pencarian Anda.</p></div>`;
    } else {
      grid.innerHTML = list.map(s => `
        <article class="card service-card">
          <div>
            <span class="service-cat-badge">${escapeHtml(s.category)}</span>
            <h3>${escapeHtml(s.name)}</h3>
            <p>${escapeHtml(s.description)}</p>
          </div>
          <div class="service-card-footer">
            <div>
              <span class="service-price">${formatRupiah(s.price)}</span>
              <span class="service-duration">Estimasi ${s.duration} menit</span>
            </div>
            <button type="button" class="btn btn-sm btn-primary" data-book-service="${s.id}">Pilih Layanan</button>
          </div>
        </article>
      `).join('');
    }

    const barbersGrid = document.getElementById('barbers-grid');
    barbersGrid.innerHTML = BARBERS.map(b => `
      <article class="card barber-card">
        <div class="barber-avatar" aria-hidden="true">${escapeHtml(b.initials)}</div>
        <div class="barber-meta">
          <h3>${escapeHtml(b.name)}</h3>
          <p>${escapeHtml(b.role)} · ${b.exp} thn · ★ ${b.rating.toFixed(1)} (${b.reviews})</p>
        </div>
        <button type="button" class="btn btn-sm btn-outline" data-pick-barber="${b.id}">Pilih</button>
      </article>
    `).join('');
  }

  function renderBookingForm() {
    const checklist = document.getElementById('booking-service-checklist');
    checklist.innerHTML = SERVICES.map(s => {
      const checked = ui.bookingSelectedServices.includes(s.id);
      return `
        <label class="check-tile ${checked ? 'is-selected' : ''}">
          <input type="checkbox" value="${s.id}" ${checked ? 'checked' : ''} />
          <span class="check-tile-info">
            <strong>${escapeHtml(s.name)}</strong>
            <small>${formatRupiah(s.price)} · ${s.duration} mnt</small>
          </span>
        </label>
      `;
    }).join('');

    renderBookingSlots();
    renderBookingSummary();
  }

  function renderBookingSlots() {
    const barberId = Number(document.getElementById('booking-barber').value || 1);
    const dateStr = document.getElementById('booking-date').value || shiftDate(0);
    const container = document.getElementById('booking-slots-grid');

    const availableSlots = TIME_SLOTS.filter(t => !isSlotUnavailable(barberId, dateStr, t).blocked);
    if (ui.bookingSelectedTime && isSlotUnavailable(barberId, dateStr, ui.bookingSelectedTime).blocked) {
      ui.bookingSelectedTime = availableSlots[0] || '';
    }

    container.innerHTML = TIME_SLOTS.map(time => {
      const check = isSlotUnavailable(barberId, dateStr, time);
      const isSelected = !check.blocked && ui.bookingSelectedTime === time;
      return `
        <button type="button"
          class="slot-btn ${isSelected ? 'is-selected' : ''} ${check.blocked ? 'is-closed' : ''}"
          data-booking-slot="${time}"
          ${check.blocked ? 'disabled title="Slot ' + check.reason + '"' : ''}>
          ${time}${check.blocked ? ' (' + check.reason + ')' : ''}
        </button>
      `;
    }).join('');
  }

  function renderBookingSummary() {
    const selected = ui.bookingSelectedServices.map(getServiceById).filter(Boolean);
    const serviceType = document.querySelector('input[name="serviceType"]:checked')?.value || 'IN_STORE';
    const barber = getBarberById(document.getElementById('booking-barber').value || 1);
    const dateStr = document.getElementById('booking-date').value || shiftDate(0);

    document.getElementById('address-group').hidden = serviceType !== 'HOME_SERVICE';

    const itemsEl = document.getElementById('summary-selected-services');
    if (selected.length === 0) {
      itemsEl.innerHTML = '<p class="muted-note">Belum ada layanan dipilih.</p>';
    } else {
      itemsEl.innerHTML = selected.map(s => `
        <div class="summary-item-line">
          <span>${escapeHtml(s.name)}</span>
          <strong>${formatRupiah(s.price)}</strong>
        </div>
      `).join('');
    }

    const subtotal = selected.reduce((sum, s) => sum + s.price, 0);
    const transportFee = serviceType === 'HOME_SERVICE' ? TRANSPORT_FEE : 0;
    const total = subtotal > 0 ? subtotal + transportFee + PLATFORM_FEE : 0;

    document.getElementById('summary-schedule').textContent =
      `${barber.name} · ${dateStr} ${ui.bookingSelectedTime || '(pilih jam)'}`;
    document.getElementById('summary-subtotal').textContent = formatRupiah(subtotal);
    document.getElementById('summary-transport').textContent = formatRupiah(transportFee);
    document.getElementById('summary-platform').textContent = subtotal > 0 ? formatRupiah(PLATFORM_FEE) : 'Rp 0';
    document.getElementById('summary-total').textContent = formatRupiah(total);
  }

  function renderAIRecommendations() {
    const profile = AI_PROFILES[ui.aiFaceShape] || AI_PROFILES.OVAL;
    document.getElementById('ai-result-summary').innerHTML = `
      <strong>Bentuk Wajah Terdeteksi: ${escapeHtml(ui.aiFaceShape)}</strong>
      <p class="muted-note mt-sm">${escapeHtml(profile.ratios)}</p>
      <p style="margin:6px 0 0">${escapeHtml(profile.summary)}</p>
    `;

    document.getElementById('ai-recommendations-list').innerHTML = profile.recommendations.map(rec => {
      const svc = getServiceById(rec.serviceId);
      return `
        <div class="ai-rec-card">
          <div style="flex:1;min-width:220px;">
            <span class="match-badge">${rec.match}% Kecocokan</span>
            <h4>${escapeHtml(rec.style)}</h4>
            <p class="muted-note" style="margin:4px 0 0">${escapeHtml(rec.reason)}</p>
            <p style="margin:6px 0 0;font-size:0.84rem;">Paket disarankan: <strong class="gold-text">${escapeHtml(svc.name)} (${formatRupiah(svc.price)})</strong></p>
          </div>
          <button type="button" class="btn btn-sm btn-primary" data-apply-ai-style="${svc.id}" data-style-name="${escapeHtml(rec.style)}">
            Booking Gaya Ini
          </button>
        </div>
      `;
    }).join('');
  }

  function renderPOS() {
    const svcId = Number(document.getElementById('pos-service').value || 1);
    const svc = getServiceById(svcId);
    document.getElementById('pos-walkin-total').textContent = formatRupiah((svc?.price || 0) + PLATFORM_FEE);

    // Schedule slots manager
    const barberId = Number(document.getElementById('sched-barber').value || 1);
    const dateStr = document.getElementById('sched-date').value || shiftDate(0);
    document.getElementById('pos-schedule-slots').innerHTML = TIME_SLOTS.map(t => {
      const key = `${barberId}|${dateStr}|${t}`;
      const isClosed = state.closedSlots.includes(key);
      const isBooked = state.orders.some(
        o => Number(o.barberId) === barberId && o.date === dateStr && o.time === t && o.status !== 'CANCELLED'
      );
      return `
        <button type="button"
          class="slot-btn ${isClosed ? 'is-closed' : isBooked ? 'is-selected' : ''}"
          data-toggle-slot="${t}"
          ${isBooked ? 'disabled title="Sudah ada booking pelanggan"' : ''}>
          ${t} ${isBooked ? '(Booked)' : isClosed ? '(Tutup)' : '(Buka)'}
        </button>
      `;
    }).join('');

    // Orders table
    const filtered = state.orders.filter(o => {
      if (ui.posStatusFilter === 'ACTIVE') return o.status !== 'COMPLETED' && o.status !== 'CANCELLED';
      if (ui.posStatusFilter === 'COMPLETED') return o.status === 'COMPLETED';
      if (ui.posStatusFilter === 'CANCELLED') return o.status === 'CANCELLED';
      return true;
    }).sort((a, b) => (b.date + b.time + b.code).localeCompare(a.date + a.time + a.code));

    const tbody = document.getElementById('pos-orders-tbody');
    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" class="muted-note">Belum ada transaksi pada filter ini.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map(o => {
      const meta = STATUS_META[o.status] || { label: o.status, next: null };
      const barber = getBarberById(o.barberId);
      return `
        <tr>
          <td><span class="code-pill">${escapeHtml(o.code)}</span></td>
          <td>${escapeHtml(o.date)}<br><small class="muted-note">${escapeHtml(o.time)}</small></td>
          <td><strong>${escapeHtml(o.customerName)}</strong><br><small class="muted-note">${escapeHtml(o.customerPhone || '-')}</small></td>
          <td>${escapeHtml(getServiceNames(o.serviceIds))}<br><small class="muted-note">Barber: ${escapeHtml(barber.name)}</small></td>
          <td>${o.serviceType === 'HOME_SERVICE' ? 'Home Service' : 'In-Store'}<br><small class="muted-note">${escapeHtml(PAYMENT_LABELS[o.paymentMethod] || o.paymentMethod)}</small></td>
          <td class="num">${formatRupiah(o.total)}</td>
          <td><span class="status-pill status-${escapeHtml(o.status)}">${escapeHtml(meta.label)}</span></td>
          <td>
            <div class="table-actions">
              ${meta.next ? `<button type="button" class="mini-btn mini-btn-primary" data-advance-order="${escapeHtml(o.code)}">${escapeHtml(meta.nextLabel)}</button>` : ''}
              ${o.status !== 'COMPLETED' && o.status !== 'CANCELLED' ? `<button type="button" class="mini-btn" data-cancel-order="${escapeHtml(o.code)}">Batal</button>` : ''}
              <button type="button" class="mini-btn" data-view-receipt="${escapeHtml(o.code)}">Struk</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function getFilteredSalesOrders() {
    const start = document.getElementById('sales-date-start').value;
    const end = document.getElementById('sales-date-end').value;
    const payment = document.getElementById('sales-filter-payment').value;
    const sType = document.getElementById('sales-filter-type').value;
    const barber = document.getElementById('sales-filter-barber').value;
    const q = document.getElementById('sales-search').value.trim().toLowerCase();

    return state.orders.filter(o => {
      if (start && o.date < start) return false;
      if (end && o.date > end) return false;
      if (payment !== 'ALL' && o.paymentMethod !== payment) return false;
      if (sType !== 'ALL' && o.serviceType !== sType) return false;
      if (barber !== 'ALL' && String(o.barberId) !== barber) return false;
      if (q) {
        const hay = `${o.code} ${o.customerName} ${getServiceNames(o.serviceIds)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => (b.date + b.time + b.code).localeCompare(a.date + a.time + a.code));
  }

  function renderDailyChart(completedOrders) {
    const wrap = document.getElementById('daily-revenue-chart');
    const byDate = new Map();
    for (let i = 6; i >= 0; i--) {
      byDate.set(shiftDate(-i), 0);
    }
    completedOrders.forEach(o => {
      if (byDate.has(o.date)) {
        byDate.set(o.date, byDate.get(o.date) + o.total);
      }
    });

    // If filtered range has dates outside last 7 days, include up to 7 most recent dates from completedOrders
    if (completedOrders.length > 0 && Array.from(byDate.values()).every(v => v === 0)) {
      byDate.clear();
      const uniqueDates = Array.from(new Set(completedOrders.map(o => o.date))).sort().slice(-7);
      uniqueDates.forEach(d => byDate.set(d, 0));
      completedOrders.forEach(o => {
        if (byDate.has(o.date)) byDate.set(o.date, byDate.get(o.date) + o.total);
      });
    }

    const entries = Array.from(byDate.entries());
    const maxVal = Math.max(...entries.map(([, v]) => v), 100000);
    const w = 640;
    const h = 220;
    const padL = 18;
    const padB = 34;
    const padT = 26;
    const chartH = h - padB - padT;
    const barGap = 16;
    const barW = Math.max(24, (w - padL * 2 - barGap * (entries.length - 1)) / entries.length);

    const bars = entries.map(([dateStr, val], idx) => {
      const barH = Math.round((val / maxVal) * chartH);
      const x = padL + idx * (barW + barGap);
      const y = padT + (chartH - barH);
      const shortDate = dateStr.slice(5);
      const shortMoney = val >= 1000 ? `${Math.round(val / 1000)}k` : String(val);
      return `
        <g>
          <title>${dateStr}: ${formatRupiah(val)}</title>
          <rect x="${x}" y="${y}" width="${barW}" height="${Math.max(barH, 3)}" rx="6" fill="${val > 0 ? '#E5A93C' : 'rgba(255,255,255,0.12)'}" />
          <text x="${x + barW / 2}" y="${Math.max(y - 6, 14)}" text-anchor="middle" fill="#F2C063" font-size="11" font-family="monospace">${val > 0 ? shortMoney : '0'}</text>
          <text x="${x + barW / 2}" y="${h - 10}" text-anchor="middle" fill="#B8BDC9" font-size="11">${shortDate}</text>
        </g>
      `;
    }).join('');

    wrap.innerHTML = `
      <svg viewBox="0 0 ${w} ${h}" width="100%" height="220" role="img" aria-label="Grafik tren omzet harian">
        <line x1="${padL}" y1="${padT + chartH}" x2="${w - padL}" y2="${padT + chartH}" stroke="rgba(255,255,255,0.16)" stroke-width="1" />
        ${bars}
      </svg>
    `;
  }

  function renderProgressList(targetId, entries, emptyText) {
    const el = document.getElementById(targetId);
    if (entries.length === 0) {
      el.innerHTML = `<p class="muted-note">${escapeHtml(emptyText)}</p>`;
      return;
    }
    const max = Math.max(...entries.map(e => e.value), 1);
    el.innerHTML = entries.map(e => {
      const pct = Math.round((e.value / max) * 100);
      return `
        <div class="progress-item">
          <div class="progress-meta">
            <span>${escapeHtml(e.label)}</span>
            <strong>${formatRupiah(e.value)} (${e.count}x)</strong>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${pct}%"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderSalesReport() {
    const orders = getFilteredSalesOrders();
    const completed = orders.filter(o => o.status === 'COMPLETED');
    const active = orders.filter(o => o.status !== 'COMPLETED' && o.status !== 'CANCELLED');
    const cancelled = orders.filter(o => o.status === 'CANCELLED');

    const gross = completed.reduce((acc, o) => acc + o.total, 0);
    const platformTotal = completed.reduce((acc, o) => acc + o.platformFee, 0);
    const netRevenue = gross - platformTotal;
    const pendingSum = active.reduce((acc, o) => acc + o.total, 0);
    const aov = completed.length > 0 ? Math.round(gross / completed.length) : 0;

    // Service breakdown
    const svcMap = new Map();
    completed.forEach(o => {
      const ids = o.serviceIds || [];
      ids.forEach(id => {
        const svc = getServiceById(id);
        if (!svc) return;
        const cur = svcMap.get(svc.name) || { label: svc.name, value: 0, count: 0 };
        cur.value += svc.price;
        cur.count += 1;
        svcMap.set(svc.name, cur);
      });
    });
    const svcList = Array.from(svcMap.values()).sort((a, b) => b.value - a.value);

    // Payment breakdown
    const payMap = new Map();
    completed.forEach(o => {
      const lbl = PAYMENT_LABELS[o.paymentMethod] || o.paymentMethod;
      const cur = payMap.get(lbl) || { label: lbl, value: 0, count: 0 };
      cur.value += o.total;
      cur.count += 1;
      payMap.set(lbl, cur);
    });
    const payList = Array.from(payMap.values()).sort((a, b) => b.value - a.value);

    // Update KPI cards
    document.getElementById('kpi-gross-revenue').textContent = formatRupiah(gross);
    document.getElementById('kpi-pending-note').textContent =
      pendingSum > 0 ? `Potensi antrean aktif: ${formatRupiah(pendingSum)}` : 'Semua transaksi antrean sudah lunas';
    document.getElementById('kpi-net-revenue').textContent = formatRupiah(netRevenue);
    document.getElementById('kpi-platform-fee').textContent = `Biaya platform: ${formatRupiah(platformTotal)}`;
    document.getElementById('kpi-tx-count').textContent = `${orders.length} Order`;
    document.getElementById('kpi-tx-breakdown').textContent =
      `${completed.length} selesai · ${active.length} proses · ${cancelled.length} batal`;
    document.getElementById('kpi-aov').textContent = formatRupiah(aov);
    document.getElementById('kpi-top-service').textContent =
      svcList[0] ? `Terlaris: ${svcList[0].label} (${svcList[0].count}x)` : 'Terlaris: -';

    // Print metadata
    const startVal = document.getElementById('sales-date-start').value;
    const endVal = document.getElementById('sales-date-end').value;
    document.getElementById('print-period-label').textContent =
      startVal || endVal ? `${startVal || 'Awal'} s/d ${endVal || 'Sekarang'}` : 'Semua Waktu';
    document.getElementById('print-generated-at').textContent = new Date().toLocaleString('id-ID');

    renderDailyChart(completed);
    renderProgressList('service-breakdown-list', svcList, 'Belum ada layanan selesai pada filter ini.');
    renderProgressList('payment-breakdown-list', payList, 'Belum ada pembayaran selesai pada filter ini.');

    // Ledger table
    document.getElementById('ledger-count-label').textContent = `Menampilkan ${orders.length} transaksi`;
    const tbody = document.getElementById('sales-ledger-tbody');
    const tfoot = document.getElementById('sales-ledger-tfoot');

    if (orders.length === 0) {
      tbody.innerHTML = '<tr><td colspan="12" class="muted-note">Tidak ada data transaksi pada filter yang dipilih.</td></tr>';
      tfoot.innerHTML = '';
      return;
    }

    tbody.innerHTML = orders.map(o => {
      const barber = getBarberById(o.barberId);
      const statusLabel = STATUS_META[o.status]?.label || o.status;
      const otherFees = o.transportFee + o.platformFee;
      return `
        <tr>
          <td><span class="code-pill">${escapeHtml(o.code)}</span></td>
          <td>${escapeHtml(o.date)} ${escapeHtml(o.time)}</td>
          <td>${escapeHtml(o.customerName)}</td>
          <td>${escapeHtml(getServiceNames(o.serviceIds))}</td>
          <td>${escapeHtml(barber.name)}</td>
          <td>${o.serviceType === 'HOME_SERVICE' ? 'Home' : 'In-Store'}</td>
          <td>${escapeHtml(PAYMENT_LABELS[o.paymentMethod] || o.paymentMethod)}</td>
          <td><span class="status-pill status-${escapeHtml(o.status)}">${escapeHtml(statusLabel)}</span></td>
          <td class="num">${formatRupiah(o.subtotal)}</td>
          <td class="num">${formatRupiah(otherFees)}</td>
          <td class="num">${formatRupiah(o.total)}</td>
          <td class="no-print"><button type="button" class="mini-btn" data-view-receipt="${escapeHtml(o.code)}">Lihat</button></td>
        </tr>
      `;
    }).join('');

    const completedSubtotal = completed.reduce((acc, o) => acc + o.subtotal, 0);
    const completedFees = completed.reduce((acc, o) => acc + o.transportFee + o.platformFee, 0);
    tfoot.innerHTML = `
      <tr>
        <td colspan="8">TOTAL PENJUALAN SELESAI (${completed.length} transaksi lunas)</td>
        <td class="num">${formatRupiah(completedSubtotal)}</td>
        <td class="num">${formatRupiah(completedFees)}</td>
        <td class="num">${formatRupiah(gross)}</td>
        <td class="no-print"></td>
      </tr>
    `;
  }

  function renderAll() {
    renderHeaderAndHero();
    renderCatalog();
    renderBookingForm();
    renderAIRecommendations();
    renderPOS();
    renderSalesReport();
  }

  function openReceiptModal(orderCode) {
    const order = state.orders.find(o => o.code === orderCode);
    if (!order) return;
    const barber = getBarberById(order.barberId);
    const statusLabel = STATUS_META[order.status]?.label || order.status;

    document.getElementById('receipt-modal-body').innerHTML = `
      <div class="receipt-line"><strong>Kode Order</strong><span class="code-pill">${escapeHtml(order.code)}</span></div>
      <div class="receipt-line"><span>Status</span><strong>${escapeHtml(statusLabel)}</strong></div>
      <div class="receipt-line"><span>Tanggal &amp; Jam</span><span>${escapeHtml(order.date)} · ${escapeHtml(order.time)}</span></div>
      <div class="receipt-line"><span>Pelanggan</span><span>${escapeHtml(order.customerName)} (${escapeHtml(order.customerPhone || '-')})</span></div>
      <div class="receipt-line"><span>Barber</span><span>${escapeHtml(barber.name)}</span></div>
      <div class="receipt-line"><span>Tipe Layanan</span><span>${order.serviceType === 'HOME_SERVICE' ? 'Home Service' : 'In-Store'}</span></div>
      <div class="receipt-line"><span>Alamat</span><span>${escapeHtml(order.address || 'Sudirman Tower')}</span></div>
      <div class="receipt-divider"></div>
      <div class="receipt-line"><span>Layanan</span><span>${escapeHtml(getServiceNames(order.serviceIds))}</span></div>
      <div class="receipt-line"><span>Subtotal</span><span>${formatRupiah(order.subtotal)}</span></div>
      <div class="receipt-line"><span>Biaya Transport</span><span>${formatRupiah(order.transportFee)}</span></div>
      <div class="receipt-line"><span>Biaya Platform</span><span>${formatRupiah(order.platformFee)}</span></div>
      <div class="receipt-divider"></div>
      <div class="receipt-line"><strong>Total (${escapeHtml(PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod)})</strong><strong class="gold-text">${formatRupiah(order.total)}</strong></div>
      ${order.notes ? `<p class="muted-note" style="margin:8px 0 0">Catatan: ${escapeHtml(order.notes)}</p>` : ''}
    `;
    document.getElementById('receipt-modal').hidden = false;
  }

  function exportSalesCSV() {
    const orders = getFilteredSalesOrders();
    if (orders.length === 0) {
      showToast('Tidak ada data transaksi untuk diekspor.');
      return;
    }

    const headers = [
      'Kode Order', 'Tanggal', 'Jam', 'Pelanggan', 'No HP', 'Layanan',
      'Barber', 'Tipe', 'Metode Pembayaran', 'Status',
      'Subtotal', 'Biaya Transport', 'Biaya Platform', 'Total'
    ];

    const csvEscape = val => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = orders.map(o => {
      const barber = getBarberById(o.barberId);
      return [
        o.code,
        o.date,
        o.time,
        o.customerName,
        o.customerPhone || '',
        getServiceNames(o.serviceIds),
        barber.name,
        o.serviceType,
        PAYMENT_LABELS[o.paymentMethod] || o.paymentMethod,
        STATUS_META[o.status]?.label || o.status,
        o.subtotal,
        o.transportFee,
        o.platformFee,
        o.total
      ].map(csvEscape).join(',');
    });

    const csvContent = '\uFEFF' + [headers.map(csvEscape).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Laporan_Penjualan_Blackstone_${toISODate(new Date())}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('File CSV Laporan Penjualan berhasil diunduh.');
  }

  function populateSelectOptions() {
    const barberOpts = BARBERS.map(b => `<option value="${b.id}">${escapeHtml(b.name)} (${escapeHtml(b.role)})</option>`).join('');
    document.getElementById('booking-barber').innerHTML = barberOpts;
    document.getElementById('pos-barber').innerHTML = barberOpts;
    document.getElementById('sched-barber').innerHTML = barberOpts;
    document.getElementById('sales-filter-barber').innerHTML = `<option value="ALL">Semua Barber</option>${barberOpts}`;

    document.getElementById('pos-service').innerHTML = SERVICES.map(
      s => `<option value="${s.id}">${escapeHtml(s.name)} — ${formatRupiah(s.price)}</option>`
    ).join('');

    const today = shiftDate(0);
    document.getElementById('booking-date').value = today;
    document.getElementById('sched-date').value = today;
  }

  function bindEvents() {
    // Navigation tabs
    document.addEventListener('click', e => {
      const navTarget = e.target.closest('[data-tab], [data-tab-jump]');
      if (navTarget) {
        e.preventDefault();
        switchTab(navTarget.dataset.tab || navTarget.dataset.tabJump);
        return;
      }

      const bookSvcBtn = e.target.closest('[data-book-service]');
      if (bookSvcBtn) {
        const id = Number(bookSvcBtn.dataset.bookService);
        if (!ui.bookingSelectedServices.includes(id)) {
          ui.bookingSelectedServices.push(id);
        }
        renderBookingForm();
        switchTab('booking');
        showToast('Layanan ditambahkan ke form booking.');
        return;
      }

      const pickBarberBtn = e.target.closest('[data-pick-barber]');
      if (pickBarberBtn) {
        document.getElementById('booking-barber').value = pickBarberBtn.dataset.pickBarber;
        renderBookingSlots();
        renderBookingSummary();
        switchTab('booking');
        return;
      }

      const slotBtn = e.target.closest('[data-booking-slot]');
      if (slotBtn && !slotBtn.disabled) {
        ui.bookingSelectedTime = slotBtn.dataset.bookingSlot;
        renderBookingSlots();
        renderBookingSummary();
        return;
      }

      const applyAiBtn = e.target.closest('[data-apply-ai-style]');
      if (applyAiBtn) {
        const id = Number(applyAiBtn.dataset.applyAiStyle);
        const styleName = applyAiBtn.dataset.styleName;
        ui.bookingSelectedServices = [id];
        document.getElementById('cust-notes').value = `Rekomendasi AI (${ui.aiFaceShape}): ${styleName}`;
        renderBookingForm();
        switchTab('booking');
        showToast(`Gaya "${styleName}" diterapkan ke booking.`);
        return;
      }

      const toggleSlotBtn = e.target.closest('[data-toggle-slot]');
      if (toggleSlotBtn && !toggleSlotBtn.disabled) {
        const barberId = document.getElementById('sched-barber').value;
        const dateStr = document.getElementById('sched-date').value;
        const timeStr = toggleSlotBtn.dataset.toggleSlot;
        const key = `${barberId}|${dateStr}|${timeStr}`;
        const idx = state.closedSlots.indexOf(key);
        if (idx >= 0) {
          state.closedSlots.splice(idx, 1);
          showToast(`Slot ${timeStr} dibuka kembali.`);
        } else {
          state.closedSlots.push(key);
          showToast(`Slot ${timeStr} ditutup.`);
        }
        saveState();
        renderPOS();
        renderBookingSlots();
        return;
      }

      const advBtn = e.target.closest('[data-advance-order]');
      if (advBtn) {
        const order = state.orders.find(o => o.code === advBtn.dataset.advanceOrder);
        if (order && STATUS_META[order.status]?.next) {
          order.status = STATUS_META[order.status].next;
          saveState();
          renderAll();
          showToast(`Status ${order.code} diperbarui menjadi ${STATUS_META[order.status].label}.`);
        }
        return;
      }

      const cancelBtn = e.target.closest('[data-cancel-order]');
      if (cancelBtn) {
        const order = state.orders.find(o => o.code === cancelBtn.dataset.cancelOrder);
        if (order) {
          order.status = 'CANCELLED';
          saveState();
          renderAll();
          showToast(`Pesanan ${order.code} dibatalkan.`);
        }
        return;
      }

      const viewReceiptBtn = e.target.closest('[data-view-receipt]');
      if (viewReceiptBtn) {
        openReceiptModal(viewReceiptBtn.dataset.viewReceipt);
      }
    });

    // Mobile drawer
    document.getElementById('btn-mobile-menu').addEventListener('click', () => {
      const mobileNav = document.getElementById('mobile-nav');
      const btn = document.getElementById('btn-mobile-menu');
      const nextHidden = !mobileNav.hidden;
      mobileNav.hidden = nextHidden;
      btn.setAttribute('aria-expanded', String(!nextHidden));
    });

    // Catalog filters
    document.getElementById('catalog-category-filters').addEventListener('click', e => {
      const pill = e.target.closest('.filter-pill');
      if (!pill) return;
      ui.catalogCategory = pill.dataset.cat;
      document.querySelectorAll('#catalog-category-filters .filter-pill').forEach(p => p.classList.toggle('is-active', p === pill));
      renderCatalog();
    });

    document.getElementById('catalog-search').addEventListener('input', e => {
      ui.catalogSearch = e.target.value;
      renderCatalog();
    });

    // Booking interactions
    document.getElementById('booking-service-checklist').addEventListener('change', e => {
      if (e.target.type !== 'checkbox') return;
      const id = Number(e.target.value);
      if (e.target.checked) {
        if (!ui.bookingSelectedServices.includes(id)) ui.bookingSelectedServices.push(id);
      } else {
        ui.bookingSelectedServices = ui.bookingSelectedServices.filter(x => x !== id);
      }
      renderBookingForm();
    });

    document.querySelectorAll('input[name="serviceType"]').forEach(radio => {
      radio.addEventListener('change', renderBookingSummary);
    });

    document.getElementById('booking-barber').addEventListener('change', () => {
      renderBookingSlots();
      renderBookingSummary();
    });
    document.getElementById('booking-date').addEventListener('change', () => {
      renderBookingSlots();
      renderBookingSummary();
    });

    document.getElementById('btn-fill-sample-booking').addEventListener('click', () => {
      document.getElementById('cust-name').value = 'Dian Prasetyo';
      document.getElementById('cust-phone').value = '081288990011';
      document.getElementById('cust-address').value = 'Apartemen Sudirman Park Tower A Unit 21B';
      document.getElementById('cust-notes').value = 'Taper fade rapi, jangan terlalu pendek di atas';
      showToast('Data contoh pelanggan diisi.');
    });

    document.getElementById('booking-form').addEventListener('submit', e => {
      e.preventDefault();
      const feedback = document.getElementById('booking-feedback');
      feedback.hidden = true;

      const name = document.getElementById('cust-name').value.trim();
      const phone = document.getElementById('cust-phone').value.trim();
      const serviceType = document.querySelector('input[name="serviceType"]:checked')?.value || 'IN_STORE';
      const address = document.getElementById('cust-address').value.trim();
      const notes = document.getElementById('cust-notes').value.trim();
      const barberId = Number(document.getElementById('booking-barber').value || 1);
      const dateStr = document.getElementById('booking-date').value;
      const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked')?.value || 'QRIS';

      if (ui.bookingSelectedServices.length === 0) {
        feedback.textContent = 'Pilih minimal 1 layanan sebelum membuat pesanan.';
        feedback.hidden = false;
        return;
      }
      if (!ui.bookingSelectedTime) {
        feedback.textContent = 'Slot jam pada tanggal tersebut sudah penuh. Silakan pilih tanggal atau barber lain.';
        feedback.hidden = false;
        return;
      }
      if (!name || !phone) {
        feedback.textContent = 'Nama lengkap dan nomor WhatsApp wajib diisi.';
        feedback.hidden = false;
        return;
      }
      if (serviceType === 'HOME_SERVICE' && !address) {
        feedback.textContent = 'Alamat lengkap wajib diisi untuk layanan Home Service.';
        feedback.hidden = false;
        return;
      }

      const subtotal = ui.bookingSelectedServices
        .map(getServiceById)
        .filter(Boolean)
        .reduce((acc, s) => acc + s.price, 0);
      const transportFee = serviceType === 'HOME_SERVICE' ? TRANSPORT_FEE : 0;
      const total = subtotal + transportFee + PLATFORM_FEE;
      const code = `BS-${String(Math.floor(100000 + Math.random() * 900000))}`;
      const isInstantPaid = paymentMethod === 'QRIS' || paymentMethod === 'EWALLET' || paymentMethod === 'BANK_TRANSFER_VA';

      const newOrder = {
        code,
        date: dateStr,
        time: ui.bookingSelectedTime,
        customerName: name,
        customerPhone: phone,
        address: serviceType === 'HOME_SERVICE' ? address : 'Cabang Sudirman Tower',
        notes,
        barberId,
        serviceIds: [...ui.bookingSelectedServices],
        serviceType,
        paymentMethod,
        status: isInstantPaid ? 'BARBER_ASSIGNED' : 'PENDING_PAYMENT',
        subtotal,
        transportFee,
        platformFee: PLATFORM_FEE,
        total
      };

      state.orders.unshift(newOrder);
      saveState();
      renderAll();
      openReceiptModal(code);
      showToast(`Pesanan ${code} berhasil dibuat dan masuk antrean!`);
    });

    // AI Face Scan
    document.getElementById('ai-photo-input').addEventListener('change', e => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => {
        const img = document.getElementById('ai-photo-preview');
        img.src = ev.target.result;
        img.hidden = false;
        document.getElementById('ai-photo-placeholder').hidden = true;
        const shapes = ['OVAL', 'SQUARE', 'ROUND', 'DIAMOND'];
        ui.aiFaceShape = shapes[file.name.length % shapes.length];
        document.querySelectorAll('#face-shape-selector .filter-pill').forEach(p =>
          p.classList.toggle('is-active', p.dataset.shape === ui.aiFaceShape)
        );
        renderAIRecommendations();
        showToast('Foto dipindai lokal! Rekomendasi gaya diperbarui.');
      };
      reader.readAsDataURL(file);
    });

    document.getElementById('face-shape-selector').addEventListener('click', e => {
      const pill = e.target.closest('.filter-pill');
      if (!pill) return;
      ui.aiFaceShape = pill.dataset.shape;
      document.querySelectorAll('#face-shape-selector .filter-pill').forEach(p => p.classList.toggle('is-active', p === pill));
      renderAIRecommendations();
    });

    document.getElementById('btn-run-ai-scan').addEventListener('click', () => {
      renderAIRecommendations();
      showToast(`Analisis bentuk wajah ${ui.aiFaceShape} selesai.`);
    });

    // POS Walk-in & Schedule
    document.getElementById('pos-service').addEventListener('change', renderPOS);
    document.getElementById('sched-barber').addEventListener('change', renderPOS);
    document.getElementById('sched-date').addEventListener('change', renderPOS);

    document.getElementById('pos-status-filters').addEventListener('click', e => {
      const pill = e.target.closest('.filter-pill');
      if (!pill) return;
      ui.posStatusFilter = pill.dataset.status;
      document.querySelectorAll('#pos-status-filters .filter-pill').forEach(p => p.classList.toggle('is-active', p === pill));
      renderPOS();
    });

    document.getElementById('pos-walkin-form').addEventListener('submit', e => {
      e.preventDefault();
      const name = document.getElementById('pos-cust-name').value.trim();
      if (!name) {
        showToast('Masukkan nama pelanggan terlebih dahulu.');
        return;
      }
      const phone = document.getElementById('pos-cust-phone').value.trim() || '-';
      const svcId = Number(document.getElementById('pos-service').value || 1);
      const barberId = Number(document.getElementById('pos-barber').value || 1);
      const paymentMethod = document.getElementById('pos-payment').value;
      const status = document.getElementById('pos-status').value;
      const svc = getServiceById(svcId);
      const now = new Date();
      const code = `POS-${String(Math.floor(100000 + Math.random() * 900000))}`;

      state.orders.unshift({
        code,
        date: toISODate(now),
        time: `${pad2(now.getHours())}:${pad2(now.getMinutes())}`,
        customerName: name,
        customerPhone: phone,
        address: 'Walk-In Cabang Sudirman Tower',
        notes: 'Transaksi Kasir Langsung',
        barberId,
        serviceIds: [svcId],
        serviceType: 'IN_STORE',
        paymentMethod,
        status,
        subtotal: svc.price,
        transportFee: 0,
        platformFee: PLATFORM_FEE,
        total: svc.price + PLATFORM_FEE
      });
      saveState();
      document.getElementById('pos-cust-name').value = '';
      document.getElementById('pos-cust-phone').value = '';
      renderAll();
      openReceiptModal(code);
      showToast(`Transaksi kasir ${code} tersimpan ke Laporan Penjualan.`);
    });

    // Sales Report Filters & Actions
    ['sales-date-start', 'sales-date-end', 'sales-filter-payment', 'sales-filter-type', 'sales-filter-barber', 'sales-search']
      .forEach(id => {
        document.getElementById(id).addEventListener('input', renderSalesReport);
      });

    document.querySelector('.quick-range-bar').addEventListener('click', e => {
      const pill = e.target.closest('.filter-pill');
      if (!pill) return;
      document.querySelectorAll('.quick-range-bar .filter-pill').forEach(p => p.classList.toggle('is-active', p === pill));
      const range = pill.dataset.range;
      const startEl = document.getElementById('sales-date-start');
      const endEl = document.getElementById('sales-date-end');
      if (range === 'ALL') {
        startEl.value = '';
        endEl.value = '';
      } else if (range === 'TODAY') {
        startEl.value = shiftDate(0);
        endEl.value = shiftDate(0);
      } else if (range === '7D') {
        startEl.value = shiftDate(-6);
        endEl.value = shiftDate(0);
      } else if (range === '30D') {
        startEl.value = shiftDate(-29);
        endEl.value = shiftDate(0);
      }
      renderSalesReport();
    });

    document.getElementById('btn-export-csv').addEventListener('click', exportSalesCSV);
    document.getElementById('btn-print-report').addEventListener('click', () => window.print());
    document.getElementById('btn-reset-demo').addEventListener('click', () => {
      state = createSeedState();
      saveState();
      renderAll();
      showToast('Data demo berhasil dikembalikan ke kondisi awal.');
    });

    // Modal Controls
    document.getElementById('btn-close-receipt').addEventListener('click', () => {
      document.getElementById('receipt-modal').hidden = true;
    });
    document.getElementById('receipt-modal').addEventListener('click', e => {
      if (e.target.id === 'receipt-modal') document.getElementById('receipt-modal').hidden = true;
    });
    document.getElementById('btn-jump-sales-from-receipt').addEventListener('click', () => {
      document.getElementById('receipt-modal').hidden = true;
      switchTab('sales');
    });
    document.getElementById('btn-print-receipt').addEventListener('click', () => {
      document.getElementById('receipt-modal').hidden = true;
      switchTab('sales');
      setTimeout(() => window.print(), 120);
    });
  }

  populateSelectOptions();
  bindEvents();
  renderAll();
})();
