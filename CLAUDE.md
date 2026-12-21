# spieleblock — Code zu Projekt 17 (PWA)

Digitaler Spielblock für Würfelspiele, gespielt mit **echten Würfeln**: Man trägt
in der App ein, die App rechnet. Läuft als PWA auf iOS und Android, offline,
ausgeliefert über GitHub Pages. Name: **Spieleblock** (festgelegt 2026-12-21, E13; vorher „Punktum", dann „Punktsieg").

## Konzept, Entscheidungen & Log leben im Obsidian-Vault
Vault-Projektordner: Projekt 17 im Obsidian-Projekte-Vault. Der Pfad steht bewusst nicht im
öffentlichen Repo; die Hub-Notiz findet man per Dateisuche nach `PWA — Hub.md`.
Einstieg: `PWA — Hub.md` (Stand, DoD, Arbeitspakete, Entscheidungen, Log).

- **Nach jedem abgeschlossenen AP: Log-Zeile in den Hub**, nicht hierher.
- Entscheidungen gehören in den Hub; die README hier nur für Betrieb.
- **Niemals** ins Second-Brain-Vault schreiben.

## Harte Regeln
- **Das Repo ist öffentlich.** Keine Geheimnisse, keine echten Namen oder Daten
  in Code, Tests, Beispielen oder Screenshots. `.env*` ist ignoriert.
- **Spielnamen ja, eigener Look.** Die Spiele heißen in der App so wie am Tisch
  (Kniffel `k`, Qwixx `q`; Entscheidung Felix 2026-12-17, obwohl es Markennamen
  der Verlage sind). Trotzdem: kein Logo, kein nachgebauter Originalblock,
  Regeltexte und Anleitungen **in eigenen Worten** – nie aus den Anleitungen der
  Verlage abschreiben (Urheberrecht).
- **Nur Svelte 5 mit Runes**: `$state`, `$derived`, `$props`, `$effect`,
  `onclick={…}`, Snippets/`{@render}`. Keine Svelte-4-Syntax (`export let`, `$:`,
  `on:click`, `createEventDispatcher`, `<slot>`). `svelte.config.js` erzwingt
  `runes: true`, `npm run check` meldet Verstöße.
- **Regeln als reine Funktionen mit Tests.** Wertungslogik steckt in `.ts`-Dateien
  ohne Svelte/DOM und hat Vitest-Tests. Komponenten zeigen an und rufen auf,
  rechnen aber nicht selbst.
- **Lokaler Speicher nur mit Präfix** `APP.speicherPraefix` aus `src/app-info.ts`:
  Alle Seiten unter `fgoos.github.io` teilen sich einen Speicher.
- **Wenige Abhängigkeiten.** Neue npm-Pakete nur mit Begründung.
- Oberfläche auf Deutsch, Bedienung für Handys (große Tippflächen, Safe-Area).
- **Hell und Dunkel, mitwachsende Schrift.** Farben nur über die Variablen aus `src/app.css`
  (dort je ein Wert für hell und für `[data-schema='dunkel']`); eine Spielfarbe als Schrift über
  `--akzent-schrift`. Look „Glas & Karten" (E21): Inhalte auf `--karte`, runde Knöpfe mit der
  Klasse `glasknopf`. Maße in `rem`, nicht `px`, sonst wachsen sie mit der Textgröße
  (Einstellungen) nicht mit. Der Klicktest prüft alle drei Textgrößen auf 360 px und den
  Kontrast jeder Hauptfarbe und der Spielfarben (Kniffel, Kniffel Extreme) in Hell und Dunkel
  (≥ 4,5 : 1).

## Befehle
| Befehl | Zweck |
|---|---|
| `npm run dev` | lokaler Entwicklungsserver |
| `npm test` | Vitest einmal (`npm run test:watch` fortlaufend) |
| `npm run check` | Typprüfung inkl. Svelte |
| `npm run build` | Produktions-Build nach `dist/` (inkl. Service Worker) |
| `npm run verify` | check + test + build — **muss vor jedem Commit grün sein** |
| `npm run icons` | App-Icons aus `public/favicon.svg` neu erzeugen |
| `npm run klicktest` | bedient den Produktions-Build in headless Chrome (iPhone-Maße): Beispielpartie, Rückgängig, viele Spieler … **vor Commits mit Oberflächen-Änderungen**. Braucht Chrome (`CHROME_PFAD`), keine Pakete. Screenshots in `.klicktest/bilder/`. Abschnitte bauen aufeinander auf; neue vor `anleitungen` einhängen und die Erwartungen im Verlauf/Startmenü mitziehen |

## Aufbau
```
src/
  app-info.ts            Name, Farben, Speicher-Präfix (einzige Stelle)
  App.svelte             wählt Startmenü oder Spiel anhand der Adresse
  Start.svelte           Startmenü mit Spielkacheln, Zahnrad (Einstellungen) + Versionsanzeige
  Einstellungen.svelte   hell/dunkel, Hauptfarbe (Töne in app.css) und Textgröße; Adresse #/einstellungen
  Verlauf.svelte         „Verlauf & Bestenliste" (Vollbild-Fenster, aus Startmenü und Endstand)
  games/index.ts         Spieleliste (Registry)
  games/<id>/            ein Ordner pro Spiel (k = Kniffel, kx = Kniffel Extreme, q = Qwixx, zaehler = Zähler, liste = Rundenliste, wizard, phase10)
  games/wurfblock/       gemeinsamer Block für Kniffel-artige Spiele (k, kx):
    regelwerk.ts           Spiel als Regelwerk (Kästchen, erlaubte Werte, Bonus, Chips)
    wurf.ts                Wurf auswerten; erlaubte Werte aus allen verschiedenen Würfen
    partie.ts              Spielablauf, „Am Zug", Chips, Rückgängig – rein + getestet
    speicherformat.ts      Formatversion + Prüfung gespeicherter Daten – rein + getestet
    zustand.svelte.ts      laufende Partie je Spiel; speichert jede Änderung sofort
    *.svelte               nur Anzeige und Aufrufe (Spiel, Block, Endstand, …)
  games/k/, games/kx/    felder.ts (IDs, Namen, Kurzregeln; ohne Abhängigkeiten),
                         regeln.ts (Wertung + Regelwerk), beispielpartie.ts (Testdaten)
  games/q/               Qwixx, ein Block pro Handy: regeln.ts (rein, ohne Abhängigkeiten;
                         gespeichert wird die Liste der Aktionen, beim Laden nachgespielt
                         = regelgeprüft), zustand.svelte.ts, SpielQ.svelte
  games/zaehler/         Zähler (+/− je Spieler, für jedes Spiel): Vorlage für ein Spiel ohne
                         Würfelblock – regeln.ts (rein, mit Speicherformat), zustand, Oberfläche
  games/liste/           Rundenliste (Punkte je Runde, meiste oder wenigste gewinnen); eigener
                         Ziffernblock mit ± (ZahlEingabe.svelte), weil die iPhone-Zahlentastatur kein Minus hat
  games/wizard/          Ansagen + Stiche je Runde (60 Karten / Spieler Runden), Stichsumme geprüft
  games/phase10/         geschaffte Phasen + Strafpunkte per Kartenknopf; Rundenentwurf wird gespeichert
  lib/Aufstellung.svelte „Wer spielt mit?" für alle Spiele mit Namen (Knöpfe für bekannte Spieler,
                         min/max Spielerzahl); lib/spieler.ts: Namen-Regeln
  lib/spielerkartei.ts   bekannte Spieler mit Farbe + Symbol – rein + getestet; .svelte.ts speichert
                         unter „app:spieler" (Doppelpunkt: nie eine Spiel-ID); SpielerDialog.svelte
                         = „Spieler verwalten", Avatar.svelte = Farbkreis
  lib/verlauf.ts         fertige Partien + Bestenliste – rein + getestet; .svelte.ts speichert unter
                         „app:verlauf". Spiele melden: Würfelblock/Qwixx bei Spielende (Partie-ID; per
                         Rückgängig wieder offen → zurueckziehen), Zähler/Rundenliste beim Beenden
  lib/sicherung.ts       Spielerliste + Verlauf als Datei (Formatversion, Prüfung); Einlesen führt
                         zusammen, ersetzt nie – rein + getestet; Knöpfe in Einstellungen.svelte
  lib/rangliste.ts       Plätze nach Punkten, Gleichstand teilt den Platz
  lib/speicher.ts        IndexedDB (DB-Name mit App-Präfix), Schlüssel = Spiel-ID
  lib/gespeichert.svelte.ts  Wert, der bei jeder Änderung gespeichert wird
  lib/route.ts           Hash-Adressen (#/k), rein + getestet
  lib/router.svelte.ts   aktuelle Adresse als $state
  lib/navigation.ts      „Zurück zum Startmenü" ohne doppelte Verlaufseinträge
  lib/SpielRahmen.svelte Kopfzeile mit Zurück-Knopf und „?" (Anleitung) um jedes Spiel
  lib/AnleitungDialog.svelte  Anleitung als Vollbild-Fenster; anleitung.svelte.ts: offen + Sprungziel
  lib/UpdateHinweis.svelte  „Neue Version – neu laden" (registerType: prompt)
  lib/version.ts         sichtbare Version: package.json + Commit
  lib/einstellungen.ts   Farbschema/Hauptfarbe/Textgröße: Werte, Prüfung, Spieler ohne Wischen je Größe – rein + getestet
  lib/einstellungen.svelte.ts  speichert in localStorage (synchron: kein helles Aufblitzen beim Start) und
                         setzt data-schema, data-hauptfarbe + Schriftgröße am <html>; main.ts lädt es vor der App
```

## So kommt ein neues Spiel dazu
1. Ordner `src/games/<id>/` anlegen. `<id>` klein, nur `a–z`, `0–9`, `-`, nicht `einstellungen`
   (`FESTE_SEITEN` in `lib/route.ts`). **Die ID nie mehr ändern**: Sie steckt in Adressen und
   gespeicherten Partien.
2. Regeln in `src/games/<id>/regeln.ts` als reine Funktionen, dazu
   `regeln.test.ts`. **Kniffel-artig** (Kästchen je Kombination, Spalte je
   Spieler)? Dann nur `felder.ts` + `regeln.ts` mit einem `regelwerk(...)` wie in
   `games/kx/`, Zustand `new WurfblockZustand('<id>', REGELWERK)` und eine
   `Spiel<Name>.svelte`, die `wurfblock/Spiel.svelte` mit der Akzentfarbe
   einbindet. Fertig.
3. Sonst eigene Block-Komponente `src/games/<id>/Spiel<Name>.svelte` (Vorlage:
   `games/zaehler/`; Namen eingeben mit `lib/Aufstellung.svelte`). Den Rahmen
   mit Zurück-Knopf und Titel setzt `App.svelte` automatisch drumherum. Die
   laufende Partie liegt im Modul (`zustand.svelte.ts`), nicht in der Komponente,
   damit sie einen Abstecher ins Startmenü übersteht. Speichern über
   `new Gespeichert(<id>, leer, ausSpeicher, zuSpeicher)` (siehe
   `games/wurfblock/zustand.svelte.ts`).
   **Gespeicherte Formate nur mit neuer `FORMAT_VERSION` ändern**, sonst verlieren
   installierte Apps ihre laufende Partie. **Feld-IDs nie umbenennen**, nur die
   angezeigten Namen (Beispiel: Kniffel-Feld `fuenferpasch` heißt „Kniffel").
4. Anleitung `src/games/<id>/Anleitung.svelte` **in eigenen Worten** (nie aus der
   Verlagsanleitung abschreiben): Worum geht es, Ablauf, Sonderregeln, „So hilft dir
   die App". Listen von Kästchen/Punkten aus den Regel-Dateien erzeugen (z. B.
   `wurfblock/Kaestchenliste.svelte`), damit Text und Wertung nie auseinanderlaufen.
   Sie öffnet sich über „?" im Spielkopf (`lib/AnleitungDialog.svelte`).
5. Eintrag in `SPIELE` in `src/games/index.ts` (id, Name, Untertitel, `symbol` aus
   `lib/SpielSymbol.svelte`, `spielweise`, Komponente, `anleitung`, `zustand` für Laden +
   „Weiterspielen" im Startmenü) und den ID-Test in `src/games/index.test.ts` anpassen.
6. `npm run verify` und `npm run klicktest` müssen grün sein.

Speichern und Rangliste liegen in `src/lib/`, der Kniffel-Block in
`src/games/wurfblock/` (genutzt von k und kx). Weitere gemeinsame Teile erst
herausziehen, wenn ein zweites Spiel sie braucht.

## Basis-Pfad & Deploy
Live: **https://fgoos.github.io/spieleblock/**. Jeder Push auf `main` läuft durch
`.github/workflows/veroeffentlichen.yml`: `npm run verify`, dann GitHub Pages.

`base` kommt aus der Umgebungsvariable `BASE_PATH` (Standard `/`); der Workflow
setzt sie aus der Pages-Konfiguration (`/spieleblock/`). Manifest-`start_url`/`scope`
und der Service-Worker-Scope folgen automatisch. Die Versionsanzeige nimmt in
GitHub Actions den Commit aus `GITHUB_SHA`. Die Actions sind auf Commit-SHAs
gepinnt: beim Aktualisieren SHA und Versionskommentar gemeinsam ändern.

Die Content-Security-Policy steht als `<meta>` im gebauten `index.html` (Pages
erlaubt keine eigenen Header) und lässt nur eigene Skripte zu. Keine fremden
Skripte, Schriften oder Tracker einbinden.

## Umbenennen (zuletzt 2026-12-21: Punktum → Punktsieg → Spieleblock)
`src/app-info.ts` (Name, Kurzname, Speicher-Präfix), `name` in `package.json` und
`package-lock.json`, README, Ordner `~/Code/<name>/`, Repo-Name auf GitHub (der
Pages-Pfad folgt über `BASE_PATH` von selbst). Folgen: neue Adresse, installierte
Apps müssen neu installiert werden, ein neues Präfix verliert gespeicherte Daten (vorher „Sicherung
speichern", danach einlesen; `lib/sicherung.ts` liest auch Dateien mit früherer Kennung).
