import OBR from "https://cdn.jsdelivr.net/npm/@owlbear-rodeo/sdk@3/+esm";
import { STATS, SKILLS, STATUSES, STATUS_NOTES, SCALES, rollPool, contest, rollDamage } from "./rules.js";

const KEY = "mortabio-sheet-v1";
const CHANNEL = "mortabio.roll";
const $ = (s) => document.querySelector(s);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const blank = () => ({
  name: "", scale: "Typical", hp: 0, hpMax: 0, armor: 0, fatigue: 0, niche: "", level: 1, mutations: "",
  stats: Object.fromEntries(STATS.map((s) => [s, 1])),
  skills: Object.fromEntries(Object.values(SKILLS).flat().map((s) => [s, 0])),
  status: Object.fromEntries(STATUSES.map((s) => [s, 0])),
});
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch {}
const base = blank();
const sheet = { ...base, ...saved, stats: { ...base.stats, ...saved.stats }, skills: { ...base.skills, ...saved.skills }, status: { ...base.status, ...saved.status } };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(sheet)); } catch {} };
const get = (k) => k.split(".").reduce((o, p) => o?.[p], sheet);
const set = (k, v) => { const ps = k.split("."); const last = ps.pop(); ps.reduce((o, p) => o[p], sheet)[last] = v; save(); };

let obrName = "";
const who = () => sheet.name || obrName || "Player";
const log = [];

function chips(e) {
  return e.dice.map((v) => `<span class="d ${e.neutral ? "n" : v >= 4 ? "s" : ""}${e.crit && v === 6 ? " c" : ""}">${v}</span>`).join("");
}
function renderLog() {
  $("#log").innerHTML = log.slice(0, 40).map((e) =>
    `<article class="entry${e.crit ? " crit" : ""}"><header><b>${esc(e.who)}</b><span>${esc(e.label)}</span></header><div>${chips(e)}</div><p>${esc(e.summary)}</p></article>`
  ).join("");
}
function addLog(e, mine = true) {
  log.unshift(e);
  renderLog();
  if (!OBR.isAvailable) return;
  if (mine) OBR.broadcast.sendMessage(CHANNEL, e).catch(() => {});
  else OBR.notification.show(`${e.who}: ${e.label} - ${e.summary}`);
}
const entry = (label, dice, summary, extra = {}) => ({ who: who(), label, dice, summary, ...extra });

function poolText(r) {
  const base = `${r.successes} success${r.successes === 1 ? "" : "es"}`;
  return (r.zero ? "0 dice, needs two in a row: " : "") + base + (r.crit ? " (critical)" : "") + (r.fumble ? " (fumble)" : "");
}

function rollHTML() {
  const opt = (v, l) => `<option value="${v}">${l}</option>`;
  const stats = STATS.map((s) => opt("stat:" + s, `${s} (${sheet.stats[s]})`)).join("");
  const skills = STATS.map((s) => `<optgroup label="${s}">${SKILLS[s].map((k) => opt("skill:" + k, `${k} (${sheet.skills[k]})`)).join("")}</optgroup>`).join("");
  return `<label>Roll<select id="what"><optgroup label="Stats">${stats}</optgroup>${skills}</select></label>
  <div class="grid2"><label>Bonus dice (or negative)<input id="mod" type="number" value="0"></label><label>Opponent dice<input id="opp" type="number" min="0" value="0"></label></div>
  <div class="row"><button class="primary" id="go">Roll</button><button id="vs">Contest</button><button id="init">Initiative</button></div>
  <h3>Resist</h3>
  <div class="row"><button data-save="Resolve|Stun">Stun</button><button data-save="Senses|Blind">Blind</button><button data-save="Movement|Fire">Fire</button></div>
  <p class="hint">Rolls the stat itself and needs 2 successes.</p>
  <h3>Damage</h3>
  <div class="grid3"><label>Dice<input id="dmg" value="2d6+3"></label><label>Armor<input id="arm" type="number" value="${sheet.armor}"></label><label class="chk"><input id="ign" type="checkbox"> Crit</label></div>
  <div class="row"><button id="dr">Roll damage</button></div>
  <h3>Rolls</h3><div id="log"></div>`;
}

function selected() {
  const sel = $("#what"); const [kind, name] = sel.value.split(":");
  const val = kind === "stat" ? sheet.stats[name] : sheet.skills[name];
  return { name, pool: Math.max(0, Number(val) + (Number($("#mod").value) || 0)) };
}

function bindRoll() {
  $("#go").onclick = () => { const { name, pool } = selected(); const r = rollPool(pool); addLog(entry(`${name} (${pool})`, r.dice, poolText(r), { crit: r.crit })); };
  $("#vs").onclick = () => {
    const { name, pool } = selected(); const opp = Math.max(0, Number($("#opp").value) || 0);
    const a = rollPool(pool), b = rollPool(opp), w = contest(a, b);
    addLog(entry(`${name} (${pool}) vs ${opp}`, a.dice, `${poolText(a)}. Opponent ${b.dice.join(" ")} (${b.successes}). ${w === "a" ? "You win." : "Opponent wins."}`, { crit: a.crit }));
  };
  $("#init").onclick = () => { const d = 1 + Math.floor(Math.random() * 6); addLog(entry("Initiative", [d], `${d} + ${sheet.stats.Movement} Movement = ${d + Number(sheet.stats.Movement)}`, { neutral: true })); };
  document.querySelectorAll("[data-save]").forEach((b) => b.onclick = () => {
    const [stat, label] = b.dataset.save.split("|"); const r = rollPool(sheet.stats[stat]);
    addLog(entry(`Resist ${label} (${stat} ${sheet.stats[stat]})`, r.dice, `${r.successes} of 2 needed: ${r.successes >= 2 ? "resisted" : "failed"}`, { crit: r.crit }));
  });
  $("#dr").onclick = () => {
    const d = rollDamage($("#dmg").value, Number($("#arm").value) || 0, $("#ign").checked);
    if (!d) return addLog(entry("Damage", [], "Use a formula like 2d6+3."));
    addLog(entry(`Damage ${$("#dmg").value}`, d.dice, `${d.total} rolled, ${d.final} after armor`, { neutral: true }));
  };
  renderLog();
}

function sheetHTML() {
  const f = (label, k, type = "number") => `<label>${label}<input data-k="${k}" type="${type}" value="${esc(get(k))}"></label>`;
  const [b, n] = SCALES[sheet.scale];
  return `<div class="grid2">${f("Name", "name", "text")}<label>Scale<select data-k="scale">${Object.keys(SCALES).map((s) => `<option ${s === sheet.scale ? "selected" : ""}>${s}</option>`).join("")}</select></label></div>
  <p class="hint">${sheet.scale} HP is ${b} + ${n}d6. <button id="hp">Roll HP</button></p>
  <div class="grid3">${f("HP", "hp")}${f("Max HP", "hpMax")}${f("Armor", "armor")}</div>
  <div class="grid3">${f("Fatigue", "fatigue")}${f("Niche", "niche", "text")}${f("Niche level", "level")}</div>
  <h3>Stats</h3><div class="grid3">${STATS.map((s) => f(s, "stats." + s)).join("")}</div>
  <h3>Skills</h3>${STATS.map((s) => `<h4>${s}</h4><div class="grid3">${SKILLS[s].map((k) => f(k, "skills." + k)).join("")}</div>`).join("")}
  <h3>Status effects</h3>${STATUSES.map((s) => `<div class="status"><span>${s}</span><button data-st="${s}" data-d="-1" aria-label="Remove ${s}">-</button><b>${sheet.status[s]}</b><button data-st="${s}" data-d="1" aria-label="Add ${s}">+</button><small>${esc(STATUS_NOTES[s])}</small></div>`).join("")}
  <h3>Mutations and defects</h3><textarea data-k="mutations" rows="4">${esc(sheet.mutations)}</textarea>`;
}

function bindSheet() {
  const root = $("#sheet");
  root.oninput = (ev) => { const k = ev.target.dataset.k; if (!k) return; set(k, ev.target.type === "number" ? Number(ev.target.value) : ev.target.value); };
  root.onchange = (ev) => { if (ev.target.dataset.k === "scale") { renderSheet(); renderRollTab(); } };
  root.onclick = (ev) => {
    const t = ev.target;
    if (t.dataset.st) { sheet.status[t.dataset.st] = Math.max(0, sheet.status[t.dataset.st] + Number(t.dataset.d)); save(); renderSheet(); }
    if (t.id === "hp") { const [b, n] = SCALES[sheet.scale]; const d = rollDamage(`${n}d6+${b}`); sheet.hp = sheet.hpMax = d.total; save(); addLog(entry(`${sheet.scale} HP`, d.dice, `${b} + ${n}d6 = ${d.total}`, { neutral: true })); renderSheet(); renderRollTab(); }
  };
}

function renderSheet() { $("#sheet").innerHTML = sheetHTML(); }
function renderRollTab() { $("#roll").innerHTML = rollHTML(); bindRoll(); }

function start() {
  renderRollTab(); renderSheet(); bindSheet();
  document.querySelectorAll("nav button").forEach((b) => b.onclick = () => {
    document.querySelectorAll("nav button").forEach((x) => x.classList.toggle("on", x === b));
    $("#roll").hidden = b.dataset.t !== "roll"; $("#sheet").hidden = b.dataset.t !== "sheet";
    if (b.dataset.t === "roll") renderRollTab();
  });
  if (OBR.isAvailable) {
    OBR.player.getName().then((n) => { obrName = n; });
    OBR.broadcast.onMessage(CHANNEL, (m) => addLog(m.data, false));
  }
}
OBR.isAvailable ? OBR.onReady(start) : start();
