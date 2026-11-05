# Prüfbericht · Statistikbearbeitung und Halbierer-Ergebnisse

## 5. November 2026 · Aktueller Prüfstand

135 gezielte Berechnungs- und Datenmodellprüfungen sind bestanden: 67 für die Rollenwertung und 68 für die Statistikeinträge und Anpassungen. Zusätzlich sind 207 Browserprüfungen bestanden: 83 für die Statistikverwaltung und Integration, 75 bestehende Funktionsprüfungen, 20 gezielte Prüfungen der endgültigen Darstellung und 3er-Eingabe sowie 29 Offline- und Aktualisierungsprüfungen. Syntaxprüfungen bestanden; keine JavaScript-Laufzeit- oder Konsolenfehler. Frühere Prüfzahlen unten gehören ausdrücklich zur damaligen Fassung.

| Bereich | Geprüftes oder noch zu prüfendes Verhalten | Status |
| --- | --- | --- |
| Halbierer gegen Ansager | Gewonnene Ansage ergibt verlorene Halbiererrolle und umgekehrt, auch im selben Team; persönliche Punkte, Quoten und Ranglisten stimmen überein. | 67 gezielte Berechnungsprüfungen bestanden |
| Tatsächliche Werte | Schnapser 3, halbiertes Land 5, Restpunkte 2, explizite Werte und tatsächliche 0 bleiben erhalten. | Im Berechnungslauf bestanden |
| Selbsthalbierung | Gesamtbilanz verwendet einmal die Ansage; separate Halbiererrolle bleibt gegensätzlich. | Im Berechnungslauf bestanden |
| Unbekannter Ansager | Halbierer wird gezählt, aber ohne erfundene Quote oder persönliche Plus-/Minuspunkte. | Im Berechnungslauf bestanden |
| Individuelle 3er-Abzüge | Gültige eigene Gewinnerwerte aus der gespeicherten Zuordnung haben Vorrang; ungültige Werte fallen zurück, Verlierereinsatz bleibt unverändert. | Im Berechnungslauf bestanden |
| Fleck und Doppelfleck | Beide Rollen folgen weiterhin der Teamwertung. | Im Berechnungslauf bestanden |
| Statistik-Datenmodell | Manuelle Einträge, Overrides, Ausschluss und Wiederherstellung, unveränderte Originale, gültige Werte und 3er-Zuordnungen. | 68 gezielte Datenprüfungen bestanden |
| Statistikverwaltung | Ergänzen, Suchen, Bearbeiten, Ausschließen, Wiederaufnehmen, Zurücksetzen und Löschen manueller Einträge. | Bestanden |
| Unveränderte Spiele | Originalrunden, Spielstände, Partieresultate und Bommerl bleiben von Statistikänderungen unberührt. | Bestanden |
| CSV und JSON | Wirksame Korrekturen, manuelle und ausgeschlossene Einträge, Rollenbilanzen und Statistikanpassungen im Backup. | Bestanden |
| Importfehler | Bei fehlgeschlagenem Speichern bleiben bisherige Daten aktiv. | Bestanden |
| Dialog und Darstellung | Formularprüfung, Fokus, Tastatur, mobile Bedienung und lesbare Hinweise. | Bestanden |
| Offline und Aktualisierung | Vollständiger Cache v27-20261105 mit 18 Ressourcen, erhaltene Daten und Rollenwerte. | 29 Prüfungen bestanden |

Die Berechnungstests prüfen auch das sichere Verhalten bei ungültigen Zuordnungen, unbekannten Ergebnissen, fehlerhaften Punktewerten, geerbten statt eigenen Map-Einträgen und normalen Runden ohne persönliche Punkte. Eingabedaten werden nicht verändert. Sichtbare Hinweise erläutern das Halbierer-Gegenergebnis; die Rundensiegquote bleibt vom Rollen-Ergebnis getrennt.

Der breite Browserlauf umfasst Statistikkorrekturen und manuelle Ergänzungen, Suche und Filter, Rollenänderungen, Ausschluss und Rücksetzen, CSV und JSON-Backups sowie Fehler beim Speichern und Importieren. Die gespielten Originalrunden, laufende Partie und Bommerl bleiben erhalten. Die 75 ursprünglichen Funktionstests ergänzen lediglich die inzwischen erforderlichen Rolleneingaben über einen Testhelfer.

In der endgültigen 3er-Eingabe wird der einzelne Ansager automatisch zugeordnet. Unterschiedliche Gewinnabzüge 2 und 7 ergeben einen tatsächlichen Rundenwert 7 bei getrenntem Regelwert 36. Die Ansagerrolle erhält −7, der Flecker +2 und der Doppelflecker +7. Diese Werte sind auch im CSV geprüft; das Löschen des manuellen Eintrags verändert die aktive Partie nicht.

Alle fünf App-Bereiche wurden bei vier Bildschirmbreiten ohne horizontales Überlaufen geprüft. Die Profil-Schaltflächen sind mindestens 44 × 44 Pixel groß. Die geprüften Hinweis- und Navigationsbeschriftungen erreichen mindestens 4,5:1 Kontrast; die Regelprofil-Beschriftung ist mindestens 12 Pixel groß. Die drei aufgefallenen Darstellungsreste und der Tab-Fokus sind behoben und nachgeprüft. Dialogbedienung, Fokus und Formularprüfung wurden für die beschriebenen Fälle geprüft; eine vollständige WCAG-Konformitätsprüfung wird damit nicht behauptet.

Der lokale Offline-Lauf hat einen tatsächlichen Wechsel von v26 auf v27 über den Aktualisieren-Knopf geprüft. Der Klick verursachte genau einen Neustart; drei Originalrunden, Rollen und Ergebnis blieben erhalten. Alle 18 Ressourcen antworten offline mit 200. Eine frische Installation bei 320 Pixel Breite zeigt keinen falschen Aktualisierungshinweis.

Der Editor wurde außerdem auf 320 Pixel Breite vollständig offline bedient. Ein bestätigter Feldwechsel berechnet Land mit Regelwert 9 als halbierten Wert 5; ein tatsächlicher Abzug von 2 bleibt begrenzt. Die manuelle Runde wird offline gespeichert und übersteht das erneute Laden mit korrekter Anzahl und Ansager +2 sowie Halbierer −2 im selben Team. Tab von Speichern zu Schließen und Shift+Tab zurück sind geprüft. Der Offline-Quelltext entspricht der endgültigen Editorfassung. JavaScript-Laufzeitfehler traten nicht auf.

## Archiv · Fassung vom 21. Oktober 2026

Geprüft am 21. Oktober 2026 lokal in Chromium unter Windows mit eigenen Testdaten. Auf Spielstände eines Handys wurde nicht zugegriffen.

### Prüfergebnis vom 21. Oktober

265 automatisierte Prüfungen sind bestanden: 168 neue fachliche Browserprüfungen, 75 bestehende Funktionsprüfungen und 22 lokale Offline- und Aktualisierungsprüfungen. Die bestehenden Tests ergänzen lediglich die inzwischen erforderlichen Rolleneingaben durch einen Testhelfer. Zusätzliche separate Berechnungstests der neuen persönlichen Punkte sind ebenfalls bestanden. Es traten keine JavaScript-Laufzeit- oder Konsolenfehler auf.

| Prüffeld | Erwartetes Verhalten | Status |
| --- | --- | --- |
| Persönliche Rollen | Nur ausdrücklich erfasste Ansager, Flecker, Doppelflecker und Halbierer erhalten persönliche Plus-/Minuspunkte; passive Partner bleiben bei 0. | Bestanden |
| Normales Grundspiel | Persönliche Punkte bleiben für alle Spieler 0; verändertes Normal mit einer erfassten Rolle wird passend ausgewertet. | Bestanden |
| Restpunkte zu zweit/viert | Bei 2 Restpunkten zählt ein tatsächlicher Gewinnabzug von 2 als +2 bzw. −2 für die erfasste Rolle; geprüft auch vor Bommerl-Neustart und am Partieende. | Bestanden |
| Drei Spieler | Gewinnerrollen erhalten den eigenen tatsächlichen Abzug; Verliererrollen den größten einzelnen Gewinnerabzug als Einsatz, keine Summe. | Bestanden |
| Aufwärtszählende Regeln | Der tatsächliche Punktegewinn bis zur Zielgrenze wird passend ausgewertet. | Bestanden |
| Mehrere eigene Rollen | Ansager und Halbierer derselben Person erzeugen insgesamt keine doppelten persönlichen Punkte; Halbierung, Rundung und Begrenzung sind geprüft. | Bestanden |
| Gespeicherte Runden | Zuordnungen und zuverlässige Punktestände werden ausgewertet; ohne rekonstruierbaren Abzug dient der vorhandene Rundenwert als Rückfall. Fehlende Rollen werden nicht geraten. | Bestanden |
| Profile und Ranglisten | Persönliche Bilanz und Rollenauswertungen verwenden dieselben neuen Regeln; Rollenteilmengen werden nicht zusätzlich addiert. | Bestanden |
| Verlauf und CSV | Regelwert und effektiver Abzug bleiben getrennt erkennbar, auch für die individuellen Abzüge bei drei Spielern. | Bestanden |
| Speichern und Eingabeschutz | Schreib-/Rücklesefehler rollen die Eingabe nicht als Erfolg weiter; erneuter Versuch, schnelle geänderte Folgerunden und Doppeltipps sind geprüft. | Bestanden |
| Offline und Aktualisierung | Alle 15 Ressourcen im Cache v26-20261021, kein ungefragter Neustart, Aktualisierung per Klick und erhaltene Daten nach Offline-Neuladen. | 22 Prüfungen bestanden |

### Bestätigte fachliche Fälle

Bei einem doppelt gefleckten Land mit 2 verbleibenden Punkten bleibt der rechnerische Regelwert getrennt gespeichert; die persönliche Auswertung verwendet nur den tatsächlichen Abzug von 2. Das wurde vor einem Bommerl-Neustart und für die letzte Gewinnrunde geprüft. Zu dritt wurden unterschiedliche tatsächliche Gewinnerabzüge von 2 und 7 nachgestellt: Die jeweilige Gewinnerrolle erhält ihren eigenen Abzug, eine Verliererrolle höchstens 7 als verlorenen Einsatz, keine Summe von 9.

Reines Normal und nicht persönlich zugeordnete Partner ergeben keine persönlichen Punkte. Eigene Rollen bei verändertem Normal, Halbierung mit Aufrundung und Begrenzung sowie dieselbe Person als Ansager und Halbierer sind geprüft. Die ursprüngliche Spielertabelle, die Profile, die einzelnen Spielarten und die Ranglisten stimmen überein. Historische Punktestände, unbekannte Rollen, die CSV-Ausgabe und aufwärtszählende Regeln sind abgedeckt.

Auch bei Schreibfehlern und nicht bestätigtem Rücklesen bleiben Spielstand, Verlauf und Eingabe erhalten; ein unmittelbarer neuer Versuch speichert genau einmal. Das gilt ebenfalls beim Bommerl-Neustart und am Partieende. Die mobilen Ansichten mit 320, 390 und 768 Pixel Breite zeigen kein horizontales Überlaufen.

### Bestätigte Offline- und Aktualisierungsprüfung

Auf einem lokalen Testserver wurde zunächst die unveränderte Fassung v25 aus dem vorhandenen ZIP geladen. Drei eigene gespeicherte Runden mit Rollen und Punkteständen wurden anschließend über den tatsächlichen Aktualisieren-Knopf auf v26 übernommen. Spieler, Rollen, Originalwerte und Punktestände blieben erhalten; der Klick löste genau einen Neustart aus. Vor dem Klick wurde weiterhin die vollständige alte Fassung verwendet.

Die übernommenen Testfälle enthalten eine Doppelfleck-Runde mit 2 tatsächlichen Restpunkten, eine halbierte Runde mit 5 tatsächlichen Punkten und derselben Person als Ansager und Halbierer sowie eine normale Runde ohne persönliche Punkte. Die persönlichen Bilanzen lauten dabei +7, +2, −2 und 0; die passive vierte Person erhält keine Punkte. Das geöffnete Spielerprofil zeigt die erwartete persönliche Bilanz +7/0/7. Diese Werte und sämtliche drei Runden bleiben nach einem Offline-Neustart identisch.

Alle 15 Ressourcen werden vollständig aus dem Cache v26-20261021 geladen, einschließlich des unveränderten finalen Statistikquelltexts. Eine zusätzliche frische Installation bei 320 Pixel Breite verursacht keinen ungefragten Neustart und keinen falschen Aktualisierungshinweis; der angelegte Testspieler bleibt offline erhalten. Über beide Durchläufe traten keine JavaScript-Laufzeitfehler auf.

Ein physisches Android-Handy oder iPhone wurde nicht getestet. Die tatsächlich fehlende Runde auf einem anderen Gerät wurde nicht rekonstruiert. Start, Installation und Übernahme per Backup stehen in README.md.
