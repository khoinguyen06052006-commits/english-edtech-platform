/* LinguaCore X-Ray — Manifest V3 Background Service Worker
 * Security Notice: NEVER embeds any service role key.
 * Uses only user-configured Supabase URL + public Anon Key + personal user JWT (RLS enforced).
 */

const DEFAULT_SETTINGS = {
  enabled: true,
  requireAltKey: false,
  accent: 'en-US',
  supabaseUrl: '',
  supabaseAnonKey: '',
};

async function getStorageData(keys) {
  return new Promise((resolve) => {
    chrome.storage.local.get(keys, (res) => resolve(res || {}));
  });
}

async function setStorageData(obj) {
  return new Promise((resolve) => {
    chrome.storage.local.set(obj, () => resolve());
  });
}

function normalizeSupabaseUrl(raw) {
  return String(raw || '').trim().replace(/\/+$/, '');
}

async function lookupWordFromFreeDictionary(word) {
  const clean = String(word || '').trim().toLowerCase();
  if (!clean) return { ok: false, error: 'Từ trống.' };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(clean)}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);

    if (!res.ok) {
      return {
        ok: true,
        offline: false,
        word: clean,
        ipa: '',
        partOfSpeech: '',
        definition: 'Chưa tìm thấy mục từ trong Free Dictionary API — bạn vẫn có thể tự ghi nghĩa và lưu thẻ.',
        example: '',
      };
    }

    const data = await res.json();
    const entry = Array.isArray(data) ? data[0] : null;
    const ipa =
      entry?.phonetic ||
      entry?.phonetics?.find((p) => p && p.text && p.text.trim())?.text ||
      '';
    const firstMeaning = entry?.meanings?.[0];
    const partOfSpeech = firstMeaning?.partOfSpeech || '';
    const firstDef = firstMeaning?.definitions?.[0];
    const definition =
      firstDef?.definition ||
      'Chưa có định nghĩa ngắn — bạn vẫn có thể nhập nghĩa tiếng Việt và lưu.';
    const example = firstDef?.example || '';

    return {
      ok: true,
      offline: false,
      word: clean,
      ipa,
      partOfSpeech,
      definition,
      example,
    };
  } catch {
    clearTimeout(timer);
    return {
      ok: true,
      offline: true,
      word: clean,
      ipa: '',
      partOfSpeech: '',
      definition:
        'Đang ngoại tuyến hoặc không kết nối được từ điển mở. Từ sẽ được xếp vào hàng đợi để đồng bộ sau.',
      example: '',
    };
  }
}

async function decodeJwtSub(jwt) {
  try {
    const parts = String(jwt || '').split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = JSON.parse(atob(base64));
    return {
      sub: typeof json.sub === 'string' ? json.sub : null,
      email: typeof json.email === 'string' ? json.email : null,
      exp: typeof json.exp === 'number' ? json.exp * 1000 : null,
    };
  } catch {
    return null;
  }
}

async function getValidSession() {
  const store = await getStorageData(['settings', 'authSession']);
  const settings = { ...DEFAULT_SETTINGS, ...(store.settings || {}) };
  const session = store.authSession || null;

  const url = normalizeSupabaseUrl(settings.supabaseUrl);
  const anonKey = String(settings.supabaseAnonKey || '').trim();
  if (!url || !anonKey || !session || !session.accessToken) {
    return null;
  }

  // Refresh access token cleanly if nearing expiry and refreshToken is present
  const now = Date.now();
  if (
    session.refreshToken &&
    session.expiresAt &&
    now > session.expiresAt - 60_000
  ) {
    try {
      const refreshRes = await fetch(
        `${url}/auth/v1/token?grant_type=refresh_token`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: anonKey,
          },
          body: JSON.stringify({ refresh_token: session.refreshToken }),
        }
      );
      if (refreshRes.ok) {
        const refreshed = await refreshRes.json();
        const nextSession = {
          accessToken: refreshed.access_token,
          refreshToken: refreshed.refresh_token || session.refreshToken,
          userId: refreshed.user?.id || session.userId,
          email: refreshed.user?.email || session.email,
          expiresAt: Date.now() + (refreshed.expires_in || 3600) * 1000,
        };
        await setStorageData({ authSession: nextSession });
        return { url, anonKey, session: nextSession };
      }
    } catch {
      // Keep existing token if offline
    }
  }

  return { url, anonKey, session };
}

async function signInWithEmailPassword({ supabaseUrl, supabaseAnonKey, email, password }) {
  const url = normalizeSupabaseUrl(supabaseUrl);
  const anonKey = String(supabaseAnonKey || '').trim();
  if (!url || !anonKey) {
    return { ok: false, error: 'Vui lòng nhập Supabase URL và Anon Key trước.' };
  }

  try {
    const res = await fetch(`${url}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: anonKey,
      },
      body: JSON.stringify({ email: email.trim(), password }),
    });
    const data = await res.json();
    if (!res.ok || !data.access_token) {
      return {
        ok: false,
        error: data.error_description || data.msg || 'Sai email hoặc mật khẩu.',
      };
    }

    const authSession = {
      accessToken: data.access_token,
      refreshToken: data.refresh_token || '',
      userId: data.user?.id || '',
      email: data.user?.email || email.trim(),
      expiresAt: Date.now() + (data.expires_in || 3600) * 1000,
    };

    const existing = await getStorageData(['settings']);
    await setStorageData({
      settings: {
        ...DEFAULT_SETTINGS,
        ...(existing.settings || {}),
        supabaseUrl: url,
        supabaseAnonKey: anonKey,
      },
      authSession,
    });

    return { ok: true, email: authSession.email };
  } catch {
    return { ok: false, error: 'Không thể kết nối tới Supabase Auth.' };
  }
}

async function saveManualJwt({ supabaseUrl, supabaseAnonKey, accessToken }) {
  const url = normalizeSupabaseUrl(supabaseUrl);
  const anonKey = String(supabaseAnonKey || '').trim();
  const decoded = await decodeJwtSub(accessToken);
  if (!url || !anonKey || !decoded || !decoded.sub) {
    return {
      ok: false,
      error: 'JWT hoặc Supabase URL/Anon Key không hợp lệ.',
    };
  }

  const authSession = {
    accessToken: accessToken.trim(),
    refreshToken: '',
    userId: decoded.sub,
    email: decoded.email || 'Tài khoản JWT',
    expiresAt: decoded.exp || Date.now() + 3600 * 1000,
  };
  const existing = await getStorageData(['settings']);
  await setStorageData({
    settings: {
      ...DEFAULT_SETTINGS,
      ...(existing.settings || {}),
      supabaseUrl: url,
      supabaseAnonKey: anonKey,
    },
    authSession,
  });
  return { ok: true, email: authSession.email };
}

function normalizePos(raw) {
  const lower = String(raw || '').trim().toLowerCase();
  if (lower.startsWith('noun')) return 'noun';
  if (lower.startsWith('verb')) return 'verb';
  if (lower.startsWith('adj')) return 'adjective';
  if (lower.startsWith('adv')) return 'adverb';
  if (lower.startsWith('prep')) return 'preposition';
  if (lower.startsWith('conj')) return 'conjunction';
  if (lower.startsWith('pron')) return 'pronoun';
  if (lower.startsWith('interj')) return 'interjection';
  return 'phrase';
}

async function ensureXrayDeckId(ctx) {
  const { url, anonKey, session } = ctx;
  const slug = `xray-web-vocab-${session.userId.slice(0, 8)}`;
  const headers = {
    apikey: anonKey,
    Authorization: `Bearer ${session.accessToken}`,
    'Content-Type': 'application/json',
  };

  const findRes = await fetch(
    `${url}/rest/v1/decks?select=id,title&created_by=eq.${encodeURIComponent(session.userId)}&slug=eq.${encodeURIComponent(slug)}&limit=1`,
    { headers }
  );
  if (findRes.ok) {
    const rows = await findRes.json();
    if (Array.isArray(rows) && rows[0]?.id) {
      return rows[0].id;
    }
  }

  const createRes = await fetch(`${url}/rest/v1/decks`, {
    method: 'POST',
    headers: { ...headers, Prefer: 'return=representation' },
    body: JSON.stringify({
      slug,
      title: 'X-Ray Web Vocab',
      description: 'Từ vựng lưu trực tiếp từ tiện ích trình duyệt LinguaCore X-Ray.',
      goal: 'vocabulary',
      topic: 'Web X-Ray',
      cefr_level: 'ALL',
      is_public: false,
      created_by: session.userId,
      cards_count: 0,
    }),
  });

  if (!createRes.ok) {
    const errText = await createRes.text().catch(() => '');
    throw new Error(errText || 'Không thể tạo bộ thẻ X-Ray Web Vocab.');
  }
  const created = await createRes.json();
  return Array.isArray(created) ? created[0]?.id : created?.id;
}

async function pushWordToSupabase(ctx, item) {
  const { url, anonKey, session } = ctx;
  const deckId = await ensureXrayDeckId(ctx);
  if (!deckId) throw new Error('Không tìm thấy deck đích.');

  const headers = {
    apikey: anonKey,
    Authorization: `Bearer ${session.accessToken}`,
    'Content-Type': 'application/json',
  };

  // Deduplicate case-insensitively inside X-Ray Web Vocab
  const checkRes = await fetch(
    `${url}/rest/v1/cards?select=id&deck_id=eq.${encodeURIComponent(deckId)}&front_text=ilike.${encodeURIComponent(item.word)}&limit=1`,
    { headers }
  );
  if (checkRes.ok) {
    const existing = await checkRes.json();
    if (Array.isArray(existing) && existing.length > 0) {
      return { ok: true, alreadyExists: true };
    }
  }

  const insertRes = await fetch(`${url}/rest/v1/cards`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      deck_id: deckId,
      front_text: item.word,
      back_text: item.meaning || item.definition || `Saved from ${item.sourceUrl || 'Web'}`,
      ipa: item.ipa || null,
      part_of_speech: normalizePos(item.partOfSpeech),
      example_sentence: item.example || null,
      usage_note: `Lưu từ LinguaCore X-Ray (${item.sourceHost || 'web'})`,
      synonyms: [],
    }),
  });

  if (!insertRes.ok) {
    const msg = await insertRes.text().catch(() => '');
    throw new Error(msg || 'Lỗi ghi vào public.cards (kiểm tra phiên đăng nhập).');
  }

  return { ok: true, alreadyExists: false };
}

async function enqueuePendingWord(item) {
  const store = await getStorageData(['pendingQueue']);
  const queue = Array.isArray(store.pendingQueue) ? store.pendingQueue : [];
  const norm = String(item.word || '').trim().toLowerCase();
  const exists = queue.some((q) => String(q.word || '').toLowerCase() === norm);
  if (!exists) {
    queue.push({ ...item, queuedAt: Date.now() });
    await setStorageData({ pendingQueue: queue });
  }
  return queue.length;
}

async function saveWordOrQueue(item) {
  const ctx = await getValidSession();
  if (!ctx) {
    const count = await enqueuePendingWord(item);
    return {
      ok: true,
      queued: true,
      pendingCount: count,
      message: 'Đã lưu vào hàng đợi cục bộ (đăng nhập trong popup extension để đồng bộ lên LinguaCore).',
    };
  }

  try {
    const res = await pushWordToSupabase(ctx, item);
    return {
      ok: true,
      queued: false,
      alreadyExists: res.alreadyExists,
      message: res.alreadyExists
        ? `"${item.word}" đã có trong bộ X-Ray Web Vocab!`
        : `Đã lưu "${item.word}" vào bộ X-Ray Web Vocab!`,
    };
  } catch {
    const count = await enqueuePendingWord(item);
    return {
      ok: true,
      queued: true,
      pendingCount: count,
      message: 'Mất kết nối hoặc hết hạn phiên — đã lưu tạm vào hàng đợi để đồng bộ sau.',
    };
  }
}

async function flushPendingQueue() {
  const ctx = await getValidSession();
  const store = await getStorageData(['pendingQueue']);
  const queue = Array.isArray(store.pendingQueue) ? store.pendingQueue : [];
  if (queue.length === 0) {
    return { ok: true, synced: 0, remaining: 0 };
  }
  if (!ctx) {
    return {
      ok: false,
      synced: 0,
      remaining: queue.length,
      error: 'Bạn cần đăng nhập Supabase trong extension trước khi đồng bộ.',
    };
  }

  const remaining = [];
  let synced = 0;

  for (const item of queue) {
    try {
      await pushWordToSupabase(ctx, item);
      synced += 1;
    } catch {
      remaining.push(item);
    }
  }

  await setStorageData({ pendingQueue: remaining });
  return { ok: true, synced, remaining: remaining.length };
}

async function syncKnownWordsFromSupabase(force = false) {
  const store = await getStorageData(['knownWordsMeta']);
  const lastSync = store.knownWordsMeta?.syncedAt || 0;
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;

  if (!force && Date.now() - lastSync < ONE_DAY_MS) {
    return { ok: true, skipped: true, count: store.knownWordsMeta?.count || 0 };
  }

  const ctx = await getValidSession();
  if (!ctx) {
    return { ok: false, error: 'Chưa đăng nhập Supabase.' };
  }

  const { url, anonKey, session } = ctx;
  const headers = {
    apikey: anonKey,
    Authorization: `Bearer ${session.accessToken}`,
  };

  try {
    // Fetch card_ids that user has studied/mastered via RLS-protected user_card_progress
    const progRes = await fetch(
      `${url}/rest/v1/user_card_progress?select=card_id,status&user_id=eq.${encodeURIComponent(session.userId)}&limit=1500`,
      { headers }
    );
    if (!progRes.ok) {
      return { ok: false, error: 'Không thể đọc tiến độ từ đã học.' };
    }
    const progRows = await progRes.json();
    const knownCardIds = (Array.isArray(progRows) ? progRows : [])
      .filter((r) => r.status === 'mastered' || r.status === 'review')
      .map((r) => r.card_id)
      .slice(0, 600);

    const wordSet = new Set();
    // Fetch front_text in safe chunks of 100 IDs
    for (let i = 0; i < knownCardIds.length; i += 100) {
      const chunk = knownCardIds.slice(i, i + 100);
      const idFilter = chunk.join(',');
      const cardsRes = await fetch(
        `${url}/rest/v1/cards?select=front_text&id=in.(${encodeURIComponent(idFilter)})`,
        { headers }
      );
      if (cardsRes.ok) {
        const cards = await cardsRes.json();
        for (const c of Array.isArray(cards) ? cards : []) {
          const w = String(c.front_text || '').trim().toLowerCase();
          if (w) wordSet.add(w);
        }
      }
    }

    const knownWords = Array.from(wordSet);
    await setStorageData({
      knownWords,
      knownWordsMeta: { syncedAt: Date.now(), count: knownWords.length },
    });

    return { ok: true, count: knownWords.length };
  } catch {
    return { ok: false, error: 'Lỗi mạng khi đồng bộ danh sách từ đã thuộc.' };
  }
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || !message.type) return false;

  (async () => {
    switch (message.type) {
      case 'LOOKUP_WORD':
        return lookupWordFromFreeDictionary(message.word);
      case 'SAVE_WORD':
        return saveWordOrQueue(message.payload);
      case 'SIGN_IN_EMAIL':
        return signInWithEmailPassword(message.payload);
      case 'SAVE_MANUAL_JWT':
        return saveManualJwt(message.payload);
      case 'SIGN_OUT':
        await setStorageData({ authSession: null });
        return { ok: true };
      case 'SYNC_QUEUE':
        return flushPendingQueue();
      case 'SYNC_KNOWN_WORDS':
        return syncKnownWordsFromSupabase(Boolean(message.force));
      default:
        return { ok: false, error: 'Unsupported action' };
    }
  })()
    .then((result) => sendResponse(result))
    .catch((err) =>
      sendResponse({
        ok: false,
        error: err instanceof Error ? err.message : 'Lỗi xử lý nền.',
      })
    );

  return true; // keep message channel open for async response
});
