/**
 * StudyFlow — Student Productivity Dashboard
 * DecodeLabs Full Stack Development Internship Project 1
 * Vanilla JavaScript (ES6+), Modular Architecture, LocalStorage Persistence
 */

(function () {
  'use strict';

  /* ==========================================================================
     1. Constants & Default State Seed
     ========================================================================== */
  const STORAGE_KEYS = {
    USER: 'studyflow_user',
    SUBJECTS: 'studyflow_subjects',
    TASKS: 'studyflow_tasks',
    TIMER_SETTINGS: 'studyflow_timer_settings',
    FOCUS_HISTORY: 'studyflow_focus_history',
    THEME: 'studyflow_theme',
    STREAK: 'studyflow_streak'
  };

  const DEFAULT_USER = {
    name: 'Gaurav',
    role: 'Full Stack Intern',
    dailyGoalHours: 3,
    weeklyGoalHours: 20
  };

  const DEFAULT_SUBJECTS = [
    { id: 'sub-1', name: 'Data Structures & Algorithms', color: '#8E6852', targetHours: 6, loggedMinutes: 240 },
    { id: 'sub-2', name: 'Web Development & APIs', color: '#4A7C9B', targetHours: 8, loggedMinutes: 320 },
    { id: 'sub-3', name: 'Operating Systems & Linux', color: '#5B8A72', targetHours: 5, loggedMinutes: 150 },
    { id: 'sub-4', name: 'Database Management Systems', color: '#C98028', targetHours: 4, loggedMinutes: 90 }
  ];

  // Helper to format local date YYYY-MM-DD
  function getLocalDateString(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  const DEFAULT_TASKS = [
    {
      id: 'task-1',
      title: 'Implement Binary Search Tree balancing (AVL)',
      subjectId: 'sub-1',
      priority: 'high',
      dueDate: getLocalDateString(0), // Today
      pomodoros: 3,
      notes: 'Review tree rotations and height re-calculation logic.',
      completed: true,
      createdAt: Date.now() - 86400000
    },
    {
      id: 'task-2',
      title: 'Build StudyFlow dashboard CSS Grid layout',
      subjectId: 'sub-2',
      priority: 'high',
      dueDate: getLocalDateString(0), // Today
      pomodoros: 4,
      notes: 'Use mobile-first approach and fluid typography clamp().',
      completed: true,
      createdAt: Date.now() - 72000000
    },
    {
      id: 'task-3',
      title: 'Read OS chapter on Virtual Memory & Paging',
      subjectId: 'sub-3',
      priority: 'medium',
      dueDate: getLocalDateString(1), // Tomorrow
      pomodoros: 2,
      notes: 'Take notes on Page Fault handling and TLB caching.',
      completed: false,
      createdAt: Date.now() - 36000000
    },
    {
      id: 'task-4',
      title: 'Design SQL schema for student management app',
      subjectId: 'sub-4',
      priority: 'medium',
      dueDate: getLocalDateString(2),
      pomodoros: 2,
      notes: 'Include 3NF normalization and foreign key constraints.',
      completed: false,
      createdAt: Date.now() - 18000000
    },
    {
      id: 'task-5',
      title: 'Practice 3 LeetCode graph traversal problems',
      subjectId: 'sub-1',
      priority: 'low',
      dueDate: getLocalDateString(3),
      pomodoros: 3,
      notes: 'Breadth-First Search and Dijkstra shortest path.',
      completed: false,
      createdAt: Date.now() - 9000000
    }
  ];

  const MOTIVATIONAL_QUOTES = [
    "Small daily disciplines compound into extraordinary academic breakthroughs.",
    "Focus is a muscle. The more you train it, the sharper your mind becomes.",
    "Master the fundamentals, and complex challenges will dissolve effortlessly.",
    "Action creates motivation. Begin the task, and the momentum will follow.",
    "Consistency over intensity. One dedicated hour every day outperforms cramming."
  ];

  /* ==========================================================================
     2. Application State
     ========================================================================== */
  const state = {
    user: null,
    subjects: [],
    tasks: [],
    focusHistory: {}, // { 'YYYY-MM-DD': minutes }
    streak: { count: 1, lastActiveDate: getLocalDateString() },
    theme: 'light',

    // Timer State
    timer: {
      mode: 'pomodoro', // 'pomodoro' | 'shortBreak' | 'longBreak' | 'custom'
      durations: {
        pomodoro: 25 * 60,
        shortBreak: 5 * 60,
        longBreak: 15 * 60,
        custom: 30 * 60
      },
      timeLeft: 25 * 60,
      totalDuration: 25 * 60,
      isRunning: false,
      intervalId: null,
      endTime: null,
      soundEnabled: true,
      activeSubjectId: 'sub-1',
      sessionsCompletedToday: 0
    },

    // Task Filter & Search State
    taskFilters: {
      status: 'all', // 'all' | 'today' | 'pending' | 'completed'
      subjectId: 'all',
      priority: 'all',
      searchQuery: '',
      sortBy: 'date-asc'
    },

    // Undo buffer for deleted tasks
    lastDeletedTask: null,
    undoTimeoutId: null
  };

  /* ==========================================================================
     3. DOM Elements Cache
     ========================================================================== */
  const dom = {
    html: document.documentElement,
    toastContainer: document.getElementById('toastContainer'),

    // Headers & Branding
    sidebar: document.getElementById('appSidebar'),
    sidebarBackdrop: document.getElementById('sidebarBackdrop'),
    menuToggleBtn: document.getElementById('menuToggleBtn'),
    sidebarCloseBtn: document.getElementById('sidebarCloseBtn'),
    mobileThemeToggle: document.getElementById('mobileThemeToggle'),
    desktopThemeToggle: document.getElementById('desktopThemeToggle'),
    resetDataBtn: document.getElementById('resetDataBtn'),

    // User Profile
    sidebarUserName: document.getElementById('sidebarUserName'),
    userAvatarText: document.getElementById('userAvatarText'),
    userNameGreeting: document.getElementById('userNameGreeting'),
    openProfileBtn: document.getElementById('openProfileBtn'),
    greetingTimeText: document.getElementById('greetingTimeText'),
    currentDateText: document.getElementById('currentDateText'),
    greetingIcon: document.getElementById('greetingIcon'),
    motivationalQuote: document.getElementById('motivationalQuote'),

    // Navigation & Counts
    navPendingCount: document.getElementById('navPendingCount'),
    sidebarGoalPercent: document.getElementById('sidebarGoalPercent'),
    sidebarGoalBar: document.getElementById('sidebarGoalBar'),
    sidebarGoalText: document.getElementById('sidebarGoalText'),

    // Top Stat Cards
    statTasksCount: document.getElementById('statTasksCount'),
    statTasksPill: document.getElementById('statTasksPill'),
    statTasksCaption: document.getElementById('statTasksCaption'),
    statFocusTime: document.getElementById('statFocusTime'),
    statFocusSessionsCount: document.getElementById('statFocusSessionsCount'),
    statFocusCaption: document.getElementById('statFocusCaption'),
    statStreakDays: document.getElementById('statStreakDays'),
    statStreakCaption: document.getElementById('statStreakCaption'),
    statWeeklyPercent: document.getElementById('statWeeklyPercent'),
    statWeeklyHours: document.getElementById('statWeeklyHours'),
    statWeeklyRemaining: document.getElementById('statWeeklyRemaining'),

    // Task Manager
    bannerAddTaskBtn: document.getElementById('bannerAddTaskBtn'),
    bannerFocusBtn: document.getElementById('bannerFocusBtn'),
    openAddTaskModalBtn: document.getElementById('openAddTaskModalBtn'),
    emptyAddTaskBtn: document.getElementById('emptyAddTaskBtn'),
    mobileFabBtn: document.getElementById('mobileFabBtn'),
    taskList: document.getElementById('taskList'),
    taskEmptyState: document.getElementById('taskEmptyState'),
    taskSearchInput: document.getElementById('taskSearchInput'),
    clearSearchBtn: document.getElementById('clearSearchBtn'),
    filterSubjectSelect: document.getElementById('filterSubjectSelect'),
    filterPrioritySelect: document.getElementById('filterPrioritySelect'),
    sortBySelect: document.getElementById('sortBySelect'),
    filterPills: document.querySelectorAll('.filter-pill'),
    countAll: document.getElementById('countAll'),
    countToday: document.getElementById('countToday'),
    countPending: document.getElementById('countPending'),
    countCompleted: document.getElementById('countCompleted'),

    // Focus Timer
    timerDigitsDisplay: document.getElementById('timerDigitsDisplay'),
    timerProgressRing: document.getElementById('timerProgressRing'),
    timerActiveModeBadge: document.getElementById('timerActiveModeBadge'),
    timerStartPauseBtn: document.getElementById('timerStartPauseBtn'),
    timerBtnLabel: document.getElementById('timerBtnLabel'),
    timerResetBtn: document.getElementById('timerResetBtn'),
    timerSkipBtn: document.getElementById('timerSkipBtn'),
    timerSoundToggle: document.getElementById('timerSoundToggle'),
    timerSubjectSelect: document.getElementById('timerSubjectSelect'),
    customTimerRow: document.getElementById('customTimerRow'),
    customMinutesInput: document.getElementById('customMinutesInput'),
    applyCustomTimerBtn: document.getElementById('applyCustomTimerBtn'),
    todaySessionsCount: document.getElementById('todaySessionsCount'),
    todayFocusMinutes: document.getElementById('todayFocusMinutes'),
    activeStreakCount: document.getElementById('activeStreakCount'),
    timerModeBtns: document.querySelectorAll('.timer-mode-btn'),

    // Subjects
    subjectsList: document.getElementById('subjectsList'),
    openAddSubjectModalBtn: document.getElementById('openAddSubjectModalBtn'),

    // Analytics Chart
    weeklyBarChart: document.getElementById('weeklyBarChart'),
    chartTotalHours: document.getElementById('chartTotalHours'),
    chartDailyAvg: document.getElementById('chartDailyAvg'),

    // Modals
    taskModal: document.getElementById('taskModal'),
    taskForm: document.getElementById('taskForm'),
    taskModalTitle: document.getElementById('taskModalTitle'),
    taskIdInput: document.getElementById('taskIdInput'),
    taskTitleInput: document.getElementById('taskTitleInput'),
    taskSubjectSelect: document.getElementById('taskSubjectSelect'),
    taskPrioritySelect: document.getElementById('taskPrioritySelect'),
    taskDueDateInput: document.getElementById('taskDueDateInput'),
    taskPomodorosInput: document.getElementById('taskPomodorosInput'),
    taskNotesInput: document.getElementById('taskNotesInput'),
    closeTaskModalBtn: document.getElementById('closeTaskModalBtn'),
    cancelTaskModalBtn: document.getElementById('cancelTaskModalBtn'),

    subjectModal: document.getElementById('subjectModal'),
    subjectForm: document.getElementById('subjectForm'),
    subjectIdInput: document.getElementById('subjectIdInput'),
    subjectNameInput: document.getElementById('subjectNameInput'),
    subjectTargetHoursInput: document.getElementById('subjectTargetHoursInput'),
    closeSubjectModalBtn: document.getElementById('closeSubjectModalBtn'),
    cancelSubjectModalBtn: document.getElementById('cancelSubjectModalBtn'),

    profileModal: document.getElementById('profileModal'),
    profileForm: document.getElementById('profileForm'),
    profileNameInput: document.getElementById('profileNameInput'),
    profileDailyGoalInput: document.getElementById('profileDailyGoalInput'),
    profileWeeklyGoalInput: document.getElementById('profileWeeklyGoalInput'),
    closeProfileModalBtn: document.getElementById('closeProfileModalBtn'),
    cancelProfileModalBtn: document.getElementById('cancelProfileModalBtn'),
    saveTaskBtn: document.getElementById('saveTaskBtn')
  };

  /* ==========================================================================
     4. Storage Management & State Initialization
     ========================================================================== */
  function safeLoad(key, validator, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      if (validator && !validator(parsed)) {
        console.warn(`Validation failed for localStorage key "${key}", using safe default.`);
        return fallback;
      }
      return parsed;
    } catch (err) {
      console.warn(`Error parsing localStorage key "${key}", using safe default.`, err);
      return fallback;
    }
  }

  function loadInitialState() {
    // 1. User profile
    const userFallback = { ...DEFAULT_USER };
    const loadedUser = safeLoad(STORAGE_KEYS.USER, val => val && typeof val === 'object' && typeof val.name === 'string', userFallback);
    if (loadedUser.name === 'Alex Johnson' || loadedUser.name === 'Alex') {
      loadedUser.name = 'Gaurav';
    }
    state.user = {
      name: (loadedUser.name || 'Gaurav').trim(),
      role: (loadedUser.role || 'Full Stack Intern').trim(),
      dailyGoalHours: Math.max(0.5, Math.min(24, Number(loadedUser.dailyGoalHours) || 3)),
      weeklyGoalHours: Math.max(1, Math.min(100, Number(loadedUser.weeklyGoalHours) || 20))
    };

    // 2. Subjects
    const loadedSubjects = safeLoad(STORAGE_KEYS.SUBJECTS, val => Array.isArray(val) && val.length > 0, [...DEFAULT_SUBJECTS]);
    state.subjects = loadedSubjects.map((s, idx) => ({
      id: s.id || `sub-${idx + 1}`,
      name: s.name || `Subject ${idx + 1}`,
      color: s.color || '#8E6852',
      targetHours: Math.max(1, Number(s.targetHours) || 5),
      loggedMinutes: Math.max(0, Number(s.loggedMinutes) || 0)
    }));

    // 3. Tasks
    const loadedTasks = safeLoad(STORAGE_KEYS.TASKS, val => Array.isArray(val), [...DEFAULT_TASKS]);
    state.tasks = loadedTasks.map(t => ({
      id: t.id || `task-${Date.now()}`,
      title: (t.title || 'Untitled Task').trim(),
      subjectId: t.subjectId || (state.subjects[0] ? state.subjects[0].id : 'sub-1'),
      priority: ['high', 'medium', 'low'].includes(t.priority) ? t.priority : 'medium',
      dueDate: t.dueDate || getLocalDateString(0),
      pomodoros: Math.max(1, Math.min(10, Number(t.pomodoros) || 1)),
      notes: t.notes || '',
      completed: Boolean(t.completed),
      createdAt: Number(t.createdAt) || Date.now()
    }));

    // 4. Focus History (7 days seed if empty)
    const historyFallback = {};
    const sampleMinutes = [90, 150, 120, 180, 75, 140, 100];
    for (let i = 6; i >= 0; i--) {
      const dateStr = getLocalDateString(-i);
      historyFallback[dateStr] = sampleMinutes[6 - i];
    }
    state.focusHistory = safeLoad(STORAGE_KEYS.FOCUS_HISTORY, val => val && typeof val === 'object' && !Array.isArray(val), historyFallback);

    // 5. Streak
    const streakFallback = { count: 5, lastActiveDate: getLocalDateString() };
    const loadedStreak = safeLoad(STORAGE_KEYS.STREAK, val => val && typeof val === 'object' && typeof val.count === 'number', streakFallback);
    state.streak = {
      count: Math.max(1, Number(loadedStreak.count) || 1),
      lastActiveDate: loadedStreak.lastActiveDate || getLocalDateString()
    };

    // 6. Theme
    const loadedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
    if (loadedTheme === 'dark' || loadedTheme === 'light') {
      state.theme = loadedTheme;
    } else {
      const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      state.theme = prefersDark ? 'dark' : 'light';
    }

    // 7. Timer settings
    const timerSettings = safeLoad(STORAGE_KEYS.TIMER_SETTINGS, val => val && typeof val === 'object', null);
    if (timerSettings) {
      state.timer.soundEnabled = timerSettings.soundEnabled ?? true;
      if (timerSettings.activeSubjectId && state.subjects.some(s => s.id === timerSettings.activeSubjectId)) {
        state.timer.activeSubjectId = timerSettings.activeSubjectId;
      } else if (state.subjects.length > 0) {
        state.timer.activeSubjectId = state.subjects[0].id;
      }
    } else if (state.subjects.length > 0) {
      state.timer.activeSubjectId = state.subjects[0].id;
    }

    // Calculate sessions today from focus history (assume 25m avg per session)
    const todayMinutes = state.focusHistory[getLocalDateString()] || 0;
    state.timer.sessionsCompletedToday = Math.floor(todayMinutes / 25);
  }

  function saveState(key) {
    try {
      switch (key) {
        case 'user':
          localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(state.user));
          break;
        case 'subjects':
          localStorage.setItem(STORAGE_KEYS.SUBJECTS, JSON.stringify(state.subjects));
          break;
        case 'tasks':
          localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(state.tasks));
          break;
        case 'focusHistory':
          localStorage.setItem(STORAGE_KEYS.FOCUS_HISTORY, JSON.stringify(state.focusHistory));
          break;
        case 'streak':
          localStorage.setItem(STORAGE_KEYS.STREAK, JSON.stringify(state.streak));
          break;
        case 'theme':
          localStorage.setItem(STORAGE_KEYS.THEME, state.theme);
          break;
        case 'timer':
          localStorage.setItem(STORAGE_KEYS.TIMER_SETTINGS, JSON.stringify({
            soundEnabled: state.timer.soundEnabled,
            activeSubjectId: state.timer.activeSubjectId
          }));
          break;
      }
    } catch (err) {
      console.warn(`Could not save state for key "${key}":`, err);
    }
  }

  function resetToDefaultData() {
    if (!confirm('Reset all dashboard tasks, subjects, and study metrics to default demo data?')) {
      return;
    }
    localStorage.clear();
    loadInitialState();
    applyTheme(state.theme);
    renderAll();
    showToast('Dashboard reset to default sample data', 'info');
  }

  /* ==========================================================================
     5. Theme Controller
     ========================================================================== */
  function applyTheme(theme) {
    state.theme = theme;
    dom.html.setAttribute('data-theme', theme);
    saveState('theme');
  }

  function toggleTheme() {
    const newTheme = state.theme === 'light' ? 'dark' : 'light';
    applyTheme(newTheme);
    showToast(`Switched to ${newTheme} mode`, 'info');
  }

  /* ==========================================================================
     6. Synthesized Audio Chime (Web Audio API)
     ========================================================================== */
  function playChime() {
    if (!state.timer.soundEnabled) return;

    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;

      const ctx = new AudioContext();
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      // Play a pleasant warm three-tone chime (528Hz -> 660Hz -> 880Hz)
      const now = ctx.currentTime;
      const notes = [528, 660, 880];

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.12);

        gain.gain.setValueAtTime(0, now + idx * 0.12);
        gain.gain.linearRampToValueAtTime(0.2, now + idx * 0.12 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.6);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + 0.65);
      });
    } catch (err) {
      console.warn('Audio chime playback error:', err);
    }
  }

  /* ==========================================================================
     7. Toast Feedback Notifications
     ========================================================================== */
  function showToast(message, type = 'info', undoCallback = null) {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.setAttribute('role', 'alert');

    let iconSvg = '';
    if (type === 'success') {
      iconSvg = `<svg class="toast-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
    } else if (type === 'urgent') {
      iconSvg = `<svg class="toast-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`;
    } else {
      iconSvg = `<svg class="toast-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
    }

    toast.innerHTML = `
      <div class="toast-message-wrap">
        ${iconSvg}
        <span>${escapeHtml(message)}</span>
      </div>
    `;

    if (undoCallback) {
      const undoBtn = document.createElement('button');
      undoBtn.className = 'toast-undo-btn';
      undoBtn.textContent = 'Undo';
      undoBtn.addEventListener('click', () => {
        undoCallback();
        removeToast(toast);
      });
      toast.appendChild(undoBtn);
    }

    dom.toastContainer.appendChild(toast);

    // Auto remove after 3.8s
    const timer = setTimeout(() => {
      removeToast(toast);
    }, 3800);

    function removeToast(el) {
      clearTimeout(timer);
      el.classList.add('toast-exit');
      setTimeout(() => {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 200);
    }
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  /* ==========================================================================
     8. Greeting, Dates & Streak Calculations
     ========================================================================== */
  function updateGreetingAndDate() {
    const now = new Date();
    const hours = now.getHours();

    let greeting = 'Good morning';
    let icon = '☀️';

    if (hours >= 12 && hours < 17) {
      greeting = 'Good afternoon';
      icon = '🌤️';
    } else if (hours >= 17 && hours < 22) {
      greeting = 'Good evening';
      icon = '🌇';
    } else if (hours >= 22 || hours < 5) {
      greeting = 'Late study session';
      icon = '🌙';
    }

    dom.greetingTimeText.textContent = greeting;
    dom.greetingIcon.textContent = icon;
    dom.userNameGreeting.textContent = state.user.name.split(' ')[0] || 'Gaurav';

    // Format: "Saturday, November 28, 2026"
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    dom.currentDateText.textContent = now.toLocaleDateString('en-US', options);

    // Motivational quote
    const dayOfYear = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / (1000 * 60 * 60 * 24));
    const quoteIndex = dayOfYear % MOTIVATIONAL_QUOTES.length;
    dom.motivationalQuote.textContent = `"${MOTIVATIONAL_QUOTES[quoteIndex]}"`;

    // Sidebar User Info
    dom.sidebarUserName.textContent = state.user.name;
    const initials = state.user.name
      .split(' ')
      .filter(Boolean)
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
    dom.userAvatarText.textContent = initials || 'G';
  }

  function verifyStreak() {
    const todayStr = getLocalDateString();
    const lastActive = state.streak.lastActiveDate;

    if (lastActive !== todayStr) {
      const yesterdayStr = getLocalDateString(-1);
      if (lastActive === yesterdayStr) {
        // Continuous streak maintained, will advance when session completed
      } else {
        // Missed more than 1 day
        state.streak.count = 1;
        state.streak.lastActiveDate = todayStr;
        saveState('streak');
      }
    }
  }

  function recordStudyActivity(minutesAdded) {
    const todayStr = getLocalDateString();
    const prevMinutes = state.focusHistory[todayStr] || 0;
    state.focusHistory[todayStr] = prevMinutes + minutesAdded;
    saveState('focusHistory');

    // Also update loggedMinutes for the selected subject
    if (state.timer.activeSubjectId) {
      const subj = state.subjects.find(s => s.id === state.timer.activeSubjectId);
      if (subj) {
        subj.loggedMinutes = (subj.loggedMinutes || 0) + minutesAdded;
        saveState('subjects');
      }
    }

    // Maintain streak
    if (state.streak.lastActiveDate !== todayStr) {
      state.streak.count += 1;
      state.streak.lastActiveDate = todayStr;
      saveState('streak');
    }

    renderStats();
    renderSubjects();
    renderWeeklyChart();
  }

  /* ==========================================================================
     9. Study Task Manager (CRUD & Filters)
     ========================================================================== */
  function populateSubjectDropdowns() {
    // 1. Task Modal Subject Dropdown
    dom.taskSubjectSelect.innerHTML = state.subjects
      .map(s => `<option value="${s.id}">${escapeHtml(s.name)}</option>`)
      .join('');

    // 2. Filter Subject Dropdown
    const currentFilterVal = dom.filterSubjectSelect.value || 'all';
    dom.filterSubjectSelect.innerHTML = `<option value="all">All Subjects</option>` +
      state.subjects
        .map(s => `<option value="${s.id}">${escapeHtml(s.name)}</option>`)
        .join('');
    dom.filterSubjectSelect.value = currentFilterVal;

    // 3. Timer Subject Select Dropdown
    dom.timerSubjectSelect.innerHTML = state.subjects
      .map(s => `<option value="${s.id}">${escapeHtml(s.name)}</option>`)
      .join('');
    if (state.timer.activeSubjectId) {
      dom.timerSubjectSelect.value = state.timer.activeSubjectId;
    }
  }

  function getFilteredTasks() {
    const { status, subjectId, priority, searchQuery, sortBy } = state.taskFilters;
    const todayStr = getLocalDateString();

    let list = state.tasks.filter(task => {
      // Status Filter
      if (status === 'today') {
        if (task.dueDate !== todayStr) return false;
      } else if (status === 'pending') {
        if (task.completed) return false;
      } else if (status === 'completed') {
        if (!task.completed) return false;
      }

      // Subject Filter
      if (subjectId !== 'all' && task.subjectId !== subjectId) {
        return false;
      }

      // Priority Filter
      if (priority !== 'all' && task.priority !== priority) {
        return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesTitle = task.title.toLowerCase().includes(query);
        const matchesNotes = task.notes ? task.notes.toLowerCase().includes(query) : false;
        if (!matchesTitle && !matchesNotes) return false;
      }

      return true;
    });

    // Sorting
    list.sort((a, b) => {
      if (sortBy === 'date-asc') {
        return (a.dueDate || '').localeCompare(b.dueDate || '');
      } else if (sortBy === 'date-desc') {
        return (b.dueDate || '').localeCompare(a.dueDate || '');
      } else if (sortBy === 'priority') {
        const weight = { high: 3, medium: 2, low: 1 };
        return (weight[b.priority] || 0) - (weight[a.priority] || 0);
      } else if (sortBy === 'title') {
        return a.title.localeCompare(b.title);
      }
      return 0;
    });

    return list;
  }

  function renderTasks() {
    const filteredTasks = getFilteredTasks();
    const todayStr = getLocalDateString();

    // Update Counts
    const allCount = state.tasks.length;
    const todayCount = state.tasks.filter(t => t.dueDate === todayStr).length;
    const pendingCount = state.tasks.filter(t => !t.completed).length;
    const completedCount = state.tasks.filter(t => t.completed).length;

    dom.countAll.textContent = allCount;
    dom.countToday.textContent = todayCount;
    dom.countPending.textContent = pendingCount;
    dom.countCompleted.textContent = completedCount;
    dom.navPendingCount.textContent = pendingCount;

    // Clear List
    dom.taskList.innerHTML = '';

    if (filteredTasks.length === 0) {
      dom.taskEmptyState.hidden = false;
      dom.taskList.hidden = true;
      return;
    }

    dom.taskEmptyState.hidden = true;
    dom.taskList.hidden = false;

    filteredTasks.forEach(task => {
      const subject = state.subjects.find(s => s.id === task.subjectId) || {
        name: 'General',
        color: '#8E6852'
      };

      // Due date label logic
      let dueClass = '';
      let dueText = task.dueDate;
      if (task.dueDate === todayStr) {
        dueClass = 'today';
        dueText = 'Today';
      } else if (task.dueDate === getLocalDateString(1)) {
        dueText = 'Tomorrow';
      } else if (task.dueDate < todayStr && !task.completed) {
        dueClass = 'overdue';
        dueText = `Overdue (${task.dueDate})`;
      }

      const li = document.createElement('li');
      li.className = `task-item ${task.completed ? 'completed' : ''}`;
      li.dataset.taskId = task.id;

      li.innerHTML = `
        <button class="task-checkbox-btn" aria-label="${task.completed ? 'Mark task incomplete' : 'Mark task complete'}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
        </button>

        <div class="task-content">
          <div class="task-title-row">
            <span class="task-title">${escapeHtml(task.title)}</span>
          </div>
          ${task.notes ? `<p class="task-notes">${escapeHtml(task.notes)}</p>` : ''}
          <div class="task-meta-row">
            <span class="badge badge-subject">
              <span class="subject-dot" style="background-color: ${subject.color}"></span>
              ${escapeHtml(subject.name)}
            </span>
            <span class="badge badge-priority-${task.priority}">
              ${task.priority.toUpperCase()}
            </span>
            <span class="badge badge-due ${dueClass}">
              📅 ${dueText}
            </span>
            ${task.pomodoros ? `<span class="badge badge-pomo">⏱️ ${task.pomodoros} pomodoro${task.pomodoros > 1 ? 's' : ''}</span>` : ''}
          </div>
        </div>

        <div class="task-actions">
          <button class="task-action-btn focus-btn" title="Focus on this task in timer" aria-label="Start study timer for this task">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polygon points="5 3 19 12 5 21 5 3"></polygon>
            </svg>
          </button>
          <button class="task-action-btn edit-btn" title="Edit task" aria-label="Edit task">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 20h9"></path>
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
            </svg>
          </button>
          <button class="task-action-btn delete-btn" title="Delete task" aria-label="Delete task">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
          </button>
        </div>
      `;

      // Event Listeners for Task Item
      const checkboxBtn = li.querySelector('.task-checkbox-btn');
      checkboxBtn.addEventListener('click', () => toggleTaskCompletion(task.id));

      const focusBtn = li.querySelector('.focus-btn');
      focusBtn.addEventListener('click', () => setTaskToFocus(task));

      const editBtn = li.querySelector('.edit-btn');
      editBtn.addEventListener('click', () => openEditTaskModal(task));

      const deleteBtn = li.querySelector('.delete-btn');
      deleteBtn.addEventListener('click', () => deleteTaskWithUndo(task.id));

      dom.taskList.appendChild(li);
    });
  }

  function toggleTaskCompletion(taskId) {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    task.completed = !task.completed;
    saveState('tasks');
    renderTasks();
    renderStats();
    renderSubjects();

    if (task.completed) {
      showToast(`Completed: "${task.title}"`, 'success');
    } else {
      showToast(`Reopened task`, 'info');
    }
  }

  function setTaskToFocus(task) {
    // Select the subject in timer
    if (task.subjectId) {
      state.timer.activeSubjectId = task.subjectId;
      dom.timerSubjectSelect.value = task.subjectId;
      saveState('timer');
    }

    // Scroll to timer smoothly
    const timerSection = document.getElementById('timer');
    if (timerSection) {
      timerSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    showToast(`Timer focused on "${task.title}"`, 'info');
  }

  function openAddTaskModal() {
    dom.taskModalTitle.textContent = 'New Study Task';
    dom.taskIdInput.value = '';
    dom.taskForm.reset();
    dom.taskDueDateInput.value = getLocalDateString(0);
    dom.taskPomodorosInput.value = '2';

    if (state.subjects.length > 0) {
      dom.taskSubjectSelect.value = state.subjects[0].id;
    }

    document.body.classList.add('modal-open');
    dom.taskModal.showModal();
    dom.taskTitleInput.focus();
  }

  function openEditTaskModal(task) {
    dom.taskModalTitle.textContent = 'Edit Study Task';
    dom.taskIdInput.value = task.id;
    dom.taskTitleInput.value = task.title;
    dom.taskSubjectSelect.value = task.subjectId;
    dom.taskPrioritySelect.value = task.priority;
    dom.taskDueDateInput.value = task.dueDate;
    dom.taskPomodorosInput.value = task.pomodoros || 2;
    dom.taskNotesInput.value = task.notes || '';

    document.body.classList.add('modal-open');
    dom.taskModal.showModal();
    dom.taskTitleInput.focus();
  }

  function handleTaskFormSubmit(e) {
    e.preventDefault();

    if (dom.saveTaskBtn) dom.saveTaskBtn.disabled = true;

    try {
      const id = dom.taskIdInput.value.trim();
      const title = dom.taskTitleInput.value.trim();
      const subjectId = dom.taskSubjectSelect.value;
      const priority = dom.taskPrioritySelect.value || 'medium';
      const dueDate = dom.taskDueDateInput.value;
      const rawPomodoros = parseInt(dom.taskPomodorosInput.value, 10);
      const pomodoros = isNaN(rawPomodoros) || rawPomodoros < 1 ? 1 : Math.min(10, rawPomodoros);
      const notes = dom.taskNotesInput.value.trim();

      if (!title) {
        showToast('Please enter a valid task title', 'urgent');
        dom.taskTitleInput.focus();
        return;
      }

      if (!subjectId) {
        showToast('Please select a subject for this task', 'urgent');
        return;
      }

      if (!dueDate) {
        showToast('Please select a due date for this task', 'urgent');
        dom.taskDueDateInput.focus();
        return;
      }

      if (id) {
        // Edit existing task
        const existing = state.tasks.find(t => t.id === id);
        if (existing) {
          existing.title = title;
          existing.subjectId = subjectId;
          existing.priority = priority;
          existing.dueDate = dueDate;
          existing.pomodoros = pomodoros;
          existing.notes = notes;
          showToast('Study task updated', 'success');
        }
      } else {
        // Create new task
        const newTask = {
          id: `task-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          title,
          subjectId,
          priority,
          dueDate,
          pomodoros,
          notes,
          completed: false,
          createdAt: Date.now()
        };
        state.tasks.unshift(newTask);
        showToast('New study task added', 'success');
      }

      saveState('tasks');
      dom.taskModal.close();
      renderTasks();
      renderStats();
      renderSubjects();
    } finally {
      if (dom.saveTaskBtn) dom.saveTaskBtn.disabled = false;
    }
  }

  function deleteTaskWithUndo(taskId) {
    const taskIndex = state.tasks.findIndex(t => t.id === taskId);
    if (taskIndex === -1) return;

    const [deleted] = state.tasks.splice(taskIndex, 1);
    state.lastDeletedTask = { task: deleted, index: taskIndex };
    saveState('tasks');
    renderTasks();
    renderStats();
    renderSubjects();

    showToast(`Deleted "${deleted.title}"`, 'info', () => {
      // Undo Callback
      if (state.lastDeletedTask) {
        state.tasks.splice(state.lastDeletedTask.index, 0, state.lastDeletedTask.task);
        saveState('tasks');
        state.lastDeletedTask = null;
        renderTasks();
        renderStats();
        renderSubjects();
        showToast('Task restored', 'success');
      }
    });
  }

  /* ==========================================================================
     10. Focus Timer (Pomodoro Technique)
     ========================================================================== */
  const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * 104; // r = 104

  function setTimerMode(mode, customMinutes = null) {
    // Stop running interval if any
    pauseTimer();

    state.timer.mode = mode;

    let durationSeconds = 25 * 60;
    if (mode === 'pomodoro') {
      durationSeconds = 25 * 60;
      dom.timerActiveModeBadge.textContent = 'Focus Session';
    } else if (mode === 'shortBreak') {
      durationSeconds = 5 * 60;
      dom.timerActiveModeBadge.textContent = 'Short Break';
    } else if (mode === 'longBreak') {
      durationSeconds = 15 * 60;
      dom.timerActiveModeBadge.textContent = 'Long Break';
    } else if (mode === 'custom') {
      const mins = customMinutes || parseInt(dom.customMinutesInput.value, 10) || 30;
      durationSeconds = Math.max(1, Math.min(120, mins)) * 60;
      dom.timerActiveModeBadge.textContent = `Custom (${mins}m)`;
    }

    state.timer.totalDuration = durationSeconds;
    state.timer.timeLeft = durationSeconds;
    state.timer.endTime = null;

    // Update UI tabs
    dom.timerModeBtns.forEach(btn => {
      const isActive = btn.dataset.mode === mode;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', isActive);
    });

    dom.customTimerRow.hidden = (mode !== 'custom');

    updateTimerDisplay();
  }

  function updateTimerDisplay() {
    const mins = Math.floor(state.timer.timeLeft / 60);
    const secs = state.timer.timeLeft % 60;
    const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    dom.timerDigitsDisplay.textContent = formatted;

    // Document title reflection
    document.title = state.timer.isRunning ? `(${formatted}) StudyFlow` : 'StudyFlow — Student Productivity Dashboard';

    // SVG Progress Ring
    const fraction = state.timer.totalDuration > 0 ? state.timer.timeLeft / state.timer.totalDuration : 0;
    const offset = CIRCLE_CIRCUMFERENCE * (1 - Math.max(0, Math.min(1, fraction)));
    dom.timerProgressRing.style.strokeDasharray = CIRCLE_CIRCUMFERENCE;
    dom.timerProgressRing.style.strokeDashoffset = offset;

    // Color adjust for breaks
    if (state.timer.mode === 'shortBreak' || state.timer.mode === 'longBreak') {
      dom.timerProgressRing.style.stroke = 'var(--secondary)';
    } else {
      dom.timerProgressRing.style.stroke = 'var(--primary)';
    }
  }

  function startTimer() {
    if (state.timer.isRunning) return;

    if (state.timer.intervalId) {
      clearInterval(state.timer.intervalId);
      state.timer.intervalId = null;
    }

    state.timer.isRunning = true;
    state.timer.endTime = Date.now() + (state.timer.timeLeft * 1000);

    dom.timerStartPauseBtn.querySelector('.play-icon').hidden = true;
    dom.timerStartPauseBtn.querySelector('.pause-icon').hidden = false;
    dom.timerBtnLabel.textContent = 'Pause';

    state.timer.intervalId = setInterval(() => {
      if (!state.timer.isRunning || !state.timer.endTime) return;
      const remaining = Math.max(0, Math.round((state.timer.endTime - Date.now()) / 1000));
      state.timer.timeLeft = remaining;
      updateTimerDisplay();

      if (remaining <= 0) {
        handleTimerCompletion();
      }
    }, 250);
  }

  function pauseTimer() {
    if (!state.timer.isRunning) return;

    if (state.timer.endTime) {
      state.timer.timeLeft = Math.max(0, Math.round((state.timer.endTime - Date.now()) / 1000));
    }

    state.timer.isRunning = false;
    state.timer.endTime = null;
    if (state.timer.intervalId) {
      clearInterval(state.timer.intervalId);
      state.timer.intervalId = null;
    }

    dom.timerStartPauseBtn.querySelector('.play-icon').hidden = false;
    dom.timerStartPauseBtn.querySelector('.pause-icon').hidden = true;
    dom.timerBtnLabel.textContent = 'Resume';
    updateTimerDisplay();
  }

  function toggleTimer() {
    if (state.timer.isRunning) {
      pauseTimer();
    } else {
      startTimer();
    }
  }

  function resetTimer() {
    pauseTimer();
    state.timer.timeLeft = state.timer.totalDuration;
    state.timer.endTime = null;
    dom.timerBtnLabel.textContent = state.timer.mode === 'pomodoro' ? 'Start Focus' : 'Start Break';
    updateTimerDisplay();
  }

  function handleTimerCompletion() {
    pauseTimer();
    playChime();

    const mode = state.timer.mode;

    if (mode === 'pomodoro' || mode === 'custom') {
      const minutesFinished = Math.round(state.timer.totalDuration / 60);
      state.timer.sessionsCompletedToday += 1;
      recordStudyActivity(minutesFinished);

      showToast(`🎉 Focus session complete! Logged ${minutesFinished} minutes.`, 'success');

      // Auto propose break
      if (state.timer.sessionsCompletedToday % 4 === 0) {
        setTimerMode('longBreak');
        showToast('Great streak! You unlocked a 15-minute Long Break.', 'info');
      } else {
        setTimerMode('shortBreak');
        showToast('Time for a 5-minute Short Break to recharge.', 'info');
      }
    } else {
      showToast('Break finished! Ready to dive back in?', 'info');
      setTimerMode('pomodoro');
    }

    renderTimerStats();
  }

  function skipTimerSession() {
    if (confirm('Complete and advance this session?')) {
      handleTimerCompletion();
    }
  }

  function toggleTimerSound() {
    state.timer.soundEnabled = !state.timer.soundEnabled;
    const soundOn = dom.timerSoundToggle.querySelector('.sound-on-icon');
    const soundOff = dom.timerSoundToggle.querySelector('.sound-off-icon');

    soundOn.hidden = !state.timer.soundEnabled;
    soundOff.hidden = state.timer.soundEnabled;

    saveState('timer');
    showToast(state.timer.soundEnabled ? 'Timer chimes enabled' : 'Timer muted', 'info');

    if (state.timer.soundEnabled) {
      playChime();
    }
  }

  function renderTimerStats() {
    const todayStr = getLocalDateString();
    const todayMins = state.focusHistory[todayStr] || 0;

    dom.todaySessionsCount.textContent = state.timer.sessionsCompletedToday;
    dom.todayFocusMinutes.textContent = `${todayMins}m`;
    dom.activeStreakCount.textContent = `${state.streak.count} 🔥`;
  }

  /* ==========================================================================
     11. Subject-Wise Study Progress
     ========================================================================== */
  function renderSubjects() {
    dom.subjectsList.innerHTML = '';

    if (state.subjects.length === 0) {
      dom.subjectsList.innerHTML = `
        <div class="empty-state-card" style="text-align: center; padding: 1.5rem; color: var(--text-muted);">
          <p>No subjects added yet. Click "+ Add" to create one.</p>
        </div>
      `;
      return;
    }

    state.subjects.forEach(subject => {
      // Calculate tasks completed vs total for this subject
      const subjectTasks = state.tasks.filter(t => t.subjectId === subject.id);
      const totalTasks = subjectTasks.length;
      const completedTasks = subjectTasks.filter(t => t.completed).length;

      // Progress Calculation (combination of tasks and logged study time vs weekly target)
      const targetMins = (subject.targetHours || 5) * 60;
      const loggedMins = subject.loggedMinutes || 0;

      let timeProgress = targetMins > 0 ? (loggedMins / targetMins) * 100 : 0;
      let taskProgress = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

      // Blended progress score (50% tasks, 50% focus time)
      let overallProgress = Math.round((timeProgress * 0.5) + (taskProgress * 0.5));
      if (totalTasks === 0) overallProgress = Math.min(100, Math.round(timeProgress));
      if (targetMins === 0) overallProgress = Math.min(100, Math.round(taskProgress));
      overallProgress = Math.min(100, Math.max(0, overallProgress));

      const loggedHours = (loggedMins / 60).toFixed(1);

      const div = document.createElement('div');
      div.className = 'subject-item';
      div.innerHTML = `
        <div class="subject-header-row">
          <div class="subject-name-group">
            <span class="subject-color-indicator" style="background-color: ${subject.color}"></span>
            <span class="subject-name-text" title="${escapeHtml(subject.name)}">${escapeHtml(subject.name)}</span>
          </div>
          <div class="subject-actions">
            <span class="subject-percent-badge">${overallProgress}%</span>
            <button class="task-action-btn delete-subject-btn" title="Delete subject" aria-label="Delete subject ${escapeHtml(subject.name)}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>
        </div>
        <div class="progress-bar-container" role="progressbar" aria-valuenow="${overallProgress}" aria-valuemin="0" aria-valuemax="100">
          <div class="progress-bar-fill" style="width: ${overallProgress}%; background: ${subject.color}"></div>
        </div>
        <div class="subject-stats-row">
          <span>${completedTasks}/${totalTasks} tasks done</span>
          <span>${loggedHours} / ${subject.targetHours} hrs logged</span>
        </div>
      `;

      div.querySelector('.delete-subject-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        deleteSubject(subject.id);
      });

      dom.subjectsList.appendChild(div);
    });

    populateSubjectDropdowns();
  }

  function openAddSubjectModal() {
    dom.subjectForm.reset();
    dom.subjectTargetHoursInput.value = '5';
    document.body.classList.add('modal-open');
    dom.subjectModal.showModal();
    dom.subjectNameInput.focus();
  }

  function handleSubjectFormSubmit(e) {
    e.preventDefault();
    const name = dom.subjectNameInput.value.trim();
    const rawTarget = parseInt(dom.subjectTargetHoursInput.value, 10);
    const targetHours = isNaN(rawTarget) ? 5 : Math.max(1, Math.min(60, rawTarget));
    const selectedColor = dom.subjectForm.querySelector('input[name="subjectColor"]:checked')?.value || '#8E6852';

    if (!name) {
      showToast('Subject name is required', 'urgent');
      dom.subjectNameInput.focus();
      return;
    }

    // Guard duplicate subject name
    if (state.subjects.some(s => s.name.toLowerCase() === name.toLowerCase())) {
      showToast('A subject with this name already exists', 'urgent');
      dom.subjectNameInput.focus();
      return;
    }

    const newSubj = {
      id: `sub-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      name,
      color: selectedColor,
      targetHours,
      loggedMinutes: 0
    };

    state.subjects.push(newSubj);
    saveState('subjects');
    dom.subjectModal.close();
    renderSubjects();
    renderTasks();
    showToast(`Added subject: "${name}"`, 'success');
  }

  function deleteSubject(subjectId) {
    const subj = state.subjects.find(s => s.id === subjectId);
    if (!subj) return;

    if (state.subjects.length <= 1) {
      showToast('At least one subject is required. You cannot delete the only remaining subject.', 'urgent');
      return;
    }

    if (!confirm(`Delete subject "${subj.name}"? Existing tasks will be safely reassigned.`)) {
      return;
    }

    const fallbackSubj = state.subjects.find(s => s.id !== subjectId);
    state.subjects = state.subjects.filter(s => s.id !== subjectId);

    // Reassign tasks referencing this subject to fallback
    if (fallbackSubj) {
      state.tasks.forEach(t => {
        if (t.subjectId === subjectId) {
          t.subjectId = fallbackSubj.id;
        }
      });
      saveState('tasks');
    }

    // Switch timer subject if it was logging to deleted subject
    if (state.timer.activeSubjectId === subjectId) {
      state.timer.activeSubjectId = fallbackSubj ? fallbackSubj.id : '';
      saveState('timer');
    }

    // Reset filter if filtering by deleted subject
    if (state.taskFilters.subjectId === subjectId) {
      state.taskFilters.subjectId = 'all';
    }

    saveState('subjects');
    renderSubjects();
    renderTasks();
    renderStats();
    showToast(`Deleted subject "${subj.name}"`, 'info');
  }

  /* ==========================================================================
     12. Statistics Cards & Analytics
     ========================================================================== */
  function renderStats() {
    const todayStr = getLocalDateString();

    // 1. Tasks Stats
    const totalTasks = state.tasks.length;
    const completedTasks = state.tasks.filter(t => t.completed).length;
    const pendingTasks = totalTasks - completedTasks;
    const taskPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    dom.statTasksCount.textContent = `${completedTasks}/${totalTasks}`;
    dom.statTasksPill.textContent = `${taskPercent}%`;
    dom.statTasksCaption.textContent = pendingTasks === 1 ? '1 task remaining' : `${pendingTasks} tasks remaining`;

    // 2. Focus Time Today
    const todayMins = state.focusHistory[todayStr] || 0;
    const hours = Math.floor(todayMins / 60);
    const mins = todayMins % 60;
    dom.statFocusTime.textContent = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
    const sessions = state.timer.sessionsCompletedToday;
    dom.statFocusSessionsCount.textContent = `${sessions} session${sessions === 1 ? '' : 's'}`;
    dom.statFocusCaption.textContent = `Daily goal: ${state.user.dailyGoalHours}h`;

    // 3. Study Streak
    dom.statStreakDays.textContent = `${state.streak.count} Day${state.streak.count > 1 ? 's' : ''}`;
    dom.statStreakCaption.textContent = 'Active daily momentum';

    // 4. Weekly Goal Progress
    let weeklyMins = 0;
    for (let i = 0; i < 7; i++) {
      const dStr = getLocalDateString(-i);
      weeklyMins += state.focusHistory[dStr] || 0;
    }
    const weeklyHours = (weeklyMins / 60).toFixed(1);
    const targetWeekly = state.user.weeklyGoalHours || 20;
    const weeklyPercent = Math.min(100, Math.round((weeklyHours / targetWeekly) * 100));

    dom.statWeeklyPercent.textContent = `${weeklyPercent}%`;
    dom.statWeeklyHours.textContent = `${weeklyHours} / ${targetWeekly}h`;
    const remainingHours = Math.max(0, targetWeekly - parseFloat(weeklyHours)).toFixed(1);
    dom.statWeeklyRemaining.textContent = parseFloat(remainingHours) > 0 ? `${remainingHours}h left this week` : 'Weekly goal reached!';

    // Sidebar Goal Card
    dom.sidebarGoalPercent.textContent = `${weeklyPercent}%`;
    dom.sidebarGoalBar.style.width = `${weeklyPercent}%`;
    dom.sidebarGoalText.textContent = `${weeklyHours} / ${targetWeekly} hours focused`;
  }

  function renderWeeklyChart() {
    dom.weeklyBarChart.innerHTML = '';

    const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const past7Days = [];
    let maxMinutes = 60; // minimum scale baseline
    let totalWeekMins = 0;

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dStr = getLocalDateString(-i);
      const dayName = daysOfWeek[d.getDay()];
      const mins = state.focusHistory[dStr] || 0;

      if (mins > maxMinutes) maxMinutes = mins;
      totalWeekMins += mins;

      past7Days.push({
        dateStr: dStr,
        dayName,
        minutes: mins,
        isToday: i === 0
      });
    }

    past7Days.forEach(day => {
      const heightPercent = maxMinutes > 0 ? Math.round((day.minutes / maxMinutes) * 100) : 5;
      const hoursDisplay = (day.minutes / 60).toFixed(1);

      const col = document.createElement('div');
      col.className = 'chart-day-col';
      col.innerHTML = `
        <span class="chart-val-label">${day.minutes > 0 ? hoursDisplay + 'h' : '0'}</span>
        <div class="chart-bar-slot" title="${day.dateStr}: ${day.minutes} mins">
          <div class="chart-bar-fill ${day.isToday ? 'active-today' : ''}" style="height: ${Math.max(6, heightPercent)}%"></div>
        </div>
        <span class="chart-day-label ${day.isToday ? 'today' : ''}">${day.dayName}</span>
      `;

      dom.weeklyBarChart.appendChild(col);
    });

    const totalHours = Math.floor(totalWeekMins / 60);
    const totalRemainingMins = totalWeekMins % 60;
    dom.chartTotalHours.textContent = `${totalHours}h ${totalRemainingMins}m`;

    const dailyAvgMins = Math.round(totalWeekMins / 7);
    dom.chartDailyAvg.textContent = dailyAvgMins >= 60
      ? `${(dailyAvgMins / 60).toFixed(1)}h/day`
      : `${dailyAvgMins}m/day`;
  }

  /* ==========================================================================
     13. Student Profile Settings Modal
     ========================================================================== */
  function openProfileModal() {
    dom.profileNameInput.value = state.user.name;
    dom.profileDailyGoalInput.value = state.user.dailyGoalHours;
    dom.profileWeeklyGoalInput.value = state.user.weeklyGoalHours;
    document.body.classList.add('modal-open');
    dom.profileModal.showModal();
    dom.profileNameInput.focus();
  }

  function handleProfileFormSubmit(e) {
    e.preventDefault();
    const name = dom.profileNameInput.value.trim();
    const rawDaily = parseFloat(dom.profileDailyGoalInput.value);
    const dailyGoal = isNaN(rawDaily) ? 3 : Math.max(0.5, Math.min(24, rawDaily));
    const rawWeekly = parseFloat(dom.profileWeeklyGoalInput.value);
    const weeklyGoal = isNaN(rawWeekly) ? 20 : Math.max(1, Math.min(100, rawWeekly));

    if (!name) {
      showToast('Please enter your name', 'urgent');
      dom.profileNameInput.focus();
      return;
    }

    state.user.name = name;
    state.user.dailyGoalHours = dailyGoal;
    state.user.weeklyGoalHours = weeklyGoal;
    saveState('user');

    updateGreetingAndDate();
    renderStats();
    dom.profileModal.close();
    showToast('Profile and goals updated', 'success');
  }

  /* ==========================================================================
     14. Responsive Navigation & Event Listeners Binding
     ========================================================================== */
  function bindEvents() {
    // Mobile Drawer Navigation
    dom.menuToggleBtn.addEventListener('click', () => {
      dom.sidebar.classList.add('open');
      dom.sidebarBackdrop.classList.add('active');
    });

    dom.sidebarCloseBtn.addEventListener('click', closeSidebar);
    dom.sidebarBackdrop.addEventListener('click', closeSidebar);

    function closeSidebar() {
      dom.sidebar.classList.remove('open');
      dom.sidebarBackdrop.classList.remove('active');
    }

    // Themes
    dom.mobileThemeToggle.addEventListener('click', toggleTheme);
    dom.desktopThemeToggle.addEventListener('click', toggleTheme);
    dom.resetDataBtn.addEventListener('click', resetToDefaultData);

    // Profile Trigger
    dom.openProfileBtn.addEventListener('click', openProfileModal);

    // Nav Links Smooth Scroll
    document.querySelectorAll('.nav-link, .bottom-nav-item').forEach(link => {
      link.addEventListener('click', (e) => {
        const targetId = link.getAttribute('href');
        if (targetId && targetId.startsWith('#')) {
          e.preventDefault();
          const targetEl = document.querySelector(targetId);
          if (targetEl) {
            targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }

          // Update active links
          document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
          document.querySelectorAll('.bottom-nav-item').forEach(l => l.classList.remove('active'));

          const section = link.dataset.section;
          document.querySelectorAll(`[data-section="${section}"]`).forEach(l => l.classList.add('active'));

          closeSidebar();
        }
      });
    });

    // Task Filter Tabs
    dom.filterPills.forEach(pill => {
      pill.addEventListener('click', () => {
        dom.filterPills.forEach(p => {
          p.classList.remove('active');
          p.setAttribute('aria-selected', 'false');
        });
        pill.classList.add('active');
        pill.setAttribute('aria-selected', 'true');
        state.taskFilters.status = pill.dataset.filter;
        renderTasks();
      });
    });

    // Search Input
    dom.taskSearchInput.addEventListener('input', (e) => {
      state.taskFilters.searchQuery = e.target.value;
      dom.clearSearchBtn.hidden = !e.target.value;
      renderTasks();
    });

    dom.clearSearchBtn.addEventListener('click', () => {
      dom.taskSearchInput.value = '';
      state.taskFilters.searchQuery = '';
      dom.clearSearchBtn.hidden = true;
      renderTasks();
      dom.taskSearchInput.focus();
    });

    // Filter Dropdowns
    dom.filterSubjectSelect.addEventListener('change', (e) => {
      state.taskFilters.subjectId = e.target.value;
      renderTasks();
    });

    dom.filterPrioritySelect.addEventListener('change', (e) => {
      state.taskFilters.priority = e.target.value;
      renderTasks();
    });

    dom.sortBySelect.addEventListener('change', (e) => {
      state.taskFilters.sortBy = e.target.value;
      renderTasks();
    });

    // Add Task Triggers
    dom.bannerAddTaskBtn.addEventListener('click', openAddTaskModal);
    dom.openAddTaskModalBtn.addEventListener('click', openAddTaskModal);
    dom.emptyAddTaskBtn.addEventListener('click', openAddTaskModal);
    dom.mobileFabBtn.addEventListener('click', openAddTaskModal);

    // Banner Focus Trigger
    dom.bannerFocusBtn.addEventListener('click', () => {
      const timerSection = document.getElementById('timer');
      if (timerSection) {
        timerSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      if (!state.timer.isRunning) {
        startTimer();
      }
    });

    // Task Modal Actions
    dom.taskForm.addEventListener('submit', handleTaskFormSubmit);
    dom.closeTaskModalBtn.addEventListener('click', () => dom.taskModal.close());
    dom.cancelTaskModalBtn.addEventListener('click', () => dom.taskModal.close());

    // Subject Modal Actions
    dom.openAddSubjectModalBtn.addEventListener('click', openAddSubjectModal);
    dom.subjectForm.addEventListener('submit', handleSubjectFormSubmit);
    dom.closeSubjectModalBtn.addEventListener('click', () => dom.subjectModal.close());
    dom.cancelSubjectModalBtn.addEventListener('click', () => dom.subjectModal.close());

    // Profile Modal Actions
    dom.profileForm.addEventListener('submit', handleProfileFormSubmit);
    dom.closeProfileModalBtn.addEventListener('click', () => dom.profileModal.close());
    dom.cancelProfileModalBtn.addEventListener('click', () => dom.profileModal.close());

    // Timer Controls
    dom.timerStartPauseBtn.addEventListener('click', toggleTimer);
    dom.timerResetBtn.addEventListener('click', resetTimer);
    dom.timerSkipBtn.addEventListener('click', skipTimerSession);
    dom.timerSoundToggle.addEventListener('click', toggleTimerSound);

    dom.timerSubjectSelect.addEventListener('change', (e) => {
      state.timer.activeSubjectId = e.target.value;
      saveState('timer');
    });

    // Timer Mode Tabs
    dom.timerModeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.mode;
        setTimerMode(mode);
      });
    });

    dom.applyCustomTimerBtn.addEventListener('click', () => {
      const customMins = parseInt(dom.customMinutesInput.value, 10);
      setTimerMode('custom', customMins);
      showToast(`Custom timer set to ${customMins} minutes`, 'info');
    });

    // Sync timer precision when switching browser tabs (prevents throttling inaccuracy)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && state.timer.isRunning && state.timer.endTime) {
        const remaining = Math.max(0, Math.round((state.timer.endTime - Date.now()) / 1000));
        state.timer.timeLeft = remaining;
        updateTimerDisplay();
        if (remaining <= 0) {
          handleTimerCompletion();
        }
      }
    });

    // Close modals on backdrop click and unlock body scroll
    [dom.taskModal, dom.subjectModal, dom.profileModal].forEach(dialog => {
      dialog.addEventListener('close', () => {
        document.body.classList.remove('modal-open');
      });
      dialog.addEventListener('click', (e) => {
        const rect = dialog.getBoundingClientRect();
        const isInDialog = (
          rect.top <= e.clientY &&
          e.clientY <= rect.top + rect.height &&
          rect.left <= e.clientX &&
          e.clientX <= rect.left + rect.width
        );
        if (!isInDialog) {
          dialog.close();
        }
      });
    });

    // Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
      // Escape closes open modals or drawer
      if (e.key === 'Escape') {
        if (dom.taskModal.open) dom.taskModal.close();
        if (dom.subjectModal.open) dom.subjectModal.close();
        if (dom.profileModal.open) dom.profileModal.close();
        closeSidebar();
      }
      // Shortcut: 'n' when not typing creates a new task
      if (e.key === 'n' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
        if (!dom.taskModal.open && !dom.subjectModal.open && !dom.profileModal.open) {
          e.preventDefault();
          openAddTaskModal();
        }
      }
    });
  }

  /* ==========================================================================
     15. Master Render Function
     ========================================================================== */
  function renderAll() {
    updateGreetingAndDate();
    verifyStreak();
    renderStats();
    renderSubjects();
    renderTasks();
    renderTimerStats();
    renderWeeklyChart();
    setTimerMode(state.timer.mode);
  }

  /* ==========================================================================
     16. App Bootstrap
     ========================================================================== */
  function init() {
    loadInitialState();
    applyTheme(state.theme);
    bindEvents();
    renderAll();
  }

  // Execute on DOM Ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
