import { mount } from 'svelte'
import './app.css'
// Farbschema und Textgröße setzen, bevor die App das erste Mal zeichnet.
import './lib/einstellungen.svelte'
import App from './App.svelte'
import { SPIELE } from './games'
import { kartei } from './lib/spielerkartei.svelte'
import { verlauf } from './lib/verlauf.svelte'

// Gespeicherte Partien gleich beim Start lesen, damit Startmenü und Spiel sie sofort kennen.
for (const spiel of SPIELE) void spiel.zustand?.laden()
void kartei.laden()
void verlauf.laden()

export default mount(App, { target: document.getElementById('app')! })
