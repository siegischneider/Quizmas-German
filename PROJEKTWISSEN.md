# Quizmas – Das Weihnachtsquiz · Projektwissen

Stand: 19.12.2026 · Version **1.96**

Dieses Dokument fasst alles zusammen, was man zum Weiterentwickeln von Quizmas wissen muss: Zweck, Funktionen, Technik, Abläufe, Entscheidungen und offene Punkte. Es ist für die Wissensbasis eines Claude-Projekts gedacht.

---

## 1. Worum es geht

- **Quizmas** ist ein Weihnachtsquiz im Jeopardy-Stil: ein Spielfeld mit Kategorien (Spalten) und Punktwerten (Zeilen). Teams wählen reihum Felder.
- Sprache: **Deutsch** (App, Fragen und Kommunikation mit dem Auftraggeber).
- Einsatz: Familie, Freunde und vor allem **in der Schule mit Schülern** (Kinder und Jugendliche spielen mit).
- Läuft auf dem Handy (meist Android, z. B. Samsung), am PC, auf dem Tablet und gespiegelt **auf dem Fernseher** (Querformat, Vollbild).
- Der Auftraggeber ist privat entstanden („aus Spaß“). In der App steht unter **Info**: Haftungsausschluss und Hinweis auf die Firma **GeTeBe – Gesellschaft für technische Beratung GmbH & Co. KG**, www.getebe.de (mit Links zu Impressum und Datenschutz).
- Der Name „Quizmas“ und das Logo (Christbaumkugel mit Fragezeichen) stammen aus dem Projekt.

## 2. Wo alles liegt

| Was | Wo |
|---|---|
| GitHub-Repo | `siegischneider/Quizmas-German` (öffentlich) |
| Live-App (PWA) | https://siegischneider.github.io/Quizmas-German/ |
| Quellcode | `src/weihnachtsquiz.html` (die ganze App: HTML, CSS, JS in einer Datei; lädt die Fragen per `fetch("fragen.json")`) |
| Fragen | `src/fragen.json` |
| Build-Skript | `tools/build.py` |
| Schriften | `src/fonts/` (Alfa Slab One, Figtree als woff2, Teilmengen Latein + Latein erweitert, OFL-Lizenztexte). **Nie wieder von Google Fonts laden** (DSGVO, LG München 2022); `build.py` bricht ab, falls ein Google-Fonts-Link auftaucht |
| Gebaute PWA | `index.html`, `sw.js`, `manifest.webmanifest`, `.nojekyll`, `fonts/` (Kopie von `src/fonts/`, im Service-Worker-Cache), Icons im Repo-Hauptordner. Die Offline-Datei bettet die Schriften als base64 ein |
| Offline-Einzeldatei | `dist/Quizmas v1.xx.html` (Fragen eingebettet; wird nicht ins Repo eingecheckt, sondern verschickt) |
| Claude-Artefakt | Zusätzliche Online-Vorschau als Claude-Artefakt (index.html + fragen.json) |

**Wichtig:** Immer in `src/` ändern, danach `python3 tools/build.py` ausführen. Nie die gebaute `index.html` direkt bearbeiten.

## 3. Ablauf für ein Update

1. Änderung in `src/weihnachtsquiz.html` bzw. `src/fragen.json`.
2. Versionsnummer erhöhen (Schema `1.xx`, aktuell 1.96), und zwar **an zwei Stellen**:
   - im sichtbaren Text `Version 1.xx` (kommt zweimal vor: Kopf/Info),
   - im Meta-Tag `<meta name="version" content="1.xx">`. Dieser Wert ist `APPV`: Quizmaster und Handys vergleichen ihn und warnen bei unterschiedlichen Versionen.
   - und **oben in der Liste `NEU`** („Was ist neu?“) einen Eintrag `{v:"1.xx",d:"TT.MM.JJJJ",p:["…"]}` ergänzen, kurz und für Spieler verständlich. Sonst sehen Nutzer nach dem Update keinen Hinweis.
3. `python3 tools/build.py` (prüft u. a., dass beide Versionsangaben übereinstimmen, und meldet einen fehlenden `NEU`-Eintrag).
4. JS-Syntax prüfen (z. B. das letzte `<script>` herausziehen und `node --check`).
5. Testen (Playwright, siehe Abschnitt 10).
6. Commit und Push auf `main`. GitHub Pages baut automatisch; danach prüfen, ob der Actions-Lauf „success“ ist:
   `gh api repos/siegischneider/quizmas-german/actions/runs --jq '.workflow_runs[0] | .status+" | "+(.conclusion//"-")'`
7. Die Datei `dist/Quizmas v1.xx.html` an den Auftraggeber schicken (für Geräte ohne Internet).

Der Service Worker arbeitet **network-first** mit dem Cache `quizmas-<Version>`. Installierte Apps holen sich Updates daher beim nächsten Öffnen mit Internet automatisch.

## 4. Fragenformat und Inhalt

### fragen.json
Eine Liste von Kategorien:
```json
{"n": "Kategoriename", "q": [[Stufe, "Frage", "Antwort", "Wusstest du?-Hinweis", ["falsch1","falsch2","falsch3"], "Kurzantwort"], ...]}
```
- **Stufe 1–4** = Schwierigkeit, entspricht den Zeilen 100–400. Bei mehr als 4 Zeilen (nur mit 1–2 Kategorien) werden die 4 Stufen gleichmäßig auf die Zeilen verteilt; Punkte = Stufe × 100 (`LVL()`/`PTS()`).
- **Antwort** = ausführliche Lösung (wird beim Aufdecken gezeigt).
- **Hinweis** („💡 Wusstest du?“) = Zusatzinfo nach dem Aufdecken. **Jede Frage braucht einen.**
- **3 falsche Antworten** für die Antwortmöglichkeiten. Statt der Liste kann `["#wf"]` stehen, dann ist es eine Wahr-oder-falsch-Frage.
- **Kurzantwort** = die richtige Option in der Auswahl (darf nicht unter den falschen vorkommen).
- **Emoji-Fragen:** Text mit Zeilenumbruch, z. B. `"Welches Lied ist das?\n🎅🛷🔔"` oder `"Welcher Film ist das?\n🧞‍♂️🪔🐒"`. Der Teil nach `\n` wird groß als Emoji dargestellt.

### Regeln für neue Fragen
- **Neue Kategorien immer hinten anhängen**, nie einfügen: gespeicherte Spielstände merken sich Kategorien über ihren Index.
- Bestehende Kategorien dürfen ergänzt werden (Fragen hinten an die Liste).
- Fakten prüfen. Keine Doppelungen (auch nicht inhaltlich) mit bestehenden Fragen.
- Falsche Antworten dürfen **nichts verraten**: kein gleiches Wort wie in der Frage nur bei der richtigen Option, keine auffälligen Längenunterschiede, keine Klammern nur bei der richtigen Antwort. (Früheres Beispiel für einen Verrat: „Rauschgold“.)
- Jede Kategorie sollte pro Stufe genug Fragen haben (Richtwert ≥ 5).
- Geeignet für Schüler: keine Alkohol-Anspielungen in Kindernamen, nichts Anstößiges.

### Aktueller Bestand: 6.012 Fragen in 67 Kategorien
Bräuche weltweit (101), Lieder & Musik (107), Backen & Schlemmen (101), Baum & Advent (101), Kurioses (101), Weihnachtsfilme (103), Weihnachtsgeschichte (102), Weihnachtsmärkte (101), Winter & Schnee (101), Geschenke & Spielzeug (104), Weihnachtsmann & Co. (101), Weihnachten in Deutschland (102), Heiße Getränke (101), Bücher & Märchen (101), Silvester & Neujahr (101), Tiere im Winter (106), Geschichte des Festes (101), Frohe Weihnachten auf … (103), Zahlen rund ums Fest (104), Pflanzen & Deko (102), Wintersport (102), Sterne & Himmel (101), Wahr oder falsch? (102), Kinder-Runde (101), Weihnachts-Hits (101), Rekorde & Superlative (102), Weihnachten im Fernsehen (102), Europa feiert (101), Weihnachtsessen weltweit (101), Gewürze & Zutaten (103), Erzgebirge & Volkskunst (101), Weihnachten in der DDR (105), Wörter & Sprache (105), Weihnachtsbaum-Wissen (103), Wer bin ich? (104), Buchstabensalat (120), Lieder in Emojis (103), Weihnachtsfilme seit 2010 (102), Weihnachts-Hits seit 2010 (101), Weihnachten heute (103), Bibel (109), Weihnachtsstädte Europas (101), Scherzfragen & Rätsel (103), Hauptstädte der Welt (50), Deutschland-Quiz (50), Tierwelt (50), Sprichwörter & Redewendungen (50), Grimms Märchen (47), Zeichentrick & Animation (49), Erfindungen & Entdeckungen (50), Menschlicher Körper (50), Weltall & Planeten (47), Berühmte Bauwerke (49), Musik & Instrumente (50), Sport (48), Essen weltweit (40), Kinderlieder & Kinderbücher (40), Filme in Emojis (238), Polarwelt (35), Süßigkeiten & Naschereien (35), Natur & Pflanzen (35), Kunst & Malerei (34), Mathe & Knobeln (37), Weltgeschichte (40), Heilige & Namenstage (104), Flaggen & Länder (30), Allgemeinwissen (334).

Dünn besetzt und Kandidaten für Ergänzungen: Weihnachts-Hits seit 2010, Weihnachten in der DDR, Wörter & Sprache, Weihnachten heute, Weihnachtsbaum-Wissen.

### Schätzfragen
- **194 Schätzfragen** stehen direkt im Quellcode als `SCHAETZ=[[Frage, Zahl, Einheit, Hinweis], ...]`, z. B. `["Wie viele Kilometer sind es Luftlinie vom Nordpol bis nach Berlin?", 4170, "km", "…"]`.
- Überwiegend weihnachtlich (Glühwein-Mengen, Baumhöhen, Preise, Jahreszahlen, Rekorde …).

## 5. Spielregeln und Funktionen

### Spielfeld und Runden
- Standard: 5 Kategorien × 4 Punktwerte. Feldgröße einstellbar oder „passend zur Teamzahl“, damit jedes Team gleich viele Fragen bekommt (z. B. 3 Teams → 18 Felder).
- **1 bis 8 Kategorien** (seit 1.61). Bei 1 Kategorie bis 16, bei 2 Kategorien bis 12 Fragen je Kategorie (`MAXR()`), sonst 2–4; die Punkte 100–400 wiederholen sich dann (1.91 kurz auf 4 begrenzt, in 1.92 zurückgenommen). Beim Wechsel auf 1–2 Kategorien wird die Zeilenzahl automatisch so gewählt, dass es für alle Teams aufgeht (`bestRows()`). Die Felder einer Kategorie werden dann in mehreren Spalten nebeneinander gezeigt (`SUB()`), damit das Feld auf Handy und TV normal aussieht. Bei vielen Feldern werden bevorzugt Kategorien mit genug Fragen gemischt; zu kleine Kategorien sind in „Kategorien wählen“ ausgegraut.
- „Kategorien wählen“ (seit 1.79): Kategorien nach Oberbegriffen gruppiert (`CATG` in `src/weihnachtsquiz.html`, Gruppen auf-/zuklappbar, Zustand in `xqpkc`), innerhalb der Gruppe alphabetisch, mit Suche (`#pkQ`, ignoriert Umlaute/Akzente, findet auch Gruppennamen) und Umschalter „Alle / Nur gewählte“. Seit 1.80 zusätzlich „Nach Gruppen / A–Z“ (`pkAZ`, gemerkt in `xqpkaz`): flache alphabetische Liste mit Gruppen-Emoji vor dem Namen. **Neue Kategorie → Namen in `CATG` eintragen**; fehlt er, landet sie automatisch bei „Weihnachten: Fest & Bräuche“ (Name klingt weihnachtlich) bzw. „Quiz allgemein“.
- „Kategorien wählen“ zeigt hinter jedem Namen die Fragenzahl. „Neue Runde“ mischt neue Kategorien, „Neues Spiel“ setzt Punkte zurück.
- „Rückgängig“ macht den letzten Schritt rückgängig.

### Teams
- 1 bis **8 Teams** (seit 1.61 auch allein mit einem Team), Namen werden gespeichert. Solo-Schätzfragen: Punkte nach Abstand (bis 10 % / 25 % / 50 % daneben = Punkte für Platz 1 / 2 / 3). Das Team, das dran ist, wird angezeigt und bekommt die Punkte.
- **🎲 Zufällige Weihnachtsnamen**: vergibt allen Teams verschiedene Namen aus 50 weihnachtlichen Namen („Team Christkind“, „Team Bratapfel“ …; schultauglich, z. B. „Kinderpunsch“ statt „Glühwein“).
- **Startteam:** nach Liste / zufällig (zufällig = bei jedem neuen Spiel und jeder neuen Runde ausgelost).
- **Reihenfolge:** nach Liste / zufällig (zufällig mischt sofort und bei jedem neuen Spiel). Die Teamleiste zeigt die Teams in Spielreihenfolge.
- **Team scheidet aus (✕, zweimal tippen):** Die Punkte des Teams verschwinden, und seine gewonnenen Felder zeigen „–“. Die laufende Runde bleibt erhalten (Feldgröße wird festgehalten). Überzählige offene Felder werden auf „entfällt“ gesetzt, damit am Ende alle verbleibenden Teams gleich viele Fragen hatten. Wer als Nächstes dran ist, bestimmt die Reihenfolge, bevorzugt wird das Team mit den wenigsten Fragen.

### Stufen pro Team (Erwachsen / Jugendlicher / Kind)
- **Erwachsen:** freie Antwort; „Antwortmöglichkeiten“ zeigt 4 Antworten (1 richtig, 3 falsch) für **½ Punkte**.
- **Jugendlicher:** wie Erwachsen, aber nur 3 Antworten (1 richtig, 2 falsch).
- **Kind:** 4 Antworten sofort sichtbar, volle Punkte; „Eine Antwort streichen“ halbiert jeweils die Punkte (bis zu zweimal); kein 50:50-Joker.
- Wahr-oder-falsch-Fragen sind für alle gleich.
- In den Einstellungen erklärt ein aufklappbarer Hinweis die drei Stufen.

### 50:50-Joker
- Lässt die richtige und eine falsche Antwort übrig und **halbiert die Punkte noch einmal**.
- Einstellbar: **bei jeder Frage** (Standard) / einmal pro Runde / einmal pro Spiel / aus. Bei „pro Runde/Spiel“ zeigt ein „50:50“-Abzeichen auf der Teamkarte, wer ihn noch hat.

### Timer
- Optional bei jeder Frage, Dauer 5–30 s. Zusätzlich gibt es bei jeder Frage einen **Sanduhr-Knopf**, um den Timer spontan zu starten, wenn ein Team zu lange braucht. Das Anzeigen der Antwortmöglichkeiten setzt den Timer zurück.
- Timer-Musik: viele selbst komponierte **Weihnachtslieder im Synthesizer-Sound mit Ticken** (Web Audio, keine Rechte Dritter). Standard „Zufall“, ein bestimmtes Lied ist wählbar.
- **Wenn die Zeit um ist:** nur Signal / Antwort zeigen / als falsch werten / Antwortmöglichkeiten zeigen (½ Punkte, Timer startet neu). Bevor die Aktion ausgeführt wird, bleibt „Zeit ist um!“ etwa 1,3 s stehen.

### Töne
- **Applaus** bei richtig: echte Aufnahme „applause-3“ von BigSoundBank (**CC0**), als MP3 base64 eingebettet; synthetischer Applaus als Rückfall.
- **„Möp“** bei falsch (synthetisch). Schalter „Applaus & Möp: an/aus“.

### Schätzfragen
- Modi: **aus** / nach jeder Runde / jedes Mal, wenn alle Teams dran waren / **zufällig zwischendurch** (einstellbar „X bis Y Schätzfragen pro Runde“, Zeitpunkte werden zu Rundenbeginn zufällig festgelegt).
- Vor jeder Schätzfrage erscheint groß „🎯 Schätzrunde!“ mit Fanfare.
- Punkte nach Platz einstellbar (Standard 300 / 100 / 40 / 0 …, für bis zu 8 Plätze).
- Tipps per Team-Handy, per **Schätz-Handy** oder am Hauptgerät durch **Weitergeben**: „Gib das Gerät an Team X“, Tipp eingeben, weitergeben. Der Bildschirm zeigt dabei an, wer gerade dran ist.
- **Verdeckte Eingabe** am Hauptgerät (für den Fernseher): eigenes Zahlenfeld; angezeigt wird nur „🔒 Tipp verdeckt eingegeben“, und jeder Tastendruck vibriert kurz.

### Handys (Mehrspieler)
- Verbindung über **WebRTC/PeerJS 1.5.4** (inline eingebettet). Der Quizmaster öffnet einen **Raum mit 6-stelligem Code** (seit 1.64, sicherer Zufall; Beitritt akzeptiert 4–8 Zeichen).
- **QR-Code pro Team**: Mit der Handy-Kamera scannen öffnet die App, verbindet sich und legt das Team fest (URL `?join=CODE&t=<Teamnummer>`).
- Handys zeigen die Frage und je nach Stufe **A/B/C/D-Knöpfe**; Joker und Antworthilfen können vom Handy gezogen werden. Ein Team kann seinen **Namen vom Handy ändern**.
- **🎯 Schätz-Handy** (eigener QR-Code, `t=E`): ein Handy für alle Teams, nur für Schätzfragen. Es wird reihum weitergegeben, am Fernseher sieht man nur, wer schon getippt hat.
- Handys merken sich ihr Team über eine feste Team-ID, sodass sie auch nach dem Ausscheiden eines anderen Teams beim richtigen Team bleiben.
- **Türsteher (seit 1.64):** Jedes Handy hat eine zufällige Geräte-ID (`xqdev`) und schickt sie bei `hi` mit. Der Quizmaster nimmt ein Handy erst nach `hi` auf (vorher keine Daten, keine Wirkung), höchstens 24 Handys, höchstens 40 Nachrichten in 10 s pro Handy. Knopf **„🔒 Keine neuen Handys zulassen“**: unbekannte Geräte werden abgewiesen, bekannte dürfen sich neu verbinden. **Entfernte** Handys bleiben für diesen Raum gesperrt. Gespeichert in `xqgate` (gilt pro Raumcode).
- Der Quizmaster sieht eine Liste der verbundenen Handys (mit Versionswarnung) und kann Handys entfernen. Bei unterschiedlicher Version zeigen die Handys einen Knopf „Neu laden“.
- ICE-Server: Google-STUN ×3, Cloudflare-STUN, PeerJS-TURN (`peerjs`/`peerjsp`).
- **Bekanntes Problem:** Schul-, Firmen- und Gäste-WLANs blockieren oft direkte Verbindungen (Client-Isolation). Lösung: **WLAN am Handy aus und mobile Daten nutzen**, oder das Quizmaster-Handy macht einen **Hotspot**. Ein aufklappbarer Hinweis „📶 Verbindung klappt nicht? Tipps“ erklärt das in der App und öffnet sich bei Fehlschlägen automatisch. Bestätigt: Mit ausgeschaltetem WLAN verbanden sich alle Handys.

### Bedienung, Fernseher und Stabilität
- **Fernseher-Ansicht** nur im Querformat; schwebendes **TV-Symbol unten rechts** für Vollbild (durchgestrichen = Vollbild beenden).
- Schutz vor versehentlichem Schließen: Zurück-Taste fragt nach, Wake-Lock (Bildschirm bleibt an), Overscroll gesperrt. Beim Drehen gehen keine Daten verloren.
- **Alle Einstellungen, Teams und Spielstände werden gespeichert** (localStorage-Schlüssel beginnen mit `xq…`).
- **„Was ist neu?“** (seit 1.66 standardmäßig **aus**, zuschaltbar in den Einstellungen per „„Was ist neu?“ nach Updates: an“, Schlüssel `xqnews`): Ist es an, erscheint nach einem Update einmal ein Fenster mit allen `NEU`-Einträgen, die neuer sind als die zuletzt gesehene Version (`xqseen`). Erstnutzer und Spieler-Handys sehen es nicht; wer die App schon vor 1.59 kannte, gilt als „bis 1.55 gesehen“ (`NEU_ERST`). Unter Einstellungen → Info gibt es den Knopf „🎁 Was ist neu?“ mit dem ganzen Verlauf.
- **Einstellungen exportieren/importieren** (Sicherungsdatei).
- Hinweis bei Aufruf aus einer **App-Vorschau (z. B. WhatsApp-WebView)**: Knopf „In Chrome öffnen“ plus „Link kopieren“ als Rückfall.
- **📤 Teilen** (seit 1.63): Knopf „Teilen“ in der Werkzeugleiste, „Quizmas weiterempfehlen“ unter Info und „Quizmas teilen“ unten auf den Spieler-Handys. Öffnet einen Dialog mit QR-Code, Link, „Link verschicken …“ (Web Share API, nur wenn der Browser sie kann) und „Link kopieren“. Geteilt wird immer der Online-Link `SHARE_URL` (https://siegischneider.github.io/Quizmas-German/), auch aus der Offline-Datei. Code: `shrOpen()`, `shrClose()`.
- **💬 Feedback & Kritik** (seit 1.96): Knopf unter Info, „💬 Feedback“ auf den Spieler-Handys und kleiner Knopf „⚑ Frage melden“ unten links im Fragefenster (füllt Kategorie, Punkte, Frage und Lösung ein). Art wählbar (Fehler in einer Frage / Kritik / Idee / Lob). Ohne eigenen Server: „Per E-Mail senden“ öffnet das E-Mail-Programm (`mailto:`) an `FB_MAIL` = **quizmas@getebe.de** (Verteilerliste bei GeTeBe), Rückfall „Text kopieren“. Angehängt werden nur Version und Art (Web-App/Store-App/Offline-Datei). Code: `fbOpen()`, `fbBody()`.
- **Installieren**-Knopf (Android über `beforeinstallprompt`) und Anleitung für iPhone/iPad („Zum Home-Bildschirm“). Installiert läuft die App auch offline.

## 6. Wichtige Code-Stellen in `src/weihnachtsquiz.html`

- `st` = Spielzustand (Teams, Punkte, `done` = erledigte Felder mit Gewinner-Index, `-1` = niemand, `-2` = entfällt; `turn`, `order`, `cnt` = Fragen pro Team in der Runde, `jokers`, `est` = laufende Schätzfrage, `hold` = festgehaltene Feldgröße). Speichern mit `save()`, Rückgängig mit `snap()`.
- `newBoard(cats)`, `roundStart(newGame)`, `nextTurn()`, `removeTeam(i)`, `equalize()`.
- `LAY()` liefert die Feldgröße; `LV(team)` die Stufe (0 Erwachsen, 1 Jugendlicher, 2 Kind).
- Frageablauf: `open()` (Feld öffnen), `pickQ()` (Frage auswählen), `showOpts()`, `useJoker()`, `reveal(ok)`, `verdict(ok)` (Applaus/Möp), Punktvergabe über `#awards`.
- Timer: `tStart`, `tStop`, `tTimeUp()` (Aktion bei Ablauf).
- Schätzen: `estOpen()`, `estAnnounce()`, `estDraw()`, `estPlan()` (Zufallszeitpunkte), `estRank()`.
- Netzwerk: `hostStart()`, `joinStart()`, `snapState()` (Zustand an Handys), `onAct()` (Nachrichten vom Handy: `hi`, `name`, `est`, `esskip`, `act`), `plDraw()`, `plEst()`, `plEs()` (Schätz-Handy).
- `KV`/`kvg`/`kvs` = sicherer Zugriff auf localStorage. `cfgGet()`/`cfgApply()` für Export/Import.
- Tests können per `window.QZ_PEER={host:'127.0.0.1',port:9000,path:'/',secure:false}` einen lokalen PeerJS-Server nutzen (`npm i peer`, `PeerServer({port:9000,path:'/'})`). **Achtung CSP:** Die gebaute `index.html` erlaubt nur `0.peerjs.com`. Für den lokalen Test eine Kopie mit erweitertem `connect-src` (`http://127.0.0.1:9000 ws://127.0.0.1:9000`) anlegen und nicht einchecken.
- Sicherheit: Alles, was von Handys, aus dem Speicher, aus Links (`#xq:`) oder aus Sicherungsdateien kommt, ist nicht vertrauenswürdig. In `innerHTML` nur mit `esc()` bzw. als Zahl (`+x||0`) einsetzen. Geladene Spielstände laufen durch `sanSt()`, Namen durch `cleanN()`.

## 7. Entscheidungen und Wünsche des Auftraggebers

- Version immer als „1.xx“ führen und bei jedem Update erhöhen.
- Updates direkt ins GitHub-Repo pushen und zusätzlich die Offline-Datei „Quizmas v1.xx.html“ schicken.
- **Kein „Schulmodus“** (Schüler dürfen den Link auch zu Hause nutzen; ausdrücklich abgelehnt).
- Fragen sollen auch neuere Themen (2010–2026) enthalten, damit Kinder und Jugendliche eine Chance haben.
- Es müssen nicht alle Kategorien gleich viele Fragen haben.
- Joker kostet Punkte, statt gesperrt zu werden (Standard: bei jeder Frage erlaubt).
- Applaus: die echte Aufnahme Nr. 3 von BigSoundBank (frühere synthetische und Wyzowl-Versionen klangen „blechern“).
- Bevorzugt einfache Bedienung am Handy, große Knöpfe, alles auf Deutsch.

## 8. Rechtliches

- Name „Quizmas“: keine Garantie, dass er frei ist; bisher privat und nicht kommerziell genutzt.
- Alle Fragen und Texte sind selbst formuliert. Timer-Lieder sind selbst synthetisiert (Melodien gemeinfreier Weihnachtslieder; geprüft 1.60: alle 11 Melodien sind gemeinfrei, „Carol of the Bells“ = Leontovych, †1921). Neue Timer-Lieder nur mit gemeinfreien Melodien (nicht z. B. „Last Christmas“, „Rudolph“, „Let It Snow“). Applaus ist CC0. Lizenzhinweise für PeerJS, qrcode-generator, jsQR, Schriften und Applaus stehen unter Info → 📜 Lizenzhinweise.
- **Sicherheit (1.64):** Content-Security-Policy per Meta-Tag, von `build.py` erzeugt (Skripte nur per SHA-256-Prüfsumme, Netz nur zu `0.peerjs.com`, keine Formulare/Plugins). Inline-Event-Handler (`onclick=` im HTML) sind deshalb verboten, `build.py` prüft das. Eingebettete Bibliotheken ohne bekannte Lücken (npm audit 16.12.2026: PeerJS 1.5.4, qrcode-generator 1.4.4, jsQR 1.4.0). GitHub-Konto unbedingt mit Zwei-Faktor-Anmeldung schützen, da Updates von dort an alle installierten Apps gehen.
- In der App gibt es keine Konten, keine Werbung und kein Tracking. Daten bleiben im Browser. Handy-Verbindungen laufen direkt zwischen den Geräten (der öffentliche PeerJS-Server vermittelt nur den Verbindungsaufbau). Externe Abrufe gibt es nur beim Spielen mit Handys: PeerJS-Vermittlung, STUN-Server (Google, Cloudflare) und ggf. PeerJS-TURN. Schriften werden seit 1.60 mitgeliefert (vorher Google Fonts).
- Info-Abschnitt mit Haftungsausschluss und Firmenhinweis (GeTeBe).

## 9. Versionsgeschichte (Auszug)

- **bis 1.32:** Grundspiel, Kategorien, Antwortmöglichkeiten, Timer und Lieder, Stufen, 50:50, Logo, Wusstest du?, Handys, Schätzfragen, Quizmaster-QR-Codes, PWA.
- **1.33** bis zu 8 Teams · **1.34** Teamname per Handy, Info & Haftung · **1.35/1.38** Vollbild-TV-Symbol · **1.37** Installieren-Knopf, In Chrome öffnen · **1.39** TV-Ansicht nur quer · **1.40/1.41** Datei-Version mit Link zur Online-Version, Link kopieren
- **1.42** Applaus & Möp, Versionsabgleich · **1.43/1.44** echter Applaus (CC0)
- **1.45** +1.001 Fragen, 23 neue Kategorien (insgesamt 1.979 / 66)
- **1.46** Verbindungs-Tipps · **1.47** Fragenanzahl je Kategorie · **1.48** Erklärung der Stufen
- **1.49/1.50** Joker bei jeder Frage, Joker-Einstellung
- **1.51** Schätzfrage-Modi inkl. zufällig X–Y pro Runde, Einblendung „Schätzrunde!“
- **1.52** Aktion bei Zeitablauf · **1.53** zufällige Weihnachtsnamen
- **1.54** verdeckte Schätzeingabe, Team ausscheiden mit Fragenausgleich, Startteam/Reihenfolge
- **1.55** Schätz-Handy für alle Teams
- **1.56** neue Kategorie „Allgemeinwissen“ mit 334 Fragen (insgesamt 2.313 / 67)
- **1.57** +380 Fragen in Bräuche weltweit, Lieder & Musik, Backen & Schlemmen, Baum & Advent und Kurioses (jetzt je über 100; insgesamt 2.693 / 67)
- **1.58** +386 Fragen in Weihnachtsfilme, Weihnachtsgeschichte, Weihnachtsmärkte, Winter & Schnee und Geschenke & Spielzeug (jetzt je über 100; insgesamt 3.079 in 67 Kategorien)
- **1.59** Hinweis „Was ist neu?“ nach Updates, Versionsverlauf unter Info
- **1.60** Schriften lokal statt Google Fonts, Lizenzhinweise (MIT, Apache 2.0, OFL, CC0) unter Info
- **1.61** Spielfeld mit 1 oder 2 Kategorien (bis 16 bzw. 12 Fragen je Kategorie), Solo-Spiel mit einem Team
- **1.62** +383 Fragen in Weihnachtsmann & Co., Weihnachten in Deutschland, Heiße Getränke, Bücher & Märchen und Silvester & Neujahr (jetzt je über 100; insgesamt 3.462 in 67 Kategorien)
- **1.63** Teilen-Knopf (Web Share, Link kopieren, QR-Code) auf Startseite, unter Info und auf den Spieler-Handys
- **1.64** Sicherheit: 6-stelliger Raumcode, „Keine neuen Handys zulassen“, entfernte Handys bleiben draußen, Prüfung von Spielständen/Links/Sicherungsdateien, Content-Security-Policy
- **1.65** +394 Fragen in Tiere im Winter, Geschichte des Festes, Frohe Weihnachten auf …, Zahlen rund ums Fest und Pflanzen & Deko (jetzt je über 100; insgesamt 3.856 in 67 Kategorien)
- **1.66** „Was ist neu?“-Fenster standardmäßig aus, in den Einstellungen zuschaltbar
- **1.67** +384 Fragen in Wintersport, Sterne & Himmel, Wahr oder falsch?, Kinder-Runde und Weihnachts-Hits (jetzt je über 100; insgesamt 4.240 in 67 Kategorien)
- **1.71** +397 Fragen in Rekorde & Superlative, Weihnachten im Fernsehen, Europa feiert, Weihnachtsessen weltweit und Gewürze & Zutaten (jetzt je über 100; insgesamt 4.637 in 67 Kategorien)
- **1.73** +422 Fragen in Erzgebirge & Volkskunst, Weihnachten in der DDR, Wörter & Sprache, Weihnachtsbaum-Wissen und Wer bin ich? – alle jetzt über 100 (insgesamt 5.059)
- **1.74** +176 Fragen in Buchstabensalat und Lieder in Emojis – beide jetzt über 100 (insgesamt 5.235)
- **1.75** Etappe 8b: Weihnachtsfilme seit 2010, Weihnachts-Hits seit 2010 und Weihnachten heute auf über 100 Fragen erweitert (+254 Fragen, jetzt 5.489 Fragen).
- **1.76** Etappe 9: Bibel, Weihnachtsstädte Europas, Scherzfragen & Rätsel sowie Heilige & Namenstage auf über 100 Fragen erweitert (+323 Fragen, jetzt 5.812 Fragen). Damit haben alle Weihnachtskategorien über 100 Fragen.
- **1.78** +200 Fragen in Filme in Emojis – jetzt 238 Fragen (insgesamt 6.012)
- **1.79** Kategorienauswahl: Oberbegriffe, alphabetisch, Suche, „Alle / Nur gewählte“
- **1.80** Kategorienauswahl: Umschalter „Nach Gruppen / A–Z“
- **1.81** Solo: alle drei Schätz-Punktefelder (10/25/50 % daneben) einstellbar
- **1.82** Warnung, wenn Schätz-Punkte nicht absteigen (Rundenstart, Team hinzufügen, Einstellungen; `estWarnTxt()`), Solo-Hinweis zur Abrechnung nach Nähe
- **1.83** Schätz-Punkte je Teamanzahl gespeichert (localStorage `xqestptsT`, `estSync()`/`estStore()`; ohne eigenen Wert gilt die alte Liste `xqestpts` als Vorgabe)
- **1.84** Kleiner Knopf „↺ Punkte zurücksetzen (alle Teamzahlen)“ unter Schätzfrage (zweimal tippen)
- **1.85** Zurücksetzen-Knopf gilt nur für die aktuelle Teamanzahl
- **1.86** Knopf heißt nur „Punkte zurücksetzen“
- **1.90** Geht das Feld nicht für alle Teams auf, entfallen vor dem ersten Feld automatisch die überzähligen Felder (`trimFit()`)
- **1.91** Höchstens 4 Fragen je Kategorie, auch bei 1–2 Kategorien
- **1.92** Wieder bis 16/12 Fragen bei 1/2 Kategorien (Rücknahme von 1.91)
- **1.87–1.89** Stufe als Emoji (🧑/🧒/👶) mit Tooltip und kurzem Popup · Teambild-Emoji und Teamfarbe pro Team (Einstellungen und Handy, Nachricht `look`, Felder `t.e`/`t.c`, Listen `LOOKE`/`LOOKC`) · Teamkarten in der Punkteleiste in Teamfarbe
- **1.93** Teambild-Knopf ohne Auswahl zeigt gestrichelten Kreis mit „+“ (`LK0`) statt 🎨 · über 160 Teambild-Emojis
- **1.94** „Verlassen“ schließt das Fenster, wo der Browser es erlaubt; sonst zurück zur vorigen Seite oder Hinweis zum Schließen (✕, Alt+F4, Strg+W).
- **1.95** Siegerehrung auf dem Treppchen nach dem Spiel (Trommelwirbel, Plätze 3→2→1, Krone, Konfetti/Schnee, Fanfare, übrige Teams als Liste; Knöpfe Neues Spiel / Neue Runde / Ergebnis teilen als Bild; „🏆 Treppchen“ in der Werkzeugleiste zeigt sie erneut). Code: `podCheck()`, `podOpen()`, `podShare()`, `st.podShown`
- **1.96** Feedback & Kritik per E-Mail (Info, Spieler-Handy, „⚑ Frage melden“ im Fragefenster)

## 10. Testen

- Automatisiert mit **Playwright** (Chromium): Seite laden, keine `pageerror`s, Felder anklicken, aufdecken, Punkte vergeben, Einstellungen durchschalten, Screenshots im Hoch- und Querformat.
- Mehrspieler mit lokalem PeerJS-Server (siehe Abschnitt 6) und mehreren Browser-Kontexten (Quizmaster + Handys).
- Mit echten Geräten noch zu prüfen: Wenn ein Team ausscheidet, während Handys verbunden sind, sollen die Handys der anderen Teams beim eigenen Team bleiben (lokal getestet, auf echten Geräten noch nicht).

## 11. Ideen und offene Punkte

- Dünne Kategorien weiter auffüllen (siehe Abschnitt 4).
- Echter Gerätetest des Schätz-Handys und des Team-Ausscheidens mit verbundenen Handys.
- Bei Bedarf: mehr Schätzfragen und weitere Emoji-Kategorien.

## 12. Store-App (Google Play / App Store)

- Ordner `app/`: Capacitor-9-Hülle (`appId` **de.getebe.quizmas**, Anbieter GeTeBe GmbH & Co. KG). `app/android` und `app/ios` sind eingecheckt; `app/www` wird gebaut und nicht eingecheckt.
- `python3 tools/build_app.py` baut `app/www/index.html` aus `src/` (Fragen eingebettet, Schriften als Dateien, komplett offline) und fügt `app/web/app.js` an. Die PWA und die Offline-Datei bleiben davon unberührt (`tools/build.py` wie bisher).
- `build_app.py` ändert in der App-Version ein paar Stellen per Textersetzung (mit `assert`): `isWV` (die App ist keine WhatsApp-Vorschau), `fsOK` (Vollbild macht die App nativ), `APPURL` (QR-Codes zeigen auf die Online-Version, damit Mitspieler-Handys ohne App per Kamera beitreten). Wenn sich diese Stellen in `src/` ändern, schlägt das Skript fehl und muss angepasst werden.
- Erkennung im Code: `window.QZ_APP === true`.
- Nativ: randlos (Systemleisten ausgeblendet, `MainActivity.java` / `UIStatusBarHidden`), Bildschirm bleibt an (`FLAG_KEEP_SCREEN_ON` / `isIdleTimerDisabled`), Kamera-Berechtigung nur für den QR-Scanner, Teilen über `@capacitor/share`, Zurück-Taste → „Quiz verlassen?“ → App schließen (Web/PWA: `window.close()`, sonst zurück zur vorigen Seite, sonst Dialog „Tschüss“ mit Schließ-Hinweis, da Browser das Schließen meist nicht erlauben).
- **Trinkgeld** (nur in der Store-App, nicht in PWA/Offline-Datei): In-App-Käufe als Verbrauchsartikel über `@capgo/native-purchases` (StoreKit 2 / Play Billing, ohne Drittanbieter-Server). Produkt-IDs in beiden Stores: `tip_lebkuchen` (0,99 €), `tip_kinderpunsch` (2,99 €), `tip_stollen` (4,99 €). Knopf „💛 Quizmas unterstützen“ unter Info. Seltener Hinweis: frühestens nach der 3. fertig gespielten Runde, höchstens 3-mal, mindestens 60 Tage Abstand, nie nach einem Trinkgeld, nie auf Spieler-Handys, nie während eines offenen Dialogs. Es wird nichts freigeschaltet.
- Builds: GitHub Actions `App Android` (AAB, signiert mit Upload-Schlüssel aus Secrets) und `App iOS` (macOS-Runner; Simulator-Test oder Archiv + Upload zu TestFlight mit App-Store-Connect-API-Schlüssel). `versionName`/`CFBundleShortVersionString` = Quizmas-Version, Build-Nummer = 100 + Laufnummer.
- Icons/Splash: Quellen in `app/assets/` (aus dem Logo), neu erzeugen mit `cd app && npm run assets`.
- Bekannte Grenze: Die Store-App wird seltener aktualisiert als die Online-Version. Spielt ein App-Quizmaster mit Handys, die die neuere Online-Version nutzen, zeigen die Handys die Versionswarnung.
