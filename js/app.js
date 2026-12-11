/* The app's behaviour: Day view, Month view, Notes. */
{
  const { data, save, id } = Store;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const locale = navigator.language || 'en';

  /* ---------- Dark / light follows the phone's setting ---------- */
  const root = document.documentElement;
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const viewerSet = root.hasAttribute('data-theme');
  const applyTheme = () => { if (!viewerSet) root.dataset.theme = dark.matches ? 'dark' : 'light'; };
  applyTheme(); dark.addEventListener('change', applyTheme);

  /* ---------- Dates (local time, never UTC) ---------- */
  const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const todayKey = () => key(new Date());
  const fmt = (d, o) => d.toLocaleDateString(locale, o);

  let view = 'day';
  let day = new Date();            // the day shown in Day view
  let month = new Date(day.getFullYear(), day.getMonth(), 1);
  let editing = null;              // note being edited

  /* ---------- First run: a few example items ---------- */
  if (Store.fresh) {
    const t = todayKey();
    data.tasks[t] = [
      { id: id(), text: 'Morning walk', time: '08:00', done: true },
      { id: id(), text: 'Pick a colour palette for the app', time: '', done: false },
      { id: id(), text: 'Call grandma', time: '18:30', done: false }
    ];
    data.notes = [{ id: id(), title: 'Welcome (example note)',
      body: 'Everything you see is an example: delete it whenever you like.\n\nTo change colours, fonts and roundness, edit css/theme.css.\nTo change animations, edit js/animations.js.',
      updated: Date.now() }];
    save();
  }

  /* ---------- Header ---------- */
  function header() {
    const showProgress = view === 'day';
    $('#progress').hidden = !showProgress;
    $('#prev').hidden = $('#next').hidden = view === 'notes';
    if (view === 'day') {
      const k = key(day);
      $('#title').textContent = k === todayKey() ? 'Today' : k === key(addDays(new Date(), 1)) ? 'Tomorrow' : k === key(addDays(new Date(), -1)) ? 'Yesterday' : fmt(day, { weekday: 'long' });
      $('#subtitle').textContent = fmt(day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      const list = data.tasks[k] || [];
      const done = list.filter(t => t.done).length;
      $('#bar').style.width = list.length ? (done / list.length * 100) + '%' : '0%';
      $('#count').textContent = list.length ? `${done} of ${list.length} done` : 'Nothing planned';
    } else if (view === 'month') {
      $('#title').textContent = fmt(month, { month: 'long' });
      $('#subtitle').textContent = month.getFullYear();
    } else {
      $('#title').textContent = 'Notes';
      $('#subtitle').textContent = `${data.notes.length} note${data.notes.length === 1 ? '' : 's'}`;
    }
  }

  /* ---------- Day view ---------- */
  const checkSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const taskHtml = t => `<li class="task${t.done ? ' done' : ''}" data-id="${esc(t.id)}">
      <button class="check" aria-label="Done">${checkSvg}</button>
      <span class="text">${esc(t.text)}</span>
      ${t.time ? `<span class="time">${esc(t.time)}</span>` : ''}
      <button class="del" aria-label="Delete">&times;</button></li>`;
  const sortTasks = list => list.sort((a, b) => (a.time || '99') < (b.time || '99') ? -1 : (a.time || '99') > (b.time || '99') ? 1 : 0);

  function renderDay() {
    const list = data.tasks[key(day)] || [];
    $('#tasks').innerHTML = list.length ? list.map(taskHtml).join('') : '<li class="empty">No tasks yet. Add one above.</li>';
    $('#day-note').value = data.dayNotes[key(day)] || '';
    header();
  }

  $('#task-form').addEventListener('submit', e => {
    e.preventDefault();
    const text = $('#task-text').value.trim();
    if (!text) return;
    const k = key(day);
    const t = { id: id(), text, time: $('#task-time').value, done: false };
    data.tasks[k] = sortTasks([...(data.tasks[k] || []), t]);
    save(); renderDay();
    Anim.taskAdded($(`.task[data-id="${t.id}"]`));
    $('#task-text').value = ''; $('#task-time').value = '';
  });

  $('#tasks').addEventListener('click', async e => {
    const li = e.target.closest('.task'); if (!li) return;
    const k = key(day), list = data.tasks[k] || [];
    const t = list.find(x => x.id === li.dataset.id); if (!t) return;
    if (e.target.closest('.check')) {
      t.done = !t.done; save();
      li.classList.toggle('done', t.done); header();
      if (t.done) {
        Anim.taskDone(li);
        if (list.every(x => x.done)) Anim.allDone($('.top'));
      }
    } else if (e.target.closest('.del')) {
      await Anim.taskRemoved(li);
      data.tasks[k] = list.filter(x => x !== t);
      if (!data.tasks[k].length) delete data.tasks[k];
      save(); renderDay();
    }
  });

  $('#day-note').addEventListener('input', e => {
    const v = e.target.value;
    if (v.trim()) data.dayNotes[key(day)] = v; else delete data.dayNotes[key(day)];
    save();
  });

  /* ---------- Month view ---------- */
  function renderMonth() {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7;               // weeks start on Monday
    const start = addDays(first, -offset);
    const weekStart = addDays(new Date(2024, 0, 1), 0);     // a Monday
    $('#weekdays').innerHTML = Array.from({ length: 7 }, (_, i) => `<span>${esc(fmt(addDays(weekStart, i), { weekday: 'narrow' }))}</span>`).join('');
    const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i));
    const sel = key(day), tk = todayKey();
    $('#grid').innerHTML = cells.map(d => {
      const k = key(d), n = (data.tasks[k] || []).length + (data.dayNotes[k] ? 1 : 0);
      const cls = ['day', d.getMonth() !== month.getMonth() && 'out', k === tk && 'today', k === sel && 'selected'].filter(Boolean).join(' ');
      return `<button class="${cls}" data-key="${k}" aria-label="${esc(fmt(d, { day: 'numeric', month: 'long' }))}">${d.getDate()}<span class="dots">${'<i></i>'.repeat(Math.min(n, 3))}</span></button>`;
    }).join('');

    // Little agenda of the month under the grid
    const prefix = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;
    const days = Object.keys(data.tasks).filter(k => k.startsWith(prefix)).sort();
    $('#month-list').innerHTML = days.length
      ? `<h2 class="section-label">Planned this month</h2><ul class="tasks">` + days.map(k =>
          `<li class="task" data-key="${k}"><span class="time">${esc(fmt(fromKey(k), { day: 'numeric', month: 'short' }))}</span><span class="text">${data.tasks[k].map(t => esc(t.text)).join(', ')}</span></li>`).join('') + '</ul>'
      : '<p class="empty">Nothing planned this month yet.</p>';
    header();
  }

  $('#view-month').addEventListener('click', e => {
    const el = e.target.closest('[data-key]'); if (!el) return;
    day = fromKey(el.dataset.key);
    show('day');
  });

  /* ---------- Notes ---------- */
  const noteDate = t => {
    const d = new Date(t), k = key(d);
    if (k === todayKey()) return d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
    if (k === key(addDays(new Date(), -1))) return 'Yesterday';
    return fmt(d, { day: 'numeric', month: 'short', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
  };
  const firstLine = s => (s || '').split('\n').map(l => l.trim()).find(Boolean) || 'No additional text';

  function renderNotes() {
    const list = [...data.notes].sort((a, b) => b.updated - a.updated);
    $('#notes').innerHTML = list.length ? list.map(n => `<li><button class="note" data-id="${esc(n.id)}">
        <span class="note-title">${esc(n.title || 'New note')}</span>
        <span class="note-meta"><time>${esc(noteDate(n.updated))}</time> ${esc(firstLine(n.body))}</span></button></li>`).join('')
      : '<li class="empty">No notes yet. Tap + to write one.</li>';
    header();
  }
  $('#notes').addEventListener('click', e => { const b = e.target.closest('.note'); if (b) openNote(data.notes.find(n => n.id === b.dataset.id)); });
  $('#fab').addEventListener('click', () => openNote(null));

  // The editor saves as you type. An empty note is thrown away when you leave it.
  function openNote(n) {
    if (!n) { n = { id: id(), title: '', body: '', updated: Date.now() }; data.notes.push(n); }
    editing = n;
    $('#note-title').value = n.title;
    $('#note-body').value = n.body;
    $('#note-date').textContent = new Date(n.updated).toLocaleString(locale, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    $('#editor').hidden = false;
    document.body.classList.add('editing');
    Anim.noteOpen($('#editor'));
    (n.title || n.body ? $('#note-body') : $('#note-title')).focus({ preventScroll: true });
  }
  function saveNote() {
    if (!editing) return;
    editing.title = $('#note-title').value.trim();
    editing.body = $('#note-body').value;
    editing.updated = Date.now();
    save();
  }
  async function closeNote() {
    if (!editing) return;
    document.activeElement && document.activeElement.blur();
    if (!editing.title && !editing.body.trim()) { data.notes = data.notes.filter(n => n !== editing); save(); }
    editing = null;
    renderNotes();
    await Anim.noteClose($('#editor'));
    $('#editor').hidden = true;
    document.body.classList.remove('editing');
  }
  $('#note-title').addEventListener('input', saveNote);
  $('#note-body').addEventListener('input', saveNote);
  // Return in the title jumps down to the text, like the Notes app
  $('#note-title').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#note-body').focus(); } });
  $('#note-back').addEventListener('click', closeNote);
  $('#note-done').addEventListener('click', () => document.activeElement && document.activeElement.blur());
  $('#note-delete').addEventListener('click', async () => {
    if (!editing) return;
    data.notes = data.notes.filter(n => n !== editing); save();
    editing.title = ''; editing.body = '';
    closeNote();
  });
  // Swipe right from the left edge to go back
  let ex = null;
  $('#editor').addEventListener('touchstart', e => { const x = e.touches[0].clientX; ex = x < 40 ? x : null; }, { passive: true });
  $('#editor').addEventListener('touchend', e => { if (ex !== null && e.changedTouches[0].clientX - ex > 80) closeNote(); ex = null; });

  /* ---------- Switching views ---------- */
  const render = { day: renderDay, month: renderMonth, notes: renderNotes };
  function show(v, dir = 0) {
    view = v;
    document.querySelectorAll('.tab').forEach(t => t.setAttribute('aria-selected', t.dataset.view === v));
    document.querySelectorAll('.view').forEach(s => s.hidden = s.id !== 'view-' + v);
    $('#fab').hidden = v !== 'notes';
    if (v === 'month' && dir === 0) month = new Date(day.getFullYear(), day.getMonth(), 1);
    render[v]();
    Anim.viewIn($('#view-' + v), dir);
  }
  document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => show(t.dataset.view)));
  const step = dir => {
    if (view === 'day') day = addDays(day, dir);
    if (view === 'month') month = new Date(month.getFullYear(), month.getMonth() + dir, 1);
    show(view, dir);
  };
  $('#prev').addEventListener('click', () => step(-1));
  $('#next').addEventListener('click', () => step(1));

  // Swipe left/right on the main area to change day or month
  let sx = null, sy = 0;
  const main = $('main');
  main.addEventListener('touchstart', e => { if (e.target.closest('input,textarea')) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  main.addEventListener('touchend', e => {
    if (sx === null || view === 'notes') return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  });

  show('day');

  /* ---------- Offline support (works once installed from a real website) ---------- */
  if ('serviceWorker' in navigator) {
    try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch {}
  }
}
