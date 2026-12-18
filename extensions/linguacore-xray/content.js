/* LinguaCore X-Ray — Universal Instant Lookup Content Script (Shadow DOM Isolated) */
(() => {
  if (window.__linguacoreXrayInitialized) return;
  window.__linguacoreXrayInitialized = true;

  const WORD_REGEX = /^[A-Za-z][A-Za-z'-]{1,28}$/;

  let settings = {
    enabled: true,
    requireAltKey: false,
    accent: 'en-US',
  };

  function loadSettings() {
    if (!chrome?.storage?.local) return;
    chrome.storage.local.get(['settings'], (res) => {
      if (res && res.settings) {
        settings = { ...settings, ...res.settings };
      }
    });
  }

  loadSettings();
  if (chrome?.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes.settings?.newValue) {
        settings = { ...settings, ...changes.settings.newValue };
      }
    });
  }

  let hostEl = null;
  let shadowRoot = null;
  let cardEl = null;
  let activeLookup = null;

  function ensureShadowPopup() {
    if (hostEl && shadowRoot && cardEl) return cardEl;

    hostEl = document.createElement('div');
    hostEl.id = 'linguacore-xray-host';
    hostEl.style.position = 'fixed';
    hostEl.style.zIndex = '2147483647';
    hostEl.style.top = '0';
    hostEl.style.left = '0';
    hostEl.style.pointerEvents = 'none';

    shadowRoot = hostEl.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = `
      * { box-sizing: border-box; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; }
      .lc-card {
        position: fixed;
        width: 320px;
        max-width: calc(100vw - 24px);
        background: rgba(15, 23, 42, 0.96);
        color: #f8fafc;
        border: 1px solid rgba(99, 102, 241, 0.45);
        border-radius: 16px;
        box-shadow: 0 20px 50px rgba(2, 6, 23, 0.65), 0 0 24px rgba(56, 189, 248, 0.16);
        backdrop-filter: blur(14px);
        padding: 14px;
        pointer-events: auto;
        display: none;
        animation: lcFadeIn 140ms ease-out;
      }
      @keyframes lcFadeIn {
        from { opacity: 0; transform: translateY(6px) scale(0.98); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      .lc-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
      .lc-word { font-size: 18px; font-weight: 800; color: #ffffff; margin: 0; line-height: 1.2; }
      .lc-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 4px; }
      .lc-ipa { font-family: ui-monospace, monospace; font-size: 12px; color: #93c5fd; font-weight: 700; }
      .lc-pos { font-size: 10px; font-weight: 800; text-transform: uppercase; background: rgba(99,102,241,0.22); color: #c7d2fe; border: 1px solid rgba(129,140,248,0.35); border-radius: 999px; padding: 2px 7px; }
      .lc-close { background: transparent; border: none; color: #94a3b8; font-size: 18px; cursor: pointer; padding: 0 4px; line-height: 1; }
      .lc-close:hover { color: #ffffff; }
      .lc-def { font-size: 12.5px; line-height: 1.5; color: #e2e8f0; margin: 10px 0 6px; }
      .lc-ex { font-size: 11.5px; line-height: 1.45; color: #94a3b8; font-style: italic; margin: 0 0 10px; padding-left: 8px; border-left: 2px solid rgba(52, 211, 153, 0.5); }
      .lc-input { width: 100%; border-radius: 10px; border: 1px solid rgba(255,255,255,0.14); background: rgba(30,41,59,0.85); color: #f8fafc; font-size: 12px; padding: 7px 10px; margin-bottom: 10px; outline: none; }
      .lc-input:focus { border-color: #38bdf8; }
      .lc-actions { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .lc-btn { border: none; border-radius: 10px; font-size: 12px; font-weight: 800; padding: 7px 11px; cursor: pointer; transition: filter 120ms; }
      .lc-btn:hover { filter: brightness(1.1); }
      .lc-btn-speak { background: rgba(56, 189, 248, 0.2); color: #bae6fd; border: 1px solid rgba(56, 189, 248, 0.4); }
      .lc-btn-save { flex: 1; background: linear-gradient(135deg, #10b981, #0d9488); color: #ffffff; }
      .lc-btn-save:disabled { opacity: 0.6; cursor: default; }
      .lc-status { margin-top: 8px; font-size: 11px; font-weight: 700; color: #6ee7b7; }
      .lc-brand { margin-top: 8px; font-size: 10px; color: #64748b; display: flex; justify-content: space-between; }
    `;

    cardEl = document.createElement('div');
    cardEl.className = 'lc-card';
    cardEl.innerHTML = `
      <div class="lc-head">
        <div>
          <h3 class="lc-word" id="lc-word"></h3>
          <div class="lc-meta">
            <span class="lc-ipa" id="lc-ipa"></span>
            <span class="lc-pos" id="lc-pos"></span>
          </div>
        </div>
        <button class="lc-close" id="lc-close" title="Đóng">×</button>
      </div>
      <p class="lc-def" id="lc-def"></p>
      <p class="lc-ex" id="lc-ex"></p>
      <input class="lc-input" id="lc-note" type="text" placeholder="Ghi nghĩa tiếng Việt (tùy chọn)..." />
      <div class="lc-actions">
        <button class="lc-btn lc-btn-speak" id="lc-speak" type="button">🔊 Nghe</button>
        <button class="lc-btn lc-btn-save" id="lc-save" type="button">+ Lưu vào LinguaCore</button>
      </div>
      <div class="lc-status" id="lc-status"></div>
      <div class="lc-brand">
        <span>LinguaCore X-Ray</span>
        <span>Deck: X-Ray Web Vocab</span>
      </div>
    `;

    shadowRoot.appendChild(style);
    shadowRoot.appendChild(cardEl);
    document.documentElement.appendChild(hostEl);

    shadowRoot.getElementById('lc-close').addEventListener('click', hidePopup);
    shadowRoot.getElementById('lc-speak').addEventListener('click', () => {
      if (activeLookup?.word) speakWord(activeLookup.word);
    });
    shadowRoot.getElementById('lc-save').addEventListener('click', saveCurrentWord);

    return cardEl;
  }

  function speakWord(word) {
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(word);
      utter.lang = settings.accent || 'en-US';
      utter.rate = 0.94;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore TTS errors
    }
  }

  function hidePopup() {
    if (cardEl) cardEl.style.display = 'none';
    activeLookup = null;
  }

  function positionCard(clientX, clientY) {
    const card = ensureShadowPopup();
    const width = 320;
    const estHeight = 240;
    const left = Math.max(12, Math.min(window.innerWidth - width - 12, clientX - width / 2));
    const top =
      clientY + estHeight + 18 < window.innerHeight
        ? clientY + 16
        : Math.max(12, clientY - estHeight - 16);

    card.style.left = `${left}px`;
    card.style.top = `${top}px`;
    card.style.display = 'block';
  }

  async function openXrayForWord(rawWord, clientX, clientY, contextSentence = '') {
    const word = String(rawWord || '').trim().replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '');
    if (!WORD_REGEX.test(word)) return;

    ensureShadowPopup();
    positionCard(clientX, clientY);

    activeLookup = {
      word,
      ipa: '',
      partOfSpeech: '',
      definition: '',
      example: contextSentence || '',
      sourceUrl: window.location.href,
      sourceHost: window.location.hostname,
    };

    shadowRoot.getElementById('lc-word').textContent = word;
    shadowRoot.getElementById('lc-ipa').textContent = '';
    shadowRoot.getElementById('lc-pos').style.display = 'none';
    shadowRoot.getElementById('lc-def').textContent = 'Đang tra Free Dictionary API...';
    const exEl = shadowRoot.getElementById('lc-ex');
    exEl.textContent = contextSentence ? `"${contextSentence}"` : '';
    exEl.style.display = contextSentence ? 'block' : 'none';
    shadowRoot.getElementById('lc-note').value = '';
    shadowRoot.getElementById('lc-status').textContent = '';
    const saveBtn = shadowRoot.getElementById('lc-save');
    saveBtn.disabled = false;
    saveBtn.textContent = '+ Lưu vào LinguaCore';

    speakWord(word);

    chrome.runtime.sendMessage({ type: 'LOOKUP_WORD', word }, (res) => {
      if (!activeLookup || activeLookup.word !== word || !res) return;
      activeLookup.ipa = res.ipa || '';
      activeLookup.partOfSpeech = res.partOfSpeech || '';
      activeLookup.definition = res.definition || '';
      if (!activeLookup.example && res.example) {
        activeLookup.example = res.example;
      }

      shadowRoot.getElementById('lc-ipa').textContent = activeLookup.ipa;
      const posEl = shadowRoot.getElementById('lc-pos');
      if (activeLookup.partOfSpeech) {
        posEl.textContent = activeLookup.partOfSpeech;
        posEl.style.display = 'inline-block';
      }
      shadowRoot.getElementById('lc-def').textContent = activeLookup.definition;
      if (activeLookup.example) {
        exEl.textContent = `"${activeLookup.example}"`;
        exEl.style.display = 'block';
      }
    });
  }

  function saveCurrentWord() {
    if (!activeLookup) return;
    const saveBtn = shadowRoot.getElementById('lc-save');
    const statusEl = shadowRoot.getElementById('lc-status');
    const noteVal = shadowRoot.getElementById('lc-note').value.trim();

    saveBtn.disabled = true;
    saveBtn.textContent = 'Đang lưu...';

    chrome.runtime.sendMessage(
      {
        type: 'SAVE_WORD',
        payload: {
          ...activeLookup,
          meaning: noteVal || activeLookup.definition,
        },
      },
      (res) => {
        saveBtn.disabled = false;
        saveBtn.textContent = res?.ok ? '✓ Đã lưu' : '+ Thử lưu lại';
        statusEl.textContent =
          res?.message || res?.error || 'Không thể lưu thẻ lúc này.';
      }
    );
  }

  function isEditableTarget(el) {
    if (!el || !(el instanceof HTMLElement)) return false;
    const tag = el.tagName.toLowerCase();
    return (
      tag === 'input' ||
      tag === 'textarea' ||
      tag === 'select' ||
      el.isContentEditable
    );
  }

  function handleSelectionTrigger(event) {
    if (!settings.enabled) return;
    if (settings.requireAltKey && !event.altKey) return;
    if (hostEl && event.composedPath().includes(hostEl)) return;
    if (isEditableTarget(event.target)) return;

    const sel = window.getSelection();
    const raw = sel ? sel.toString().trim() : '';
    if (!raw || raw.includes(' ') || !WORD_REGEX.test(raw)) return;

    openXrayForWord(raw, event.clientX, event.clientY);
  }

  document.addEventListener('dblclick', handleSelectionTrigger);
  document.addEventListener('mouseup', (e) => {
    // Allow drag-selecting single word as well (with short delay so dblclick settles)
    if (e.detail === 1) {
      setTimeout(() => handleSelectionTrigger(e), 30);
    }
  });

  // Close popup when clicking outside Shadow host or pressing Escape
  document.addEventListener('mousedown', (e) => {
    if (cardEl && cardEl.style.display === 'block') {
      if (!hostEl || !e.composedPath().includes(hostEl)) {
        hidePopup();
      }
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hidePopup();
  });

  // Bridge event invoked by youtube.js when user clicks a word in YouTube captions
  window.addEventListener('linguacore-xray:lookup', (ev) => {
    const detail = ev.detail || {};
    if (detail.word) {
      openXrayForWord(
        detail.word,
        detail.clientX || window.innerWidth / 2,
        detail.clientY || window.innerHeight * 0.65,
        detail.contextSentence || ''
      );
    }
  });
})();
