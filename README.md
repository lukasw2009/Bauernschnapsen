# Bauernschnapsen · Punkte & Partien

Eine für das Handy gestaltete Web-App zum Mitschreiben beim echten Kartenspiel: Spieler, Ansagen, Punkte, Bommerl, Geber, pausierte Partien, Verlauf und Statistiken. Enthalten sind Profile für vier, zwei und drei Spieler sowie eigene Regeln. Die App ist ein Punktezähler; sie verteilt oder spielt keine Karten.

## Loslegen

1. Das ZIP vollständig entpacken. Alle App-Dateien im selben Ordner lassen.
2. Im Ordner mit `index.html` ein Terminal öffnen und mit installiertem Python starten:

   ```powershell
   python -m http.server 8080
   ```

3. Am Computer [http://localhost:8080](http://localhost:8080) öffnen. Das Terminal bleibt währenddessen offen; `Strg+C` beendet den Testserver. Der Python-Testserver ist für lokale Tests vorgesehen. [Python-Dokumentation](https://docs.python.org/3/library/http.server.html)

Zum Testen am Handy können Computer und Handy dasselbe WLAN verwenden. Im Handybrowser `http://<IP-Adresse-des-Computers>:8080` aufrufen. Falls Windows den Zugriff blockiert, den lokalen Server im privaten Netzwerk zulassen. Auf dieser HTTP-WLAN-Adresse kann der Punktezähler getestet werden; Installation und Offlinebetrieb benötigen eine geeignete HTTPS-Adresse.

Für den regulären Einsatz am Handy den gesamten App-Ordner auf einem Webserver mit HTTPS bereitstellen. Dann über die Installationsfunktion des Browsers zum Startbildschirm hinzufügen. Nach einem vollständigen ersten Laden über HTTPS steht die App auch offline zur Verfügung. Die Ausnahme `localhost` gilt jeweils auf dem Gerät selbst. [PWA-Voraussetzungen](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable)

## Neuer Spielzettel

- **2, 3 oder 4 Spieler** wählt das erste passende Profil. Eigene Varianten stehen im Menü „Regelprofil“. Beim Verkleinern der Runde bleiben die ersten Spieler in Sitzreihenfolge ausgewählt.
- **Mit Gästen auffüllen** ergänzt freie Plätze. Gastnamen bleiben in der Spielerliste und werden wiederverwendet. Für getrennte Statistiken am besten eigene Namen eingeben.
- **Auslosen** verteilt die Spieler auf die Teams. Die Sitzreihenfolge bleibt erhalten. Zu zweit werden die Seiten automatisch zugeteilt.
- **Vor dem Eintragen nachfragen** schaltet eine zusätzliche Bestätigung ein. Die beiden Gewinnertasten zeigen den möglichen Spielstand in derselben Reihenfolge wie die Anzeige oben. Beim Erreichen des Ziels siehst du den erreichten Stand und die neuen Bommerl oder den Hinweis auf das Partieende.
- **Rückgängig** stellt den Stand und den Geber vor dem letzten Eintrag der aktiven Partie wieder her. Das funktioniert auch nach dem Wechsel zwischen pausierten Partien. Nach einer abgeschlossenen Partie kannst du direkt eine **Revanche** mit dem nächsten Geber starten.
- Im **Verlauf** lassen sich Suchbegriffe kombinieren. „Anna Land“ findet Land-Runden mit Anna. Unter **Stand → Alle Einträge** siehst du nur die aktuelle Partie.

## Vom ersten Geber bis zur Siegerkarte

- Sobald alle Plätze besetzt sind, könnt ihr unter **Geber ziehen** eine verdeckte Karte aufdecken. Erst **Geber übernehmen** legt den ersten Geber fest.
- Ab dem ersten Eintrag lässt sich die Partie unter **Stand → Partie-Replay** abspielen. Im **Verlauf** eine gespeicherte Partie aufklappen und **Replay** wählen. Das Replay zeigt die ganze Partie, auch bei aktivem Suchfilter. Der Regler ändert keine gespeicherten Punkte.
- Tippe auf **Höchster Wert** oder **Längste Serie**, um zur entsprechenden Runde zu springen. Bei Gleichstand führt der Sprung zum ersten erreichten Rekord. Korrekturen und der Neustart nach einem Bommerl erscheinen als eigene Schritte.
- **Aktuellen Stand als Bild** und **Siegerkarte** erzeugen lokal eine PNG-Datei mit 1080 × 1350 Pixeln. Das Bild enthält die Namen am Tisch und den letzten gespeicherten Stand. Vor dem Sichern oder Teilen siehst du eine Vorschau. **Teilen** erscheint nur in Browsern, die das Teilen von Dateien unterstützen.

## Eine Partie führen

- Unter **Runde** Regelprofil wählen, Namen hinzufügen, Spieler auswählen und bei Bedarf Seite 1 festlegen. Geber und Sitzreihenfolge lassen sich aufklappen. Danach **Spiel starten**.
- Spielart, Punkte und Wertung auswählen und den Rundensieger antippen. **Normal** ohne zusätzliche Wertung benötigt keinen Ansager. Zu dritt wird dafür ein **Ergebnis-Spieler** für die Punkteverteilung ausgewählt; dadurch wird ihm keine Ansage zugeschrieben. Für eine Ansage und für eine mit **Halbiert**, **Gefleckt** oder **Doppelfleck** veränderte Normalrunde wird der zugehörige Spieler gewählt.
- Nach dem Speichern ist **Normal** mit dem ersten Punktwert des Profils vorausgewählt. **Halbiert**, **Gefleckt** und **Doppelfleck** werden nur bei Bedarf ausgewählt. Nach dem Eintragen einer Runde springt die Wertung automatisch auf **Normal** zurück; beim Zurücknehmen wird die vorherige Auswahl wiederhergestellt.
- Bei **Gefleckt** Ansager und ersten Flecker als zwei verschiedene Spieler auswählen. Bei **Doppelfleck** werden Ansager, erster Flecker und zweiter Flecker getrennt gewählt: alle drei müssen verschiedene Spieler sein. Bei **Halbiert** sind Ansager und Halbierer erforderlich; hier darf dieselbe Person beide Rollen übernehmen. Reines **Normal** benötigt keine dieser Rollen. Die Auswahl der beteiligten Personen ersetzt nicht die Auswahl des Rundensiegers.
- **Stand** zeigt Punkte, Bommerl, Geber und Punkteverlauf. Über **•••** lassen sich Runden zurücknehmen, Punkte korrigieren und Partien pausieren oder beenden.
- **Verlauf** und **Statistik** bieten Filter. Unter **Mehr** liegen Spieler, Regeln sowie **Daten** mit JSON-Backup, Import und CSV-Export.

## Eine Runde speichern

Die App bestätigt eine Runde erst, wenn der gespeicherte Stand zur Kontrolle wieder aus dem Browserspeicher gelesen wurde. Das gilt auch für die letzte Runde, die eine Partie beendet. Wenn das Speichern fehlschlägt, erscheint eine Fehlermeldung; der bisherige Spielstand und die Eingabe bleiben erhalten, damit die Runde erneut gespeichert werden kann.

Bewusst geänderte Folgerunden können direkt nacheinander eingetragen werden. Ein unveränderter schneller Doppeltipp bleibt gegen versehentliches doppeltes Erfassen geschützt.

## Ansagen und Spielarten auswerten

Die **Siegquote** einer Spielart zeigt, wie oft das ausdrücklich erfasste Ansagerteam gewonnen hat. Gezählt werden nur Runden mit bekanntem Ansager und eindeutigem Ergebnis. Beispiel: Wird bei fünf auswertbaren Land-Runden das Land einmal gewonnen, beträgt die Siegquote **20 %**. Ohne auswertbares Ergebnis wird keine Siegquote angenommen.

Daneben zeigt die Statistik die **Spielhäufigkeit** und den **Spielanteil** jeder Spielart. Der Spielanteil bezieht sich auf alle Runden innerhalb der gewählten Filter; reine Punktekorrekturen zählen nicht als gespielte Runden. Spielanteil und Siegquote haben unterschiedliche Grundlagen.

Die Auswertung je Spieler verwendet ausschließlich ausdrücklich eingetragene Ansager, erste Flecker, zweite Flecker und Halbierer. Ältere Runden ohne diese Angaben und Runden mit unbekannter Zuordnung bleiben unzugeordnet. Der Gewinner einer Runde wird nicht nachträglich als Ansager oder Flecker angenommen. Fehlende Rollen und unbekannte Ergebnisse werden nicht aus alten Daten erraten. Deshalb kann die Summe der persönlich zugeordneten Ansagen kleiner sein als die Gesamtzahl der gespielten Ansagen.

Die Spielartenanteile eines Spielers beziehen sich auf seine eigenen erfassten Ansagen. Bei der Ranglisten-Auswahl **Ansagen** wird für die gewählte Spielart die Anzahl der ausdrücklich zugeordneten Ansagen verglichen.

## Spielerprofile und Punktebilanz

In der Statistik lässt sich ein Spielername zum persönlichen Profil öffnen. Dort stehen die Auswertungen nach Spielart, Fleck, Doppelfleck, Halbieren und Erfolg sowie Pluspunkte, Minuspunkte und die **Bilanz** (Pluspunkte minus Minuspunkte; früher Saldo). Die zugehörigen Ranglisten erlauben den Vergleich zwischen den Spielern.

Persönliche Plus- und Minuspunkte erhält nur, wer in der Runde ausdrücklich als Ansager, Flecker, Doppelflecker oder Halbierer erfasst wurde. Spielpartner ohne eigene Rolle erhalten keine persönlichen Punkte. **Reines Normal zählt persönlich immer 0**, auch wenn sich der Spielstand verändert. Die Bilanz ist Plus minus Minus.

**Halbierer werden gegen den Ansager gewertet, unabhängig vom Team.** Gewinnt der Ansager, erhält er Pluspunkte und der Halbierer Minuspunkte. Verliert der Ansager, erhält er Minuspunkte und der Halbierer Pluspunkte. Ein halbierter Schnapser mit 3 tatsächlich verbuchten Punkten ergibt beispielsweise +3/−3 beziehungsweise −3/+3. Für andere Spielarten gilt deren eigener tatsächlicher Wert, etwa 5 bei einem aufgerundeten halbierten Land; bei nur 2 Restpunkten bleiben es 2. Die Halbierer-Siegquote folgt demselben Gegen-Ergebnis. Ohne bekannten Ansager bleibt die Halbierung gezählt, aber Ergebnis, Quote und persönliche Punkte werden nicht angenommen. Fleck und Doppelfleck folgen weiterhin dem Team-Ergebnis.

Zu zweit und zu viert ist die Werthöhe der **tatsächliche Punkteabzug der Gewinnerseite**. Hat sie noch 2 Restpunkte, zählen persönlich nur +2 oder −2 entsprechend der Rolle. Das gilt auch dann, wenn die Ansage rechnerisch mehr Punkte wert wäre. Die Statistik vervielfacht den wirklichen Abzug nicht erneut.

Zu dritt bestimmt der tatsächliche Abzug des eigenen Gewinnkontos die Werthöhe eines Gewinnspielers; für die anderen Spieler gilt der größte einzelne Gewinnerabzug als Einsatz, keine Summe mehrerer Abzüge. Bei manuell korrigierten Statistikrunden lassen sich die einzelnen Gewinnabzüge ausdrücklich angeben. Das Vorzeichen folgt der jeweiligen Rolle, beim Halbierer also gegen den Ansager. Ist dieselbe Person Ansager und Halbierer, zählt in ihrer Gesamtbilanz einmal das Ansager-Ergebnis. Die separate Halbiererrolle bleibt gegensätzlich; die Rollenansichten werden nicht addiert. Die Rundensiegquote zählt weiterhin das Team-Ergebnis. Punktekorrekturen zählen nicht als gespielte Runden.

Bei älteren Runden ohne zuverlässig gespeicherte Punktestände lässt sich der tatsächliche Abzug nicht immer rekonstruieren. Dann verwendet die App den vorhandenen Rundenwert; eine nachträgliche Begrenzung auf unbekannte Restpunkte wird nicht erfunden. Fehlende persönliche Rollen werden weiterhin nicht ergänzt.

## Spielerbilanz bearbeiten

Unter **Statistik → Spieler** öffnet der Stift die Bilanz einer Person. Mit **Spielerbilanz bearbeiten** lassen sich auch Spieler ohne bisherige Runden auswählen. Du kannst Siege und Niederlagen für Partien und Runden, verteilte und erhaltene Bommerl sowie Plus- und Minuspunkte korrigieren. Die Vorschau berechnet die Partie-Siegquote und die Punktebilanz sofort.

Die kleinen Zahlen unter den Feldern zeigen die erfassten Werte. Gespeichert wird die Differenz dazu. Neue Ergebnisse zählen weiter. **Zurücksetzen** entfernt nur die persönliche Korrektur des ausgewählten Spielers. Die Korrekturen sind im JSON-Backup enthalten.

Gesamtkorrekturen gelten für alle Profile und die gesamte Zeit zusammen. Bei aktiven Zeit-, Profil- oder Partiefiltern zählen die einzelnen Einträge. Die Teamstatistik, die Rollen je Spielart, die Runden im CSV-Export, das Replay und der Spielstand bleiben unverändert.

## Einzelne Statistikauswertungen bearbeiten

In der Statistikverwaltung lassen sich Einträge suchen, ergänzen und bearbeiten: Spielart, Regelprofil, beteiligte Spieler und Seiten, Rollen, Rundenergebnis sowie Regelwert und tatsächlich verbuchte Punkte. Zu dritt können die tatsächlichen Abzüge der einzelnen Gewinner unterschiedlich sein; der höchste einzelne Wert entspricht den tatsächlichen Rundenpunkten.

Eine gespielte Runde kann für die Auswertung korrigiert oder ausgeschlossen werden. Ihre Originalfassung lässt sich wiederherstellen; ausgeschlossene Einträge lassen sich wieder aufnehmen. Manuell ergänzte Statistikrunden können gelöscht werden. Änderungen betreffen Rundenhäufigkeit, Teilnahmen, Rundensiege, Rollen und persönliche Punkte. **Originalverlauf, laufender Spielstand, abgeschlossene Partieresultate und Bommerl bleiben unverändert** und beruhen weiter auf den tatsächlich gespeicherten Spielen.

Ein JSON-Backup enthält auch diese Statistikanpassungen. Der CSV-Export kennzeichnet manuelle Einträge, wirksame Korrekturen und ausgeschlossene Runden und zeigt die Bilanzen der einzelnen Rollen. Ausgeschlossene Einträge bleiben dort als solche erkennbar, zählen aber nicht zur Statistikauswertung.

## Daten bei einer Aktualisierung behalten

Vor dem Ersetzen der bisherigen App unter **Mehr → Daten → Backup** eine JSON-Datei speichern. Die neue Version unter derselben Adresse im selben Browser verwenden: lokale Daten sind an Protokoll, Host und Port gebunden. Bei einer neuen Adresse oder einem anderen Browser das Backup importieren; der Import ersetzt die dort vorhandenen Daten.

Ein Import wird erst nach bestätigtem Speichern übernommen. Schlägt das Speichern fehl, bleiben die bisherigen Daten aktiv.

Die App speichert lokal im Browser und synchronisiert nicht zwischen Geräten. Browserdaten nicht löschen, wenn keine Sicherung vorhanden ist. Bestehende Speicherkennungen und die bisherigen Spielregeln bleiben erhalten. Änderungen dieser Fassung stehen in [UEBERARBEITUNG.md](UEBERARBEITUNG.md).


## Tests

Mit `node --test tests/scoring.test.js` lässt sich die Punkteberechnung unabhängig vom Browser prüfen. Die Tests verwenden ausschließlich die in Node.js enthaltenen Module.
