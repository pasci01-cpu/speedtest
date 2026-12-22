// Cloud-Sicherung der Messungen in ein privates GitHub-Repo (Contents API).
// Ablage: data/<gerät>/<YYYY-MM-DD>.json  – pro Gerät und Tag eine Datei.
(function () {
  const CFG_KEY = 'nm.sync', SYNCED_KEY = 'nm.syncedT', LAST_KEY = 'nm.syncLast';
  const DEFAULTS = { repo: 'pasci01-cpu/speedtest-data', device: 'iphone', token: '' };

  const get = () => ({ ...DEFAULTS, ...JSON.parse(localStorage.getItem(CFG_KEY) || '{}') });
  const set = c => localStorage.setItem(CFG_KEY, JSON.stringify({ ...get(), ...c }));
  const enabled = () => !!get().token;
  const device = () => (get().device || 'iphone').replace(/[^a-zA-Z0-9_-]/g, '_');

  async function gh(path, opts = {}) {
    const r = await fetch('https://api.github.com' + path, {
      ...opts, cache: 'no-store',
      headers: {
        Authorization: 'Bearer ' + get().token,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
      },
    });
    if (!r.ok) {
      const msg = (await r.json().catch(() => ({}))).message || '';
      const e = new Error(r.status === 401 ? 'Token ungültig/abgelaufen'
        : r.status === 404 ? 'Repo nicht gefunden oder Token ohne Zugriff' : `GitHub ${r.status} ${msg}`);
      e.status = r.status; throw e;
    }
    return r.status === 204 ? null : r.json();
  }
  const enc = s => {
    const b = new TextEncoder().encode(s); let bin = '';
    for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode(...b.subarray(i, i + 0x8000));
    return btoa(bin);
  };
  const dec = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));
  const day = t => {
    const d = new Date(t);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  async function test() {
    const r = await gh(`/repos/${get().repo}`);
    if (r.permissions && r.permissions.push === false) throw new Error('Token hat keine Schreibrechte');
    return r;
  }

  const syncedT = () => +localStorage.getItem(SYNCED_KEY) || 0;
  const pending = points => points.filter(p => p.t > syncedT()).length;
  const lastSync = () => +localStorage.getItem(LAST_KEY) || 0;

  let pushing = false;
  async function push(points) {
    if (!enabled() || pushing) return null;
    pushing = true;
    try {
      const todo = points.filter(p => p.t > syncedT());
      if (!todo.length) { localStorage.setItem(LAST_KEY, Date.now()); return 0; }
      const groups = {};
      todo.forEach(p => (groups[day(p.t)] ||= []).push(p));
      const repo = get().repo;
      for (const d of Object.keys(groups).sort()) {
        const path = `data/${device()}/${d}.json`;
        for (let attempt = 0; ; attempt++) {
          let sha, existing = [];
          try {
            const f = await gh(`/repos/${repo}/contents/${path}`);
            sha = f.sha; existing = JSON.parse(dec(f.content));
          } catch (e) { if (e.status !== 404) throw e; }
          const m = new Map(existing.map(p => [p.t, p]));
          groups[d].forEach(p => m.set(p.t, p));
          const merged = [...m.values()].sort((a, b) => a.t - b.t);
          try {
            await gh(`/repos/${repo}/contents/${path}`, { method: 'PUT', body: JSON.stringify({
              message: `${device()} ${d}: ${merged.length} Messungen`,
              content: enc(JSON.stringify(merged)), ...(sha ? { sha } : {}),
            }) });
            break;
          } catch (e) {
            if ((e.status === 409 || e.status === 422) && attempt < 3) { await new Promise(r => setTimeout(r, 800)); continue; }
            throw e;
          }
        }
        const maxT = Math.max(...groups[d].map(p => p.t));
        localStorage.setItem(SYNCED_KEY, Math.max(maxT, syncedT()));
      }
      localStorage.setItem(LAST_KEY, Date.now());
      return todo.length;
    } finally { pushing = false; }
  }

  const blobCache = new Map();
  async function pull() {
    const repo = get().repo;
    let tree;
    try { tree = await gh(`/repos/${repo}/git/trees/main?recursive=1`); }   // spart eine Anfrage
    catch (e) {
      if (e.status !== 404) throw e;
      const info = await gh(`/repos/${repo}`);
      tree = await gh(`/repos/${repo}/git/trees/${info.default_branch}?recursive=1`);
    }
    const files = tree.tree.filter(x => x.type === 'blob' && /^data\/[^/]+\/.+\.json$/.test(x.path));
    const out = [];
    for (let i = 0; i < files.length; i += 6) {           // max. 6 parallele Anfragen
      await Promise.all(files.slice(i, i + 6).map(async f => {
        if (!blobCache.has(f.sha)) {
          const b = await gh(`/repos/${repo}/git/blobs/${f.sha}`);
          blobCache.set(f.sha, JSON.parse(dec(b.content)));
        }
        const dev = f.path.split('/')[1];
        blobCache.get(f.sha).forEach(p => out.push({ ...p, dev }));
      }));
    }
    return out;
  }

  // ---------- Notizen zu Fahrten: notes.json = { "<Zeitstempel einer Messung>": "Wohnzimmer", … } ----------
  const NOTES_PATH = 'notes.json', NOTES_KEY = 'nm.notes';
  const localNotes = () => JSON.parse(localStorage.getItem(NOTES_KEY) || '{}');
  async function readNotes() {
    try {
      const f = await gh(`/repos/${get().repo}/contents/${NOTES_PATH}`);
      return { sha: f.sha, notes: JSON.parse(dec(f.content)) };
    } catch (e) { if (e.status === 404) return { sha: null, notes: {} }; throw e; }
  }
  async function getNotes() {
    if (!enabled()) return localNotes();
    const { notes } = await readNotes();
    localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
    return notes;
  }
  // text leer = Notiz löschen. Immer frisch lesen und nur diesen Eintrag ändern (andere Geräte bleiben erhalten).
  async function saveNote(key, text) {
    const apply = n => { if (text) n[key] = text; else delete n[key]; return n; };
    localStorage.setItem(NOTES_KEY, JSON.stringify(apply(localNotes())));
    if (!enabled()) return localNotes();
    for (let attempt = 0; ; attempt++) {
      const { sha, notes } = await readNotes();
      apply(notes);
      try {
        await gh(`/repos/${get().repo}/contents/${NOTES_PATH}`, { method: 'PUT', body: JSON.stringify({
          message: `Notiz: ${text || '(gelöscht)'}`, content: enc(JSON.stringify(notes, null, 1)), ...(sha ? { sha } : {}) }) });
        localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
        return notes;
      } catch (e) {
        if ((e.status === 409 || e.status === 422) && attempt < 3) { await new Promise(r => setTimeout(r, 600)); continue; }
        throw e;
      }
    }
  }

  window.NmSync = { get, set, enabled, test, push, pull, pending, lastSync, getNotes, saveNote, localNotes };
})();
