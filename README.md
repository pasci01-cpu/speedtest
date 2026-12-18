# 📡 Netzmesser – Mobilfunk-Speedtest mit Karte

Web-App fürs iPhone, die in regelmässigen Abständen die Datenverbindung misst
(Ping, Download, Upload) und jede Messung mit der GPS-Position speichert.
So sieht man auf einer Karte, wo das Netz (z.B. spusu / Salt) gut oder schlecht ist.

**App:** https://pasci01-cpu.github.io/speedtest/
**Dashboard:** https://pasci01-cpu.github.io/speedtest/dashboard.html

## Installation auf dem iPhone
1. Die App-Adresse in **Safari** öffnen.
2. Teilen-Symbol → **„Zum Home-Bildschirm"**.
3. **WLAN ausschalten** (sonst wird das WLAN gemessen), App öffnen, **Start** tippen, Standort erlauben.

> ⚠️ **Im Hintergrund wird nicht gemessen.** iOS friert Web-Apps ein, sobald sie im Hintergrund sind
> oder der Bildschirm gesperrt ist (auch GPS). Für Messfahrten: App offen lassen, iPhone am Ladekabel,
> *Einstellungen → Anzeige & Helligkeit → Automatische Sperre → Nie*. Nach einer Pause zeigt die App an,
> wie lange nicht gemessen wurde – diese Lücken sind **keine** Funklöcher.

## Cloud-Sicherung (optional)
Messungen werden automatisch (max. 1× pro Minute und beim Verlassen der App) in das **private**
Repo `pasci01-cpu/speedtest-data` geschrieben: `data/<gerät>/<YYYY-MM-DD>.json`.
Das Dashboard am PC liest sie von dort – ohne Export.

1. Token erstellen: https://github.com/settings/personal-access-tokens/new
   - *Repository access*: **Only select repositories** → `speedtest-data`
   - *Permissions → Repository → Contents*: **Read and write**
   - Ablaufdatum nach Wunsch
2. iPhone: App → Einstellungen → *Cloud-Sicherung* → Token einfügen (zeigt „✓ verbunden").
   Bereits vorhandene Messungen werden nachgeliefert.
3. PC: Dashboard → **☁️ Cloud-Token** → denselben Token einfügen. Optional „live" anhaken.

Der Token liegt nur lokal im Browser des jeweiligen Geräts.

## Messmodi
- **Genau (Standard):** 4 parallele Downloads für 6 s (erste Sekunde = TCP-Anlauf wird ignoriert),
  danach 3 s Upload mit wachsender Paketgrösse. Entspricht dem Vorgehen üblicher Speedtests.
  Funkloch = innerhalb des Timeouts kommt kein einziges Byte an.
- **Sparsam:** eine Datei fester Grösse (250 KB–5 MB). Unterschätzt schnelle Verbindungen deutlich.

## Funktionen
**Messen (`index.html`)**
- Messung alle *x* Sekunden, optional nur nach *y* Metern Bewegung (spart Daten)
- Timeouts / keine Verbindung werden als Funkloch (grau) gespeichert
- Live-Karte, Anzeige des Datenverbrauchs, Export als CSV / GeoJSON

**Dashboard (`dashboard.html`)**
- Kennzahlen: Median ↓/↑/Ping, schlechteste 10%, Anteil Ausfälle, Datenverbrauch
- Karte als Raster (Median pro Zelle, 100 m – 1 km), Einzelpunkte oder nur Funklöcher
- Diagramme: Verlauf, Verteilung, nach Tageszeit, nach Bewegung (stehend / zu Fuss / Fahrzeug)
- Liste der schlechtesten Orte (antippen → Zoom)
- Filter nach Zeitraum, GPS-Genauigkeit, Bewegung
- Import von CSV/GeoJSON (z.B. um die Daten am Computer anzuschauen), Demo-Daten

**nPerf-Überlagerung (beide Karten, unten links)**
- Wahlweise nPerf-Netzabdeckung (2G–5G) oder nPerf-Download-Geschwindigkeit
  für **Salt**, **Sunrise** oder **Swisscom** über die eigene Karte legen
- Deckkraft einstellbar, Auswahl wird gespeichert
- Ideal zum Vergleich: Ist ein Funkloch bei allen nPerf-Nutzern auch so – oder nur bei mir?
- Daten © nPerf, nur für den privaten Gebrauch (inoffizielle Einbindung der öffentlichen nPerf-Kacheln)

## Datenverbrauch
Modus *Genau* (6 s ↓ / 3 s ↑, alle 30 s) – abhängig von der Geschwindigkeit:

| Netz | pro Messung | pro Stunde |
|---|---|---|
| 10 / 3 Mbit/s | ~9 MB | ~1 GB |
| 50 / 15 Mbit/s | ~43 MB | ~5 GB |
| 150 / 40 Mbit/s | ~130 MB | ~15 GB |

Modus *Sparsam*: 1 MB + 250 KB alle 60 s ≈ 75 MB/h.

## Technik
- Reines HTML/JS, kein eigener Server: Daten lokal im Browser (`localStorage`), optional Kopie im privaten GitHub-Repo
- Messserver: Cloudflare Speedtest (`speed.cloudflare.com`)
- Karte: Leaflet + OpenStreetMap (+ optional nPerf-Kacheln), Diagramme: Chart.js
- Download-Rate wird ab dem ersten empfangenen Byte gemessen (Latenz ist separat im Ping)
