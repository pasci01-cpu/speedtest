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

> iOS hält Web-Apps an, sobald sie im Hintergrund sind oder der Bildschirm gesperrt wird.
> Für Messfahrten das iPhone also mit eingeschaltetem Bildschirm in die Halterung stecken
> (die App verhindert das automatische Sperren).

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
| Download-Grösse | Intervall | ca. pro Stunde |
|---|---|---|
| 250 KB + 250 KB Upload | 60 s | ~30 MB |
| 1 MB + 250 KB Upload | 60 s | ~75 MB |
| 5 MB + 1 MB Upload | 60 s | ~360 MB |

## Technik
- Reines HTML/JS, kein Server: Daten bleiben lokal im Browser (`localStorage`) auf dem Gerät
- Messserver: Cloudflare Speedtest (`speed.cloudflare.com`)
- Karte: Leaflet + OpenStreetMap (+ optional nPerf-Kacheln), Diagramme: Chart.js
- Download-Rate wird ab dem ersten empfangenen Byte gemessen (Latenz ist separat im Ping)
