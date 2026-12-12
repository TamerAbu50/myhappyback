# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Installierbare PWA (Homescreen auf iPhone/Safari), Vite + React + TypeScript. Daten ausschließlich lokal auf dem Gerät (IndexedDB), Backup als Datei. Hosting statisch über GitHub Pages. KI über Claude API direkt aus dem Client, API-Key nur lokal auf dem Gerät gespeichert, abgesichert über Ausgabenlimit. Kein eigener Server. Erinnerungen über exportierte Kalendertermine (.ics) statt Web Push.

## Users

Eine einzige Nutzerin: Erwachsene mit Skoliose, erfahren mit Schroth-Therapie. Befund, Seiten und Übungen kommen nicht aus dem Code, sondern per privatem Import in die App. Nutzt die App täglich auf dem iPhone, zu Hause neben Sprossenwand oder Matte, teils mit akuten Schmerzen. Privat, keine weiteren Nutzer.

## Product Purpose

Alltagsbegleiter für die Schroth-Therapie zu Hause: individuelle Übungen aus dem Klinik-Therapiebuch nachschlagen, auf Trainingstage verteilen, geführt durchturnen, Befinden dokumentieren und bei akuten Schmerzen sicher reagieren. Erfolg: regelmäßiges Üben, weniger Schmerztage, ein Verlauf, den Arzt und Physio lesen können.

## Positioning

Übungen werden in konvex/konkav gespeichert und über das persönliche Krümmungsprofil in links/rechts übersetzt. Nur von der Klinik/Therapeutin freigegebene Übungen werden empfohlen, auch vom KI-Assistenten.

## Operating Context

Training auf der Matte, an der Sprossenwand, auf Hocker oder Pezziball; das iPhone liegt oder lehnt in 1–2 m Entfernung, Hände sind beschäftigt. Hilfsmittel vorhanden: Sprossenwand, Hüftholz, Streckstäbe, Reissäckchen, Pezziball, Hocker, Massagebälle, 3D-Drucker. TENS-Gerät mit Wärmefunktion. Tagebuch abends, Akutmodus in Schmerzsituationen.

## Capabilities and Constraints

- Bibliothek (Startbestand aus dem Therapiebuch der Schroth-Klinik, noch zu übertragen), eigene Übungen, Trainingsplan mit Wochentagen, Player mit Timer und Atemkommandos (Sprachansagen später, ggf. ElevenLabs)
- Tagebuch mit 4 Smiley-Stufen (gut bis schlecht), optional Schmerz 0–10, Körperstelle, Tags
- Akutmodus: fester Red-Flag-Check vor allen Tipps, dann persönliche Sofortmaßnahmen, dann KI
- KI-Assistent mit Profil und Tagebuch als Kontext, schlägt nur vor, ändert nichts ohne Bestätigung
- Übungsbilder: generierte Illustrationen, je Übung gegen das Therapiebuch geprüft und von der Nutzerin freigegeben
- Keine Diagnosen, kein Ersatz für Arzt oder Therapeutin
- Offen: genaue Übungsliste, Schroth-Typ, Cobb-Winkel (kommen aus dem Therapiebuch/Befund)

## Evidence on Hand

Therapiebuch der Schroth-Klinik mit individuellen Übungen, vollständige Diagnose und Röntgenbilder (werden nachgereicht). Bis dahin sind alle Übungsinhalte Platzhalter und als solche gekennzeichnet.

## Product Principles

1. Sicherheit vor Funktion: Seitenrichtige Anleitung und Red Flags gehen jeder Empfehlung voraus.
2. Ihr Therapiebuch ist die Quelle, nicht das Internet.
3. Bedienbar mit Schmerzen und aus Distanz: große Ziele, wenig Text im Training, nichts Hektisches.
4. Privat by design: alles bleibt auf ihrem Gerät.
5. Dokumentieren in Sekunden, nicht in Minuten.

## Accessibility & Inclusion

Große Touch-Ziele und gut lesbare Schrift aus 1–2 m Abstand im Player; ruhige Bewegung, prefers-reduced-motion respektieren; Bedienung auch mit eingeschränkter Beweglichkeit im Akutfall.

## Brand Commitments

Gewählt am 12.12.2026: der vertraute Standard einer iOS-Gesundheits-App, ohne Ironie und ohne eingeschmuggelte Eigenheiten. Maßstab ist die Verarbeitungsqualität von Apple Health und Apple Fitness: Systemschrift, Large Titles, gruppierte Listen, Tab-Leiste unten, ein ruhiger Akzent in Salbeigrün, Hell- und Dunkelmodus nach Systemeinstellung.
