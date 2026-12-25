(() => {
  'use strict';

  const CTRL = '/data/adb/modules/auto_proxy/bin/control.sh';
  const FLCLASH_CMD = 'am start --user 0 -p com.follow.clash -a com.follow.clash.action.START';
  const CMFA_CMD = 'am start --user 0 -n com.github.metacubex.clash.meta/com.github.kr328.clash.ExternalControlActivity -a com.github.metacubex.clash.meta.action.START_CLASH';
  const GITHUB_URL = 'https://github.com/tefahlk/AutoProxy-KSU';

  // 常见外网应用快捷预置
  const PRESET_APPS = [
    { pkg: 'com.google.android.youtube', label: 'YouTube' },
    { pkg: 'com.google.android.googlequicksearchbox', label: 'Google' },
    { pkg: 'com.android.vending', label: 'Play 商店' },
    { pkg: 'com.android.chrome', label: 'Chrome' },
    { pkg: 'com.twitter.android', label: 'X / Twitter' },
    { pkg: 'org.telegram.messenger', label: 'Telegram' },
    { pkg: 'com.discord', label: 'Discord' },
    { pkg: 'com.openai.chatgpt', label: 'ChatGPT' },
    { pkg: 'com.google.android.apps.bard', label: 'Gemini' },
    { pkg: 'com.github.android', label: 'GitHub' },
    { pkg: 'com.instagram.android', label: 'Instagram' },
    { pkg: 'com.reddit.frontpage', label: 'Reddit' },
    { pkg: 'com.spotify.music', label: 'Spotify' }
  ];

  const PRESET_PKG_SET = new Set(PRESET_APPS.map((item) => item.pkg));
  const COMMON_GOOGLE_SYSTEM_PKGS = new Set([
    'com.google.android.youtube',
    'com.google.android.googlequicksearchbox',
    'com.android.vending',
    'com.android.chrome',
    'com.google.android.apps.bard',
    'com.google.android.gm',
    'com.google.android.apps.maps',
    'com.google.android.apps.photos',
    'com.google.android.apps.docs',
    'com.google.android.apps.translate',
    'com.google.android.apps.youtube.music'
  ]);

  const AVATAR_PALETTE = [
    '#3482FF', '#5856D6', '#0EA5E9', '#10B981',
    '#F59E0B', '#EF4444', '#EC4899', '#6366F1'
  ];

  // 浏览器预览模式下的内置软件图标（真机环境直接提取真实应用图标）
  const PREVIEW_SVG_ICONS = {
    'com.google.android.youtube': `<svg class="app-icon-svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#FF0000"/><polygon points="20,16 33,24 20,32" fill="#FFFFFF"/></svg>`,
    'com.android.vending': `<svg class="app-icon-svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#FFFFFF"/><path d="M13 11l14 13L13 37c-.6-.4-1-1.1-1-2V13c0-.9.4-1.6 1-2z" fill="#34A853"/><path d="M27 24l5.4-5.4L16.3 9.7c-.9-.5-2-.4-3.3 1.3L27 24z" fill="#4285F4"/><path d="M27 24L13 37c1.3 1.7 2.4 1.8 3.3 1.3l16.1-8.9L27 24z" fill="#EA4335"/><path d="M32.4 18.6L27 24l5.4 5.4 4.1-2.3c1.6-.9 1.6-2.8 0-3.7l-4.1-4.8z" fill="#FBBC04"/></svg>`,
    'org.telegram.messenger': `<svg class="app-icon-svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#26A5E4"/><path d="M35.5 14.2L11.8 23.4c-1.4.6-1.4 1.4-.3 1.7l6.1 1.9 14.1-8.9c.7-.4 1.3-.2.8.2L21.1 28.6l-.4 6.2c.6 0 .9-.3 1.2-.6l3-2.9 6.2 4.6c1.1.6 2 .3 2.2-1l4-18.9c.4-1.6-.6-2.4-1.8-1.8z" fill="#FFFFFF"/></svg>`,
    'com.ss.android.ugc.aweme': `<svg class="app-icon-svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#111111"/><path d="M28.5 12v16.5a5.5 5.5 0 1 1-4.5-5.4v-4.2a9.7 9.7 0 1 0 8.5 9.6V19.6a10.2 10.2 0 0 0 5.5 1.8v-4.1a6.2 6.2 0 0 1-5.5-5.3h-4z" fill="#25F4EE" transform="translate(-1.2,-0.8)"/><path d="M28.5 12v16.5a5.5 5.5 0 1 1-4.5-5.4v-4.2a9.7 9.7 0 1 0 8.5 9.6V19.6a10.2 10.2 0 0 0 5.5 1.8v-4.1a6.2 6.2 0 0 1-5.5-5.3h-4z" fill="#FE2C55" transform="translate(1.2,0.8)"/><path d="M28.5 12v16.5a5.5 5.5 0 1 1-4.5-5.4v-4.2a9.7 9.7 0 1 0 8.5 9.6V19.6a10.2 10.2 0 0 0 5.5 1.8v-4.1a6.2 6.2 0 0 1-5.5-5.3h-4z" fill="#FFFFFF"/></svg>`,
    'com.tencent.mm': `<svg class="app-icon-svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#07C160"/><ellipse cx="20" cy="21" rx="10" ry="8.2" fill="#FFFFFF"/><circle cx="16.5" cy="19.5" r="1.4" fill="#07C160"/><circle cx="23.5" cy="19.5" r="1.4" fill="#07C160"/><ellipse cx="29" cy="28" rx="8.4" ry="6.8" fill="#E8FFF1"/><circle cx="26.2" cy="26.8" r="1.2" fill="#07C160"/><circle cx="31.8" cy="26.8" r="1.2" fill="#07C160"/></svg>`,
    'com.android.settings': `<svg class="app-icon-svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#5C6BC0"/><path d="M24 18a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm11.2 4.5l-2.3-.4a9 9 0 0 0-1-2.4l1.3-1.9a1 1 0 0 0-.1-1.3l-2.1-2.1a1 1 0 0 0-1.3-.1l-1.9 1.3a9 9 0 0 0-2.4-1l-.4-2.3a1 1 0 0 0-1-.8h-3a1 1 0 0 0-1 .8l-.4 2.3a9 9 0 0 0-2.4 1l-1.9-1.3a1 1 0 0 0-1.3.1l-2.1 2.1a1 1 0 0 0-.1 1.3l1.3 1.9a9 9 0 0 0-1 2.4l-2.3.4a1 1 0 0 0-.8 1v3a1 1 0 0 0 .8 1l2.3.4a9 9 0 0 0 1 2.4l-1.3 1.9a1 1 0 0 0 .1 1.3l2.1 2.1a1 1 0 0 0 1.3.1l1.9-1.3a9 9 0 0 0 2.4 1l.4 2.3a1 1 0 0 0 1 .8h3a1 1 0 0 0 1-.8l.4-2.3a9 9 0 0 0 2.4-1l1.9 1.3a1 1 0 0 0 1.3-.1l2.1-2.1a1 1 0 0 0 .1-1.3l-1.3-1.9a9 9 0 0 0 1-2.4l2.3-.4a1 1 0 0 0 .8-1v-3a1 1 0 0 0-.8-1z" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linejoin="round"/></svg>`,
    'com.android.systemui': `<svg class="app-icon-svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#3B82F6"/><rect x="13" y="13" width="9" height="9" rx="2.5" fill="#FFFFFF"/><rect x="26" y="13" width="9" height="9" rx="2.5" fill="rgba(255,255,255,0.65)"/><rect x="13" y="26" width="9" height="9" rx="2.5" fill="rgba(255,255,255,0.65)"/><rect x="26" y="26" width="9" height="9" rx="2.5" fill="#FFFFFF"/></svg>`,
    'com.openai.chatgpt': `<svg class="app-icon-svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#10A37F"/><circle cx="24" cy="24" r="9.5" fill="none" stroke="#FFFFFF" stroke-width="2.8"/><path d="M24 11.5v25M13.2 17.8l21.6 12.4M34.8 17.8L13.2 30.2" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" opacity="0.9"/></svg>`,
    'com.google.android.googlequicksearchbox': `<svg class="app-icon-svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#FFFFFF"/><path d="M35.5 24.3c0-.8-.1-1.6-.2-2.3H24v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" fill="#4285F4"/><path d="M24 36c3.2 0 5.9-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.1-4 1.1-3.1 0-5.7-2.1-6.6-4.9h-4v3.1C15.3 33.4 19.3 36 24 36z" fill="#34A853"/><path d="M17.4 26.3a7.1 7.1 0 0 1 0-4.6v-3.1h-4a12 12 0 0 0 0 10.8l4-3.1z" fill="#FBBC05"/><path d="M24 16.8c1.7 0 3.3.6 4.5 1.8l3.4-3.4C29.9 13.2 27.2 12 24 12c-4.7 0-8.7 2.6-10.6 6.6l4 3.1c.9-2.8 3.5-4.9 6.6-4.9z" fill="#EA4335"/></svg>`,
    'com.android.chrome': `<svg class="app-icon-svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#FFFFFF"/><circle cx="24" cy="24" r="13" fill="#EA4335"/><path d="M24 24l11.2 6.5A13 13 0 0 1 12.8 30.5L24 24z" fill="#34A853"/><path d="M24 24h13a13 13 0 0 1-11.2 12.8L24 24z" fill="#FBBC04"/><circle cx="24" cy="24" r="5.5" fill="#4285F4" stroke="#FFFFFF" stroke-width="2.2"/></svg>`,
    'com.twitter.android': `<svg class="app-icon-svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#0F1419"/><path d="M14 13h4.7l6.1 8.3L31.9 13h2.9l-8.6 10 9.4 12h-4.7l-6.6-8.9L16.7 35h-2.9l9.1-10.6L14 13z" fill="#FFFFFF"/></svg>`,
    'com.github.android': `<svg class="app-icon-svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#24292F"/><path d="M24 11.5c-6.9 0-12.5 5.6-12.5 12.5 0 5.5 3.6 10.2 8.6 11.9.6.1.9-.3.9-.6v-2.1c-3.5.8-4.2-1.7-4.2-1.7-.6-1.5-1.4-1.8-1.4-1.8-1.1-.8.1-.8.1-.8 1.2.1 1.9 1.3 1.9 1.3 1.1 1.9 2.9 1.3 3.6 1 .1-.8.4-1.3.8-1.6-2.8-.3-5.7-1.4-5.7-6.2 0-1.4.5-2.5 1.3-3.4-.1-.3-.6-1.6.1-3.3 0 0 1-.3 3.4 1.3 1-.3 2.1-.4 3.1-.4s2.1.1 3.1.4c2.4-1.6 3.4-1.3 3.4-1.3.7 1.7.2 3 .1 3.3.8.9 1.3 2 1.3 3.4 0 4.8-2.9 5.9-5.7 6.2.4.4.8 1.1.8 2.3v3.4c0 .3.2.7.9.6 5-1.7 8.5-6.4 8.5-11.9 0-6.9-5.6-12.5-12.5-12.5z" fill="#FFFFFF"/></svg>`
  };

  const isKsuEnv = typeof window.ksu !== 'undefined' && typeof window.ksu.exec === 'function';

  // 应用状态
  const state = {
    daemonRunning: false,
    daemonPid: '',
    proxyRunning: false,
    tunIface: '',
    flclashInstalled: false,
    cmfaInstalled: false,
    config: {
      ENABLED: 1,
      CLIENT_MODE: 'flclash',
      COOLDOWN_SEC: 5,
      LOG_ENABLED: 1,
      STRICT_VPN_CHECK: 0,
      CUSTOM_CMD: ''
    },
    selectedApps: new Set(),
    allApps: [],
    appsLoaded: false,
    showSystem: false,
    searchQuery: '',
    logs: [],
    activeTab: 'control',
    themeMode: localStorage.getItem('autoproxy_theme') || 'auto',
    navStyle: localStorage.getItem('autoproxy_nav_style') || 'normal'
  };

  // 图标异步提取缓存与并发队列
  const iconDataUriCache = new Map();
  const iconExtractQueue = [];
  const iconQueuedSet = new Set();
  const iconImgWaiters = new Map();
  let iconActiveWorkers = 0;
  const ICON_MAX_CONCURRENCY = 3;
  let iconObserver = null;

  // 浏览器预览模拟数据
  const mockStore = {
    daemonRunning: true,
    daemonPid: '4821',
    proxyRunning: false,
    tunIface: '',
    flclashInstalled: true,
    cmfaInstalled: true,
    config: {
      ENABLED: 1,
      CLIENT_MODE: 'flclash',
      COOLDOWN_SEC: 5,
      LOG_ENABLED: 1,
      STRICT_VPN_CHECK: 0,
      CUSTOM_CMD: ''
    },
    selected: new Set([
      'com.google.android.youtube',
      'com.android.vending',
      'org.telegram.messenger'
    ]),
    apps: [
      { packageName: 'com.google.android.youtube', appLabel: 'YouTube', isSystem: true },
      { packageName: 'com.google.android.googlequicksearchbox', appLabel: 'Google', isSystem: true },
      { packageName: 'com.android.vending', appLabel: 'Google Play 商店', isSystem: true },
      { packageName: 'com.android.chrome', appLabel: 'Chrome', isSystem: true },
      { packageName: 'org.telegram.messenger', appLabel: 'Telegram', isSystem: false },
      { packageName: 'com.twitter.android', appLabel: 'X', isSystem: false },
      { packageName: 'com.openai.chatgpt', appLabel: 'ChatGPT', isSystem: false },
      { packageName: 'com.github.android', appLabel: 'GitHub', isSystem: false },
      { packageName: 'com.tencent.mm', appLabel: '微信', isSystem: false },
      { packageName: 'com.ss.android.ugc.aweme', appLabel: '抖音', isSystem: false },
      { packageName: 'com.android.settings', appLabel: '设置', isSystem: true },
      { packageName: 'com.android.systemui', appLabel: '系统界面', isSystem: true }
    ],
    logs: [
      '2026-12-23 14:20:05|TRIGGERED|com.google.android.youtube|已拉起代理 (flclash)',
      '2026-12-23 14:20:08|COOLDOWN|com.google.android.youtube|冷却期内跳过 (3s < 5s)',
      '2026-12-23 14:22:19|RUNNING|org.telegram.messenger|代理已在运行，跳过拉起',
      '2026-12-23 14:15:02|SYSTEM|auto_proxy|守护进程已启动 (PID=4821)'
    ]
  };

  let toastTimer = null;
  let execSeq = 0;
  let suppressNextNavClick = false;

  // ---------- 工具函数 ----------

  function showToast(msg, duration = 2200) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), duration);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toBase64Utf8(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  function pickAvatarColor(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i += 1) {
      hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
    }
    return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
  }

  function isValidPackageName(pkg) {
    return /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$/.test(pkg);
  }

  // ---------- KernelSU Bridge ----------

  function ksuExec(command, options = {}) {
    if (!isKsuEnv) {
      return Promise.resolve({ errno: 1, stdout: '', stderr: 'not in ksu' });
    }
    return new Promise((resolve) => {
      execSeq += 1;
      const cbName = `autoproxy_cb_${Date.now()}_${execSeq}`;
      window[cbName] = (errno, stdout, stderr) => {
        try {
          delete window[cbName];
        } catch {
          window[cbName] = undefined;
        }
        resolve({
          errno: Number(errno),
          stdout: typeof stdout === 'string' ? stdout : String(stdout ?? ''),
          stderr: typeof stderr === 'string' ? stderr : String(stderr ?? '')
        });
      };
      try {
        window.ksu.exec(command, JSON.stringify(options), cbName);
      } catch (err) {
        try {
          delete window[cbName];
        } catch {
          window[cbName] = undefined;
        }
        resolve({ errno: -1, stdout: '', stderr: String(err) });
      }
    });
  }

  function parseJsonSafe(raw, fallback) {
    if (Array.isArray(raw) || (raw && typeof raw === 'object')) return raw;
    if (typeof raw !== 'string') return fallback;
    try {
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  async function ksuListPackages(type) {
    if (!isKsuEnv || typeof window.ksu.listPackages !== 'function') return null;
    try {
      const raw = window.ksu.listPackages(type);
      const parsed = parseJsonSafe(raw, null);
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  async function ksuGetPackagesInfo(pkgs) {
    if (!isKsuEnv || typeof window.ksu.getPackagesInfo !== 'function') return [];
    const results = [];
    const chunkSize = 80;
    for (let i = 0; i < pkgs.length; i += chunkSize) {
      const slice = pkgs.slice(i, i + chunkSize);
      try {
        const raw = window.ksu.getPackagesInfo(JSON.stringify(slice));
        const parsed = parseJsonSafe(raw, []);
        if (Array.isArray(parsed)) {
          results.push(...parsed);
        }
      } catch {
        // 忽略单个分批异常，继续处理剩余包
      }
    }
    return results;
  }

  // ---------- 主题与底栏外观设置 ----------

  function applyTheme(mode) {
    state.themeMode = ['auto', 'light', 'dark'].includes(mode) ? mode : 'auto';
    localStorage.setItem('autoproxy_theme', state.themeMode);
    const root = document.documentElement;
    if (state.themeMode === 'light') {
      root.setAttribute('data-theme', 'light');
    } else if (state.themeMode === 'dark') {
      root.setAttribute('data-theme', 'dark');
    } else {
      root.removeAttribute('data-theme');
    }

    const themeIdxMap = { auto: 0, light: 1, dark: 2 };
    const thumb = document.getElementById('themeSegmentedThumb');
    if (thumb) {
      thumb.style.transform = `translateX(${(themeIdxMap[state.themeMode] ?? 0) * 100}%)`;
    }
    document.querySelectorAll('#themeSegmented .segmented-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.themeMode === state.themeMode);
    });
  }

  function updateNavIndicator(tabName = state.activeTab) {
    const tabIdxMap = { control: 0, apps: 1, logs: 2 };
    const idx = tabIdxMap[tabName] ?? 0;
    const indicator = document.getElementById('navIndicator');
    if (indicator) {
      indicator.style.transform = `translate3d(${idx * 100}%, 0, 0)`;
    }
  }

  function applyNavAppearance() {
    const isFloating = state.navStyle === 'floating';
    const nav = document.getElementById('bottomNav');
    if (nav) {
      nav.classList.toggle('floating', isFloating);
      nav.classList.remove('is-dragging');
    }
    document.body.classList.toggle('nav-floating-mode', isFloating);
    updateNavIndicator(state.activeTab);

    // 同步设置弹窗控件状态
    const navThumb = document.getElementById('navStyleSegmentedThumb');
    if (navThumb) {
      navThumb.style.transform = `translateX(${isFloating ? 100 : 0}%)`;
    }
    document.querySelectorAll('#navStyleSegmented .segmented-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.navStyle === state.navStyle);
    });
  }

  // ---------- 悬浮胶囊底栏轻量横向拖拽切换 ----------

  function initFloatingNavSwipe() {
    const nav = document.getElementById('bottomNav');
    const indicator = document.getElementById('navIndicator');
    if (!nav || !indicator) return;

    const tabs = ['control', 'apps', 'logs'];
    const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
    const rubberBand = (val, min, max) => {
      if (val < min) {
        const over = min - val;
        return min - over * 0.2 / (1 + over * 0.8);
      }
      if (val > max) {
        const over = val - max;
        return max + over * 0.2 / (1 + over * 0.8);
      }
      return val;
    };

    let pointerId = null;
    let startX = 0;
    let dragging = false;
    let currentPos = Math.max(0, tabs.indexOf(state.activeTab));

    function highlightNearest(pos) {
      const nearest = clamp(Math.round(pos), 0, tabs.length - 1);
      const tabName = tabs[nearest];
      nav.querySelectorAll('.nav-item').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
      });
    }

    nav.addEventListener('pointerdown', (e) => {
      if (state.navStyle !== 'floating') return;
      if (e.button !== undefined && e.button !== 0) return;
      pointerId = e.pointerId;
      startX = e.clientX;
      dragging = false;
      currentPos = Math.max(0, tabs.indexOf(state.activeTab));
    });

    window.addEventListener('pointermove', (e) => {
      if (pointerId === null || e.pointerId !== pointerId) return;
      if (state.navStyle !== 'floating') return;

      const dx = e.clientX - startX;
      if (!dragging && Math.abs(dx) > 8) {
        dragging = true;
        nav.classList.add('is-dragging');
        try { nav.setPointerCapture(e.pointerId); } catch {}
      }

      if (dragging) {
        const rect = nav.getBoundingClientRect();
        const innerLeft = rect.left + 4;
        const slotWidth = Math.max(1, (rect.width - 8) / 3);
        const raw = (e.clientX - innerLeft) / slotWidth - 0.5;
        currentPos = rubberBand(raw, 0, tabs.length - 1);
        indicator.style.transform = `translate3d(${(currentPos * 100).toFixed(2)}%, 0, 0)`;
        highlightNearest(currentPos);
      }
    }, { passive: true });

    function finishPointer(e) {
      if (pointerId === null || (e.pointerId !== undefined && e.pointerId !== pointerId)) return;
      const wasDragging = dragging;
      pointerId = null;
      dragging = false;

      if (!wasDragging) return;

      suppressNextNavClick = true;
      setTimeout(() => { suppressNextNavClick = false; }, 120);
      nav.classList.remove('is-dragging');

      const targetIdx = clamp(Math.round(currentPos), 0, tabs.length - 1);
      const nextTab = tabs[targetIdx];
      if (nextTab !== state.activeTab) {
        switchTab(nextTab);
      } else {
        updateNavIndicator(state.activeTab);
        nav.querySelectorAll('.nav-item').forEach((btn) => {
          btn.classList.toggle('active', btn.dataset.tab === state.activeTab);
        });
      }
    }

    window.addEventListener('pointerup', finishPointer);
    window.addEventListener('pointercancel', finishPointer);
  }

  function setNavStyle(style) {
    state.navStyle = style === 'floating' ? 'floating' : 'normal';
    localStorage.setItem('autoproxy_nav_style', state.navStyle);
    applyNavAppearance();
  }

  // ---------- 后端通信 ----------

  function parseKvOutput(text) {
    const map = {};
    const lines = String(text || '').split(/\r?\n/);
    for (const line of lines) {
      if (!line) continue;
      const idx = line.indexOf('=');
      if (idx === -1) continue;
      map[line.slice(0, idx)] = line.slice(idx + 1);
    }
    return map;
  }

  async function loadStatus() {
    if (!isKsuEnv) {
      state.daemonRunning = mockStore.daemonRunning;
      state.daemonPid = mockStore.daemonPid;
      state.proxyRunning = mockStore.proxyRunning;
      state.tunIface = mockStore.tunIface;
      state.flclashInstalled = mockStore.flclashInstalled;
      state.cmfaInstalled = mockStore.cmfaInstalled;
      state.config = { ...mockStore.config };
      renderControl();
      return;
    }

    const res = await ksuExec(`${CTRL} status`);
    if (res.errno !== 0 && !res.stdout.trim()) {
      showToast('读取模块状态失败，请检查 Root 权限');
      return;
    }
    const kv = parseKvOutput(res.stdout);
    state.daemonRunning = kv.DAEMON_RUNNING === '1';
    state.daemonPid = kv.DAEMON_PID || '';
    state.proxyRunning = kv.PROXY_RUNNING === '1';
    state.tunIface = kv.TUN_IFACE || '';
    state.flclashInstalled = kv.FLCLASH_INSTALLED === '1';
    state.cmfaInstalled = kv.CMFA_INSTALLED === '1';
    state.config = {
      ENABLED: kv.ENABLED === '0' ? 0 : 1,
      CLIENT_MODE: ['flclash', 'cmfa', 'custom'].includes(kv.CLIENT_MODE) ? kv.CLIENT_MODE : 'flclash',
      COOLDOWN_SEC: Number.isFinite(Number(kv.COOLDOWN_SEC)) ? Number(kv.COOLDOWN_SEC) : 5,
      LOG_ENABLED: kv.LOG_ENABLED === '0' ? 0 : 1,
      STRICT_VPN_CHECK: kv.STRICT_VPN_CHECK === '1' ? 1 : 0,
      CUSTOM_CMD: kv.CUSTOM_CMD || ''
    };
    renderControl();
  }

  async function saveConfig(partial, toastMsg) {
    const nextCfg = { ...state.config, ...partial };
    // 清理自定义命令中的换行符，防止破坏 key=value 文件格式
    nextCfg.CUSTOM_CMD = String(nextCfg.CUSTOM_CMD || '').replace(/[\r\n]+/g, ' ').trim();
    state.config = nextCfg;
    renderControl();

    if (!isKsuEnv) {
      mockStore.config = { ...nextCfg };
      if (toastMsg) showToast(toastMsg);
      return true;
    }

    const payload = [
      `ENABLED=${nextCfg.ENABLED ? 1 : 0}`,
      `CLIENT_MODE=${nextCfg.CLIENT_MODE}`,
      `COOLDOWN_SEC=${Math.max(0, Math.min(300, Number(nextCfg.COOLDOWN_SEC) || 0))}`,
      `LOG_ENABLED=${nextCfg.LOG_ENABLED ? 1 : 0}`,
      `STRICT_VPN_CHECK=${nextCfg.STRICT_VPN_CHECK ? 1 : 0}`,
      `CUSTOM_CMD=${nextCfg.CUSTOM_CMD}`
    ].join('\n') + '\n';

    const b64 = toBase64Utf8(payload);
    const res = await ksuExec(`printf '%s' '${b64}' | base64 -d | ${CTRL} save-config`);
    if (res.errno === 0) {
      if (toastMsg) showToast(toastMsg);
      return true;
    }
    showToast('保存配置失败');
    return false;
  }

  async function loadSelectedApps() {
    if (!isKsuEnv) {
      state.selectedApps = new Set(mockStore.selected);
      return;
    }
    const res = await ksuExec(`${CTRL} get-apps`);
    const next = new Set();
    if (res.errno === 0 && res.stdout) {
      for (const raw of res.stdout.split(/\r?\n/)) {
        const pkg = raw.trim();
        if (pkg && !pkg.startsWith('#')) next.add(pkg);
      }
    }
    state.selectedApps = next;
  }

  async function saveSelectedApps(toastMsg) {
    if (!isKsuEnv) {
      mockStore.selected = new Set(state.selectedApps);
      if (toastMsg) showToast(toastMsg);
      return true;
    }
    const list = Array.from(state.selectedApps).sort();
    const payload = list.length ? list.join('\n') + '\n' : '';
    const b64 = toBase64Utf8(payload);
    const res = await ksuExec(`printf '%s' '${b64}' | base64 -d | ${CTRL} save-apps`);
    if (res.errno === 0) {
      if (toastMsg) showToast(toastMsg);
      return true;
    }
    showToast('保存白名单失败');
    return false;
  }

  async function loadInstalledApps() {
    if (!isKsuEnv) {
      state.allApps = [...mockStore.apps];
      state.appsLoaded = true;
      renderPresetChips();
      renderAppsList();
      return;
    }

    const userPkgs = await ksuListPackages('user');
    const sysPkgs = await ksuListPackages('system');

    let combined = [];
    const sysSet = new Set();

    if (userPkgs !== null || sysPkgs !== null) {
      const allSet = new Set();
      if (Array.isArray(userPkgs)) {
        for (const p of userPkgs) allSet.add(p);
      }
      if (Array.isArray(sysPkgs)) {
        for (const p of sysPkgs) {
          allSet.add(p);
          sysSet.add(p);
        }
      }
      combined = Array.from(allSet);
    } else {
      // 兼容旧版 KSU 管理器或无 listPackages 接口环境
      const fallback = await ksuExec(`${CTRL} list-launchable`);
      if (fallback.errno === 0 && fallback.stdout) {
        combined = fallback.stdout.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      }
    }

    // 补充已在白名单但未出现在列表中的包名
    for (const sel of state.selectedApps) {
      if (!combined.includes(sel)) combined.push(sel);
    }

    const infoList = await ksuGetPackagesInfo(combined);
    const infoMap = new Map();
    for (const info of infoList) {
      if (info && info.packageName) infoMap.set(info.packageName, info);
    }

    const apps = combined.map((pkg) => {
      const info = infoMap.get(pkg);
      return {
        packageName: pkg,
        appLabel: (info && info.appLabel) ? String(info.appLabel) : pkg,
        isSystem: info && typeof info.isSystem === 'boolean' ? info.isSystem : sysSet.has(pkg)
      };
    });

    state.allApps = apps;
    state.appsLoaded = true;
    renderPresetChips();
    renderAppsList();
  }

  async function loadLogs() {
    if (!isKsuEnv) {
      state.logs = [...mockStore.logs];
      renderLogs();
      return;
    }
    const res = await ksuExec(`${CTRL} get-logs`);
    if (res.errno === 0 && res.stdout.trim()) {
      state.logs = res.stdout.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).reverse();
    } else {
      state.logs = [];
    }
    renderLogs();
  }

  // ---------- 渲染函数 ----------

  function renderControl() {
    const daemonPill = document.getElementById('daemonPill');
    const daemonStatusText = document.getElementById('daemonStatusText');
    const daemonBtn = document.getElementById('btnDaemonAction');
    const proxyPill = document.getElementById('proxyPill');
    const proxyStatusText = document.getElementById('proxyStatusText');
    const topSub = document.getElementById('topbarSubtitle');

    daemonPill.className = 'status-pill ' + (state.daemonRunning ? 'ok' : 'err');
    daemonStatusText.textContent = state.daemonRunning
      ? `监听中 · PID ${state.daemonPid || '-'}`
      : '守护已停止';
    daemonBtn.textContent = state.daemonRunning ? '重启监听' : '启动监听';

    proxyPill.className = 'status-pill static-pill ' + (state.proxyRunning ? 'ok' : '');
    proxyStatusText.textContent = state.proxyRunning
      ? `代理已开启${state.tunIface ? ' · ' + state.tunIface : ''}`
      : '代理未开启';

    const modeName = { flclash: 'FlClash', cmfa: 'CMFA', custom: '自定义' }[state.config.CLIENT_MODE] || 'FlClash';
    topSub.textContent = state.config.ENABLED
      ? `${modeName} · 已启用 ${state.selectedApps.size} 个应用`
      : '总开关已暂停';

    const switchEnabled = document.getElementById('switchEnabled');
    switchEnabled.checked = state.config.ENABLED === 1;
    document.getElementById('heroDesc').textContent = state.config.ENABLED
      ? '打开白名单应用时静默开启，不自动关闭'
      : '已暂停自动触发（手动测试仍可使用）';

    // 分段控件滑块
    const modeIdxMap = { flclash: 0, cmfa: 1, custom: 2 };
    const idx = modeIdxMap[state.config.CLIENT_MODE] ?? 0;
    const thumb = document.getElementById('segmentedThumb');
    thumb.style.transform = `translateX(${idx * 100}%)`;
    document.querySelectorAll('#clientSegmented .segmented-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === state.config.CLIENT_MODE);
    });

    // 客户端安装徽章
    const flBadge = document.getElementById('badgeFlclash');
    const flState = document.getElementById('flclashState');
    flBadge.className = 'client-badge ' + (state.flclashInstalled ? 'installed' : 'missing');
    flState.textContent = state.flclashInstalled ? '已安装' : '未安装';

    const cmBadge = document.getElementById('badgeCmfa');
    const cmState = document.getElementById('cmfaState');
    cmBadge.className = 'client-badge ' + (state.cmfaInstalled ? 'installed' : 'missing');
    cmState.textContent = state.cmfaInstalled ? '已安装' : '未安装';

    // 命令预览 / 自定义编辑区
    const previewBox = document.getElementById('cmdPreviewBox');
    const previewCode = document.getElementById('cmdPreviewCode');
    const customArea = document.getElementById('customCmdArea');
    const customInput = document.getElementById('customCmdInput');

    if (state.config.CLIENT_MODE === 'custom') {
      previewBox.classList.add('hidden');
      customArea.classList.remove('hidden');
      if (document.activeElement !== customInput) {
        customInput.value = state.config.CUSTOM_CMD || '';
      }
    } else {
      previewBox.classList.remove('hidden');
      customArea.classList.add('hidden');
      previewCode.textContent = state.config.CLIENT_MODE === 'cmfa' ? CMFA_CMD : FLCLASH_CMD;
    }

    // 冷却时间
    document.getElementById('cooldownValue').textContent = `${state.config.COOLDOWN_SEC}s`;
    document.querySelectorAll('#cooldownPresets .chip-sm').forEach((chip) => {
      chip.classList.toggle('active', Number(chip.dataset.sec) === state.config.COOLDOWN_SEC);
    });

    document.getElementById('switchStrictVpn').checked = state.config.STRICT_VPN_CHECK === 1;
    document.getElementById('switchLogEnabled').checked = state.config.LOG_ENABLED === 1;
  }

  function renderPresetChips() {
    const wrap = document.getElementById('presetChips');
    if (!wrap) return;
    const installedSet = new Set(state.allApps.map((a) => a.packageName));

    wrap.innerHTML = PRESET_APPS.map((item) => {
      const selected = state.selectedApps.has(item.pkg);
      const installed = !state.appsLoaded || installedSet.has(item.pkg);
      const classes = ['preset-chip'];
      if (selected) classes.push('selected');
      if (!installed && !selected) classes.push('missing');
      const prefix = selected ? '✓ ' : '+ ';
      return `<button class="${classes.join(' ')}" type="button" data-pkg="${escapeHtml(item.pkg)}" title="${escapeHtml(item.pkg)}${installed ? '' : '（未安装）'}">${prefix}${escapeHtml(item.label)}</button>`;
    }).join('');
  }

  // ---------- 多级真实应用图标加载（ksu -> mmrl -> Root APK 提取 -> 首字兜底） ----------

  function applyExtractedIcon(pkg, dataUri) {
    const waiters = iconImgWaiters.get(pkg);
    if (!waiters) return;
    iconImgWaiters.delete(pkg);
    for (const img of waiters) {
      if (!img.isConnected) continue;
      if (dataUri) {
        img.dataset.stage = 'apk';
        img.src = dataUri;
      } else {
        const wrap = img.closest('.app-icon-wrap');
        if (wrap) wrap.classList.remove('has-real-icon');
        img.remove();
      }
    }
  }

  function drainIconQueue() {
    while (iconActiveWorkers < ICON_MAX_CONCURRENCY && iconExtractQueue.length > 0) {
      const pkg = iconExtractQueue.shift();
      iconQueuedSet.delete(pkg);
      if (iconDataUriCache.has(pkg)) {
        applyExtractedIcon(pkg, iconDataUriCache.get(pkg));
        continue;
      }
      iconActiveWorkers += 1;
      ksuExec(`${CTRL} get-icon ${pkg}`).then((res) => {
        const out = res.errno === 0 ? res.stdout.trim() : '';
        const valid = out.startsWith('data:image/') ? out : '';
        iconDataUriCache.set(pkg, valid);
        applyExtractedIcon(pkg, valid);
      }).catch(() => {
        iconDataUriCache.set(pkg, '');
        applyExtractedIcon(pkg, '');
      }).finally(() => {
        iconActiveWorkers -= 1;
        drainIconQueue();
      });
    }
  }

  function enqueueIconExtract(pkg, imgEl) {
    if (!isKsuEnv || !isValidPackageName(pkg)) {
      const wrap = imgEl.closest('.app-icon-wrap');
      if (wrap) wrap.classList.remove('has-real-icon');
      imgEl.remove();
      return;
    }
    if (iconDataUriCache.has(pkg)) {
      const cached = iconDataUriCache.get(pkg);
      if (cached) {
        imgEl.dataset.stage = 'apk';
        imgEl.src = cached;
      } else {
        const wrap = imgEl.closest('.app-icon-wrap');
        if (wrap) wrap.classList.remove('has-real-icon');
        imgEl.remove();
      }
      return;
    }
    if (!iconImgWaiters.has(pkg)) {
      iconImgWaiters.set(pkg, new Set());
    }
    iconImgWaiters.get(pkg).add(imgEl);
    if (!iconQueuedSet.has(pkg)) {
      iconQueuedSet.add(pkg);
      iconExtractQueue.push(pkg);
      drainIconQueue();
    }
  }

  function attachAppIconHandlers(container) {
    if (!isKsuEnv) return;

    if (!iconObserver && typeof IntersectionObserver !== 'undefined') {
      iconObserver = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const img = entry.target;
          iconObserver.unobserve(img);
          if (img.dataset.pendingExtract === '1') {
            img.dataset.pendingExtract = '0';
            enqueueIconExtract(img.dataset.pkg, img);
          }
        }
      }, { rootMargin: '160px 0px' });
    }

    container.querySelectorAll('img.app-icon-img').forEach((img) => {
      img.addEventListener('load', () => {
        const wrap = img.closest('.app-icon-wrap');
        if (wrap) wrap.classList.add('has-real-icon');
      });
      img.addEventListener('error', () => {
        const pkg = img.dataset.pkg;
        const stage = img.dataset.stage;
        if (stage === 'ksu') {
          img.dataset.stage = 'mmrl';
          img.src = `mmrl://icon/${encodeURIComponent(pkg)}`;
          return;
        }
        if (stage === 'mmrl') {
          img.dataset.stage = 'apk-wait';
          if (iconDataUriCache.has(pkg)) {
            enqueueIconExtract(pkg, img);
          } else if (iconObserver) {
            img.dataset.pendingExtract = '1';
            iconObserver.observe(img);
          } else {
            enqueueIconExtract(pkg, img);
          }
          return;
        }
        const wrap = img.closest('.app-icon-wrap');
        if (wrap) wrap.classList.remove('has-real-icon');
        img.remove();
      });
    });
  }

  function buildIconMarkup(app) {
    const initial = (app.appLabel || app.packageName || '?').trim().slice(0, 1).toUpperCase();
    const bg = pickAvatarColor(app.packageName);
    if (!isKsuEnv) {
      const svg = PREVIEW_SVG_ICONS[app.packageName];
      if (svg) {
        return `<div class="app-icon-wrap has-real-icon">${svg}</div>`;
      }
      return `<div class="app-icon-wrap" style="background:${bg}"><span class="app-icon-fallback">${escapeHtml(initial)}</span></div>`;
    }
    const cached = iconDataUriCache.get(app.packageName);
    if (cached) {
      return `
        <div class="app-icon-wrap has-real-icon" style="background:${bg}">
          <span class="app-icon-fallback">${escapeHtml(initial)}</span>
          <img class="app-icon-img" data-pkg="${escapeHtml(app.packageName)}" data-stage="apk" src="${cached}" alt="" />
        </div>
      `;
    }
    return `
      <div class="app-icon-wrap" style="background:${bg}">
        <span class="app-icon-fallback">${escapeHtml(initial)}</span>
        <img class="app-icon-img" data-pkg="${escapeHtml(app.packageName)}" data-stage="ksu" src="ksu://icon/${encodeURIComponent(app.packageName)}" loading="lazy" alt="" />
      </div>
    `;
  }

  function renderAppsList() {
    const container = document.getElementById('appsListCard');
    const countText = document.getElementById('appsCountText');
    countText.textContent = `已选 ${state.selectedApps.size} 个应用`;

    if (!state.appsLoaded) return;

    const query = state.searchQuery.trim().toLowerCase();
    const appMap = new Map(state.allApps.map((a) => [a.packageName, a]));

    // 确保手动添加的包名也展示在列表中
    const merged = [...state.allApps];
    for (const pkg of state.selectedApps) {
      if (!appMap.has(pkg)) {
        merged.push({ packageName: pkg, appLabel: pkg, isSystem: false });
      }
    }

    const filtered = merged.filter((app) => {
      const pkg = app.packageName;
      const isSelected = state.selectedApps.has(pkg);

      if (query) {
        return pkg.toLowerCase().includes(query) || app.appLabel.toLowerCase().includes(query);
      }

      if (isSelected) return true;
      if (!app.isSystem) return true;
      if (COMMON_GOOGLE_SYSTEM_PKGS.has(pkg) || PRESET_PKG_SET.has(pkg)) return true;

      if (state.showSystem) {
        if (/(\.overlay|\.rro|\.auto_generated_rro)/i.test(pkg)) return false;
        return true;
      }
      return false;
    });

    // 已勾选置顶，其次按名称排序
    filtered.sort((a, b) => {
      const sa = state.selectedApps.has(a.packageName) ? 0 : 1;
      const sb = state.selectedApps.has(b.packageName) ? 0 : 1;
      if (sa !== sb) return sa - sb;
      return a.appLabel.localeCompare(b.appLabel, 'zh-CN');
    });

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-title">没有匹配的应用</div>
          <div class="empty-desc">可开启“显示全部系统应用”或点击右上角 + 手动添加包名</div>
        </div>
      `;
      return;
    }

    const rowsHtml = filtered.map((app, index) => {
      const selected = state.selectedApps.has(app.packageName);
      const divider = index < filtered.length - 1 ? '<div class="app-divider"></div>' : '';
      const sysBadge = app.isSystem ? '<span class="sys-tag">系统</span>' : '';
      const pinBadge = selected ? '<span class="pinned-tag">已启用</span>' : '';
      return `
        <div class="app-row" data-pkg="${escapeHtml(app.packageName)}">
          ${buildIconMarkup(app)}
          <div class="app-meta">
            <div class="app-name-row">
              <span class="app-name">${escapeHtml(app.appLabel)}</span>
              ${pinBadge}
              ${sysBadge}
            </div>
            <div class="app-pkg">${escapeHtml(app.packageName)}</div>
          </div>
          <label class="miuix-switch switch-sm" aria-label="切换 ${escapeHtml(app.appLabel)}">
            <input type="checkbox" ${selected ? 'checked' : ''} data-pkg="${escapeHtml(app.packageName)}" />
            <span class="switch-track"><span class="switch-thumb"></span></span>
          </label>
        </div>
        ${divider}
      `;
    }).join('');

    container.innerHTML = rowsHtml;
    attachAppIconHandlers(container);
  }

  function renderLogs() {
    const container = document.getElementById('logsListCard');
    const countText = document.getElementById('logsCountText');
    const logSwitch = document.getElementById('switchLogEnabled');
    if (logSwitch) logSwitch.checked = state.config.LOG_ENABLED === 1;
    countText.textContent = `最近 ${state.logs.length} 条记录`;

    if (state.logs.length === 0) {
      const emptyDesc = state.config.LOG_ENABLED === 1
        ? '打开白名单应用或点击“测试开启代理”后会在此显示'
        : '日志记录已关闭，开启上方开关后开始记录';
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-title">暂无运行记录</div>
          <div class="empty-desc">${emptyDesc}</div>
        </div>
      `;
      return;
    }

    const statusLabelMap = {
      TRIGGERED: { text: '已拉起', cls: 'triggered' },
      TEST: { text: '测试拉起', cls: 'test' },
      RUNNING: { text: '已运行跳过', cls: 'running' },
      COOLDOWN: { text: '冷却跳过', cls: 'cooldown' },
      FAILED: { text: '拉起失败', cls: 'failed' },
      SYSTEM: { text: '系统', cls: 'system' }
    };

    const html = state.logs.map((line, index) => {
      const parts = line.split('|');
      const time = parts[0] || '';
      const status = (parts[1] || 'SYSTEM').toUpperCase();
      const pkg = parts[2] || '';
      const detail = parts.slice(3).join('|') || '';
      const meta = statusLabelMap[status] || { text: status, cls: 'system' };
      const divider = index < state.logs.length - 1 ? '<div class="pref-divider"></div>' : '';

      return `
        <div class="log-row">
          <div class="log-row-top">
            <span class="log-status-pill ${meta.cls}">${escapeHtml(meta.text)}</span>
            <span class="log-time">${escapeHtml(time)}</span>
          </div>
          <div class="log-pkg">${escapeHtml(pkg)}</div>
          ${detail ? `<div class="log-detail">${escapeHtml(detail)}</div>` : ''}
        </div>
        ${divider}
      `;
    }).join('');

    container.innerHTML = html;
  }

  // ---------- 交互操作 ----------

  async function toggleAppSelection(pkg) {
    if (!pkg) return;
    const adding = !state.selectedApps.has(pkg);
    if (adding) {
      state.selectedApps.add(pkg);
    } else {
      state.selectedApps.delete(pkg);
    }
    renderPresetChips();
    renderAppsList();
    renderControl();
    await saveSelectedApps(adding ? '已加入白名单并热更新' : '已移除白名单并热更新');
  }

  function switchTab(tabName) {
    state.activeTab = tabName;
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === `tab-${tabName}`);
    });
    document.querySelectorAll('.bottom-nav .nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    updateNavIndicator(tabName);
    if (tabName === 'logs') {
      loadLogs();
    } else if (tabName === 'control') {
      loadStatus();
    } else if (tabName === 'apps' && !state.appsLoaded) {
      loadInstalledApps();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openSheet(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
  }

  function closeSheet(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  }

  async function refreshAll(showFeedback = false) {
    const btn = document.getElementById('btnRefresh');
    btn.classList.add('spinning');
    try {
      await Promise.all([loadStatus(), loadSelectedApps(), loadLogs()]);
      renderControl();
      renderPresetChips();
      renderAppsList();
      if (showFeedback) showToast('状态已刷新');
    } finally {
      setTimeout(() => btn.classList.remove('spinning'), 320);
    }
  }

  function bindEvents() {
    // 顶部栏滚动分隔线
    window.addEventListener('scroll', () => {
      document.querySelector('.topbar').classList.toggle('scrolled', window.scrollY > 4);
    }, { passive: true });

    // 底部导航切换
    document.querySelectorAll('.bottom-nav .nav-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (suppressNextNavClick) return;
        switchTab(btn.dataset.tab);
      });
    });

    // 顶部操作按钮
    document.getElementById('btnRefresh').addEventListener('click', () => refreshAll(true));
    document.getElementById('btnSettings').addEventListener('click', () => {
      applyTheme(state.themeMode);
      applyNavAppearance();
      openSheet('settingsSheet');
    });

    // 设置弹窗：主题颜色模式
    document.querySelectorAll('#themeSegmented .segmented-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.themeMode;
        const labels = { auto: '颜色模式：跟随系统', light: '颜色模式：浅色', dark: '颜色模式：深色' };
        applyTheme(mode);
        showToast(labels[mode] || '主题已切换');
      });
    });

    // 设置弹窗：底栏样式（正常 / 悬浮）
    document.querySelectorAll('#navStyleSegmented .segmented-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const style = btn.dataset.navStyle;
        if (style === state.navStyle) return;
        setNavStyle(style);
        showToast(style === 'floating' ? '已切换为悬浮底栏' : '已切换为正常底栏');
      });
    });

    // 设置弹窗 -> GitHub 开源仓库
    document.getElementById('btnOpenGithubRepo').addEventListener('click', async () => {
      if (isKsuEnv) {
        const res = await ksuExec(`am start --user 0 -a android.intent.action.VIEW -d '${GITHUB_URL}' </dev/null >/dev/null 2>&1`);
        if (res.errno === 0) {
          closeSheet('settingsSheet');
          showToast('正在打开 GitHub 仓库...');
          return;
        }
      }
      window.open(GITHUB_URL, '_blank', 'noopener,noreferrer');
      closeSheet('settingsSheet');
    });

    // 总开关
    document.getElementById('switchEnabled').addEventListener('change', (e) => {
      const enabled = e.target.checked ? 1 : 0;
      saveConfig({ ENABLED: enabled }, enabled ? '已开启自动拉起代理' : '已暂停自动拉起代理');
    });

    // 多 VPN 兼容模式与日志开关
    document.getElementById('switchStrictVpn').addEventListener('change', (e) => {
      const enabled = e.target.checked ? 1 : 0;
      saveConfig({ STRICT_VPN_CHECK: enabled }, enabled ? '已开启多 VPN 兼容模式' : '已关闭多 VPN 兼容模式');
    });
    document.getElementById('switchLogEnabled').addEventListener('change', async (e) => {
      const enabled = e.target.checked ? 1 : 0;
      await saveConfig({ LOG_ENABLED: enabled }, enabled ? '已启用运行日志' : '已关闭运行日志');
      renderLogs();
    });

    // 客户端分段切换
    document.querySelectorAll('#clientSegmented .segmented-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.mode;
        if (!mode || mode === state.config.CLIENT_MODE) return;
        const names = { flclash: 'FlClash', cmfa: 'CMFA', custom: '自定义命令' };
        saveConfig({ CLIENT_MODE: mode }, `已切换为 ${names[mode]} 模式`);
      });
    });

    // 保存自定义命令
    document.getElementById('btnSaveCustomCmd').addEventListener('click', () => {
      const val = document.getElementById('customCmdInput').value.replace(/[\r\n]+/g, ' ').trim();
      saveConfig({ CUSTOM_CMD: val, CLIENT_MODE: 'custom' }, val ? '自定义命令已保存并热更新' : '已清空自定义命令');
    });

    // 防重复触发间隔步进与快捷值
    const updateCooldown = (val) => {
      const clamped = Math.max(0, Math.min(300, val));
      saveConfig({ COOLDOWN_SEC: clamped }, `防重复触发间隔已设为 ${clamped} 秒`);
    };
    document.getElementById('btnCooldownMinus').addEventListener('click', () => {
      updateCooldown(state.config.COOLDOWN_SEC - 1);
    });
    document.getElementById('btnCooldownPlus').addEventListener('click', () => {
      updateCooldown(state.config.COOLDOWN_SEC + 1);
    });
    document.querySelectorAll('#cooldownPresets .chip-sm').forEach((chip) => {
      chip.addEventListener('click', () => updateCooldown(Number(chip.dataset.sec)));
    });

    // 测试开启代理
    document.getElementById('btnTestTrigger').addEventListener('click', async () => {
      if (!isKsuEnv) {
        mockStore.proxyRunning = true;
        mockStore.tunIface = 'tun0';
        mockStore.logs.unshift(`2026-12-23 14:35:00|TEST|${state.config.CLIENT_MODE === 'cmfa' ? 'com.github.metacubex.clash.meta' : 'com.follow.clash'}|手动测试拉起成功 (${state.config.CLIENT_MODE})`);
        state.proxyRunning = true;
        state.tunIface = 'tun0';
        renderControl();
        showToast('已发送测试拉起指令（预览模式）');
        return;
      }
      showToast('正在拉起代理...');
      const res = await ksuExec(`${CTRL} test-trigger`);
      const out = res.stdout.trim();
      if (res.errno === 0) {
        showToast('已发送拉起指令，请留意状态栏 VPN 图标');
      } else if (out.includes('EMPTY_CMD')) {
        showToast('请先填写并保存自定义启动命令');
      } else {
        showToast('拉起失败，请查看日志详情');
      }
      setTimeout(() => {
        loadStatus();
        loadLogs();
      }, 900);
    });

    // 启动 / 重启守护进程
    const handleDaemonAction = async () => {
      if (!isKsuEnv) {
        mockStore.daemonRunning = true;
        showToast('守护进程已重启（预览模式）');
        return;
      }
      const action = state.daemonRunning ? 'restart-daemon' : 'start-daemon';
      showToast(state.daemonRunning ? '正在重启监听服务...' : '正在启动监听服务...');
      const res = await ksuExec(`${CTRL} ${action}`);
      await loadStatus();
      if (res.errno === 0 && state.daemonRunning) {
        showToast(`监听已就绪 (PID ${state.daemonPid})`);
      } else {
        showToast('启动失败，请检查模块权限');
      }
    };
    document.getElementById('btnDaemonAction').addEventListener('click', handleDaemonAction);
    document.getElementById('daemonPill').addEventListener('click', handleDaemonAction);

    // 搜索栏
    const searchInput = document.getElementById('appSearchInput');
    const clearBtn = document.getElementById('btnClearSearch');
    searchInput.addEventListener('input', () => {
      state.searchQuery = searchInput.value;
      clearBtn.classList.toggle('hidden', !state.searchQuery);
      renderAppsList();
    });
    clearBtn.addEventListener('click', () => {
      searchInput.value = '';
      state.searchQuery = '';
      clearBtn.classList.add('hidden');
      renderAppsList();
    });

    // 系统应用开关
    document.getElementById('switchShowSystem').addEventListener('change', (e) => {
      state.showSystem = e.target.checked;
      renderAppsList();
    });

    // 快捷预设点击
    document.getElementById('presetChips').addEventListener('click', (e) => {
      const btn = e.target.closest('.preset-chip');
      if (!btn) return;
      toggleAppSelection(btn.dataset.pkg);
    });

    // 应用列表点击委托
    document.getElementById('appsListCard').addEventListener('click', (e) => {
      const checkbox = e.target.closest('input[type="checkbox"]');
      if (checkbox) {
        e.stopPropagation();
        toggleAppSelection(checkbox.dataset.pkg);
        return;
      }
      if (e.target.closest('.miuix-switch')) return;
      const row = e.target.closest('.app-row');
      if (row) toggleAppSelection(row.dataset.pkg);
    });

    // 日志导出与复制辅助函数
    const formatTimestampForFile = () => {
      const d = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
    };

    const buildMockDiagnosticReport = () => {
      const d = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const nowStr = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
      const apps = Array.from(state.selectedApps).sort();
      const logs = [...state.logs].reverse();
      return [
        '=== AutoProxy for KSU Diagnostic Report ===',
        `Export Time: ${nowStr}`,
        'Module: AutoProxy for KSU (v1.0.0, code=100)',
        'Device: Preview Browser',
        'Android: Mock (API 0)',
        'Kernel: unknown',
        'KernelSU: preview',
        '',
        '[Runtime Status]',
        `DAEMON_RUNNING=${state.daemonRunning ? 1 : 0}`,
        `DAEMON_PID=${state.daemonPid}`,
        `PROXY_RUNNING=${state.proxyRunning ? 1 : 0}`,
        `TUN_IFACE=${state.tunIface}`,
        `TUN_DEVS=${state.tunIface ? `${state.tunIface}(flags=0x1091)` : 'none'}`,
        `FLCLASH_INSTALLED=${state.flclashInstalled ? 1 : 0}`,
        `CMFA_INSTALLED=${state.cmfaInstalled ? 1 : 0}`,
        '',
        '[Config]',
        `ENABLED=${state.config.ENABLED ? 1 : 0}`,
        `CLIENT_MODE=${state.config.CLIENT_MODE}`,
        `COOLDOWN_SEC=${state.config.COOLDOWN_SEC}`,
        `LOG_ENABLED=${state.config.LOG_ENABLED ? 1 : 0}`,
        `STRICT_VPN_CHECK=${state.config.STRICT_VPN_CHECK ? 1 : 0}`,
        `CUSTOM_CMD=${state.config.CUSTOM_CMD || ''}`,
        '',
        `[Whitelist Apps (${apps.length})]`,
        apps.length ? apps.join('\n') : '(empty)',
        '',
        `[Runtime Logs (${logs.length})]`,
        logs.length ? logs.join('\n') : '(empty)',
        ''
      ].join('\n');
    };

    const copyTextToClipboard = async (text) => {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
          await navigator.clipboard.writeText(text);
          return true;
        } catch {
          // 回退至 execCommand 以兼容 Android WebView
        }
      }
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      ta.style.top = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch {
        ok = false;
      }
      document.body.removeChild(ta);
      return ok;
    };

    const showExportHint = (msg) => {
      const hint = document.getElementById('exportPathHint');
      if (!hint) return;
      hint.textContent = msg;
      hint.classList.remove('hidden');
    };

    // 日志操作
    document.getElementById('btnExportLogs').addEventListener('click', async () => {
      if (!isKsuEnv) {
        const filename = `AutoProxy_log_${formatTimestampForFile()}.txt`;
        const report = buildMockDiagnosticReport();
        const blob = new Blob([report], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showExportHint(`已导出文件：${filename}`);
        showToast('已导出诊断日志文件');
        return;
      }
      const res = await ksuExec(`${CTRL} export-log`);
      const out = res.stdout.trim();
      if (res.errno === 0 && out.startsWith('OK|')) {
        const outPath = out.slice(3).trim();
        showExportHint(`已保存至：${outPath}`);
        showToast('日志已导出至 Download 目录');
      } else {
        showToast('导出日志失败，请检查存储权限');
      }
    });

    document.getElementById('btnCopyLogs').addEventListener('click', async () => {
      let text = '';
      if (!isKsuEnv) {
        text = buildMockDiagnosticReport();
      } else {
        const res = await ksuExec(`${CTRL} dump-report`);
        if (res.errno === 0 && res.stdout.trim()) {
          text = res.stdout;
        } else {
          text = [...state.logs].reverse().join('\n');
        }
      }
      if (!text.trim()) {
        showToast('暂无可复制的日志内容');
        return;
      }
      const copied = await copyTextToClipboard(text);
      showToast(copied ? '已复制完整诊断日志' : '复制失败，请使用导出文件');
    });

    document.getElementById('btnRefreshLogs').addEventListener('click', async () => {
      await loadLogs();
      showToast('日志已刷新');
    });
    document.getElementById('btnClearLogs').addEventListener('click', async () => {
      if (!isKsuEnv) {
        mockStore.logs = [];
        state.logs = [];
        renderLogs();
        showToast('日志已清空');
        return;
      }
      await ksuExec(`${CTRL} clear-logs`);
      state.logs = [];
      renderLogs();
      showToast('日志已清空');
    });

    // 手动添加包名弹窗
    document.getElementById('btnAddPkgModal').addEventListener('click', () => {
      const input = document.getElementById('manualPkgInput');
      const err = document.getElementById('manualPkgError');
      input.value = '';
      err.classList.add('hidden');
      openSheet('addPkgSheet');
      setTimeout(() => input.focus(), 180);
    });

    document.getElementById('btnConfirmAddPkg').addEventListener('click', async () => {
      const input = document.getElementById('manualPkgInput');
      const err = document.getElementById('manualPkgError');
      const pkg = input.value.trim();
      if (!isValidPackageName(pkg)) {
        err.textContent = '包名格式不正确，例如：com.google.android.youtube';
        err.classList.remove('hidden');
        return;
      }
      err.classList.add('hidden');
      state.selectedApps.add(pkg);
      closeSheet('addPkgSheet');
      renderPresetChips();
      renderAppsList();
      renderControl();
      await saveSelectedApps(`已添加 ${pkg}`);
    });

    // 弹窗关闭
    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => closeSheet(btn.dataset.close));
    });
    document.querySelectorAll('.sheet-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.classList.add('hidden');
      });
    });
  }

  // ---------- 启动入口 ----------

  async function init() {
    applyTheme(state.themeMode);
    applyNavAppearance();

    if (isKsuEnv && typeof window.ksu.enableEdgeToEdge === 'function') {
      try {
        window.ksu.enableEdgeToEdge(true);
      } catch {
        // 忽略旧版不支持
      }
    } else if (!isKsuEnv) {
      document.getElementById('previewBanner').classList.remove('hidden');
    }

    bindEvents();
    initFloatingNavSwipe();
    await Promise.all([loadStatus(), loadSelectedApps(), loadLogs()]);
    renderControl();
    renderPresetChips();
    await loadInstalledApps();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
