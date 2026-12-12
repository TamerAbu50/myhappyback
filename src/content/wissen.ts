/**
 * Allgemeines Wissen, bewusst vorsichtig formuliert. Keine persönlichen Befunde:
 * Seiten und Werte kommen nur aus dem Profil auf dem Gerät.
 */
export interface Article {
  slug: string
  title: string
  sub: string
  icon: string
  lead: string
  sections: { h: string; p?: string[]; ul?: string[] }[]
}

export const ARTICLES: Article[] = [
  {
    slug: 'skoliose', title: 'Was ist Skoliose?', sub: 'Krümmung, Drehung, Cobb-Winkel', icon: 'spine',
    lead: 'Bei einer Skoliose ist die Wirbelsäule seitlich gekrümmt und zugleich in sich verdreht. Deshalb sieht man sie nicht nur als Bogen, sondern auch an Rippen und Taille.',
    sections: [
      { h: 'Krümmung und Drehung', p: ['Die Wirbel drehen sich zur Außenseite des Bogens. Auf dieser Seite schieben sie die Rippen nach hinten, es entsteht ein Rippenberg. Gegenüber sinkt der Brustkorb ein (Rippental). Im Lendenbereich zeigt sich das als Lendenwulst.', 'Meist gibt es mehr als einen Bogen: einen im Brustbereich und einen gegenläufigen im Lendenbereich. Der Körper gleicht so das Gleichgewicht aus.'] },
      { h: 'Der Cobb-Winkel', p: ['Auf dem Röntgenbild misst die Ärztin oder der Arzt den Winkel zwischen den am stärksten geneigten Wirbeln eines Bogens. Ab etwa 10 Grad spricht man von Skoliose. Messungen schwanken um einige Grad, kleine Unterschiede zwischen zwei Bildern sind deshalb normal.'] },
      { h: 'Im Erwachsenenalter', p: ['Nach dem Wachstum verändern sich die meisten Krümmungen nur noch langsam. Wie oft kontrolliert wird, entscheidet die behandelnde Ärztin. Bei Erwachsenen geht es beim Training vor allem um weniger Schmerzen, mehr Kraft und eine aufrechtere Haltung im Alltag.'] },
    ],
  },
  {
    slug: 'schroth', title: 'Die Schroth-Methode', sub: 'Aufrichten, entdrehen, atmen, halten', icon: 'lungs',
    lead: 'Die Methode geht auf Katharina Schroth zurück. Sie verbindet gezielte Haltungskorrektur mit einer besonderen Atemtechnik und wird in der Therapie für die eigene Krümmung angepasst.',
    sections: [
      { h: 'Die vier Schritte', ul: [
        'Aufrichten: die Wirbelsäule in die Länge ziehen, als würde man nach oben wachsen.',
        'Verschieben und Entdrehen: die Körperabschnitte (Becken, Lende, Brustkorb, Schultern) gegen die Krümmung ordnen.',
        'Drehwinkelatmung: gezielt in die eingesunkenen Bereiche einatmen, damit sich das Rippental weitet.',
        'Spannung halten: die Korrektur beim Ausatmen mit Muskelspannung sichern und über mehrere Atemzüge halten.',
      ] },
      { h: 'Dosierung lesen', p: ['Angaben wie „5 × 6“ bedeuten 5 Wiederholungen mit je 6 Atemzügen in der Korrektur. Die App zählt die Atemzüge im Takt mit. Die Dauer eines Atemzugs stellst du unter Daten & Einstellungen ein.'] },
      { h: 'Worauf es ankommt', ul: [
        'Qualität vor Menge: lieber wenige saubere Wiederholungen.',
        'Ein Spiegel hilft, die Korrektur zu sehen.',
        'Regelmäßig ist wichtiger als lang. Kurze Einheiten an mehreren Tagen wirken besser als eine lange.',
        'Übungen nur so ausführen, wie sie in der Therapie gezeigt wurden. Neue Übungen vorher mit der Therapeutin absprechen.',
      ] },
    ],
  },
  {
    slug: 'alltag', title: 'Alltag mit Skoliose', sub: 'Sitzen, Stehen, Schlafen, Tragen, Sport', icon: 'leaf',
    lead: 'Die Stunden außerhalb des Trainings zählen mit. Kleine Gewohnheiten nehmen Druck von der Wirbelsäule.',
    sections: [
      { h: 'Sitzen und Stehen', ul: [
        'Beide Sitzbeinhöcker gleichmäßig belasten, nicht in eine Hüfte sinken.',
        'Alle 30 bis 45 Minuten kurz aufstehen und sich aufrichten.',
        'Im Stehen das Gewicht auf beide Beine verteilen, nicht dauerhaft auf einem Bein hängen.',
        'Korrekturhaltung im Alltag einbauen, zum Beispiel an jeder roten Ampel oder beim Zähneputzen.',
      ] },
      { h: 'Schlafen', p: ['Eine Lagerung mit kleinen Kissen kann entlasten. Welche Seite und wo die Kissen liegen, legt am besten die Therapeutin fest. In der App steht deine Entlastungshaltung unter Mein Rücken.'] },
      { h: 'Tragen', ul: ['Lasten auf beide Seiten verteilen oder einen Rucksack mit beiden Trägern nutzen.', 'Schwere Dinge nah am Körper tragen.'] },
      { h: 'Sport', p: ['Bewegung ist ausdrücklich erwünscht. Schwimmen, Walking, Radfahren, Yoga oder Pilates passen oft gut. Bei Sportarten mit starken Drehungen oder Stößen lohnt eine kurze Rücksprache, wie du sie rückenfreundlich machst.'] },
    ],
  },
  {
    slug: 'tens', title: 'TENS und Wärme', sub: 'Programme, Elektroden, Sicherheit', icon: 'bolt',
    lead: 'TENS lindert Schmerzen über sanfte Stromimpulse durch die Haut. Es ersetzt kein Training, kann aber an schlechten Tagen helfen, wieder in Bewegung zu kommen.',
    sections: [
      { h: 'TENS oder EMS?', p: ['TENS-Programme sind für Schmerz gedacht und erzeugen ein Kribbeln. EMS-Programme lassen Muskeln anspannen und dienen der Kräftigung. Bei Schmerzen das TENS-Programm wählen.'] },
      { h: 'Elektroden richtig setzen', ul: [
        'Auf den verspannten Muskel neben der Wirbelsäule, nicht direkt auf Knochen.',
        'Nur auf gesunde, saubere und trockene Haut.',
        'Nie am Hals, im Gesicht, auf der Brust im Herzbereich oder quer durch den Oberkörper.',
        'Stärke so wählen, dass es deutlich kribbelt, aber nicht weh tut. 20 bis 30 Minuten reichen.',
      ] },
      { h: 'Nicht verwenden', ul: [
        'Mit Herzschrittmacher oder anderen elektronischen Implantaten.',
        'In der Schwangerschaft nur nach ärztlicher Rücksprache.',
        'Beim Autofahren, im Schlaf oder im Wasser.',
      ] },
      { h: 'Wärme', p: ['Wärme lockert verspannte Muskeln. 15 bis 20 Minuten, nie heiß direkt auf die Haut und nicht bei frischen Verletzungen oder Entzündungen. Die Haut danach kurz ansehen.'] },
    ],
  },
  {
    slug: 'arzt', title: 'Fragen für den Arzttermin', sub: 'Vorbereiten, mitnehmen, nachfragen', icon: 'chat',
    lead: 'Mit einer kurzen Vorbereitung bleibt im Termin mehr Zeit für das, was dir wichtig ist.',
    sections: [
      { h: 'Mitnehmen', ul: ['Den Bericht aus dieser App (Tagebuch, Verlauf, Bericht).', 'Frühere Röntgenbilder oder Befunde, falls vorhanden.', 'Eine Liste deiner Medikamente und Hilfsmittel.'] },
      { h: 'Gute Fragen', ul: [
        'Hat sich die Krümmung seit der letzten Aufnahme verändert? Wann ist die nächste Kontrolle sinnvoll?',
        'Welche Übungen passen gerade, welche sollte ich an Schmerztagen weglassen?',
        'Welche Physikalische Therapie ist für mich geeignet? Gibt es Behandlungen, die ich wegen eines Implantats meiden sollte (zum Beispiel Kurzwelle)?',
        'Ab welchen Beschwerden soll ich mich früher melden?',
        'Kommt eine Reha oder ein Intensivprogramm in Frage?',
      ] },
    ],
  },
  {
    slug: 'warnzeichen', title: 'Wann ärztlich abklären?', sub: 'Warnzeichen, die nicht warten sollten', icon: 'alert',
    lead: 'Die meisten Rückenschmerzen bei Skoliose sind muskulär und bessern sich. Einige Anzeichen gehören aber schnell in ärztliche Hände.',
    sections: [
      { h: 'Sofort Notruf 112', ul: ['Druck oder Enge in der Brust, Atemnot oder Ausstrahlung in Arm, Kiefer oder Oberbauch.', 'Taubheit im Gesäß- oder Genitalbereich oder neue Probleme beim Wasserlassen oder Stuhlgang.'] },
      { h: 'Noch am selben Tag', ul: ['Neue Taubheit, Kribbeln oder Schwäche in Armen oder Beinen.', 'Fieber oder starkes Krankheitsgefühl mit Rückenschmerz.', 'Schmerz nach einem Sturz oder Unfall.'] },
      { h: 'In den nächsten Tagen', ul: ['Schmerz, der stetig zunimmt oder nachts in Ruhe stark bleibt.', 'Schmerz, der sich deutlich anders anfühlt als sonst.'] },
      { h: 'Hilfe außerhalb der Sprechzeiten', p: ['Ärztlicher Bereitschaftsdienst: 116 117. Notruf: 112. Der Sicherheits-Check unter „Ich habe gerade Schmerzen“ führt dich durch diese Fragen.'] },
    ],
  },
]
