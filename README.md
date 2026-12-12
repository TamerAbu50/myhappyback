# Schroth-Begleiter

Private iPhone-Web-App für die Schroth-Therapie: Übungen, Trainingsplan mit atmendem Player, Tagebuch mit Kalender, Körperkarte und Verlauf, Arztbericht, Wochenziel mit Abzeichen, Akutmodus, Wissen und KI-Assistent (Claude).
Konzept und Fahrplan: [docs/KONZEPT.md](docs/KONZEPT.md)

## Entwickeln
```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # Ausgabe in dist/
```

## Aufbau
- `src/db` – Datenmodell (Dexie/IndexedDB), Platzhalter-Übungen
- `src/lib/sides.ts` – übersetzt `{T}` / `{L}` / `{T:e}` anhand des Profils in links/rechts
- `src/lib/sync.ts` – automatische Sicherung in ein privates GitHub-Repo, Datei-Backup
- `src/lib/rewards.ts` – Wochenziel, Serie, Abzeichen (Schontage senken das Wochenziel)
- `src/lib/assistant.ts` – Claude-Assistent im Browser, Kontext aus Profil, freigegebenen Übungen und 14 Tagen Tagebuch
- `src/content/wissen.ts` – Wissensartikel
- Design: `DESIGN.md`, Styles in `src/styles/app.css`
- `src/screens` – Bildschirme, `src/components` – UI-Bausteine
- Persönliche Daten stehen nie im Repo. Sie liegen auf dem Gerät und werden unter Mehr → Daten gesichert.

## Auf das iPhone
https://tamerabu50.github.io/myhappyback/ in Safari öffnen → Teilen → „Zum Home-Bildschirm“. Die App immer über dieses Symbol starten.

## Eigener Sicherungsserver (optional)

`server/` enthält einen kleinen Dienst ohne Abhängigkeiten (Node 22, Docker). Die App verschlüsselt alle Daten auf dem iPhone mit einem Schlüssel aus dem Passwort (PBKDF2, AES-GCM), der Server speichert nur verschlüsselte Pakete und die letzten 60 Stände.

```bash
git clone --depth 1 https://github.com/TamerAbu50/myhappyback.git /opt/myhappyback
cd /opt/myhappyback/server && sudo bash install.sh ruecken.deinedomain.de
```

Das Skript prüft DNS, legt `.env` mit Einrichtungscode an, startet den Dienst auf `127.0.0.1:8787` und richtet HTTPS ein (eigener Caddy, wenn Port 80/443 frei sind, sonst Hinweise für den vorhandenen Webserver). Update: `git pull && docker compose up -d --build ruecken`.
