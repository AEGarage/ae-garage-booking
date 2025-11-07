
let CONFIG = null;
let SELECTED = { serviceId: null, date: null, time: null };


async function loadConfig() {
  try {
    const res = await fetch('config.json', {cache:'no-store'});
    if (!res.ok) throw new Error('fetch failed');
    CONFIG = await res.json();
  } catch (e) {
    // Fallback: read embedded JSON (works from file:// without server)
    const node = document.getElementById('app-config');
    if (!node) { console.error('Brak konfiguracji'); return; }
    try { CONFIG = JSON.parse(node.textContent); }
    catch (err) { console.error('Błąd parsowania konfiguracji', err); return; }
  }
  document.getElementById('biz-name').textContent = CONFIG.business.name;
  document.getElementById('biz-addr').textContent = CONFIG.business.address;
  document.getElementById('biz-phone').textContent = CONFIG.business.phone;
  document.getElementById('biz-email').textContent = CONFIG.business.email;
  document.documentElement.style.setProperty('--brand', CONFIG.business.primary_color || '#e10600');
  renderServicesAccordion();
  initDate();
}


function renderServicesAccordion() {
  const acc = document.getElementById('service-accordion');
  if (!acc) return;
  const byId = Object.fromEntries(CONFIG.services.map(s => [s.id, s]));
  const cats = CONFIG.categories || [{ name: 'Usługi', service_ids: CONFIG.services.map(s => s.id) }];
  acc.innerHTML = '';

  cats.forEach((cat, idx) => {
    const item = document.createElement('div');
    item.className = 'accordion-item' + (idx===0 ? ' open' : '');

    const header = document.createElement('button');
    header.className = 'accordion-header';
    header.type = 'button';
    header.innerHTML = `<span>${cat.name}</span><span class="caret">▶</span>`;
    header.onclick = () => item.classList.toggle('open');

    const panel = document.createElement('div');
    panel.className = 'accordion-panel';

    cat.service_ids.forEach(id => {
      const s = byId[id];
      if (!s) return;
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'service-chip';
      chip.textContent = `${s.name} — ${s.price_pln} zł`;
      chip.onclick = () => {
        SELECTED.serviceId = s.id;
        const selectedEl = document.getElementById('selected-service');
        if (selectedEl) selectedEl.textContent = s.name;
        findSlots();
        acc.querySelectorAll('.service-chip').forEach(c => c.style.outline = 'none');
        chip.style.outline = '2px solid var(--brand)';
      };
      panel.appendChild(chip);
    });

    item.appendChild(header);
    item.appendChild(panel);
    acc.appendChild(item);
  });

  // Preselect first
  const firstId = cats[0]?.service_ids?.[0];
  if (firstId) {
    SELECTED.serviceId = firstId;
    const selectedEl = document.getElementById('selected-service');
    if (selectedEl && byId[firstId]) selectedEl.textContent = byId[firstId].name;
  }
}

function initDate() {
  const input = document.getElementById('date');
  if (!input) return;
  const today = new Date();
  const tzOffset = new Date(today.getTime() - today.getTimezoneOffset()*60000).toISOString().slice(0,10);
  input.value = tzOffset;
  input.min = tzOffset;
  input.addEventListener('change', findSlots);
  findSlots();
}

function parseTime(str) {
  const [h,m] = str.split(':').map(Number);
  return {h, m};
}
function pad(n){ return n.toString().padStart(2,'0'); }

function generateSlots(date, durationMin) {
  const d = new Date(date + 'T00:00:00');
  const weekday = d.getDay();
  let start=null, end=null;
  if (weekday===0) return [];
  if (weekday>=1 && weekday<=5 && CONFIG.hours.mon_fri){
    start = CONFIG.hours.mon_fri.start; end = CONFIG.hours.mon_fri.end;
  } else if (weekday===6 && CONFIG.hours.sat){
    if (!CONFIG.hours.sat) return [];
    start = CONFIG.hours.sat.start; end = CONFIG.hours.sat.end;
  }
  if(!start) return [];

  const {h:sh, m:sm} = parseTime(start);
  const {h:eh, m:em} = parseTime(end);
  const slotInterval = CONFIG.hours.slot_interval_min || 15;
  const buffer = CONFIG.hours.buffer_min || 0;
  const step = slotInterval;
  const capacity = CONFIG.hours.resources || 1;

  const starts = [];
  let cursor = new Date(date + `T${pad(sh)}:${pad(sm)}:00`);
  const hardEnd = new Date(date + `T${pad(eh)}:${pad(em)}:00`);

  while (true) {
    const slotStart = new Date(cursor);
    const slotEnd = new Date(slotStart.getTime() + (durationMin + buffer)*60000);
    if (slotEnd > hardEnd) break;
    starts.push({start: slotStart.toISOString(), end: slotEnd.toISOString(), free: capacity});
    cursor = new Date(cursor.getTime() + step*60000);
  }
  // Mock occupancy
  for (const s of starts) {
    const seed = (new Date(s.start)).getHours()*100 + (new Date(s.start)).getMinutes();
    if (seed % 7 === 0) s.free = Math.max(0, s.free - 1);
    if (seed % 11 === 0) s.free = 0;
  }
  return starts.filter(s => s.free > 0);
}

function humanTime(iso) {
  const d = new Date(iso);
  return d.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
}

function findSlots() {
  const service = CONFIG.services.find(s => s.id === SELECTED.serviceId);
  const date = document.getElementById('date').value;
  const cont = document.getElementById('slots');
  if (!service) {
    cont.innerHTML = '<span class="small">Wybierz usługę powyżej.</span>';
    return;
  }
  const slots = generateSlots(date, service.duration_min || 45);
  if (!slots.length){
    cont.innerHTML = '<span class="small">Brak terminów w wybranym dniu. Wybierz inny termin.</span>';
    return;
  }
  cont.innerHTML = '';
  slots.slice(0, 60).forEach(s => {
    const b = document.createElement('button');
    b.className = 'slot';
    b.textContent = humanTime(s.start);
    b.dataset.start = s.start;
    b.onclick = () => {
      document.querySelectorAll('.slot').forEach(x => x.classList.remove('selected'));
      b.classList.add('selected');
      SELECTED.time = s.start;
      document.getElementById('chosen-time').textContent = humanTime(s.start) + ' — ' + new Date(s.end).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
    };
    cont.appendChild(b);
  });
}

function onSubmit(e){
  e.preventDefault();
  const data = {
    serviceId: SELECTED.serviceId,
    startsAt: SELECTED.time,
    customer: {
      name: document.getElementById('name').value,
      phone: document.getElementById('phone').value,
      email: document.getElementById('email').value || null,
      plate: document.getElementById('plate').value
    },
    notes: document.getElementById('notes').value || null,
    acceptPolicy: document.getElementById('policy').checked
  };
  const missing = [];
  if (!data.serviceId) missing.push('usługa');
  if (!data.startsAt) missing.push('termin');
  if (!data.customer.name) missing.push('imię i nazwisko');
  if (!data.customer.phone) missing.push('telefon');
  if (!data.customer.plate) missing.push('tablica rejestracyjna');
  if (!data.acceptPolicy) missing.push('zgoda na zasady');
  if (missing.length) { alert('Uzupełnij: ' + missing.join(', ')); return; }
  console.log('📦 Booking payload (prototype):', data);
  const ok = document.getElementById('success');
  ok.classList.remove('hidden');
  ok.innerHTML = '<strong>Gotowe!</strong> Rezerwacja zapisana w prototypie (bez backendu). Payload w konsoli.';
  e.target.reset();
}

window.addEventListener('DOMContentLoaded', loadConfig);
document.addEventListener('submit', onSubmit);
