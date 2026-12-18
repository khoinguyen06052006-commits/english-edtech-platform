/* LinguaCore X-Ray — YouTube Interactive Caption & Shadowing Script */
(() => {
  if (window.__linguacoreYoutubeInitialized) return;
  window.__linguacoreYoutubeInitialized = true;

  let knownWordsSet = new Set();
  let enabled = true;

  function hydrateState() {
    if (!chrome?.storage?.local) return;
    chrome.storage.local.get(['knownWords', 'settings'], (res) => {
      if (Array.isArray(res?.knownWords)) {
        knownWordsSet = new Set(res.knownWords.map((w) => String(w).toLowerCase()));
      }
      if (res?.settings && typeof res.settings.enabled === 'boolean') {
        enabled = res.settings.enabled;
      }
    });
    // Trigger 1x/day background refresh of known words if signed in
    chrome.runtime.sendMessage({ type: 'SYNC_KNOWN_WORDS', force: false }, () => {
      void chrome.runtime.lastError;
    });
  }

  hydrateState();

  if (chrome?.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      if (Array.isArray(changes.knownWords?.newValue)) {
        knownWordsSet = new Set(
          changes.knownWords.newValue.map((w) => String(w).toLowerCase())
        );
      }
      if (changes.settings?.newValue) {
        enabled = changes.settings.newValue.enabled !== false;
      }
    });
  }

  // Inject minimal scoped style for interactive YouTube caption word spans & rewind toast
  const styleEl = document.createElement('style');
  styleEl.textContent = `
    .lc-yt-word {
      cursor: pointer !important;
      pointer-events: auto !important;
      border-radius: 4px;
      padding: 0 2px;
      transition: background 120ms ease;
    }
    .lc-yt-word:hover {
      background: rgba(99, 102, 241, 0.55) !important;
      color: #ffffff !important;
    }
    .lc-yt-unknown {
      border-bottom: 1.5px dotted #fbbf24 !important;
      color: #fde68a !important;
    }
    #lc-yt-toast {
      position: fixed;
      top: 72px;
      right: 24px;
      z-index: 2147483646;
      background: rgba(15, 23, 42, 0.92);
      color: #6ee7b7;
      border: 1px solid rgba(52, 211, 153, 0.45);
      border-radius: 999px;
      padding: 6px 14px;
      font-family: system-ui, sans-serif;
      font-size: 12px;
      font-weight: 800;
      pointer-events: none;
      opacity: 0;
      transition: opacity 160ms ease;
    }
  `;
  document.documentElement.appendChild(styleEl);

  let toastTimer = null;
  function showRewindToast(text) {
    let toast = document.getElementById('lc-yt-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'lc-yt-toast';
      document.documentElement.appendChild(toast);
    }
    toast.textContent = text;
    toast.style.opacity = '1';
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.style.opacity = '0';
    }, 900);
  }

  function enhanceCaptionSegment(segmentEl) {
    if (!enabled || !segmentEl || segmentEl.dataset.lcEnhanced === '1') return;
    const rawText = segmentEl.textContent || '';
    if (!rawText.trim()) return;

    segmentEl.dataset.lcEnhanced = '1';
    const fullContext = rawText.replace(/\s+/g, ' ').trim();
    const parts = rawText.split(/([A-Za-z][A-Za-z'-]{1,28})/g);

    const frag = document.createDocumentFragment();
    for (const part of parts) {
      if (/^[A-Za-z][A-Za-z'-]{1,28}$/.test(part)) {
        const span = document.createElement('span');
        const lower = part.toLowerCase();
        const isUnknown =
          knownWordsSet.size > 0 &&
          lower.length >= 3 &&
          !knownWordsSet.has(lower);
        span.className = isUnknown ? 'lc-yt-word lc-yt-unknown' : 'lc-yt-word';
        span.textContent = part;
        span.addEventListener('click', (e) => {
          e.stopPropagation();
          e.preventDefault();
          const video = document.querySelector('video');
          if (video && !video.paused) {
            video.pause();
          }
          window.dispatchEvent(
            new CustomEvent('linguacore-xray:lookup', {
              detail: {
                word: part,
                clientX: e.clientX,
                clientY: e.clientY,
                contextSentence: fullContext,
              },
            })
          );
        });
        frag.appendChild(span);
      } else {
        frag.appendChild(document.createTextNode(part));
      }
    }

    segmentEl.textContent = '';
    segmentEl.appendChild(frag);
  }

  function scanCaptionContainer() {
    if (!enabled) return;
    const segments = document.querySelectorAll(
      '.ytp-caption-window-container .ytp-caption-segment'
    );
    segments.forEach((seg) => enhanceCaptionSegment(seg));
  }

  // Observe YouTube native captions smoothly
  const observer = new MutationObserver(() => {
    scanCaptionContainer();
  });
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });

  // Shadowing Shortcut `R`: Rewind 4 seconds & play (ignored inside YouTube search/comments!)
  document.addEventListener('keydown', (e) => {
    if (!enabled) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key !== 'r' && e.key !== 'R') return;

    const target = e.target;
    if (
      target instanceof HTMLElement &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable ||
        Boolean(target.closest('#contenteditable-root, yt-searchbox')))
    ) {
      return;
    }

    const video = document.querySelector('video');
    if (!video) return;

    e.preventDefault();
    video.currentTime = Math.max(0, video.currentTime - 4);
    if (video.paused) {
      void video.play().catch(() => {});
    }
    showRewindToast('↺ -4s Shadowing (LinguaCore X-Ray)');
  });
})();
