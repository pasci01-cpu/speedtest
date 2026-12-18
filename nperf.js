// nPerf-Abdeckungskarte als optionale Überlagerung für Leaflet.
// Kachel-URLs stammen aus der öffentlichen nPerf-Karte (ws.nperf.com/yuffie/v1/countries/ch/isps).
(function () {
  const ISPS = {
    salt:     { id: 152726, name: 'Salt' },
    sunrise:  { id: 152732, name: 'Sunrise' },
    swisscom: { id: 152755, name: 'Swisscom' },
  };
  const LEGEND = {
    signal: [['#565555', 'kein Netz'], ['#0B66AA', '2G'], ['#83C400', '3G'], ['#FF6E0D', '4G'],
             ['#CD0013', '4G+'], ['#9004F4', '5G']],
    download: [['#125996', '0'], ['#3FA43F', '5 Mbit/s'], ['#ECA42C', '20'], ['#E6491D', '80'],
               ['#DF0F26', '1 Gbit/s']],
  };
  const KEY = 'nm.nperf';

  window.addNperfOverlay = function (map, position = 'bottomleft') {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{"sel":"off","op":0.55}');
    let tiles = null;

    const ctl = L.control({ position });
    ctl.onAdd = () => {
      const d = L.DomUtil.create('div', 'nperf-ctl');
      d.innerHTML = `
        <style>
          .nperf-ctl { background:rgba(17,24,39,.9); color:#fff; border-radius:8px; padding:6px 8px;
            font:12px -apple-system, system-ui, sans-serif; max-width:210px; }
          .nperf-ctl select { width:100%; background:#1f2937; color:#fff; border:1px solid #374151;
            border-radius:6px; padding:4px; font-size:13px; }
          .nperf-ctl input[type=range] { width:100%; }
          .nperf-ctl .lg span { display:inline-block; width:10px; height:10px; border-radius:2px;
            margin:0 3px 0 6px; vertical-align:middle; }
          .nperf-ctl .lg { line-height:1.6; }
        </style>
        <b>🌐 nPerf-Karte</b>
        <select class="sel">
          <option value="off">aus</option>
          <optgroup label="Netzabdeckung (2G–5G)">
            ${Object.entries(ISPS).map(([k, v]) => `<option value="signal:${k}">${v.name} – Abdeckung</option>`).join('')}
          </optgroup>
          <optgroup label="Download-Geschwindigkeit">
            ${Object.entries(ISPS).map(([k, v]) => `<option value="download:${k}">${v.name} – Download</option>`).join('')}
          </optgroup>
        </select>
        <div class="more" hidden>
          <label>Deckkraft <input class="op" type="range" min="0.15" max="1" step="0.05"></label>
          <div class="lg"></div>
        </div>`;
      L.DomEvent.disableClickPropagation(d);
      L.DomEvent.disableScrollPropagation(d);
      const sel = d.querySelector('.sel'), op = d.querySelector('.op');
      sel.value = saved.sel; op.value = saved.op;

      function apply() {
        if (tiles) { map.removeLayer(tiles); tiles = null; }
        const v = sel.value;
        d.querySelector('.more').hidden = v === 'off';
        localStorage.setItem(KEY, JSON.stringify({ sel: v, op: +op.value }));
        if (v === 'off') return;
        const [kind, isp] = v.split(':');
        tiles = L.tileLayer(`https://app.nperf.com/${kind}-${ISPS[isp].id}-{z}-{x}-{y}.webp`, {
          maxNativeZoom: 16, maxZoom: 19, minZoom: 3, opacity: +op.value,
          attribution: 'Abdeckung © <a href="https://www.nperf.com/de/map/CH/-/-/signal">nPerf</a>',
        });
        // unter den eigenen Messpunkten (overlayPane), aber über der Grundkarte
        tiles.addTo(map);
        tiles.setZIndex(5);
        d.querySelector('.lg').innerHTML = LEGEND[kind]
          .map(([c, t]) => `<span style="background:${c}"></span>${t}`).join(' ');
      }
      sel.onchange = apply;
      op.oninput = () => { tiles?.setOpacity(+op.value); localStorage.setItem(KEY, JSON.stringify({ sel: sel.value, op: +op.value })); };
      apply();
      return d;
    };
    ctl.addTo(map);
  };
})();
