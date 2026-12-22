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

## Funktionen
**Messen (`index.html`)**
- Messung im eingestellten Intervall (Standard 60 s), optional nur nach x Metern Bewegung
- Timeouts / keine Verbindung werden als Funkloch (grau) gespeichert
- Live-Karte, Datenverbrauch, Tageslimit, Export als CSV / GeoJSON, automatische Cloud-Sicherung

**Dashboard (`dashboard.html`)**
- Kennzahlen: Ø/Median ↓/↑/Ping, schlechteste 10 %, Anteil Ausfälle, Datenverbrauch
- Karte als Raster (Median pro Zelle), Einzelpunkte oder nur Funklöcher
- Diagramme: Verlauf, Verteilung, nach Tageszeit, nach Bewegung
- Liste der schlechtesten Orte, Filter nach Zeitraum / GPS-Genauigkeit / Bewegung / Quelle
- Import von CSV/GeoJSON, Demo-Daten, „live"-Aktualisierung jede Minute

**Fahrten (im Dashboard)**
- Messungen werden automatisch in Fahrten aufgeteilt (neue Fahrt nach Pause > 10 min, einstellbar)
- Liste: Start → Ziel (Ortsnamen via OpenStreetMap), Dauer, km, Ø/Median ↓ und ↑,
  Anzahl und Dauer der Funklöcher, Qualitätsbalken (gut / < 5 Mbit/s / Funkloch)
- Detailansicht: Kennzahlen, Streckenprofil (Download entlang der km), Funklöcher mit Ort,
  Dauer und Länge; Karte zeigt die Strecke farbig mit nummerierten Funklöchern
- Funkloch = aufeinanderfolgende Messungen mit Ausfall oder < 1 Mbit/s
- **Zusatz pro Fahrt** (z.B. „Wohnzimmer", „Küche"): „＋ Zusatz" neben der Strecke; wird in `notes.json`
  im Daten-Repo gespeichert und ist so auf allen Geräten sichtbar

**nPerf-Überlagerung (beide Karten, unten links)**
- nPerf-Netzabdeckung (2G–5G) oder -Download für Salt, Sunrise oder Swisscom über die Karte legen
- Daten © nPerf, nur privat (inoffizielle Einbindung der öffentlichen nPerf-Kacheln)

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

## Messung & Datenbudget
Gemessen wird wie bei üblichen Speedtests: 4 parallele Downloads (max. 6 s), danach Upload (max. 3 s).
Jede Messung endet, sobald **das Zeitlimit oder das Datenbudget** erreicht ist:

| Budget | max. ↓ / ↑ pro Messung | bei 10 Mbit/s | bei 250 Mbit/s (5G) |
|---|---|---|---|
| Minimal | 2.5 MB / 0.5 MB | ~3 MB | 3 MB |
| Wenig | 10 MB / 2 MB | ~8 MB | 12 MB |
| **Mittel** (Standard) | 25 MB / 5 MB | ~8 MB | 30 MB |
| Viel | 60 MB / 15 MB | ~8 MB | 75 MB |
| Unbegrenzt | nur Zeitlimit | ~8 MB | ~200 MB |

Gekappt wird also nur bei schnellem Netz – dort, wo es langsam ist, läuft die Messung die volle Zeit.
Dazu Intervall (15 s – 5 min, Standard **60 s**) und optional ein **Tageslimit** (1–20 GB). Die App zeigt den tatsächlichen
Durchschnittsverbrauch der letzten Messungen an.

- Download: Die Anlaufphase (erste Sekunde bzw. erste 20 % des Budgets) wird nicht gewertet.
- Upload: Es zählen nur vom Server bestätigte Blöcke (Fortschrittsanzeigen sind wegen Puffern im
  Betriebssystem unbrauchbar), Blockgrösse passt sich an, Latenz wird abgezogen.
- Validiert gegen einen lokalen Testserver mit fixer Bandbreite (40/12 Mbit/s):
  Download 40.0, Upload 12.3–12.8 (Minimal: ~15, d.h. Upload dort ca. 30 % zu hoch).
- Funkloch = innerhalb des Timeouts kommt kein einziges Byte an.

## GPS-Genauigkeit
Vor jeder Messung holt die App eine frische Ortung. Zeigt sie ± mehrere 100 m bis km und keine
Geschwindigkeit, ortet das iPhone über Mobilfunk statt GPS – typisch **im Zug** (Metallscheiben
schirmen GPS ab) oder in Gebäuden. Tipps:
- iPhone ans Fenster legen
- WLAN nur im **Kontrollzentrum** ausschalten: trennt die Verbindung, WLAN-Ortung bleibt aktiv
- Ohne GPS-Geschwindigkeit schätzt die App das Tempo aus den Positionen (Dashboard: „geschätzt")

## Technik
- Reines HTML/JS, kein eigener Server: Daten lokal im Browser (`localStorage`), optional Kopie im privaten GitHub-Repo
- Messserver: Cloudflare Speedtest (`speed.cloudflare.com`)
- Karte: Leaflet + OpenStreetMap (+ optional nPerf-Kacheln), Diagramme: Chart.js
- Download-Rate wird ab dem ersten empfangenen Byte gemessen (Latenz ist separat im Ping)
