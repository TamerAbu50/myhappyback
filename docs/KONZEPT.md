# Schroth-Begleiter – Konzept & Fahrplan

Stand: 12.12.2026 · privat, eine Nutzerin, iPhone

## 1. Ziel

Ein Alltagsbegleiter für die Schroth-Therapie zu Hause. Ihre individuellen Übungen aus dem Therapiebuch der Klinik werden nachschlagbar, auf Trainingstage verteilt und im Player geführt geturnt. Dazu kommen ein Tagebuch für das Befinden, ein Akutmodus für Schmerzsituationen und ein KI-Assistent, der ihr Profil und ihren Verlauf kennt.

Erfolg heißt: Sie übt regelmäßiger, hat weniger Schmerztage, und Arzt und Physio können den Verlauf lesen.

## 2. Leitprinzipien

1. **Seitenrichtig vor allem anderen.** Übungen werden in *konvex/konkav* gespeichert. Ihr Profil (T-Seite, L-Seite) übersetzt das automatisch in *links/rechts*.
2. **Das Therapiebuch ist die Quelle.** Empfohlen wird nur, was die Klinik oder die Therapeutin freigegeben hat, auch vom KI-Assistenten.
3. **Red Flags zuerst.** Im Akutmodus kommt vor jedem Tipp ein fester Sicherheits-Check.
4. **Privat by design.** Persönliche Daten stehen nie im Code (das Repo ist öffentlich). Sie liegen auf dem iPhone und werden automatisch in ein eigenes privates Daten-Repo gesichert. Kein Server, kein Tracking.
5. **Bedienbar mit Schmerzen und aus 2 m Abstand.** Große Ziele, wenig Text im Training.

## 3. Module

| Modul | Kern |
|---|---|
| Profil | Krümmungsmuster je Abschnitt, Schroth-Typ, Cobb-Winkel, Hilfsmittel, Hinweise und Kontraindikationen |
| Bibliothek | Übungen aus dem Therapiebuch: Kategorie, Ausgangsstellung, Schritte (konvex/konkav), Atemkommando, Haltedauer, Wiederholungen, Hilfsmittel, Fehlerbilder, Bild, Freigabe-Status |
| Eigene Übungen | Gleiches Datenmodell, mit eigenem Foto |
| Trainingsplan | Mehrere Pläne, Wochentage, Reihenfolge, Dosierung je Übung |
| Player | Schritt für Schritt, Timer für Halten und Pause, Atemzähler, später Sprachansagen (ElevenLabs) |
| Tagebuch | 4 Stufen (gut, okay, mäßig, schlecht), optional Schmerz 0–10, Körperstelle, Tags, Notiz. Trainings werden automatisch verknüpft |
| Verlauf | Kalender, Zusammenhang Training ↔ Befinden, PDF-Export für Arzt und Physio |
| Akutmodus | Red-Flag-Check → persönliche Sofortmaßnahmen (Wärme, TENS, Lagerung, Atmung) → KI |
| Wissen | Skoliose und Schroth-Prinzipien, Alltag, Anleitung für das TENS-Gerät, Fragen für den Arzt |
| KI-Assistent | Claude, kennt Profil und die letzten 14 Tage Tagebuch, schlägt nur freigegebene Übungen vor, ändert nichts ohne Bestätigung |
| Einstellungen | API-Key (nur lokal), Backup/Wiederherstellen, Kalender-Export für Erinnerungen |

## 4. Technik

- **PWA:** Vite + React + TypeScript, über Safari zum Homescreen hinzugefügt, offline nutzbar
- **Daten:** IndexedDB (Dexie) auf dem Gerät, dauerhaft angefordert (`navigator.storage.persist`)
- **Sicherung:** automatisch wenige Sekunden nach jeder Änderung in ein privates GitHub-Repo (`data.json` + `media/`), jede Sicherung ein Commit. Zusätzlich manuell als Datei nach iCloud Drive. Hinweis auf „Heute“, wenn 7 Tage nicht gesichert wurde
- **Hosting:** GitHub Pages (statisch, kostenlos)
- **KI:** Claude API direkt aus der App, der Key liegt nur auf dem iPhone, abgesichert über ein Monatslimit in der Anthropic-Console
- **Erinnerungen:** Trainingstage und Tagebuch-Abfrage als Kalendertermine (.ics) statt Push
- **Bilder:** Fotos aus dem Therapiebuch (privat importiert), eigene Fotos je Übung

Wichtig für iOS: Die App immer vom Homescreen starten. Daten einer Website, die nur im Safari-Tab läuft, kann iOS nach einigen Wochen ohne Nutzung löschen.

## 5. Fahrplan

| Phase | Inhalt | Ergebnis |
|---|---|---|
| **0 · Grundlage** | Projekt, Design-System, Datenmodell, Navigation, Profil, Platzhalter-Übungen | ✓ erledigt |
| **1 · Training** | Therapiebuch übertragen, Bibliothek, eigene Übungen, Trainingsplan, Player | ✓ weitgehend: Therapiebuch per privatem Paket, eigene Übungen mit Foto, Player mit Atemzügen |
| **2 · Tagebuch** | Smiley-Abfrage, Schmerz, Körperkarte, Kalender, Verlauf mit Zusammenhängen, Arztbericht | ✓ erledigt (Kalender-Erinnerungen bleiben in den Einstellungen) |
| **3 · Sicherheit & KI** | Akutmodus, Wissen, KI-Assistent | ✓ erledigt: Assistent mit Claude, Wissensartikel, Akutmodus verknüpft |
| **Design 2027** | Atem-Orb hell, Wochenziel, Abzeichen, Feier nach dem Training | ✓ erledigt |
| **4 · Feinschliff** | Sprachansagen | Vollständige App |

## 6. Was noch gebraucht wird

- [x] Therapiebuch und Befund (Röntgenbilder vorerst nicht nötig)
- [x] GitHub-Repo für Code und Hosting
- [x] Privates Daten-Repo + Token für die automatische Sicherung
- [ ] Anthropic-API-Key mit Ausgabenlimit (ab Phase 3)
- [x] Entlastungslagerung geklärt

## 7. Fachliche Hinweise

Persönliche medizinische Notizen liegen bewusst nicht im Repo, sondern in `private/NOTIZEN.md` (nicht eingecheckt).
