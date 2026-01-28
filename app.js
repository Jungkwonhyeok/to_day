(function () {
  'use strict';

  const firebaseConfig = {
    apiKey: 'AIzaSyAieGc2C_q2jhmE3F31VG6CRONQTSw0cUo',
    authDomain: 'to-day-bfb48.firebaseapp.com',
    projectId: 'to-day-bfb48',
    storageBucket: 'to-day-bfb48.firebasestorage.app',
    messagingSenderId: '186597055324',
    appId: '1:186597055324:web:36f126c62a3c3e4dee3f99',
    measurementId: 'G-GNS49JRZ24'
  };

  firebase.initializeApp(firebaseConfig);
  const db = firebase.firestore();

  const EVENTS = 'events';
  const CONFIG = 'config';
  const ADMIN_DOC = 'admin';
  const DEFAULT_ADMIN_PW = 'jkh091130';
  const ADMIN_KEY = 'today_admin';

  let state = {
    currentYear: new Date().getFullYear(),
    currentMonth: new Date().getMonth(),
    selectedDate: null,
    isAdmin: false,
    events: [],
    adminPassword: DEFAULT_ADMIN_PW
  };

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  const pad = (n) => String(n).padStart(2, '0');
  const dateKey = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
  const todayKey = () => dateKey(state.currentYear, state.currentMonth, new Date().getDate());

  function getTodayKeyFromDate(d) {
    const y = d.getFullYear();
    const m = d.getMonth();
    const day = d.getDate();
    return dateKey(y, m, day);
  }

  function loadAdminPassword() {
    return db.collection(CONFIG).doc(ADMIN_DOC).get().then((doc) => {
      if (doc.exists && doc.data().password) {
        state.adminPassword = doc.data().password;
      }
    });
  }

  function checkStoredAdmin() {
    try {
      const v = sessionStorage.getItem(ADMIN_KEY);
      state.isAdmin = v === '1';
    } catch (_) {
      state.isAdmin = false;
    }
    renderAdminState();
  }

  function setAdminSession(isAdmin) {
    try {
      sessionStorage.setItem(ADMIN_KEY, isAdmin ? '1' : '0');
    } catch (_) {}
    state.isAdmin = isAdmin;
    renderAdminState();
  }

  function renderAdminState() {
    const btn = $('#btnAdminToggle');
    const adminActions = $('#adminActions');
    if (!btn || !adminActions) return;
    btn.classList.toggle('active', state.isAdmin);
    btn.title = state.isAdmin ? '관리자 모드 (클릭 시 로그아웃)' : '관리자 모드';
    adminActions.hidden = !state.isAdmin;
    renderEventList();
    renderCalendar();
  }

  function visibleEvents(events) {
    if (!events || !events.length) return [];
    if (state.isAdmin) return events;
    return events.filter((e) => e.type === 'public');
  }

  function fetchEvents() {
    return db.collection(EVENTS).orderBy('date').get().then((snap) => {
      state.events = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderCalendar();
      if (state.selectedDate) selectDate(state.selectedDate);
      else renderEventList();
    });
  }

  function eventsForDate(dateKeyStr) {
    return (state.events || []).filter((e) => e.date === dateKeyStr);
  }

  const MONTHS = '1월,2월,3월,4월,5월,6월,7월,8월,9월,10월,11월,12월'.split(',');

  function renderCalendar() {
    const year = state.currentYear;
    const month = state.currentMonth;
    const first = new Date(year, month, 1);
    const last = new Date(year, month + 1, 0);
    const startPad = first.getDay();
    const daysInMonth = last.getDate();
    const prevLast = new Date(year, month, 0).getDate();

    $('#currentMonthLabel').textContent = `${year}년 ${MONTHS[month]}`;

    const grid = $('#calendarGrid');
    grid.innerHTML = '';

    const today = getTodayKeyFromDate(new Date());

    for (let i = 0; i < startPad; i++) {
      const d = prevLast - startPad + i + 1;
      const key = dateKey(month === 0 ? year - 1 : year, month === 0 ? 11 : month - 1, d);
      const cell = buildDayCell(key, d, true);
      grid.appendChild(cell);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const key = dateKey(year, month, d);
      const cell = buildDayCell(key, d, false);
      if (key === today) cell.classList.add('today');
      grid.appendChild(cell);
    }
    const total = startPad + daysInMonth;
    const remain = total % 7 ? 7 - (total % 7) : 0;
    for (let i = 0, nextD = 1; i < remain; i++, nextD++) {
      const key = dateKey(month === 11 ? year + 1 : year, month === 11 ? 0 : month + 1, nextD);
      const cell = buildDayCell(key, nextD, true);
      grid.appendChild(cell);
    }
  }

  function buildDayCell(dateKeyStr, dayNum, otherMonth) {
    const div = document.createElement('div');
    div.className = 'day-cell' + (otherMonth ? ' other-month' : '');
    div.dataset.date = dateKeyStr;

    const list = visibleEvents(eventsForDate(dateKeyStr));

    div.innerHTML =
      '<span class="day-num">' +
      dayNum +
      '</span>' +
      '<div class="day-events">' +
      list.slice(0, 3).map((e) => `<span class="day-event-dot ${e.type}" title="${escapeHtml(e.title)}"></span>`).join('') +
      (list.length > 3 ? `<span class="day-event-dot public" title="외 ${list.length - 3}건"></span>` : '') +
      '</div>';

    div.addEventListener('click', () => selectDate(dateKeyStr));
    return div;
  }

  function escapeHtml(s) {
    const d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
  }

  function selectDate(dateKeyStr) {
    state.selectedDate = dateKeyStr;
    const [y, m, d] = dateKeyStr.split('-').map(Number);
    const title = $('#selectedDateTitle');
    if (title) title.textContent = `${y}년 ${m}월 ${d}일`;
    renderEventList();
    $$('.day-cell').forEach((c) => c.classList.toggle('selected', c.dataset.date === dateKeyStr));
  }

  function renderEventList() {
    const listEl = $('#eventList');
    if (!listEl) return;
    const dateKeyStr = state.selectedDate;
    if (!dateKeyStr) {
      listEl.innerHTML = '<li class="empty-msg">날짜를 선택하면 해당 날의 일정이 표시됩니다.</li>';
      return;
    }
    const list = visibleEvents(eventsForDate(dateKeyStr));
    if (!list.length) {
      listEl.innerHTML = '<li class="empty-msg">등록된 일정이 없습니다.</li>';
      return;
    }
    listEl.innerHTML = list
      .map(
        (e) =>
          '<li class="' +
          e.type +
          '">' +
          '<span class="event-title">' +
          escapeHtml(e.title) +
          '</span>' +
          '<span class="event-type-badge">' +
          (e.type === 'public' ? '공개' : '비공개') +
          '</span>' +
          (state.isAdmin
            ? '<span class="event-actions"><button type="button" data-action="edit" data-id="' +
              escapeHtml(e.id) +
              '">수정</button><button type="button" data-action="delete" data-id="' +
              escapeHtml(e.id) +
              '">삭제</button></span>'
            : '') +
          '</li>'
      )
      .join('');

    listEl.querySelectorAll('[data-action="edit"]').forEach((btn) => {
      btn.addEventListener('click', () => openEventModal(state.selectedDate, btn.dataset.id));
    });
    listEl.querySelectorAll('[data-action="delete"]').forEach((btn) => {
      btn.addEventListener('click', () => deleteEvent(btn.dataset.id));
    });
  }

  function openEventModal(forDate, eventId) {
    if (!state.isAdmin) return;
    const modal = $('#eventModal');
    const overlay = $('#overlay');
    const form = $('#eventForm');
    const titleInput = $('#eventTitle');
    const typeSelect = $('#eventType');
    const idInput = $('#eventId');
    const dateInput = $('#eventDate');
    const deleteBtn = $('#btnDeleteEvent');
    const heading = $('#eventModalTitle');

    form.reset();
    idInput.value = eventId || '';
    dateInput.value = forDate || state.selectedDate || getTodayKeyFromDate(new Date());
    deleteBtn.hidden = !eventId;

    if (eventId) {
      const e = state.events.find((x) => x.id === eventId);
      if (e) {
        heading.textContent = '일정 수정';
        titleInput.value = e.title;
        typeSelect.value = e.type || 'public';
        dateInput.value = e.date || dateInput.value;
      }
    } else {
      heading.textContent = '일정 추가';
    }

    modal.hidden = false;
    overlay.hidden = false;
    titleInput.focus();
  }

  function closeEventModal() {
    $('#eventModal').hidden = true;
    $('#overlay').hidden = true;
  }

  function openAdminModal() {
    if (state.isAdmin) {
      setAdminSession(false);
      return;
    }
    $('#adminModal').hidden = false;
    $('#overlay').hidden = false;
    $('#adminPassword').value = '';
    $('#adminPassword').focus();
  }

  function closeAdminModal() {
    $('#adminModal').hidden = true;
    $('#overlay').hidden = true;
  }

  function saveEvent(e) {
    e.preventDefault();
    const title = $('#eventTitle').value.trim();
    const type = $('#eventType').value || 'public';
    const dateStr = $('#eventDate').value;
    const id = $('#eventId').value;

    if (!title) return;

    const data = {
      date: dateStr,
      title,
      type: type === 'private' ? 'private' : 'public'
    };
    if (!id) data.createdAt = firebase.firestore.FieldValue.serverTimestamp();

    const p = id
      ? db.collection(EVENTS).doc(id).update(data)
      : db.collection(EVENTS).add(data);

    p.then(() => {
      closeEventModal();
      fetchEvents();
    }).catch((err) => {
      console.error(err);
      alert('저장에 실패했습니다. 콘솔을 확인하세요.');
    });
  }

  function deleteEvent(id) {
    if (!state.isAdmin || !id) return;
    if (!confirm('이 일정을 삭제할까요?')) return;
    db.collection(EVENTS)
      .doc(id)
      .delete()
      .then(() => {
        fetchEvents();
        renderEventList();
      })
      .catch((err) => {
        console.error(err);
        alert('삭제에 실패했습니다.');
      });
  }

  function init() {
    loadAdminPassword().then(() => {
      checkStoredAdmin();
      fetchEvents();
    });

    const y = new Date().getFullYear();
    const m = new Date().getMonth();
    const d = new Date().getDate();
    state.currentYear = y;
    state.currentMonth = m;
    state.selectedDate = dateKey(y, m, d);

    renderCalendar();
    selectDate(state.selectedDate);

    $('#btnPrevMonth').addEventListener('click', () => {
      if (state.currentMonth === 0) {
        state.currentYear--;
        state.currentMonth = 11;
      } else state.currentMonth--;
      renderCalendar();
    });
    $('#btnNextMonth').addEventListener('click', () => {
      if (state.currentMonth === 11) {
        state.currentYear++;
        state.currentMonth = 0;
      } else state.currentMonth++;
      renderCalendar();
    });

    $('#btnAdminToggle').addEventListener('click', openAdminModal);

    $('#adminForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const pw = $('#adminPassword').value;
      if (pw === state.adminPassword) {
        setAdminSession(true);
        closeAdminModal();
      } else {
        alert('비밀번호가 올바르지 않습니다.');
      }
    });
    $('#btnCloseAdmin').addEventListener('click', closeAdminModal);

    $('#btnAddEvent').addEventListener('click', () => {
      openEventModal(state.selectedDate, null);
    });
    $('#eventForm').addEventListener('submit', saveEvent);
    $('#btnCancelEvent').addEventListener('click', closeEventModal);
    $('#btnDeleteEvent').addEventListener('click', () => {
      const id = $('#eventId').value;
      if (id) deleteEvent(id);
      closeEventModal();
    });

    $('#overlay').addEventListener('click', () => {
      closeAdminModal();
      closeEventModal();
    });
  }

  init();
})();
