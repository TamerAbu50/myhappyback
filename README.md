# Schroth-Begleiter

Private iPhone-Web-App für die Schroth-Therapie: Übungen, Trainingsplan mit Player, Tagebuch, Akutmodus, später KI-Assistent.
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
- `src/screens` – Bildschirme, `src/components` – UI-Bausteine
- Persönliche Daten stehen nie im Repo. Sie liegen auf dem Gerät und werden unter Mehr → Daten gesichert.

## Auf das iPhone
https://tamerabu50.github.io/myhappyback/ in Safari öffnen → Teilen → „Zum Home-Bildschirm“. Die App immer über dieses Symbol starten.
