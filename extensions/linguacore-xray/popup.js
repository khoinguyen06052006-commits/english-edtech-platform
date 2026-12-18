/* LinguaCore X-Ray — Popup Controller */
const elEnabled = document.getElementById('toggle-enabled');
const elAlt = document.getElementById('toggle-alt');
const elAccent = document.getElementById('select-accent');
const elPending = document.getElementById('pending-count');
const elKnown = document.getElementById('known-count');
const elAuthPill = document.getElementById('auth-pill');
const elUrl = document.getElementById('input-url');
const elAnon = document.getElementById('input-anon');
const elEmail = document.getElementById('input-email');
const elPassword = document.getElementById('input-password');
const elJwt = document.getElementById('input-jwt');
const elStatus = document.getElementById('status-msg');
const elSignedInBox = document.getElementById('signed-in-box');
const elSignedInEmail = document.getElementById('signed-in-email');
const elAuthForms = document.getElementById('auth-forms');

function setStatus(text, isError = false) {
  elStatus.textContent = text;
  elStatus.className = isError ? 'status err' : 'status';
}

function hydrateUi() {
  chrome.storage.local.get(
    ['settings', 'pendingQueue', 'knownWords', 'authSession'],
    (res) => {
      const s = {
        enabled: true,
        requireAltKey: false,
        accent: 'en-US',
        supabaseUrl: '',
        supabaseAnonKey: '',
        ...(res.settings || {}),
      };
      elEnabled.checked = s.enabled;
      elAlt.checked = s.requireAltKey;
      elAccent.value = s.accent || 'en-US';
      elUrl.value = s.supabaseUrl || '';
      elAnon.value = s.supabaseAnonKey || '';

      const pending = Array.isArray(res.pendingQueue) ? res.pendingQueue.length : 0;
      const known = Array.isArray(res.knownWords) ? res.knownWords.length : 0;
      elPending.textContent = `${pending} từ`;
      elKnown.textContent = `${known} từ`;

      if (res.authSession?.accessToken) {
        elAuthPill.textContent = 'Đã kết nối ✓';
        elAuthPill.style.color = '#6ee7b7';
        elSignedInBox.classList.remove('hidden');
        elAuthForms.classList.add('hidden');
        elSignedInEmail.textContent = `Đang đăng nhập: ${res.authSession.email || 'Thành viên LinguaCore'}`;
      } else {
        elAuthPill.textContent = 'Chưa đăng nhập';
        elAuthPill.style.color = '#94a3b8';
        elSignedInBox.classList.add('hidden');
        elAuthForms.classList.remove('hidden');
      }
    }
  );
}

function persistSettingsPatch(patch) {
  chrome.storage.local.get(['settings'], (res) => {
    const next = { ...(res.settings || {}), ...patch };
    chrome.storage.local.set({ settings: next });
  });
}

elEnabled.addEventListener('change', () =>
  persistSettingsPatch({ enabled: elEnabled.checked })
);
elAlt.addEventListener('change', () =>
  persistSettingsPatch({ requireAltKey: elAlt.checked })
);
elAccent.addEventListener('change', () =>
  persistSettingsPatch({ accent: elAccent.value })
);

// Tabs
const tabEmail = document.getElementById('tab-email');
const tabJwt = document.getElementById('tab-jwt');
const panelEmail = document.getElementById('panel-email');
const panelJwt = document.getElementById('panel-jwt');

tabEmail.addEventListener('click', () => {
  tabEmail.classList.add('active');
  tabJwt.classList.remove('active');
  panelEmail.classList.remove('hidden');
  panelJwt.classList.add('hidden');
});

tabJwt.addEventListener('click', () => {
  tabJwt.classList.add('active');
  tabEmail.classList.remove('active');
  panelJwt.classList.remove('hidden');
  panelEmail.classList.add('hidden');
});

// Sign in with Email / Password
document.getElementById('btn-login').addEventListener('click', () => {
  setStatus('Đang đăng nhập Supabase...');
  chrome.runtime.sendMessage(
    {
      type: 'SIGN_IN_EMAIL',
      payload: {
        supabaseUrl: elUrl.value,
        supabaseAnonKey: elAnon.value,
        email: elEmail.value,
        password: elPassword.value,
      },
    },
    (res) => {
      if (res?.ok) {
        setStatus(`Đăng nhập thành công (${res.email})!`);
        elPassword.value = '';
        hydrateUi();
      } else {
        setStatus(res?.error || 'Đăng nhập thất bại.', true);
      }
    }
  );
});

// Save manual JWT
document.getElementById('btn-save-jwt').addEventListener('click', () => {
  setStatus('Đang xác thực JWT...');
  chrome.runtime.sendMessage(
    {
      type: 'SAVE_MANUAL_JWT',
      payload: {
        supabaseUrl: elUrl.value,
        supabaseAnonKey: elAnon.value,
        accessToken: elJwt.value,
      },
    },
    (res) => {
      if (res?.ok) {
        setStatus(`Đã lưu phiên JWT (${res.email})!`);
        elJwt.value = '';
        hydrateUi();
      } else {
        setStatus(res?.error || 'JWT không hợp lệ.', true);
      }
    }
  );
});

// Sign out
document.getElementById('btn-signout').addEventListener('click', () => {
  chrome.runtime.sendMessage({ type: 'SIGN_OUT' }, () => {
    setStatus('Đã đăng xuất khỏi extension.');
    hydrateUi();
  });
});

// Sync pending word queue
document.getElementById('btn-sync-queue').addEventListener('click', () => {
  setStatus('Đang đồng bộ hàng đợi lên X-Ray Web Vocab...');
  chrome.runtime.sendMessage({ type: 'SYNC_QUEUE' }, (res) => {
    if (res?.ok) {
      setStatus(`Đã đồng bộ ${res.synced} từ (còn lại ${res.remaining} từ).`);
      hydrateUi();
    } else {
      setStatus(res?.error || 'Đồng bộ thất bại.', true);
    }
  });
});

// Sync known words for YouTube caption highlighting
document.getElementById('btn-sync-known').addEventListener('click', () => {
  setStatus('Đang tải danh sách từ đã thuộc từ Supabase...');
  chrome.runtime.sendMessage(
    { type: 'SYNC_KNOWN_WORDS', force: true },
    (res) => {
      if (res?.ok) {
        setStatus(`Đã cập nhật ${res.count} từ đã thuộc cho YouTube X-Ray!`);
        hydrateUi();
      } else {
        setStatus(res?.error || 'Không thể tải danh sách từ đã thuộc.', true);
      }
    }
  );
});

hydrateUi();
