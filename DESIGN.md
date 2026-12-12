# Design

Standard einer iOS-Gesundheits-App (Maßstab: Apple Health/Fitness), umgesetzt als Web-App.

## Grundsätze
- Systemschrift (`-apple-system`), Large Titles 34/41, Abschnittstitel 22/28, Text 17/22, Fußnoten 13/18
- Gruppierte Inset-Listen auf `--bg` (systemGroupedBackground), Radius 12, Haarlinien 0.5 px
- Ein Markenakzent: Salbeigrün `--accent` (#3f7350 hell, #86c096 dunkel)
- Farben mit Bedeutung: `--danger` für Akut/Notruf, `--warn` für Platzhalter/Hinweise, `--mood-1…4` nur für die Tagebuchstufen
- Hell/dunkel folgt der Systemeinstellung
- Icons: eigene Linien-Icons, 24er Raster, Strich 1.8 (`src/components/Icon.tsx`); Gesichter als SVG (`Face.tsx`)
- Bewegung: einzig der Large Title, der beim Scrollen in die durchscheinende Nav-Bar wandert; `prefers-reduced-motion` wird respektiert
- Player: Bedienung aus 1–2 m, Timer 96 px, Knöpfe 64 px hoch

## Tokens
Alle in `src/styles/app.css` unter `:root`.
