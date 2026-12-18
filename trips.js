// Fahrten-Erkennung und -Auswertung für das Dashboard.
// Fahrt = zusammenhängende Messungen eines Geräts ohne Pause > gap.
// Funkloch = aufeinanderfolgende Messungen mit Ausfall oder < 1 Mbit/s.
(function () {
  const BAD = 1;  // Mbit/s
  const WEAK = 5;
  const isFail = p => !!p.fail || p.down == null;
  const isBad = p => isFail(p) || p.down < BAD;
  const dl = p => isFail(p) ? 0 : p.down;

  function dist(a, b) {
    const R = 6371000, r = x => x * Math.PI / 180;
    const dLat = r(b.lat - a.lat), dLon = r(b.lon - a.lon);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  const median = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;

  function detect(points, gapMs) {
    const byDev = new Map();
    points.forEach(p => { const d = p.dev || 'dieses Gerät'; (byDev.get(d) || byDev.set(d, []).get(d)).push(p); });
    const trips = [];
    for (const [dev, pts] of byDev) {
      pts.sort((a, b) => a.t - b.t);
      let cur = null;
      for (const p of pts) {
        if (!cur || p.t - cur.pts[cur.pts.length - 1].t > gapMs) { cur = { dev, pts: [] }; trips.push(cur); }
        cur.pts.push(p);
      }
    }
    return trips.filter(t => t.pts.length >= 2).map(stats).sort((a, b) => b.start - a.start);
  }

  function stats(trip) {
    const pts = trip.pts, n = pts.length;
    const start = pts[0].t, end = pts[n - 1].t;
    const gaps = pts.slice(1).map((p, i) => p.t - pts[i].t);
    const step = median(gaps) || 60000;                      // typisches Messintervall
    // Strecke: kumulierte Distanz (Sprünge > 300 km/h = GPS-Ausreisser ignorieren)
    let km = 0, last = null;
    pts.forEach(p => {
      if (p.lat == null) { p._km = last ? last._km : 0; return; }
      if (last) { const d = dist(last, p), v = d / Math.max(1, (p.t - last.t) / 1000); if (v < 83) km += d / 1000; }
      p._km = km; last = p;
    });
    // Funklöcher gruppieren
    const holes = [];
    let h = null;
    pts.forEach((p, i) => {
      if (isBad(p)) {
        if (!h) { h = { from: p.t, pts: [], prevGood: pts[i - 1] || null }; holes.push(h); }
        h.pts.push(p);
      } else if (h) { h.to = p.t; h.nextGood = p; h = null; }
    });
    holes.forEach(x => {
      if (!x.to) x.to = x.pts[x.pts.length - 1].t + step;   // Fahrt endet im Funkloch
      x.dur = x.to - x.from;
      x.fails = x.pts.filter(isFail).length;
      x.minDown = Math.min(...x.pts.map(dl));
      const geo = x.pts.filter(p => p.lat != null);
      const mid = geo[geo.length >> 1] || null;
      x.lat = mid?.lat; x.lon = mid?.lon;
      const a = x.prevGood?.lat != null ? x.prevGood : geo[0], b = x.nextGood?.lat != null ? x.nextGood : geo[geo.length - 1];
      x.km = a && b ? Math.abs((b._km ?? 0) - (a._km ?? 0)) : null;
      x.kmAt = mid?._km ?? null;
    });
    const downs = pts.map(dl), ups = pts.filter(p => p.up != null).map(p => p.up);
    const geo = pts.filter(p => p.lat != null);
    return {
      id: `${trip.dev}:${start}`, dev: trip.dev, pts, n, start, end, dur: end - start + step, step, km,
      avgDown: mean(downs), medDown: median(downs), minDown: Math.min(...downs), maxDown: Math.max(...downs),
      avgUp: mean(ups), medUp: median(ups),
      ping: median(pts.filter(p => !isFail(p) && p.ping != null).map(p => p.ping)),
      fails: pts.filter(isFail).length,
      badShare: pts.filter(isBad).length / n,
      weakShare: pts.filter(p => isFail(p) || p.down < WEAK).length / n,
      bytes: pts.reduce((a, p) => a + (+p.bytes || 0), 0),
      holes, holeTime: holes.reduce((a, x) => a + x.dur, 0),
      from: geo[0] || null, to: geo[geo.length - 1] || null,
      moving: km > 1,
    };
  }

  // ---------- Ortsnamen (OpenStreetMap Nominatim, max. 1 Anfrage/s, lokal gecacht) ----------
  const GEO_KEY = 'nm.geo';
  const cache = JSON.parse(localStorage.getItem(GEO_KEY) || '{}');
  const queue = [], waiting = new Map();
  let busy = false;
  const key = (lat, lon) => `${lat.toFixed(3)},${lon.toFixed(3)}`;
  function place(lat, lon) {
    if (lat == null) return Promise.resolve(null);
    const k = key(lat, lon);
    if (k in cache) return Promise.resolve(cache[k]);
    if (!waiting.has(k)) { waiting.set(k, []); queue.push({ k, lat, lon }); pump(); }
    return new Promise(res => waiting.get(k).push(res));
  }
  async function pump() {
    if (busy) return; busy = true;
    while (queue.length) {
      const { k, lat, lon } = queue.shift();
      let name = null;
      try {
        const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=14&accept-language=de`);
        const j = await r.json(), a = j.address || {};
        name = a.city || a.town || a.village || a.municipality || a.suburb || a.hamlet || j.name || null;
        cache[k] = name;
        try { localStorage.setItem(GEO_KEY, JSON.stringify(cache)); } catch {}
      } catch {}
      (waiting.get(k) || []).forEach(res => res(name));
      waiting.delete(k);
      await new Promise(r => setTimeout(r, 1100));
    }
    busy = false;
  }
  // <span>-Platzhalter, der sich selbst mit dem Ortsnamen füllt
  function placeHtml(lat, lon, fallback = '–') {
    if (lat == null) return fallback;
    const k = key(lat, lon);
    if (k in cache) return cache[k] || `${lat.toFixed(3)}, ${lon.toFixed(3)}`;
    return `<span class="geo" data-k="${k}" data-lat="${lat}" data-lon="${lon}">…</span>`;
  }
  function fillPlaces(root = document) {
    root.querySelectorAll('span.geo[data-k]').forEach(el => {
      place(+el.dataset.lat, +el.dataset.lon).then(name => {
        document.querySelectorAll(`span.geo[data-k="${el.dataset.k}"]`).forEach(e => {
          e.textContent = name || `${(+e.dataset.lat).toFixed(3)}, ${(+e.dataset.lon).toFixed(3)}`;
          e.removeAttribute('data-k');
        });
      });
    });
  }

  window.NmTrips = { detect, isBad, placeHtml, fillPlaces };
})();
