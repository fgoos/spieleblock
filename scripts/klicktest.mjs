// Klicktest: bedient die fertig gebaute App wie ein Mensch – in headless Chrome mit
// iPhone-Maßen, gegen den Produktions-Build (mit CSP und Service Worker).
// Ohne zusätzliche Pakete: Chrome wird über das DevTools-Protokoll gesteuert
// (WebSocket ist in Node eingebaut). Aufruf: npm run klicktest
//
// Chrome wird gesucht unter CHROME_PFAD oder an den üblichen Orten (macOS, Linux).
// Screenshots landen in .klicktest/bilder/ (nicht im Repo).
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ERWARTET_1, ERWARTET_2, SPIELER_1, SPIELER_2 } from '../src/games/k/beispielpartie.ts'
import { APP } from '../src/app-info.ts'
import { FELD_INFO } from '../src/games/k/felder.ts'
import * as KX from '../src/games/kx/beispielpartie.ts'
import { FELD_INFO as KX_INFO } from '../src/games/kx/felder.ts'
import * as Q from '../src/games/q/beispielpartie.ts'
import { FARB_NAME } from '../src/games/q/regeln.ts'
import { HAUPTFARBEN } from '../src/lib/einstellungen.ts'

const REPO = join(import.meta.dirname, '..')
const ARBEIT = join(REPO, '.klicktest')
const BILDER = join(ARBEIT, 'bilder')
const BASIS = '/klicktest/' // beliebiger Unterpfad, wie später auf GitHub Pages
const PREVIEW_PORT = 4180
const CDP_PORT = 9340
const URL0 = `http://localhost:${PREVIEW_PORT}${BASIS}`
const VITE = join(REPO, 'node_modules', '.bin', 'vite')
const CHROME =
  process.env.CHROME_PFAD ??
  [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].find((p) => existsSync(p))

if (!CHROME) {
  console.error('Chrome nicht gefunden. Pfad per CHROME_PFAD angeben.')
  process.exit(2)
}

const warte = (ms) => new Promise((r) => setTimeout(r, ms))
/** Name der IndexedDB, wie in src/lib/speicher.ts */
const DATENBANK = `${APP.speicherPraefix}daten`
/** Meldungen der Seite über alle Chrome-Starts hinweg */
const MELDUNGEN = []

// ---------------------------------------------------------------------------
// Prüfungen sammeln

const ergebnisse = []
function pruefe(ok, text, ist) {
  ergebnisse.push({ ok, text })
  console.log(`${ok ? 'OK  ' : 'FEHL'} ${text}${ok ? '' : `  (ist: ${JSON.stringify(ist)})`}`)
}
const gleich = (ist, soll, text) => pruefe(JSON.stringify(ist) === JSON.stringify(soll), text, ist)

// ---------------------------------------------------------------------------
// Build und Vorschau-Server

function bauen() {
  const r = spawnSync(VITE, ['build', '--outDir', join(ARBEIT, 'dist'), '--emptyOutDir', '--logLevel', 'error'], {
    cwd: REPO,
    env: { ...process.env, BASE_PATH: BASIS },
    stdio: 'inherit',
  })
  if (r.status !== 0) throw new Error('Build fehlgeschlagen')
}

function starteVorschau() {
  // --bypass-lock: Vite erlaubt sonst nur einen Vorschau-Server je Projekt. Der Klicktest
  // hat eigenen Build-Ordner und Port, darf also neben einer laufenden Vorschau starten.
  const p = spawn(
    VITE,
    ['preview', '--outDir', join(ARBEIT, 'dist'), '--port', String(PREVIEW_PORT), '--strictPort', '--bypass-lock'],
    { cwd: REPO, env: { ...process.env, BASE_PATH: BASIS }, stdio: ['ignore', 'ignore', 'pipe'] },
  )
  p.fehlertext = ''
  p.stderr.on('data', (d) => (p.fehlertext += d))
  return p
}

async function bisErreichbar(url, versuche = 75) {
  for (let i = 0; i < versuche; i++) {
    try {
      if ((await fetch(url)).ok) return
    } catch {}
    await warte(200)
  }
  throw new Error('nicht erreichbar: ' + url)
}

// ---------------------------------------------------------------------------
// Chrome über das DevTools-Protokoll

/** Startet Chrome (Profil bleibt zwischen Starts erhalten) und verbindet sich mit dem Tab. */
async function starteChrome() {
  const prozess = spawn(
    CHROME,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      `--remote-debugging-port=${CDP_PORT}`,
      `--user-data-dir=${join(ARBEIT, 'profil')}`,
      'about:blank',
    ],
    { stdio: 'ignore' },
  )
  await bisErreichbar(`http://localhost:${CDP_PORT}/json/version`)
  const ziel = (await (await fetch(`http://localhost:${CDP_PORT}/json/list`)).json()).find((z) => z.type === 'page')
  const ws = new WebSocket(ziel.webSocketDebuggerUrl)
  await new Promise((ok, fehler) => ((ws.onopen = ok), (ws.onerror = fehler)))

  const t = { prozess, meldungen: MELDUNGEN, confirmTexte: [], confirmAntwort: true }
  let nr = 0
  const offen = new Map()
  t.send = (method, params = {}) =>
    new Promise((ok, fehler) => {
      const id = ++nr
      offen.set(id, { ok, fehler })
      ws.send(JSON.stringify({ id, method, params }))
    })
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data)
    if (m.id && offen.has(m.id)) {
      const { ok, fehler } = offen.get(m.id)
      offen.delete(m.id)
      m.error ? fehler(new Error(JSON.stringify(m.error))) : ok(m.result)
    } else if (m.method === 'Runtime.exceptionThrown') {
      const d = m.params.exceptionDetails
      t.meldungen.push('EXCEPTION ' + (d.exception?.description ?? d.text))
    } else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning', 'assert'].includes(m.params.type)) {
      t.meldungen.push('CONSOLE ' + m.params.args.map((a) => a.value ?? a.description).join(' '))
    } else if (m.method === 'Log.entryAdded' && ['error', 'warning'].includes(m.params.entry.level)) {
      t.meldungen.push('LOG ' + m.params.entry.text)
    } else if (m.method === 'Page.javascriptDialogOpening') {
      t.confirmTexte.push(m.params.message)
      t.send('Page.handleJavaScriptDialog', { accept: t.confirmAntwort })
    }
  }

  t.js = async (ausdruck) => {
    const r = await t.send('Runtime.evaluate', { expression: ausdruck, awaitPromise: true, returnByValue: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
    return r.result.value
  }
  t.bild = async (name) => {
    const r = await t.send('Page.captureScreenshot', { format: 'png' })
    writeFileSync(join(BILDER, `${name}.png`), Buffer.from(r.data, 'base64'))
  }
  t.klickBei = async (x, y) => {
    for (const type of ['mousePressed', 'mouseReleased'])
      await t.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
    await warte(120)
  }
  t.taste = async (key, code, kc) => {
    for (const type of ['keyDown', 'keyUp']) await t.send('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: kc })
    await warte(120)
  }
  t.bildschirm = (width, height) =>
    t.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true })
  /** Lädt eine Adresse und wartet, bis die App steht; installiert die Test-Helfer. */
  t.laden = async (hash = '') => {
    await t.send('Page.navigate', { url: URL0 + hash })
    await t.bereit()
  }
  t.bereit = async () => {
    for (let i = 0; i < 50 && !(await t.js('!!document.querySelector("main")').catch(() => false)); i++) await warte(100)
    await warte(150)
    await t.js(HELFER)
  }
  t.schliessen = async (hart = false) => {
    ws.close()
    t.prozess.kill(hart ? 'SIGKILL' : 'SIGTERM')
    await new Promise((r) => (t.prozess.exitCode !== null ? r() : t.prozess.once('exit', r)))
  }

  await t.send('Runtime.enable')
  await t.send('Log.enable')
  await t.send('Page.enable')
  await t.bildschirm(390, 844) // iPhone 15 Pro
  return t
}

/** Kleine Helfer, die im Browser laufen. Felder werden über ihre Beschriftung gefunden. */
const HELFER = `window.__t = {
  zelle(name, feld) { return [...document.querySelectorAll('button.zelle')].find(b => b.getAttribute('aria-label').startsWith(name + ', ' + feld + ':')) },
  klickeZelle(name, feld) { const b = this.zelle(name, feld); if (!b) throw new Error('Zelle fehlt: ' + name + ' ' + feld); b.click() },
  dialog() { return document.querySelector('dialog[open]') },
  klickeWert(wert) {
    const d = this.dialog(); if (!d) throw new Error('kein Dialog offen')
    const b = wert === 0 ? d.querySelector('.streichen') : [...d.querySelectorAll('.wert')].find(x => x.childNodes[0].textContent.trim() === String(wert))
    if (!b) throw new Error('Wert fehlt: ' + wert); b.click()
  },
  werte() { return [...document.querySelectorAll('dialog[open] .wert')].map(b => b.childNodes[0].textContent.trim()) },
  zeile(titel) { const tr = [...document.querySelectorAll('tbody tr')].find(r => r.querySelector('th').textContent.trim().startsWith(titel)); return tr ? [...tr.querySelectorAll('td')].map(td => td.textContent.trim()) : null },
  dran() { return document.querySelector('.dran-zeile strong')?.textContent ?? null },
  endstand() { return [...document.querySelectorAll('.endstand li')].map(li => li.textContent.replace(/\\s+/g, ' ').trim()) },
  text(sel) { return document.querySelector(sel)?.textContent.replace(/\\s+/g, ' ').trim() ?? null },
  staende() { const w = Object.fromEntries([...document.querySelectorAll('.weiter')].map(r => [r.querySelector('.name').textContent, r.querySelector('.status').textContent])); return [...document.querySelectorAll('.kachel .name')].map(n => w[n.textContent] ?? null) },
  namen() { return [...document.querySelectorAll('thead th.name .kopfname')].map(t => t.textContent) },
  plaetze() { return [...document.querySelectorAll('thead th.name')].map(th => th.querySelector('.kopfplatz')?.textContent.replace('Platz', '').trim() ?? null) },
  klicke(sel, text) { const b = [...document.querySelectorAll(sel)].find(x => !text || x.textContent.includes(text)); if (!b) throw new Error('fehlt: ' + sel + ' ' + (text ?? '')); b.click() },
  qZelle(label) { const b = [...document.querySelectorAll('button.zahl')].find(x => { const l = x.getAttribute('aria-label'); return l === label || l.startsWith(label + ',') }); if (!b) throw new Error('Qwixx-Feld fehlt: ' + label); return b },
  tippeNamen(namen) { namen.forEach((n, i) => { const e = document.querySelector('#name-' + i); e.value = n; e.dispatchEvent(new Event('input', { bubbles: true })) }) },
}; true`

/** Ein Feld antippen und einen Wert wählen (0 = streichen). */
async function trageEin(t, name, feld, wert) {
  await t.js(`__t.klickeZelle(${JSON.stringify(name)}, ${JSON.stringify(FELD_INFO[feld].name)})`)
  await warte(40)
  await t.js(`__t.klickeWert(${wert})`)
  await warte(60)
}

/** Die Beispielpartie im Wechsel: Rot, Blau, Rot, Blau … */
const ZUEGE = SPIELER_1.flatMap((z, i) => [
  ['Rot', z],
  ['Blau', SPIELER_2[i]],
])

// ---------------------------------------------------------------------------
// Abschnitte

async function aufstellungUndBlock(t) {
  await t.laden('#/k')
  gleich(await t.js('__t.text(".aufstellung h2")'), 'Wer spielt mit?', 'Aufstellung erscheint')
  gleich(await t.js('document.querySelectorAll(".aufstellung input").length'), 2, 'zwei Namensfelder vorbelegt')
  await t.js('__t.tippeNamen(["Rot", "Blau"])')
  await t.bild('01-aufstellung')
  await t.js('__t.klicke(".los")')
  await warte(100)
  gleich(await t.js('__t.namen()'), ['Rot', 'Blau'], 'Block mit zwei Spalten')
  gleich(await t.js('__t.dran()'), 'Rot', 'Rot ist zuerst am Zug')
  gleich(await t.js('__t.plaetze()'), ['1.', '1.'], 'Rangliste: am Anfang teilen sich alle Platz 1')
  gleich(await t.js('document.querySelector(".rueckgaengig").disabled'), true, 'Rückgängig anfangs gesperrt')
  gleich(await t.js('document.documentElement.scrollWidth <= innerWidth'), true, 'kein seitliches Scrollen bei 2 Spielern (390 px)')
  await t.bild('02-block-leer')
}

async function auswahlBedienen(t) {
  const r = await t.js(
    '(() => { const b = __t.zelle("Rot", "Einser"); b.scrollIntoView({block:"center"}); const q = b.getBoundingClientRect(); return {x: q.x + q.width/2, y: q.y + q.height/2} })()',
  )
  await t.klickBei(r.x, r.y)
  gleich(await t.js('!!__t.dialog()'), true, 'Antippen (echter Klick) öffnet die Auswahl')
  gleich(await t.js('__t.werte()'), ['1', '2', '3', '4', '5'], 'Einser: nur 1–5 angeboten')
  await t.taste('Escape', 'Escape', 27)
  gleich(await t.js('!!__t.dialog()'), false, 'Escape schließt die Auswahl')
  await t.js('__t.klickeZelle("Rot", "Einser")')
  await warte(50)
  await t.klickBei(195, 60) // oben = abgedunkelter Hintergrund
  gleich(await t.js('!!__t.dialog()'), false, 'Tippen auf den Hintergrund schließt die Auswahl')
  gleich(await t.js('__t.zeile("Einser")'), ['', ''], '… ohne etwas einzutragen')
}

/** Spielt die Beispielpartie ab Zug `ab` bis vor Zug `bis` über die Oberfläche. */
async function beispielpartie(t, ab = 0, bis = ZUEGE.length) {
  const erwarteteWerte = {
    dreier: ['3', '6', '9', '12', '15'],
    dreierpasch: Array.from({ length: 26 }, (_, i) => String(i + 5)),
    fullHouse: ['25'],
    grosseStrasse: ['40'],
  }
  let zugFehler = 0
  for (const [name, [feld, wert]] of ZUEGE.slice(ab, bis)) {
    if ((await t.js('__t.dran()')) !== name) zugFehler++
    await t.js(`__t.klickeZelle(${JSON.stringify(name)}, ${JSON.stringify(FELD_INFO[feld].name)})`)
    await warte(40)
    if (name === 'Rot' && erwarteteWerte[feld]) {
      gleich(await t.js('__t.werte()'), erwarteteWerte[feld], `${FELD_INFO[feld].name}: angebotene Werte`)
      if (feld === 'dreier' || feld === 'dreierpasch') await t.bild(`03-auswahl-${feld}`)
    }
    await t.js(`__t.klickeWert(${wert})`)
    await warte(60)
    if (await t.js('!!__t.dialog()')) zugFehler++
    if (feld === 'sechser' && name === 'Blau') {
      gleich(await t.js('__t.zeile("Summe oben")'), ['63', '60'], 'Summe oben nach dem oberen Teil')
      gleich(await t.js('[__t.zeile("Gesamt"), __t.plaetze()]'), [['98', '60'], ['1.', '2.']], 'Rangliste während der Partie: Rot vorn (98 zu 60)')
      gleich(await t.js('__t.zeile("Bonus")'), ['35', '0'], 'Bonus: Rot 35, Blau 0 (verpasst)')
      await t.js('scrollTo(0, 520)')
      await warte(50)
      gleich(
        Math.round(await t.js('document.querySelector("thead th.ecke").getBoundingClientRect().top')),
        56,
        'Spaltenköpfe bleiben beim Scrollen unter der Kopfzeile (56 px)',
      )
      await t.bild('04-block-gescrollt')
    }
  }
  gleich(zugFehler, 0, `Züge ${ab + 1}–${bis}: „Am Zug" stimmte jedes Mal, jede Auswahl schloss sich`)
}

async function endstandPruefen(t) {
  gleich(await t.js('__t.zeile("Summe unten")'), [String(ERWARTET_1[2]), String(ERWARTET_2[2])], 'Summe unten 190 / 129')
  gleich(await t.js('__t.zeile("Gesamt")'), [String(ERWARTET_1[3]), String(ERWARTET_2[3])], 'Gesamt 288 / 189 (= Handrechnung)')
  gleich(await t.js('__t.endstand()'), ['1. Rot 288', '2. Blau 189'], 'Endstand mit Plätzen')
  gleich(await t.js('__t.dran()'), null, 'niemand mehr am Zug')
  gleich(await t.js('__t.zeile("Viererpasch")'), ['–', '26'], 'gestrichen wird als – angezeigt')
  await warte(600)
  await t.bild('05-endstand')
}

async function rueckgaengigUndKorrektur(t) {
  gleich(await t.js('__t.text(".rueckgaengig small")'), 'Blau · Chance', 'Rückgängig nennt, was es zurücknimmt')
  await t.js('__t.klicke(".rueckgaengig")')
  await warte(60)
  gleich(await t.js('__t.endstand()'), [], 'nach Rückgängig: Endstand weg')
  gleich(await t.js('__t.zeile("Chance")'), ['23', ''], '… Blaus Chance wieder leer')
  gleich(await t.js('__t.dran()'), 'Blau', '… und Blau wieder am Zug')
  await trageEin(t, 'Blau', 'chance', 21)
  gleich(await t.js('__t.zeile("Gesamt")'), ['288', '189'], 'wieder eingetragen: 288 / 189')

  await t.js('__t.klickeZelle("Rot", "Chance")')
  await warte(40)
  gleich(await t.js('__t.text("dialog[open] .wert.aktuell")'), '23', 'belegtes Feld: aktueller Wert markiert')
  gleich(await t.js('!!document.querySelector("dialog[open] .leise")'), true, '… mit „Feld leeren"')
  await t.js('__t.klickeWert(24)')
  await warte(60)
  gleich(await t.js('__t.zeile("Gesamt")'), ['289', '189'], 'Korrektur 23 → 24 ändert Gesamt auf 289')
  await t.js('__t.klicke(".rueckgaengig")')
  await warte(60)
  gleich(await t.js('__t.zeile("Gesamt")'), ['288', '189'], 'Rückgängig nimmt die Korrektur zurück')
}

async function abstecherInsStartmenue(t) {
  await t.js('location.hash = "#/"')
  await warte(150)
  gleich(await t.js('!!document.querySelector(".kachel")'), true, 'Wechsel ins Startmenü')
  await t.js('location.hash = "#/k"')
  await warte(150)
  gleich(await t.js('__t.zeile("Gesamt")'), ['288', '189'], 'zurück im Spiel: Partie unverändert')
}

async function nochmalUndBeenden(t) {
  await t.js('__t.klicke(".endstand button", "Nochmal")')
  await warte(80)
  gleich(await t.js('__t.zeile("Gesamt")'), ['0', '0'], '„Nochmal spielen": leerer Block')
  gleich(await t.js('__t.namen()'), ['Rot', 'Blau'], '… mit denselben Spielern')
  await trageEin(t, 'Rot', 'chance', 20)
  t.confirmAntwort = false
  await t.js('__t.klicke(".beenden")')
  await warte(80)
  gleich(await t.js('__t.zeile("Chance")'), ['20', ''], '„Beenden" abgebrochen: Partie bleibt')
  t.confirmAntwort = true
  const vorher = t.confirmTexte.length
  await t.js('__t.klicke(".beenden")')
  await warte(80)
  gleich(t.confirmTexte.length - vorher, 1, 'Beenden fragt vorher nach')
  gleich(
    await t.js('[...document.querySelectorAll(".aufstellung input")].map(i => i.value)'),
    ['Rot', 'Blau'],
    'nach Beenden: Aufstellung mit den letzten Namen',
  )
}

async function vieleUndWenigeSpieler(t) {
  await t.js('[...document.querySelectorAll(".entfernen")][1].click()')
  await warte(50)
  await t.js('__t.klicke(".los")')
  await warte(80)
  gleich(await t.js('__t.dran()'), null, 'ein Spieler: keine „Am Zug"-Zeile')
  gleich(await t.js('__t.namen().length'), 1, 'ein Spieler: eine Spalte')
  gleich(await t.js('__t.plaetze()'), [null], 'ein Spieler: kein Platz in der Kopfleiste')
  await t.js('__t.klicke(".beenden")')
  await warte(80)
  for (let i = 0; i < 7; i++) {
    await t.js('document.querySelector(".hinzufuegen")?.click()')
    await warte(30)
  }
  gleich(await t.js('document.querySelectorAll(".aufstellung input").length'), 8, 'höchstens 8 Spieler')
  gleich(await t.js('!!document.querySelector(".hinzufuegen")'), false, '… dann verschwindet „+ Spieler"')
  await t.js('__t.klicke(".los")')
  await warte(80)
  gleich(
    await t.js('__t.namen()'),
    ['Rot', 'Spieler 2', 'Spieler 3', 'Spieler 4', 'Spieler 5', 'Spieler 6', 'Spieler 7', 'Spieler 8'],
    'leere Namen → „Spieler n"',
  )
  gleich(
    await t.js('(() => { const b = document.querySelector(".block"); return b.scrollWidth > b.clientWidth })()'),
    true,
    '8 Spieler: Block lässt sich seitlich wischen',
  )
  gleich(await t.js('document.documentElement.scrollWidth <= innerWidth'), true, '… die Seite selbst bleibt fest')
  await t.bild('06-acht-spieler')

  // 6 Spieler auf einem schmalen Android (360 px)
  await t.bildschirm(360, 780)
  await t.js('__t.klicke(".beenden")')
  await warte(80)
  for (let i = 0; i < 2; i++) {
    await t.js('[...document.querySelectorAll(".entfernen")].at(-1).click()')
    await warte(30)
  }
  await t.js('__t.tippeNamen(["Rot", "Maximiliane"])')
  await t.js('__t.klicke(".los")')
  await warte(80)
  gleich(await t.js('__t.namen().length'), 6, 'sechs Spieler')
  gleich(await t.js('document.documentElement.scrollWidth <= innerWidth'), true, '6 Spieler auf 360 px: nichts ragt seitlich heraus')
  gleich(
    await t.js('(() => { const b = document.querySelector(".block"); return b.scrollWidth <= b.clientWidth })()'),
    true,
    '… und der Block muss nicht gewischt werden',
  )
  await t.bild('07-sechs-spieler-360')
  await t.bildschirm(390, 844)
}

// ---------------------------------------------------------------------------
// Kniffel Extreme (AP11/AP12): 22 Kästchen, Zusatzwurf-Chips

const ZUEGE_KX = KX.SPIELER_1.flatMap((z, i) => [
  ['Rot', z],
  ['Blau', KX.SPIELER_2[i]],
])
const chipsImKopf = (t) => t.js('[...document.querySelectorAll("thead .chips")].map(c => c.textContent)')

async function trageEinKX(t, name, feld, wert) {
  await t.js(`__t.klickeZelle(${JSON.stringify(name)}, ${JSON.stringify(KX_INFO[feld].name)})`)
  await warte(40)
  await t.js(`__t.klickeWert(${wert})`)
  await warte(60)
}

async function kniffelExtreme(t) {
  await t.laden('#/kx')
  gleich(await t.js('__t.text(".aufstellung h2")'), 'Wer spielt mit?', 'Kniffel Extreme: eigene Aufstellung')
  await t.js('__t.tippeNamen(["Rot", "Blau"])')
  await t.js('__t.klicke(".los")')
  await warte(100)
  gleich(await t.js('document.querySelectorAll("tbody tr:not(.summe):not(.teil)").length'), 22, '22 Kästchen')
  gleich(await t.js('__t.text("tbody tr.summe th small")'), 'ab 73', 'Bonus ab 73')
  gleich(await chipsImKopf(t), ['●●●', '●●●'], 'jeder startet mit 3 Chips')
  gleich(await t.js('__t.text(".chip-knopf")'), 'Zusatzwurf-Chip einsetzen noch 3', 'Chip-Knopf beim Spieler am Zug')
  await t.bild('10-extreme-start')

  await t.js('__t.klicke(".chip-knopf")')
  await warte(60)
  gleich(await chipsImKopf(t), ['●●○', '●●●'], 'Chip eingesetzt: Rot hat noch 2')
  gleich(
    await t.js('[__t.text(".chip-knopf"), document.querySelector(".chip-knopf").disabled]'),
    ['Chip für diesen Zug eingesetzt', true],
    'höchstens ein Chip pro Zug',
  )
  gleich(await t.js('__t.text(".rueckgaengig small")'), 'Rot · Zusatzwurf-Chip', 'Rückgängig nennt den Chip')
  await t.js('__t.klicke(".rueckgaengig")')
  await warte(60)
  gleich(await chipsImKopf(t), ['●●●', '●●●'], 'Rückgängig gibt den Chip zurück')
  await t.js('__t.klicke(".chip-knopf")')
  await warte(60)

  const [, [feld0, wert0]] = ZUEGE_KX[0]
  await trageEinKX(t, 'Rot', feld0, wert0)
  gleich(await t.js('[__t.dran(), __t.text(".chip-knopf")]'), ['Blau', 'Zusatzwurf-Chip einsetzen noch 3'], 'nach Rots Eintrag: Blau ist dran, mit eigenen Chips')
  await t.send('Page.reload')
  await t.bereit()
  gleich(await chipsImKopf(t), ['●●○', '●●●'], 'Chips überstehen Neuladen')

  await t.js(`__t.klickeZelle("Blau", "Super-Chance")`)
  await warte(60)
  const werte = await t.js('__t.werte()')
  gleich([werte.length, werte[0], werte.at(-1)], [35, '10', '78'], 'Super-Chance: 35 Werte von 10 bis 78')
  gleich(
    await t.js('document.querySelector("dialog[open] .leise").getBoundingClientRect().bottom <= innerHeight'),
    true,
    '… und die Auswahl passt mit „Abbrechen" auf den Bildschirm',
  )
  await t.bild('11-extreme-super-chance')
  await t.taste('Escape', 'Escape', 27)

  // Rest der Partie; Blau setzt in seinen ersten drei Zügen je einen Chip ein.
  let zugFehler = 0
  for (const [i, [name, [feld, wert]]] of ZUEGE_KX.entries()) {
    if (i === 0) continue
    if ((await t.js('__t.dran()')) !== name) zugFehler++
    if (name === 'Blau' && i <= 5) {
      await t.js('__t.klicke(".chip-knopf")')
      await warte(40)
    }
    if (name === 'Blau' && i === 7) {
      gleich(await t.js('[__t.text(".chip-knopf"), document.querySelector(".chip-knopf").disabled]'), ['Keine Chips mehr', true], 'nach drei Chips: keine mehr')
    }
    await trageEinKX(t, name, feld, wert)
    if (await t.js('!!__t.dialog()')) zugFehler++
  }
  gleich(zugFehler, 0, 'Beispielpartie Kniffel Extreme: „Am Zug" stimmte jedes Mal')
  gleich(await t.js('__t.zeile("Summe oben")'), [String(KX.ERWARTET_1[0]), String(KX.ERWARTET_2[0])], 'Summe oben 77 / 72')
  gleich(await t.js('__t.zeile("Bonus")'), ['45', '0'], 'Bonus 45 / 0 (72 ist einer zu wenig)')
  gleich(await t.js('__t.zeile("Gesamt")'), [String(KX.ERWARTET_1[3]), String(KX.ERWARTET_2[3])], 'Gesamt 551 / 521 (= Handrechnung)')
  gleich(await t.js('__t.endstand()'), ['1. Rot 551', '2. Blau 521'], 'Endstand Kniffel Extreme')
  gleich(await chipsImKopf(t), ['●●○', '○○○'], 'Chips am Ende: Rot 2, Blau 0')
  await warte(600)
  await t.bild('12-extreme-endstand')

  await t.laden('')
  gleich(
    await t.js('[...document.querySelectorAll(".kachel .name")].map((n, i) => n.textContent + ": " + (__t.staende()[i] ?? "–"))'),
    ['Kniffel: Runde 1 von 13 · Rot ist dran', 'Kniffel Extreme: Partie beendet · Endstand ansehen', 'Qwixx: –', 'Zähler: –', 'Rundenliste: –', 'Wizard: –', 'Phase 10: –'],
    'Startmenü: sieben Spiele, jedes mit eigenem Stand',
  )
  await t.bild('13-start-drei-spiele')
}

// ---------------------------------------------------------------------------
// Qwixx (AP7/AP8): ein Block pro Handy

async function qwixx(t) {
  await t.laden('#/q')
  gleich(await t.js('[...document.querySelectorAll(".spalte .kopf")].map(k => k.textContent)'), ['Rot', 'Gelb', 'Grün', 'Blau'], 'Qwixx: vier Farbspalten')
  gleich(await t.js('document.querySelectorAll("button.zahl").length'), 44, '… mit je 11 Zahlen')
  gleich(
    await t.js('[...document.querySelectorAll(".spalte")].map(s => s.querySelector("button.zahl").textContent.trim())'),
    ['2', '2', '12', '12'],
    'Rot/Gelb beginnen mit 2, Grün/Blau mit 12',
  )
  gleich(await t.js('document.documentElement.scrollWidth <= innerWidth'), true, 'Qwixx passt ohne seitliches Scrollen (390 px)')
  await t.bild('14-qwixx-leer')

  await t.js('__t.qZelle("Rot 12").click()')
  await warte(60)
  gleich(
    await t.js('[__t.text(".hinweis"), __t.qZelle("Rot 12").getAttribute("aria-label")]'),
    ['Die 12 erst ab 5 Kreuzen in dieser Reihe', 'Rot 12'],
    'ganz rechts erst ab 5 Kreuzen: Hinweis statt Kreuz',
  )

  for (const a of Q.BEISPIEL) {
    if (a.art === 'kreuz') await t.js(`__t.qZelle(${JSON.stringify(FARB_NAME[a.farbe] + ' ' + a.zahl)}).click()`)
    else await t.js('__t.klicke(".fehlwurf-knopf")')
    await warte(40)
    if (a.art === 'kreuz' && a.farbe === 'rot' && a.zahl === 6) {
      gleich(
        await t.js('[__t.qZelle("Rot 5").disabled, __t.qZelle("Rot 5").getAttribute("aria-label")]'),
        [true, 'Rot 5, ausgelassen'],
        'übersprungene Zahl ist ausgelassen und gesperrt',
      )
    }
  }
  gleich(await t.js('[...document.querySelectorAll(".reihenpunkte strong")].map(s => s.textContent)'), ['10', '6', '28', '36'], 'Reihenpunkte wie im Beispiel der Regel')
  gleich(await t.js('__t.text(".abzug")'), '−10', '2 Fehlwürfe = −10')
  gleich(await t.js('__t.text(".gesamt strong")'), String(Q.ERWARTET.gesamt), 'Gesamt 70 (= Beispiel der Regel)')
  gleich(await t.js('!!document.querySelector(".schloss.selbst")'), true, 'Blau selbst abgeschlossen: Schloss zählt als Kreuz')
  gleich(await t.js('!!document.querySelector(".ende")'), false, 'eine geschlossene Reihe: noch kein Spielende')
  await t.bild('15-qwixx-beispiel')

  t.confirmAntwort = true
  await t.js('[...document.querySelectorAll(".schloss")][1].click()') // Gelb
  await warte(80)
  gleich(await t.js('__t.text(".ende p")'), 'Zwei Reihen sind geschlossen. Dein Ergebnis: 70 Punkte', 'Spielende, sobald zwei Reihen geschlossen sind')
  gleich(await t.js('__t.qZelle("Gelb 11").disabled'), true, 'von anderen geschlossene Reihe ist gesperrt')
  gleich(await t.js('__t.text(".rueckgaengig small")'), 'Gelb von anderen geschlossen', 'Rückgängig nennt die Aktion')
  await t.js('scrollTo(0, 0)')
  await t.bild('16-qwixx-spielende')
  await t.js('__t.klicke(".rueckgaengig")')
  await warte(60)
  gleich(await t.js('!!document.querySelector(".ende")'), false, 'Rückgängig: kein Spielende mehr')

  await t.send('Page.reload')
  await t.bereit()
  gleich(await t.js('[__t.text(".gesamt strong"), !!document.querySelector(".schloss.selbst")]'), ['70', true], 'Qwixx übersteht Neuladen')
  await t.laden('')
  gleich(
    await t.js('__t.staende()[2]'),
    'Partie läuft · 70 Punkte',
    'Startmenü zeigt die laufende Qwixx-Partie unter „Weiterspielen"',
  )

  await t.laden('#/q')
  await t.js('__t.klicke(".neu")')
  await warte(60)
  gleich(await t.js('__t.text(".gesamt strong")'), '0', 'Neue Partie: leerer Block')
  for (let i = 0; i < 4; i++) {
    await t.js('__t.klicke(".fehlwurf-knopf")')
    await warte(30)
  }
  gleich(
    await t.js('[__t.text(".ende p"), document.querySelector(".fehlwurf-knopf").disabled]'),
    ['Vier Fehlwürfe. Dein Ergebnis: -20 Punkte', true],
    'Spielende beim vierten Fehlwurf, kein fünfter möglich',
  )
}

// ---------------------------------------------------------------------------
// Anleitungen (AP13)

const anleitungOffen = (t) => t.js('!!document.querySelector("dialog.anleitung[open]")')
const imBild = (t, sel) =>
  t.js(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight })()`)

// ---------------------------------------------------------------------------
// AP24: Einfacher Zähler

const zaehlerPunkte = (t) => t.js('[...document.querySelectorAll(".zeile .punkte")].map(p => p.textContent.trim())')
const zaehlerPlaetze = (t) => t.js('[...document.querySelectorAll(".zeile")].map(z => z.querySelector(".platz")?.textContent.replace("Platz", "").trim() ?? null)')
async function zaehlerTippe(t, name, knopf) {
  await t.js(`[...document.querySelectorAll(".zeile")].find(z => z.querySelector(".name").textContent === ${JSON.stringify(name)}).querySelector(".${knopf}").click()`)
  await warte(30)
}
async function zaehlerSchritt(t, s) {
  await t.js(`[...document.querySelectorAll(".schritt")].find(b => b.textContent.trim() === "${s}").click()`)
  await warte(30)
}

async function zaehler(t) {
  await t.laden('#/zaehler')
  gleich(await t.js('__t.text(".aufstellung h2")'), 'Wer spielt mit?', 'Zähler: dieselbe Aufstellung wie Kniffel')
  await t.js('__t.tippeNamen(["Anna", "Ben"])')
  await t.js('__t.klicke(".los")')
  await warte(100)
  gleich([await zaehlerPunkte(t), await zaehlerPlaetze(t)], [['0', '0'], ['1.', '1.']], 'Zähler: beide bei 0, gemeinsam auf Platz 1')
  gleich(await t.js('document.querySelector(".rueckgaengig").disabled'), true, '… Rückgängig anfangs gesperrt')

  for (let i = 0; i < 3; i++) await zaehlerTippe(t, 'Anna', 'plus')
  await zaehlerSchritt(t, 10)
  gleich(await t.js('[document.querySelector(".zeile .plus").textContent.trim(), document.querySelector(".zeile .minus").textContent.trim()]'), ['+10', '−10'], 'Schrittweite 10: Knöpfe zeigen +10 / −10')
  await zaehlerTippe(t, 'Ben', 'plus')
  await zaehlerTippe(t, 'Anna', 'minus')
  gleich([await zaehlerPunkte(t), await zaehlerPlaetze(t)], [['-7', '10'], ['2.', '1.']], 'Anna 3 − 10 = −7, Ben 10: Ben vorn')
  gleich(await t.js('__t.text(".rueckgaengig small")'), 'Anna −10', 'Rückgängig nennt den letzten Schritt')
  await t.js('__t.klicke(".rueckgaengig")')
  await warte(40)
  gleich(await zaehlerPunkte(t), ['3', '10'], 'Rückgängig: Anna wieder bei 3')
  await t.bild('32-zaehler')

  await t.send('Page.reload')
  await t.bereit()
  gleich(
    [await zaehlerPunkte(t), await t.js('document.querySelector(".schritt[aria-pressed=true]").textContent.trim()')],
    [['3', '10'], '10'],
    'Zähler übersteht Neuladen (Punkte und Schrittweite)',
  )
  await t.laden('')
  gleich(await t.js('__t.staende()[3]'), 'Ben vorn · 10 Punkte', 'Startmenü: „Weiterspielen" zeigt den Zähler')

  // Große Schrift auf schmalem Handy: Name oben, Knöpfe darunter, nichts ragt heraus
  await t.bildschirm(360, 780)
  await ladeMit(t, { farbschema: 'hell', textgroesse: 'sehr-gross' }, '#/zaehler')
  gleich(await t.js('document.documentElement.scrollWidth <= innerWidth'), true, 'Zähler sehr groß auf 360 px: nichts ragt seitlich heraus')
  gleich(await ragtHeraus(t, '.zeile .plus, .zeile .minus, .zeile .punkte, .schritt, .aktionen button'), [], '… Knöpfe und Punkte passen')
  await t.bild('33-zaehler-sehr-gross-360')
  await t.js(`localStorage.removeItem(${JSON.stringify(`${APP.speicherPraefix}einstellungen`)}); true`)
  await t.bildschirm(390, 844)
  await t.laden('#/zaehler')
  await t.send('Page.reload')
  await t.bereit()

  t.confirmAntwort = true
  await t.js('__t.klicke(".beenden")')
  await warte(80)
  gleich(
    await t.js('[...document.querySelectorAll(".aufstellung input")].map(i => i.value)'),
    ['Anna', 'Ben'],
    'Zähler beenden: Aufstellung mit den letzten Namen',
  )
}

// ---------------------------------------------------------------------------
// AP25: Rundenliste

const listeSummen = (t) => t.js('[...document.querySelectorAll("thead th.name .kopfpunkte")].map(p => p.textContent.trim())')
const listePlaetze = (t) => t.js('[...document.querySelectorAll("thead th.name .kopfplatz")].map(p => p.textContent.replace("Platz", "").trim())')
const eingabeOffen = (t) => t.js('!!document.querySelector("dialog.zahl-eingabe[open]")')
const eingabeFuer = (t) => t.js('document.querySelector("dialog.zahl-eingabe[open] .wer")?.textContent ?? null')
async function listeFeld(t, name, runde) {
  await t.js(`[...document.querySelectorAll("button.zelle")].find(b => b.getAttribute("aria-label").startsWith(${JSON.stringify(name + ', Runde ' + runde + ':')})).click()`)
  await warte(60)
}
/** Im offenen Ziffernblock einen Wert eintippen und eintragen (negativ über ±). */
async function listeTippe(t, wert) {
  for (const z of String(Math.abs(wert))) {
    await t.js(`[...document.querySelectorAll("dialog.zahl-eingabe[open] .taste")].find(b => b.textContent.trim() === "${z}").click()`)
  }
  if (wert < 0) await t.js('document.querySelector("dialog.zahl-eingabe[open] .plusminus").click()')
  await t.js('document.querySelector("dialog.zahl-eingabe[open] .eintragen").click()')
  await warte(80)
}
// Handrechnung: Anna 12 + 0 − 5 + 30 + 7 = 44 · Ben 8 + 25 + 10 − 3 + 0 = 40 · Cem 20 + 15 + 0 + 4 + 9 = 48
const LISTE_RUNDEN = [[12, 8, 20], [0, 25, 15], [-5, 10, 0], [30, -3, 4], [7, 0, 9]]

async function rundenliste(t) {
  await t.laden('#/liste')
  gleich(await t.js('__t.text(".aufstellung h2")'), 'Wer spielt mit?', 'Rundenliste: dieselbe Aufstellung')
  await t.js('__t.klicke(".hinzufuegen")')
  await warte(30)
  await t.js('__t.tippeNamen(["Anna", "Ben", "Cem"])')
  await t.js('__t.klicke(".los")')
  await warte(100)
  gleich([await listeSummen(t), await t.js('document.querySelectorAll("button.zelle").length')], [['0', '0', '0'], 3], 'eine leere Runde, alle bei 0')

  let springtWeiter = true
  for (const [r, runde] of LISTE_RUNDEN.entries()) {
    if (r === 0) await listeFeld(t, 'Anna', 1)
    else {
      await t.js('__t.klicke(".neue-runde")')
      await warte(80)
    }
    for (const [s, wert] of runde.entries()) {
      if ((await eingabeFuer(t)) !== ['Anna', 'Ben', 'Cem'][s]) springtWeiter = false
      if (r === 2 && s === 0) await t.bild('35-liste-eingabe')
      await listeTippe(t, wert)
    }
    if (await eingabeOffen(t)) springtWeiter = false
  }
  gleich(springtWeiter, true, 'Eintragen springt zum nächsten leeren Feld der Runde; neue Runde öffnet das erste Feld')
  gleich([await listeSummen(t), await listePlaetze(t)], [['44', '40', '48'], ['2.', '3.', '1.']], 'Partie mit 5 Runden = Handrechnung (44 / 40 / 48), Cem vorn')

  await t.js('[...document.querySelectorAll(".wertung button")][1].click()')
  await warte(40)
  gleich(await listePlaetze(t), ['2.', '1.', '3.'], '„die wenigsten" gewinnen: Ben vorn')

  await listeFeld(t, 'Anna', 2)
  await listeTippe(t, 6)
  gleich([await listeSummen(t), await eingabeOffen(t)], [['50', '40', '48'], false], 'Feld ändern: Anna Runde 2 von 0 auf 6')
  t.confirmAntwort = true
  await listeFeld(t, 'Ben', 3)
  await t.js('document.querySelector("dialog.zahl-eingabe[open] .runde-loeschen").click()')
  await warte(80)
  gleich(
    [await listeSummen(t), await t.js('document.querySelectorAll("button.zelle").length')],
    [['55', '30', '48'], 12],
    'Runde 3 gelöscht: ihre Punkte fallen weg, 4 Runden bleiben',
  )
  await t.bild('34-liste')

  await t.send('Page.reload')
  await t.bereit()
  gleich(
    [await listeSummen(t), await t.js('[...document.querySelectorAll(".wertung button")][1].getAttribute("aria-pressed")')],
    [['55', '30', '48'], 'true'],
    'Rundenliste übersteht Neuladen (Punkte und Wertung)',
  )
  await t.laden('')
  gleich(await t.js('__t.staende()[4]'), 'Runde 4 · Ben vorn', 'Startmenü: „Weiterspielen" zeigt die Rundenliste')

  await t.bildschirm(360, 780)
  await ladeMit(t, { farbschema: 'hell', textgroesse: 'sehr-gross' }, '#/liste')
  gleich(await t.js('document.documentElement.scrollWidth <= innerWidth'), true, 'Rundenliste sehr groß auf 360 px: nichts ragt seitlich heraus')
  gleich(await ragtHeraus(t, '.block td, .block .zelle, .wertung button, .neue-runde'), [], '… Felder und Knöpfe passen')
  await t.bild('36-liste-sehr-gross-360')
  await t.js(`localStorage.removeItem(${JSON.stringify(`${APP.speicherPraefix}einstellungen`)}); true`)
  await t.bildschirm(390, 844)
  await t.laden('#/liste')
  await t.send('Page.reload')
  await t.bereit()

  await t.js('__t.klicke(".beenden")')
  await warte(80)
  gleich(
    await t.js('[...document.querySelectorAll(".aufstellung input")].map(i => i.value)'),
    ['Anna', 'Ben', 'Cem'],
    'Liste beenden: Aufstellung mit den letzten Namen',
  )
}

// ---------------------------------------------------------------------------
// AP14: Spielerkartei (bekannte Spieler mit Farbe und Symbol)

const chipNamen = (t) => t.js('[...document.querySelectorAll(".chip span:not(.avatar)")].map(s => s.textContent.trim())')
const gedrueckteChips = (t) => t.js('[...document.querySelectorAll(".chip[aria-pressed=true] span:not(.avatar)")].map(s => s.textContent.trim())')
const aufstellungNamen = (t) => t.js('[...document.querySelectorAll(".aufstellung input")].map(i => i.value)')
async function tippeChip(t, name) {
  await t.js(`[...document.querySelectorAll(".chip")].find(c => c.querySelector("span:not(.avatar)").textContent.trim() === ${JSON.stringify(name)}).click()`)
  await warte(40)
}
const verwaltungOffen = (t) => t.js('!!document.querySelector("dialog.spieler-dialog[open]")')
async function bearbeite(t, name) {
  await t.js(`[...document.querySelectorAll("dialog.spieler-dialog .eintrag")].find(e => e.querySelector(".name").textContent === ${JSON.stringify(name)}).click()`)
  await warte(60)
}
async function setzeKarteiName(t, name) {
  await t.js(`(() => { const e = document.querySelector("#spieler-name"); e.value = ${JSON.stringify(name)}; e.dispatchEvent(new Event("input", { bubbles: true })) })()`)
  await warte(20)
}

async function spielerkartei(t) {
  await t.laden('#/zaehler')
  gleich(await aufstellungNamen(t), ['Anna', 'Ben'], 'Aufstellung mit den letzten Namen')
  const chips = await chipNamen(t)
  gleich(['Anna', 'Ben', 'Cem'].every((n) => chips.includes(n)), true, 'Gespielte Namen stehen als bekannte Spieler bereit')
  gleich(await gedrueckteChips(t), ['Anna', 'Ben'].filter((n) => chips.includes(n)).sort((a, b) => chips.indexOf(a) - chips.indexOf(b)), '… wer schon eingetragen ist, ist markiert')

  // leere Aufstellung, dann drei Tipps
  await t.js('[...document.querySelectorAll(".entfernen")].at(-1).click()')
  await warte(30)
  await t.js('__t.tippeNamen([""])')
  gleich(await aufstellungNamen(t), [''], 'Aufstellung geleert')
  for (const name of ['Cem', 'Anna', 'Ben']) await tippeChip(t, name)
  gleich(await aufstellungNamen(t), ['Cem', 'Anna', 'Ben'], 'Drei bekannte Spieler mit drei Tipps aufgestellt')
  gleich(await t.js('document.querySelectorAll(".aufstellung .nr.mit-avatar").length'), 3, '… jeder mit seinem Farbkreis statt der Nummer')
  await t.bild('37-aufstellung-bekannte')
  await tippeChip(t, 'Anna')
  gleich(await aufstellungNamen(t), ['Cem', 'Ben'], 'Nochmal tippen nimmt Anna wieder heraus')

  // Verwalten: umbenennen, Farbe, Symbol
  await t.js('__t.klicke(".verwalten")')
  await warte(100)
  gleich(await verwaltungOffen(t), true, '„Verwalten" öffnet die Spielerliste')
  await t.bild('38-spieler-verwalten')
  await bearbeite(t, 'Cem')
  await setzeKarteiName(t, 'Cemal')
  await t.js('document.querySelector("dialog.spieler-dialog .farbe[aria-label=Pink]").click()')
  await t.js(`[...document.querySelectorAll("dialog.spieler-dialog .symbol")].find(b => b.textContent.trim() === "🦊").click()`)
  await warte(40)
  await t.bild('39-spieler-bearbeiten')
  await t.js('__t.klicke("dialog.spieler-dialog .fertig")')
  await warte(80)
  gleich(
    [await verwaltungOffen(t), await t.js('(() => { const c = [...document.querySelectorAll(".chip")].find(c => c.textContent.includes("Cemal")); return c ? [c.querySelector(".avatar").textContent.trim(), c.querySelector(".avatar").style.background] : null })()')],
    [false, ['🦊', 'rgb(173, 20, 87)']],
    'Umbenannt in Cemal, Farbe Pink, Symbol Fuchs',
  )

  // doppelter Name wird abgelehnt
  await t.js('__t.klicke(".verwalten")')
  await warte(100)
  await bearbeite(t, 'Ben')
  await setzeKarteiName(t, 'anna')
  await t.js('__t.klicke("dialog.spieler-dialog .fertig")')
  await warte(60)
  gleich(
    [await verwaltungOffen(t), await t.js('document.querySelector("dialog.spieler-dialog .fehler")?.textContent.trim() ?? null')],
    [true, '„anna" gibt es schon.'],
    'Doppelter Name (andere Schreibweise) wird abgelehnt, das Fenster bleibt offen',
  )
  await setzeKarteiName(t, 'Ben')
  await t.js('__t.klicke("dialog.spieler-dialog .fertig")')
  await warte(80)
  gleich(await verwaltungOffen(t), false, '… mit dem alten Namen schließt es wieder')

  // neuer Name beim Start kommt von selbst in die Kartei
  await t.js('__t.tippeNamen(["Dora", "Ben"])')
  await t.js('__t.klicke(".los")')
  await warte(100)
  t.confirmAntwort = true
  await t.js('__t.klicke(".beenden")')
  await warte(80)
  gleich((await chipNamen(t)).slice(0, 2).sort(), ['Ben', 'Dora'], 'Neuer Name Dora ist nach dem Start bekannt; zuletzt Gespielte stehen vorn')

  await t.send('Page.reload')
  await t.bereit()
  const nachReload = await chipNamen(t)
  gleich([nachReload.includes('Dora'), nachReload.includes('Cemal'), nachReload.includes('Cem')], [true, true, false], 'Spielerliste übersteht Neuladen')

  // löschen
  await t.js('__t.klicke(".verwalten")')
  await warte(100)
  await bearbeite(t, 'Cemal')
  await t.js('__t.klicke("dialog.spieler-dialog .loeschen")')
  await warte(60)
  await t.js('__t.klicke("dialog.spieler-dialog .fertig")')
  await warte(80)
  gleich((await chipNamen(t)).includes('Cemal'), false, 'Cemal aus der Liste gelöscht')

  // auch aus den Einstellungen erreichbar
  await t.laden('#/einstellungen')
  await t.js('__t.klicke(".spieler-knopf")')
  await warte(100)
  gleich(await verwaltungOffen(t), true, 'Einstellungen: „Spieler verwalten" öffnet dieselbe Liste')
  await t.js('__t.klicke("dialog.spieler-dialog .fertig")')
  await warte(60)
}

// ---------------------------------------------------------------------------
// AP15: Spielverlauf und Bestenliste

const verlaufOffen = (t) => t.js('!!document.querySelector("dialog.verlauf-dialog[open]")')
const verlaufSpiele = (t) => t.js('[...document.querySelectorAll("dialog.verlauf-dialog .spiel-wahl")].map(b => b.textContent.trim())')
const bestenlisteZeilen = (t) =>
  t.js('[...document.querySelectorAll("dialog.verlauf-dialog .bestenliste tbody tr")].map(r => [r.querySelector(".name").textContent.trim(), ...[...r.querySelectorAll("td")].map(td => td.textContent.trim())])')
const partienListe = (t) =>
  t.js('[...document.querySelectorAll("dialog.verlauf-dialog .partien > li")].map(li => [...li.querySelectorAll(".ergebnis li")].map(x => x.textContent.replace(/\\s+/g, " ").trim()))')
async function oeffneVerlauf(t, spiel) {
  await t.laden('')
  await t.js('__t.klicke(".verlauf-knopf")')
  await warte(100)
  if (spiel) {
    await t.js(`[...document.querySelectorAll("dialog.verlauf-dialog .spiel-wahl")].find(b => b.textContent.trim() === ${JSON.stringify(spiel)}).click()`)
    await warte(40)
  }
}
async function schliesseVerlauf(t) {
  await t.js('__t.klicke("dialog.verlauf-dialog .fertig")')
  await warte(60)
}
/** Eine Zähler-Partie Anna gegen Ben (Schrittweite 5), danach beenden = in den Verlauf. */
async function zaehlerPartie(t, anna, ben) {
  await t.laden('#/zaehler')
  await t.js('__t.tippeNamen(["Anna", "Ben"])')
  await t.js('__t.klicke(".los")')
  await warte(80)
  await zaehlerSchritt(t, 5)
  for (let i = 0; i < anna / 5; i++) await zaehlerTippe(t, 'Anna', 'plus')
  for (let i = 0; i < ben / 5; i++) await zaehlerTippe(t, 'Ben', 'plus')
  t.confirmAntwort = true
  await t.js('__t.klicke(".beenden")')
  await warte(80)
}

async function spielverlauf(t) {
  await t.laden('')
  gleich(await t.js('__t.text(".verlauf-knopf .untertext")'), '5 Partien', 'Startmenü: 5 fertige Partien im Verlauf (je Spiel eine)')
  await oeffneVerlauf(t)
  gleich(await verlaufOffen(t), true, '„Verlauf & Bestenliste" öffnet sich')
  gleich(await verlaufSpiele(t), ['Kniffel', 'Kniffel Extreme', 'Qwixx', 'Zähler', 'Rundenliste'], '… mit allen fünf Spielen')
  gleich(
    [await partienListe(t), await bestenlisteZeilen(t)],
    [[['1. Rot 288', '2. Blau 189']], [['Rot', '1', '1', '288', '288'], ['Blau', '0', '1', '189', '189']]],
    'Kniffel: genau eine Partie (288 / 189), obwohl sie nach dem Ende per Rückgängig wieder offen war und korrigiert wurde',
  )
  await t.bild('40-verlauf')
  await schliesseVerlauf(t)

  await oeffneVerlauf(t, 'Qwixx')
  gleich(await bestenlisteZeilen(t), [['Du', '–', '1', '-20', '-20']], 'Qwixx: nur das eigene Ergebnis (−20), ohne Siege; die 70 fiel per Rückgängig wieder heraus')
  await schliesseVerlauf(t)
  await oeffneVerlauf(t, 'Rundenliste')
  gleich(
    (await bestenlisteZeilen(t)).map((z) => [z[0], z[1], z[4]]),
    [['Ben', '1', '30'], ['Cem', '0', '48'], ['Anna', '0', '55']],
    'Rundenliste mit „wenigste gewinnen": Ben vorn, Rekord = niedrigste Punktzahl',
  )
  await schliesseVerlauf(t)

  // alte Zähler-Partie löschen, dann drei neue mit bekannter Rechnung
  await oeffneVerlauf(t, 'Zähler')
  t.confirmAntwort = true
  await t.js('document.querySelector("dialog.verlauf-dialog .partien .weg").click()')
  await warte(60)
  gleich(await verlaufSpiele(t), ['Kniffel', 'Kniffel Extreme', 'Qwixx', 'Rundenliste'], 'Partie gelöscht: Zähler hat keinen Eintrag mehr')
  await schliesseVerlauf(t)

  await zaehlerPartie(t, 20, 15)
  await zaehlerPartie(t, 5, 30)
  await zaehlerPartie(t, 10, 10)
  await oeffneVerlauf(t, 'Zähler')
  // Handrechnung: Anna 20/5/10 → Siege P1 + Gleichstand P3 = 2, Schnitt 35/3 ≈ 11,7, Rekord 20
  //               Ben 15/30/10 → Siege P2 + Gleichstand P3 = 2, Schnitt 55/3 ≈ 18,3, Rekord 30
  const erwartet = [['Ben', '2', '3', '18,3', '30'], ['Anna', '2', '3', '11,7', '20']]
  gleich(await bestenlisteZeilen(t), erwartet, 'Bestenliste nach drei Partien = Handrechnung (Siege, Partien, Schnitt, Rekord)')
  gleich(
    await partienListe(t),
    [['1. Anna 10', '1. Ben 10'], ['1. Ben 30', '2. Anna 5'], ['1. Anna 20', '2. Ben 15']],
    'Letzte Partien: neueste zuerst, Gleichstand teilt Platz 1',
  )
  await t.bild('41-verlauf-zaehler')
  await schliesseVerlauf(t)

  await t.send('Page.reload')
  await t.bereit()
  await oeffneVerlauf(t, 'Zähler')
  gleich(await bestenlisteZeilen(t), erwartet, 'Verlauf übersteht Neuladen')
  await schliesseVerlauf(t)
  gleich(await t.js('__t.text(".verlauf-knopf .untertext")'), '7 Partien', 'Startmenü zählt jetzt 7 Partien')

  await t.bildschirm(360, 780)
  await ladeMit(t, { farbschema: 'hell', textgroesse: 'sehr-gross' }, '')
  await oeffneVerlauf(t, 'Zähler')
  gleich(
    await t.js('(() => { const f = document.querySelector("dialog.verlauf-dialog .flaeche"); return f.scrollWidth <= f.clientWidth })()'),
    true,
    'Verlauf sehr groß auf 360 px: nichts ragt seitlich heraus',
  )
  gleich(await ragtHeraus(t, 'dialog.verlauf-dialog .bestenliste td, dialog.verlauf-dialog .ergebnis .punkte'), [], '… Zahlen passen in ihre Spalten')
  await t.bild('42-verlauf-sehr-gross-360')
  await schliesseVerlauf(t)
  await t.js(`localStorage.removeItem(${JSON.stringify(`${APP.speicherPraefix}einstellungen`)}); true`)
  await t.bildschirm(390, 844)
  await t.send('Page.reload')
  await t.bereit()
}

// ---------------------------------------------------------------------------
// AP16: Sichern & Wiederherstellen

/** Teilen-Menü abfangen: die geteilte Datei landet in window.__geteilt. */
const teilenAbfangen = (t) =>
  t.js('navigator.canShare = () => true; navigator.share = async (d) => { window.__geteilt = { name: d.files[0].name, text: await d.files[0].text() } }; true')
/** Eine Datei in „Sicherung einlesen" legen, wie nach der Auswahl im Dateidialog. */
async function dateiEinlesen(t, text) {
  await t.js(`(() => { const dt = new DataTransfer(); dt.items.add(new File([${JSON.stringify(text)}], 'sicherung.json', { type: 'application/json' }))
    const e = document.querySelector('.einstellungen input.datei'); e.files = dt.files; e.dispatchEvent(new Event('change', { bubbles: true })); return true })()`)
  await warte(150)
  return t.js('__t.text(".einstellungen .meldung")')
}
/** Wie ein zweites Handy: Spielerliste und Verlauf aus dem Speicher löschen. */
const karteiUndVerlaufLoeschen = (t) =>
  t.js(`new Promise((ok, fehler) => { const r = indexedDB.open(${JSON.stringify(DATENBANK)}); r.onerror = () => fehler(r.error)
    r.onsuccess = () => { const tx = r.result.transaction('eintraege', 'readwrite'); const a = tx.objectStore('eintraege'); a.delete('app:verlauf'); a.delete('app:spieler')
      tx.oncomplete = () => { r.result.close(); ok(true) }; tx.onerror = () => fehler(tx.error) } })`)

async function sicherung(t) {
  await oeffneVerlauf(t, 'Zähler')
  const vorherZaehler = await bestenlisteZeilen(t)
  await schliesseVerlauf(t)
  await t.laden('#/einstellungen')
  const vorherSpieler = await t.js('__t.text(".spieler-knopf .anzahl")')

  await teilenAbfangen(t)
  await t.js('__t.klicke(".sicherung-speichern")')
  await warte(150)
  const geteilt = await t.js('window.__geteilt')
  const datei = JSON.parse(geteilt.text)
  gleich(
    [/^spieleblock-sicherung-\d{4}-\d{2}-\d{2}\.json$/.test(geteilt.name), datei.art, datei.version, datei.verlauf.length, String(datei.spieler.length)],
    [true, 'spieleblock-sicherung', 1, 7, vorherSpieler],
    'Sicherung speichern: Datei mit Datum im Namen, Formatversion, 7 Partien und alle Spieler',
  )
  gleich(await t.js('__t.text(".einstellungen .meldung")'), `Sicherung erstellt (${geteilt.name}).`, '… mit Bestätigung')

  await karteiUndVerlaufLoeschen(t)
  await t.send('Page.reload')
  await t.bereit()
  await t.laden('')
  gleich(await t.js('__t.text(".verlauf-knopf .untertext")'), 'Noch keine fertige Partie', '„Zweites Gerät": Verlauf leer')

  await t.laden('#/einstellungen')
  gleich(await t.js('__t.text(".spieler-knopf .anzahl")'), '0', '… und Spielerliste leer')
  gleich(await dateiEinlesen(t, geteilt.text), `Eingelesen: ${vorherSpieler} neue Spieler, 7 neue Partien.`, 'Sicherung einlesen: alles kommt an')
  gleich(await t.js('__t.text(".spieler-knopf .anzahl")'), vorherSpieler, '… alle Spieler wieder da')
  await t.js('scrollTo(0, document.documentElement.scrollHeight); true')
  await warte(100)
  await t.bild('43-sicherung')
  await oeffneVerlauf(t, 'Zähler')
  gleich(await bestenlisteZeilen(t), vorherZaehler, 'Bestenliste nach dem Einlesen identisch')
  await schliesseVerlauf(t)
  gleich(await t.js('__t.text(".verlauf-knopf .untertext")'), '7 Partien', '… und alle 7 Partien da')

  await t.laden('#/einstellungen')
  gleich(await dateiEinlesen(t, geteilt.text), 'Nichts Neues: Alles aus der Sicherung war schon da.', 'Nochmal einlesen: keine doppelten Einträge')
  gleich(await dateiEinlesen(t, '{"art":"etwas anderes"}'), 'Das ist keine Sicherungsdatei von Spieleblock.', 'Fremde Datei wird mit Meldung abgelehnt')

  await t.send('Page.reload')
  await t.bereit()
  await t.laden('')
  gleich(await t.js('__t.text(".verlauf-knopf .untertext")'), '7 Partien', 'Eingelesener Verlauf übersteht Neuladen')
}

// ---------------------------------------------------------------------------
// AP26: Wizard und Phase 10

const NAMEN_6 = ['Anna', 'Ben', 'Cem', 'Dora', 'Emil', 'Fiona']
const rangliste = (sel) => `[...document.querySelectorAll(${JSON.stringify(sel)})].map(li => li.textContent.replace(/\\s+/g, " ").trim())`
async function wizardRegler(t, name, richtung, mal = 1) {
  for (let i = 0; i < mal; i++) {
    await t.js(`document.querySelector('.runde button[aria-label="${name}: eins ${richtung}"]').click()`)
  }
  await warte(20)
}

async function wizard(t) {
  await t.laden('#/wizard')
  gleich(await t.js('__t.text(".aufstellung h2")'), 'Wer spielt mit?', 'Wizard: Aufstellung')
  gleich(await t.js('document.querySelectorAll(".aufstellung input").length'), 3, '… mit drei Feldern (Wizard braucht mindestens drei)')
  await t.js('[...document.querySelectorAll(".entfernen")].at(-1).click()')
  await warte(30)
  gleich(
    await t.js('[document.querySelector(".los").disabled, __t.text(".mindestens")]'),
    [true, 'Dafür braucht es mindestens 3 Spieler.'],
    'Zu zweit: Start gesperrt, mit Hinweis',
  )
  for (let i = 0; i < 4; i++) {
    await t.js('__t.klicke(".hinzufuegen")')
    await warte(20)
  }
  gleich(await t.js('[document.querySelectorAll(".aufstellung input").length, !!document.querySelector(".hinzufuegen")]'), [6, false], 'Höchstens sechs Spieler')
  await t.js(`__t.tippeNamen(${JSON.stringify(NAMEN_6)})`)
  await t.js('__t.klicke(".los")')
  await warte(100)
  gleich(await t.js('[__t.text(".runde h2"), __t.text(".runde .karten"), __t.text(".runde .geber")]'), ['Runde 1 von 10', '1 Karte', 'Gibt: Anna'], 'Zu sechst: 10 Runden, Runde 1 mit 1 Karte, Anna gibt')

  // Runde k: Anna sagt k an und holt k; alle anderen 0/0 → Anna 20 + 10k, die anderen je 20
  for (let k = 1; k <= 10; k++) {
    await wizardRegler(t, 'Anna', 'mehr', k)
    if (k === 3) await t.bild('46-wizard-runde')
    await t.js('__t.klicke(".runde .weiter")')
    await warte(60)
    if (k === 1) {
      gleich(await t.js('[__t.text(".runde .summe"), document.querySelector(".runde button[aria-label=\\"Anna: 1\\"], .runde output").textContent]'), ['Stiche: 1 von 1 ✓', '1'], 'Stiche sind mit den Ansagen vorbelegt')
      await wizardRegler(t, 'Ben', 'mehr')
      gleich(
        await t.js('[document.querySelector(".runde .weiter").disabled, __t.text(".runde .summe")]'),
        [true, 'Stiche: 2 von 1 – zusammen müssen es 1 sein'],
        'Falsche Stichsumme: „Runde abschließen" gesperrt, mit Hinweis',
      )
      await wizardRegler(t, 'Ben', 'weniger')
    }
    await t.js('__t.klicke(".runde .weiter")')
    await warte(60)
    if (k === 2) {
      gleich(await t.js(rangliste('.gesamt li')), ['1. Anna 70', '2. Ben 40', '2. Cem 40', '2. Dora 40', '2. Emil 40', '2. Fiona 40'], 'Nach 2 Runden: Anna 30 + 40 = 70, die anderen 20 + 20')
      await t.js('__t.klicke(".rueckgaengig")')
      await warte(60)
      gleich(await t.js('[__t.text(".runde h2"), __t.text(".runde .summe")]'), ['Runde 2 von 10', 'Stiche: 2 von 2 ✓'], 'Rückgängig öffnet die Stiche von Runde 2 wieder')
      await t.js('__t.klicke(".runde .weiter")')
      await warte(60)
    }
  }
  gleich(
    await t.js(rangliste('.endstand li')),
    ['1. Anna 750', '2. Ben 200', '2. Cem 200', '2. Dora 200', '2. Emil 200', '2. Fiona 200'],
    'Wizard-Endstand nach 10 Runden = Handrechnung (Anna 200 + 550 = 750, die anderen 10 × 20)',
  )
  await t.bild('44-wizard-endstand')
  await t.laden('')
  gleich(await t.js('__t.staende()[5]'), 'Partie beendet · Endstand ansehen', 'Startmenü: Wizard beendet')
  await oeffneVerlauf(t, 'Wizard')
  gleich((await bestenlisteZeilen(t))[0], ['Anna', '1', '1', '750', '750'], 'Wizard-Partie im Verlauf')
  await schliesseVerlauf(t)
}

async function phase10(t) {
  await t.laden('#/phase10')
  await t.js('__t.tippeNamen(["Anna", "Ben"])')
  await t.js('__t.klicke(".hinzufuegen")')
  await warte(20)
  await t.js('__t.tippeNamen(["Anna", "Ben", "Cem"])')
  await t.js('__t.klicke(".los")')
  await warte(100)
  gleich(await t.js('[...document.querySelectorAll(".runde .phase-text")].map(p => p.textContent)'), ['Phase 1: 2 Drillinge', 'Phase 1: 2 Drillinge', 'Phase 1: 2 Drillinge'], 'Phase 10: alle beginnen mit Phase 1')
  const klick = (label) => t.js(`document.querySelector('.runde button[aria-label="${label}"]').click()`)
  // Runde: Anna schafft ihre Phase (0 Punkte), Ben hat eine 1–9 (5), Cem einen Joker (25)
  for (let r = 1; r <= 10; r++) {
    await klick(`Anna: Phase ${r} geschafft`)
    await klick('Ben: Karte 1–9, plus 5')
    await klick('Cem: Karte Joker, plus 25')
    await warte(40)
    if (r === 3) await t.bild('47-phase10-runde')
    if (r === 1) {
      await t.send('Page.reload')
      await t.bereit()
      gleich(
        await t.js('[document.querySelector(".geschafft").getAttribute("aria-pressed"), [...document.querySelectorAll(".runde .strafe")].map(s => s.textContent.replace(/\\D+/g, " ").trim())]'),
        ['true', ['0', '5', '25']],
        'Halb eingetragene Runde übersteht Neuladen',
      )
    }
    await t.js('__t.klicke(".runde .weiter")')
    await warte(60)
    if (r === 1) {
      await t.js('__t.klicke(".rueckgaengig")')
      await warte(60)
      gleich(
        await t.js('[__t.text(".runde h2"), document.querySelector(".geschafft").getAttribute("aria-pressed")]'),
        ['Runde 1', 'true'],
        'Rückgängig holt Runde 1 zum Korrigieren zurück',
      )
      await t.js('__t.klicke(".runde .weiter")')
      await warte(60)
    }
    if (r === 2) {
      gleich(await t.js(rangliste('section[aria-labelledby=stand-titel] li')), ['1. Anna Phase 3 0', '2. Ben Phase 1 10', '3. Cem Phase 1 50'], 'Nach 2 Runden: Anna an Phase 3, Strafpunkte 0 / 10 / 50')
    }
  }
  gleich(
    await t.js(rangliste('.endstand li')),
    ['1. Anna Phase 10 ✓ 0', '2. Ben Phase 1 50', '3. Cem Phase 1 250'],
    'Phase-10-Endstand = Handrechnung (Anna schafft Phase 10; Ben 10 × 5, Cem 10 × 25)',
  )
  await t.bild('45-phase10-endstand')
  await t.laden('')
  gleich(await t.js('__t.staende()[6]'), 'Partie beendet · Endstand ansehen', 'Startmenü: Phase 10 beendet')
  await oeffneVerlauf(t, 'Phase 10')
  gleich(await bestenlisteZeilen(t), [['Anna', '1', '1', '0', '0'], ['Ben', '0', '1', '50', '50'], ['Cem', '0', '1', '250', '250']], 'Phase-10-Partie im Verlauf (wenige Strafpunkte = besser)')
  await schliesseVerlauf(t)
}

async function anleitungen(t) {
  await t.laden('#/k')
  await t.js('__t.klicke(".frage")')
  await warte(150)
  gleich(await t.js('__t.text("#anleitung-titel")'), 'Anleitung: Kniffel', 'Kniffel: „?" öffnet die Anleitung (1 Tipp)')
  gleich(await t.js('document.querySelectorAll("dialog.anleitung [id^=regel-]").length'), 13, '… mit allen 13 Kästchen aus den Regeln')
  gleich(
    await t.js('(() => { const f = document.querySelector("dialog.anleitung .flaeche"); return f.scrollWidth <= f.clientWidth })()'),
    true,
    '… ohne seitliches Scrollen',
  )
  await t.bild('17-anleitung-kniffel')
  await t.js('__t.klicke("dialog.anleitung .fertig")')
  await warte(100)
  gleich(await anleitungOffen(t), false, '„Fertig" schließt die Anleitung')

  // 2 Tipps: Kästchen antippen, „Mehr zur Regel"
  await t.js('__t.klickeZelle("Rot", "Full House")')
  await warte(60)
  await t.js('__t.klicke("dialog[open] .mehr")')
  await warte(250)
  gleich(
    await t.js('[!!document.querySelector("dialog.anleitung[open]"), !!document.querySelector("dialog.wert, dialog[open]:not(.anleitung)")]'),
    [true, false],
    '„Mehr zur Regel": Auswahl zu, Anleitung offen (2 Tipps)',
  )
  gleich(await imBild(t, '#regel-fullHouse'), true, '… und Full House ist im Bild')
  gleich(await imBild(t, 'dialog.anleitung .fertig'), true, '… und „Fertig" bleibt sichtbar')
  gleich(await t.js('document.querySelector("#regel-fullHouse").classList.contains("angesprungen")'), true, '… und hervorgehoben')
  await t.bild('18-anleitung-sprung')
  await t.taste('Escape', 'Escape', 27)
  gleich(await anleitungOffen(t), false, 'Escape schließt die Anleitung')

  await t.laden('#/kx')
  await t.js('__t.klicke(".frage")')
  await warte(150)
  gleich(
    await t.js('[__t.text("#anleitung-titel"), document.querySelectorAll("dialog.anleitung [id^=regel-]").length, /Zusatzwurf-Chips/.test(document.querySelector("dialog.anleitung").textContent)]'),
    ['Anleitung: Kniffel Extreme', 22, true],
    'Kniffel Extreme: Anleitung mit 22 Kästchen und den Chips',
  )
  await t.js('__t.klicke("dialog.anleitung .fertig")')

  await t.laden('#/q')
  await t.js('__t.klicke(".frage")')
  await warte(150)
  gleich(
    await t.js('[__t.text("#anleitung-titel"), document.querySelectorAll("dialog.anleitung tbody tr").length, [...document.querySelector("dialog.anleitung tbody tr:last-child").cells].map(c => c.textContent)]'),
    ['Anleitung: Qwixx', 12, ['12', '78']],
    'Qwixx: Anleitung mit Punktetabelle 1 bis 12 Kreuze',
  )
  await t.bild('19-anleitung-qwixx')

  // Wer das Spiel mit offener Anleitung verlässt, findet sie beim Zurückkommen nicht mehr offen vor.
  await t.js('location.hash = "#/"')
  await warte(150)
  await t.js('location.hash = "#/q"')
  await warte(150)
  gleich(await anleitungOffen(t), false, 'Spiel verlassen schließt die Anleitung')
}

// ---------------------------------------------------------------------------
// Einstellungen: Dunkelmodus und Textgröße

const SCHLUESSEL_EINSTELLUNGEN = `${APP.speicherPraefix}einstellungen`
const schemaIst = (t) => t.js('document.documentElement.dataset.schema')
const schriftPx = (t) => t.js('parseFloat(getComputedStyle(document.documentElement).fontSize)')
const gewaehlt = (t) => t.js('[...document.querySelectorAll(".einstellungen input:checked")].map(i => i.value)')
const handyDunkel = (t, dunkel) =>
  t.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: dunkel ? 'dark' : 'light' }] })
/** Antippen wie ein Mensch (auf das Feld der Option, nicht auf das unsichtbare Radio). */
async function tippeOption(t, name, wert) {
  const r = await t.js(
    `(() => { const q = document.querySelector('input[name=${name}][value=${wert}]').closest('label').getBoundingClientRect(); return {x: q.x + q.width/2, y: q.y + q.height/2} })()`,
  )
  await t.klickBei(r.x, r.y)
}
/** Einstellungen direkt in den Speicher legen und neu laden (für Layout-Durchläufe). */
async function ladeMit(t, einstellungen, hash) {
  await t.js(`localStorage.setItem(${JSON.stringify(SCHLUESSEL_EINSTELLUNGEN)}, ${JSON.stringify(JSON.stringify(einstellungen))}); true`)
  await t.laden(hash)
  await t.send('Page.reload')
  await t.bereit()
}
/** Kontrastverhältnis zweier Hex-Farben nach WCAG (Text braucht ≥ 4,5). */
function kontrast(a, b) {
  const leucht = (h) => {
    h = h.replace('#', '')
    if (h.length === 3) h = [...h].map((c) => c + c).join('')
    const [r, g, bl] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [hell, dunkel] = [leucht(a), leucht(b)].sort((x, y) => y - x)
  return (hell + 0.05) / (dunkel + 0.05)
}
/** Elemente, deren Inhalt breiter ist als sie selbst (z. B. eine Summe, die aus der Spalte ragt). */
const ragtHeraus = (t, sel) =>
  t.js(`[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.trim())`)

const NAMEN_8 = ['Rot', 'Blau', 'Grün', 'Gelb', 'Lila', 'Pink', 'Grau', 'Weiß']

/** Neue Kniffel-Partie mit n Spielern; der letzte bekommt eine dreistellige Summe (205). */
async function kniffelMit(t, n, mitPunkten = true) {
  t.confirmAntwort = true
  if (await t.js('!!document.querySelector(".beenden")')) await t.js('__t.klicke(".beenden")')
  else if (await t.js('!!document.querySelector(".endstand")')) await t.js('__t.klicke(".endstand button", "Andere")')
  await warte(80)
  while ((await t.js('document.querySelectorAll(".aufstellung input").length')) > n) {
    await t.js('[...document.querySelectorAll(".entfernen")].at(-1).click()')
    await warte(20)
  }
  while ((await t.js('document.querySelectorAll(".aufstellung input").length')) < n) {
    await t.js('__t.klicke(".hinzufuegen")')
    await warte(20)
  }
  await t.js(`__t.tippeNamen(${JSON.stringify(NAMEN_8.slice(0, n))})`)
  await t.js('__t.klicke(".los")')
  await warte(80)
  if (!mitPunkten) return
  const letzter = NAMEN_8[n - 1]
  for (const [feld, wert] of [['sechser', 30], ['chance', 30], ['fuenferpasch', 50], ['grosseStrasse', 40], ['kleineStrasse', 30], ['fullHouse', 25]]) {
    await trageEin(t, letzter, feld, wert)
  }
}

async function einstellungenTest(t) {
  await t.laden('')
  await t.js('__t.klicke(".zahnrad")')
  await warte(150)
  gleich(await t.js('__t.text(".spielkopf h1")'), 'Einstellungen', 'Zahnrad im Startmenü öffnet die Einstellungen')
  gleich(await gewaehlt(t), ['system', 'blau', 'normal'], 'Standard: wie Handy, Hauptfarbe Blau, normale Schrift')
  gleich(await t.js('getComputedStyle(document.documentElement).getPropertyValue("--tisch").trim()'), '#2b5797', '… und Blau wirkt (wie das App-Icon)')
  gleich([await schemaIst(t), await schriftPx(t)], ['hell', 16], '… also hell (Handy ist hell) und 16 px')
  await t.bild('20-einstellungen')

  await handyDunkel(t, true)
  await warte(100)
  gleich(await schemaIst(t), 'dunkel', '„Wie Handy" folgt dem Handy sofort in den Dunkelmodus')
  gleich(await t.js('getComputedStyle(document.documentElement).backgroundColor'), 'rgb(0, 0, 0)', '… Hintergrund dunkel')
  gleich(await t.js('document.querySelector("meta[name=theme-color]").content'), '#000', '… Statusleiste ebenso (der Build kürzt #000000)')
  await t.bild('21-einstellungen-dunkel')

  await tippeOption(t, 'farbschema', 'hell')
  gleich([await gewaehlt(t), await schemaIst(t)], [['hell', 'blau', 'normal'], 'hell'], 'Hell gilt auch bei dunklem Handy')
  await tippeOption(t, 'farbschema', 'dunkel')
  await handyDunkel(t, false)
  await warte(100)
  gleich(await schemaIst(t), 'dunkel', 'Dunkel gilt auch bei hellem Handy')

  const tischIst = () => t.js('getComputedStyle(document.documentElement).getPropertyValue("--tisch").trim()')
  await tippeOption(t, 'farbschema', 'hell')
  await tippeOption(t, 'hauptfarbe', 'gruen')
  gleich(await tischIst(), '#2f5d50', 'Hauptfarbe Grün gewählt: wirkt trotz Blau als Standard')
  await tippeOption(t, 'hauptfarbe', 'blau')
  gleich(await tischIst(), '#2b5797', 'Hauptfarbe Blau (hell)')
  await tippeOption(t, 'farbschema', 'dunkel')
  gleich(await tischIst(), '#9dbcef', '… im Dunkeln der helle Blauton')
  await tippeOption(t, 'hauptfarbe', 'beere')
  gleich(
    [await tischIst(), await t.js('getComputedStyle(document.querySelector(".zurueck")).color')],
    ['#eca5c4', 'rgb(236, 165, 196)'],
    'Hauptfarbe Beere: der Zurück-Knopf färbt sich sofort um',
  )

  await tippeOption(t, 'textgroesse', 'gross')
  gleich(await schriftPx(t), 18, 'Groß: 18 px')
  await tippeOption(t, 'textgroesse', 'klein')
  gleich(await schriftPx(t), 14, 'Klein: 14 px')
  await t.js('__t.klicke(".spieler-knopf")')
  await warte(100)
  gleich(
    await t.js('parseFloat(getComputedStyle(document.querySelector("#neuer-spieler")).fontSize) >= 16'),
    true,
    '… Eingabefelder bleiben trotzdem ≥ 16 px (sonst zoomt das iPhone hinein)',
  )
  await t.js('__t.klicke("dialog.spieler-dialog .fertig")')
  await warte(60)
  await tippeOption(t, 'textgroesse', 'gross')
  await tippeOption(t, 'textgroesse', 'sehr-gross')
  gleich(await schriftPx(t), 20, 'Sehr groß: 20 px')
  gleich(await t.js('__t.text(".einstellungen fieldset:nth-of-type(3) .erklaerung")').then((s) => /bis zu 4 Spieler/.test(s)), true, '… Hinweis nennt 4 Spieler nebeneinander')
  await t.send('Page.reload')
  await t.bereit()
  gleich(
    [await gewaehlt(t), await schemaIst(t), await tischIst(), await schriftPx(t)],
    [['dunkel', 'beere', 'sehr-gross'], 'dunkel', '#eca5c4', 20],
    'Einstellungen überstehen Neuladen',
  )
  await t.bild('22-einstellungen-sehr-gross')
  await t.js('__t.klicke(".zurueck")')
  await warte(150)
  gleich(await t.js('!!document.querySelector(".kachel")'), true, 'Der Zurück-Knopf führt ins Startmenü')
  gleich(await t.js('document.documentElement.scrollWidth <= innerWidth'), true, 'Startmenü sehr groß: nichts ragt seitlich heraus')
  await t.bild('23-start-dunkel-sehr-gross')

  // Kontrast aller Hauptfarben in Hell und Dunkel, gemessen an den Werten, die der Browser rechnet
  const zuWenig = []
  for (const schema of ['hell', 'dunkel']) {
    for (const farbe of HAUPTFARBEN) {
      const v = await t.js(`(() => { const h = document.documentElement; h.dataset.schema = '${schema}'; h.dataset.hauptfarbe = '${farbe}'
        const s = getComputedStyle(h); return Object.fromEntries(['papier', 'karte', 'tinte', 'tinte-leise', 'tisch', 'auf-tisch'].map(n => [n, s.getPropertyValue('--' + n).trim()])) })()`)
      const paare = [['tisch', 'papier'], ['tisch', 'karte'], ['auf-tisch', 'tisch'], ['tinte', 'papier'], ['tinte', 'karte'], ['tinte-leise', 'papier'], ['tinte-leise', 'karte']]
      for (const [a, b] of paare) {
        const k = kontrast(v[a], v[b])
        if (!(k >= 4.5)) zuWenig.push(`${schema}/${farbe}: ${a} auf ${b} = ${k.toFixed(2)}`)
      }
    }
  }
  gleich(zuWenig, [], `Kontrast ≥ 4,5 : 1 für alle ${HAUPTFARBEN.length} Hauptfarben in Hell und Dunkel`)

  // Spielfarben der Würfelblöcke: als Schrift (Name am Zug, Summen) auf Karte und Papier, und
  // weiße Schrift auf der Fläche (Spaltenkopf am Zug). Der Browser rechnet color-mix aus; ein
  // Pixel auf einer Leinwand macht daraus Hex.
  const spielZuWenig = []
  for (const schema of ['hell', 'dunkel']) {
    for (const id of ['k', 'kx', 'zaehler', 'liste', 'wizard', 'phase10']) {
      await ladeMit(t, { farbschema: schema }, '#/' + id)
      const v = await t.js(`(() => {
        const p = document.createElement('span'); p.style.color = 'var(--akzent-schrift)'; p.style.backgroundColor = 'var(--akzent)'
        document.querySelector('.spiel').append(p)
        const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
        const hex = (farbe) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = farbe; cv.fillRect(0, 0, 1, 1)
          return '#' + [...cv.getImageData(0, 0, 1, 1).data.slice(0, 3)].map(n => n.toString(16).padStart(2, '0')).join('') }
        const s = getComputedStyle(p), r = getComputedStyle(document.documentElement)
        const aus = { schrift: hex(s.color), flaeche: hex(s.backgroundColor), karte: hex(r.getPropertyValue('--karte').trim()), papier: hex(r.getPropertyValue('--papier').trim()) }
        p.remove(); return aus })()`)
      for (const [a, b, was] of [[v.schrift, v.karte, 'Schrift auf Karte'], [v.schrift, v.papier, 'Schrift auf Papier'], ['#ffffff', v.flaeche, 'Weiß auf Fläche']]) {
        const k = kontrast(a, b)
        if (!(k >= 4.5)) spielZuWenig.push(`${schema}/${id}: ${was} ${a} auf ${b} = ${k.toFixed(2)}`)
      }
    }
  }
  gleich(spielZuWenig, [], 'Spielfarben aller Würfel- und Kartenblöcke (Kniffel, Extreme, Zähler, Rundenliste, Wizard, Phase 10) ≥ 4,5 : 1 hell und dunkel')

  // Bilder zum Anschauen: Startmenü hell und Einstellungen dunkel, je Hauptfarbe
  for (const farbe of HAUPTFARBEN) {
    await ladeMit(t, { farbschema: 'hell', hauptfarbe: farbe, textgroesse: 'normal' }, '')
    await t.bild(`30-start-${farbe}`)
    await ladeMit(t, { farbschema: 'dunkel', hauptfarbe: farbe, textgroesse: 'normal' }, '#/einstellungen')
    await t.bild(`31-einstellungen-dunkel-${farbe}`)
  }

  // Jede Textgröße auf einem schmalen Android (360 px): so viele Spieler wie ohne Wischen
  // erlaubt, mit dreistelliger Summe; einer mehr wird seitlich gewischt.
  await t.bildschirm(360, 780)
  for (const [textgroesse, n] of [['klein', 7], ['normal', 6], ['gross', 5], ['sehr-gross', 4]]) {
    await ladeMit(t, { farbschema: 'hell', textgroesse }, '#/k')
    await kniffelMit(t, n)
    gleich(
      await t.js('[document.documentElement.scrollWidth <= innerWidth, (b => b.scrollWidth <= b.clientWidth)(document.querySelector(".block"))]'),
      [true, true],
      `${textgroesse}, ${n} Spieler auf 360 px: Block passt ohne Wischen`,
    )
    gleich(await ragtHeraus(t, '.block td, .block .zelle, .block tbody th'), [], '… keine Zahl und kein Feldname ragt aus seinem Kästchen')
    if (textgroesse === 'sehr-gross') await t.bild('24-kniffel-sehr-gross-360')
    await kniffelMit(t, n + 1, false)
    gleich(
      await t.js('[document.documentElement.scrollWidth <= innerWidth, (b => b.scrollWidth > b.clientWidth)(document.querySelector(".block"))]'),
      [true, true],
      `… ${n + 1} Spieler: Block wird seitlich gewischt, die Seite bleibt fest`,
    )

    await t.laden('#/q')
    gleich(await t.js('document.documentElement.scrollWidth <= innerWidth'), true, `${textgroesse}: Qwixx auf 360 px ragt nicht heraus`)
    gleich(await ragtHeraus(t, '.zahl, .fehlwuerfe, .aktionen button'), [], '… Zahlen, Fehlwürfe und Knöpfe passen')
    if (textgroesse === 'sehr-gross') await t.bild('25-qwixx-sehr-gross-360')
  }
  await t.bildschirm(390, 844)

  // Dunkel in normaler Größe: Bilder zum Anschauen
  await ladeMit(t, { farbschema: 'dunkel', textgroesse: 'normal' }, '#/k')
  await kniffelMit(t, 3)
  await t.bild('26-kniffel-dunkel')
  await t.js('__t.klickeZelle("Rot", "Dreier")')
  await warte(80)
  await t.bild('27-auswahl-dunkel')
  await t.taste('Escape', 'Escape', 27)
  await t.js('__t.klicke(".frage")')
  await warte(150)
  await t.bild('28-anleitung-dunkel')
  await t.js('__t.klicke("dialog.anleitung .fertig")')

  // Qwixx: Beispiel der Regel dunkel ansehen, danach den alten Stand (vier Fehlwürfe) wiederherstellen
  await t.laden('#/q')
  await t.js('__t.klicke(".neu")')
  await warte(60)
  for (const a of Q.BEISPIEL) {
    if (a.art === 'kreuz') await t.js(`__t.qZelle(${JSON.stringify(FARB_NAME[a.farbe] + ' ' + a.zahl)}).click()`)
    else await t.js('__t.klicke(".fehlwurf-knopf")')
    await warte(30)
  }
  gleich(await t.js('__t.text(".gesamt strong")'), String(Q.ERWARTET.gesamt), 'Qwixx dunkel: Beispiel ergibt weiter 70')
  await t.bild('29-qwixx-dunkel')
  await t.js('__t.klicke(".neu")')
  await warte(60)
  for (let i = 0; i < 4; i++) {
    await t.js('__t.klicke(".fehlwurf-knopf")')
    await warte(30)
  }

  await t.js(`localStorage.removeItem(${JSON.stringify(SCHLUESSEL_EINSTELLUNGEN)}); true`)
  await t.send('Page.reload')
  await t.bereit()
  gleich([await schemaIst(t), await schriftPx(t)], ['hell', 16], 'Einstellungen gelöscht: wieder Standard')
}

// ---------------------------------------------------------------------------
// AP6: Partie speichern

/** Was auf dem Block steht – zum Vergleich vor und nach Neustarts. */
const blockBild = (t) =>
  t.js(`({ einser: __t.zeile('Einser'), sechser: __t.zeile('Sechser'), bonus: __t.zeile('Bonus'),
    dreierpasch: __t.zeile('Dreierpasch'), gesamt: __t.zeile('Gesamt'), dran: __t.dran(),
    rueck: __t.text('.rueckgaengig small'), namen: __t.namen() })`)

async function neuLadenMittenImSpiel(t) {
  const vorher = await blockBild(t)
  await t.send('Page.reload')
  await t.bereit()
  gleich(await blockBild(t), vorher, 'Neu laden mitten im Spiel: Block, „Am Zug" und Rückgängig unverändert')
  await t.js('__t.klicke(".rueckgaengig")')
  await warte(60)
  await t.send('Page.reload')
  await t.bereit()
  gleich(await t.js('__t.zeile("Sechser")'), ['18', ''], '… auch Rückgängig wird gespeichert')
  await trageEin(t, 'Blau', 'sechser', 18)
  await t.send('Page.reload')
  await t.bereit()
  gleich(await blockBild(t), vorher, '… und das erneute Eintragen ebenso')
}

async function kaltstartUeberKachel(t) {
  const vorher = await blockBild(t)
  await t.laden('') // wie ein frischer App-Start: Startmenü, ohne Adresse eines Spiels
  gleich(await t.js('__t.text(".weiter .status")'), 'Runde 7 von 13 · Rot ist dran', 'Startmenü: „Weiterspielen" zeigt die laufende Partie')
  await t.bild('08-start-mit-partie')
  await t.js('__t.klicke(".kachel", "Kniffel")')
  await warte(150)
  gleich(await blockBild(t), vorher, 'Antippen der Kachel setzt die Partie genau dort fort')
}

/** Chrome hart beenden (kill -9) und neu starten; gibt die neue Verbindung zurück. */
async function hartNeustarten(t) {
  await t.schliessen(true)
  const neu = await starteChrome()
  await neu.laden('#/k')
  return neu
}

async function hartBeenden(t) {
  // Grenzfall: Kill unmittelbar nach dem Antippen des Werts, ohne jede Pause.
  // Nur zur Information: So schnell beendet niemand eine App von Hand.
  const [name1, [feld1, wert1]] = ZUEGE[12]
  await t.js(`__t.klickeZelle(${JSON.stringify(name1)}, ${JSON.stringify(FELD_INFO[feld1].name)})`)
  await warte(40)
  gleich(await t.js('__t.werte()'), Array.from({ length: 26 }, (_, i) => String(i + 5)), 'Dreierpasch: angebotene Werte 5–30')
  await t.bild('03-auswahl-dreierpasch')
  await t.js(`__t.klickeWert(${wert1})`)
  t = await hartNeustarten(t)
  const da = (await t.js(`__t.zeile(${JSON.stringify(FELD_INFO[feld1].name)})`))[0] === String(wert1)
  console.log(`INFO Kill ohne Pause direkt nach dem Antippen: Eintrag ${da ? 'erhalten' : 'verloren'}`)
  if (!da) await trageEin(t, name1, feld1, wert1)

  // Realistisch: Wischen zum Beenden dauert deutlich länger als 0,3 s.
  const [name2, [feld2, wert2]] = ZUEGE[13]
  await trageEin(t, name2, feld2, wert2)
  await warte(300)
  const vorher = await blockBild(t)
  t = await hartNeustarten(t)
  gleich(await blockBild(t), vorher, 'Chrome hart beendet (kill -9) 0,3 s nach dem Eintragen: Stand genau gleich')
  return t
}

async function kaputteDaten(t) {
  // Unbrauchbaren Stand direkt in die Datenbank schreiben (Full House mit 20 Punkten)
  await t.js(`new Promise((ok, fehler) => {
    const r = indexedDB.open(${JSON.stringify(DATENBANK)})
    r.onerror = () => fehler(r.error)
    r.onsuccess = () => {
      const tx = r.result.transaction('eintraege', 'readwrite')
      tx.objectStore('eintraege').put({ version: 1, stand: { partie: { spieler: ['Rot'], bloecke: [{ fullHouse: 20 }] }, verlauf: [] }, letzteNamen: ['Rot'] }, 'k')
      tx.oncomplete = () => { r.result.close(); ok(true) }
      tx.onerror = () => fehler(tx.error)
    }
  })`)
  await t.laden('#/k')
  await t.send('Page.reload') // nur die Adresse hinter # zu ändern lädt nicht neu
  await t.bereit()
  gleich(await t.js('__t.text(".aufstellung h2")'), 'Wer spielt mit?', 'Beschädigter Speicher: App startet sauber mit der Aufstellung')
  await t.laden('')
  gleich(
    await t.js('__t.staende()'),
    [null, 'Partie beendet · Endstand ansehen', 'Spielende · -20 Punkte', null, null, 'Partie beendet · Endstand ansehen', 'Partie beendet · Endstand ansehen'],
    '… Kniffel meldet keine Partie mehr, Kniffel Extreme bleibt unberührt',
  )
}

async function offline(t, vorschau) {
  await t.laden('#/k')
  await t.js('__t.tippeNamen(["Rot", "Blau"])')
  await t.js('__t.klicke(".los")')
  await warte(80)
  await trageEin(t, 'Rot', 'chance', 20)
  await t.send('Page.reload') // spätestens jetzt steuert der Service Worker die Seite
  await t.bereit()
  gleich(await t.js('!!navigator.serviceWorker.controller'), true, 'Service Worker steuert die Seite')
  vorschau.kill()
  await new Promise((r) => (vorschau.exitCode !== null ? r() : vorschau.once('exit', r)))
  gleich(await fetch(URL0).then(() => 'erreichbar', () => 'weg'), 'weg', 'Server abgeschaltet (wie Flugmodus)')
  const zahlVorher = MELDUNGEN.length
  await t.send('Page.reload')
  await t.bereit()
  gleich(await t.js('__t.zeile("Chance")'), ['20', ''], 'offline neu geladen: App startet, Partie ist da')
  await trageEin(t, 'Blau', 'chance', 21)
  gleich(await t.js('__t.zeile("Chance")'), ['20', '21'], '… und lässt sich offline weiterspielen')
  await t.bild('09-offline')
  // Netzfehler beim Versuch, nach Updates zu sehen, sind offline erwartbar.
  const netz = MELDUNGEN.splice(zahlVorher).filter((m) => !/ERR_CONNECTION_REFUSED|Failed to fetch|net::/.test(m))
  MELDUNGEN.push(...netz)
}

// ---------------------------------------------------------------------------
// Ablauf

rmSync(ARBEIT, { recursive: true, force: true })
mkdirSync(BILDER, { recursive: true })
bauen()
const vorschau = starteVorschau()
let t
try {
  await bisErreichbar(URL0).catch((f) => {
    throw new Error(`${f.message}\n${vorschau.fehlertext.trim()}`)
  })
  t = await starteChrome()

  await aufstellungUndBlock(t)
  await auswahlBedienen(t)
  await beispielpartie(t, 0, 12)
  await neuLadenMittenImSpiel(t)
  await kaltstartUeberKachel(t)
  t = await hartBeenden(t)
  await beispielpartie(t, 14)
  await endstandPruefen(t)
  await rueckgaengigUndKorrektur(t)
  await abstecherInsStartmenue(t)
  await nochmalUndBeenden(t)
  await vieleUndWenigeSpieler(t)
  await kniffelExtreme(t)
  await qwixx(t)
  await zaehler(t)
  await rundenliste(t)
  await spielerkartei(t)
  await spielverlauf(t)
  await sicherung(t)
  await wizard(t)
  await phase10(t)
  await anleitungen(t)
  await einstellungenTest(t)
  await kaputteDaten(t)
  await offline(t, vorschau)
} catch (fehler) {
  pruefe(false, 'Test abgebrochen: ' + fehler.message)
} finally {
  if (t) await t.schliessen().catch(() => {})
  vorschau.kill()
}

console.log('\n== Meldungen der Seite (Fehler, Warnungen, CSP):', MELDUNGEN.length ? '' : 'keine')
for (const m of MELDUNGEN) console.log('  ' + m)
const fehl = ergebnisse.filter((e) => !e.ok).length + MELDUNGEN.length
console.log(`\n== ${ergebnisse.length - ergebnisse.filter((e) => !e.ok).length}/${ergebnisse.length} Prüfungen bestanden`)
console.log(`   Screenshots: ${BILDER}`)
process.exit(fehl ? 1 : 0)
