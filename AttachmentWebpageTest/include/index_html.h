#pragma once
#include <Arduino.h>

// Web page for the hub. It asks /status every 2 seconds which attachment is
// plugged into USB-C (found from the D-/D+ lines) and shows the matching panel:
//   "light"   -> lamp panel; mode changes go over USB-C
//   "gps_env" -> GPS + environment readings, sent by the attachment over WiFi
//   "none"    -> "No attachment" message
// The Troubleshooting section shows what the hub measures and why.
const char PAGE[] PROGMEM = R"rawliteral(
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ESP32 attachment</title>
<style>
  :root { --bg:#f2f4f3; --panel:#fff; --ink:#1b2421; --muted:#5d6a64; --line:#cdd5d1; --on:#1f8a5b; --off:#8a949f; --err:#b3392f;
          --good:#1f8a5b; --fair:#b08a00; --poor:#c4621a; --bad:#b3392f; }
  @media (prefers-color-scheme: dark) {
    :root { --bg:#141a18; --panel:#1d2522; --ink:#e8eeeb; --muted:#9aa7a1; --line:#324039; --on:#3fcf8e; --off:#66727c; --err:#ff7a6e;
            --good:#3fcf8e; --fair:#e0c04a; --poor:#f08c4a; --bad:#ff7a6e; }
  }
  * { box-sizing: border-box; }
  body { margin:0; min-height:100vh; display:grid; place-items:center; background:var(--bg);
         color:var(--ink); font:16px/1.5 "Segoe UI", system-ui, sans-serif; padding:24px 16px; }
  main { width:100%; max-width:420px; background:var(--panel); border:1px solid var(--line);
         border-radius:14px; padding:28px; text-align:center; }
  h1 { font-size:1.25rem; margin:0 0 4px; }
  .sub { margin:0; color:var(--muted); font-size:.875rem; }
  [hidden] { display:none !important; }

  /* ---- Light attachment ---- */
  .lamp { width:120px; height:120px; border-radius:50%; margin:24px auto 16px; background:var(--off);
          transition:background .2s, box-shadow .2s; }
  .lamp.on { background:var(--on); box-shadow:0 0 40px var(--on); }
  /* 1 Spotlight: small, tight, bright white-green beam */
  .lamp[data-level="1"] { background:radial-gradient(circle, #fff 0 18%, var(--on) 19%);
                          box-shadow:0 0 14px 2px var(--on); }
  /* 2 Floodlight: same lamp, wide soft glow */
  .lamp[data-level="2"] { background:var(--on); box-shadow:0 0 90px 30px var(--on); }
  /* 3 Ultra Bright: near-white, biggest glow */
  .lamp[data-level="3"] { background:#fff; box-shadow:0 0 110px 45px #fff, 0 0 40px var(--on); }
  /* 4 Red Light: steady red */
  .lamp[data-level="4"] { background:#e53935; box-shadow:0 0 50px 8px #e53935; }
  /* 5 Flashing Red: red, blinking */
  .lamp[data-level="5"] { background:#e53935; box-shadow:0 0 50px 8px #e53935;
                          animation:blink 0.6s steps(1, end) infinite; }
  @keyframes blink { 50% { background:var(--off); box-shadow:none; } }
  #state { font-size:1.1rem; font-weight:600; margin-bottom:20px; }
  .sync { margin-top:12px; font-size:.875rem; color:var(--muted); }
  .sync label { display:block; margin-bottom:6px; }
  .sync select { width:100%; padding:10px; font:inherit; color:var(--ink); background:var(--panel);
                 border:1px solid var(--line); border-radius:8px; }
  button { width:100%; padding:12px; font:inherit; font-weight:600; cursor:pointer; color:#fff;
           background:var(--on); border:0; border-radius:8px; }
  @media (prefers-color-scheme: dark) { button { color:#0b1411; } }
  button:focus-visible { outline:3px solid var(--on); outline-offset:2px; }
  button:disabled { opacity:.6; }

  /* ---- GPS + environment attachment ---- */
  section.data { text-align:left; margin-top:20px; }
  h2 { font-size:.8rem; text-transform:uppercase; letter-spacing:.06em; color:var(--muted);
       margin:20px 0 8px; display:flex; justify-content:space-between; gap:8px; }
  h2 .badge { text-transform:none; letter-spacing:0; font-weight:600; }
  .iaq { border:1px solid var(--line); border-radius:10px; padding:14px 16px; }
  .iaq-top { display:flex; align-items:baseline; justify-content:space-between; gap:8px; }
  .iaq-num { font-size:2rem; font-weight:700; font-variant-numeric:tabular-nums; }
  .iaq-rating { font-weight:600; }
  .bar { height:8px; border-radius:4px; background:var(--line); margin-top:8px; overflow:hidden; }
  .bar span { display:block; height:100%; width:0; background:var(--off); transition:width .3s, background .3s; }
  dl { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin:0; }
  dl div { border:1px solid var(--line); border-radius:8px; padding:8px 10px; min-width:0; }
  dt { font-size:.75rem; color:var(--muted); }
  dd { margin:0; font-weight:600; font-variant-numeric:tabular-nums; overflow-wrap:anywhere; }
  dl div.wide { grid-column:1 / -1; }
  .ok { color:var(--good); } .warn { color:var(--fair); }

  #none p { margin:24px 0 8px; color:var(--muted); }
  #msg { margin:14px 0 0; min-height:1.5em; font-size:.875rem; color:var(--err); }
  footer { margin-top:12px; font-size:.75rem; color:var(--muted); }

  /* ---- Troubleshooting ---- */
  details { margin-top:20px; text-align:left; border-top:1px solid var(--line); padding-top:12px; }
  summary { cursor:pointer; font-size:.875rem; color:var(--muted); font-weight:600; }
  #dbgReason { margin:10px 0; font-size:.875rem; }
  #dbg { display:grid; grid-template-columns:auto 1fr; gap:4px 12px; margin:0; font-size:.8rem; }
  #dbg dt { color:var(--muted); font-size:.8rem; }
  #dbg dd { font-weight:500; }
</style>
</head>
<body>
<main>
  <h1 id="title">ESP32 attachment</h1>
  <p class="sub" id="sub" aria-live="polite">Checking attachment…</p>

  <!-- Light attachment -->
  <div id="light" hidden>
    <div id="lamp" class="lamp"></div>
    <div id="state" aria-live="polite">Unknown</div>
    <button id="btn">Next light mode</button>
    <div class="sync">
      <label for="syncSel">Lamp doesn't match? Choose what it's really showing:</label>
      <select id="syncSel">
        <option value="">Choose…</option>
        <option value="0">Off</option>
        <option value="1">Spotlight</option>
        <option value="2">Floodlight</option>
        <option value="3">Ultra Bright</option>
        <option value="4">Red Light</option>
        <option value="5">Flashing Red Light</option>
      </select>
    </div>
  </div>

  <!-- GPS + environment attachment -->
  <section id="gpsenv" class="data" hidden>
    <h2>Air quality</h2>
    <div class="iaq">
      <div class="iaq-top">
        <span class="iaq-num" id="iaq">–</span>
        <span class="iaq-rating" id="iaqRating">–</span>
      </div>
      <div class="bar"><span id="iaqBar"></span></div>
    </div>

    <h2>Environment</h2>
    <dl>
      <div><dt>Temperature</dt><dd id="temp">–</dd></div>
      <div><dt>Humidity</dt><dd id="hum">–</dd></div>
      <div><dt>Pressure</dt><dd id="pres">–</dd></div>
      <div><dt>Gas resistance</dt><dd id="gas">–</dd></div>
    </dl>

    <h2>GPS <span class="badge" id="fix">–</span></h2>
    <dl>
      <div class="wide"><dt>Position</dt><dd id="pos">–</dd></div>
      <div><dt>Altitude</dt><dd id="alt">–</dd></div>
      <div><dt>Speed</dt><dd id="speed">–</dd></div>
      <div><dt>Heading</dt><dd id="course">–</dd></div>
      <div><dt>Satellites</dt><dd id="sats">–</dd></div>
      <div><dt>Accuracy (HDOP)</dt><dd id="hdop">–</dd></div>
      <div><dt>Time (UTC)</dt><dd id="utc">–</dd></div>
      <div class="wide"><dt>WiFi signal to the hub</dt><dd id="rssi">–</dd></div>
      <div class="wide"><dt>GPS data received</dt><dd id="gpsData">–</dd></div>
    </dl>
    <footer id="age"></footer>
  </section>

  <!-- Nothing plugged in -->
  <div id="none" hidden>
    <p>Plug an attachment into the USB-C port.</p>
  </div>

  <p id="msg" role="status"></p>

  <details id="trouble">
    <summary>Troubleshooting</summary>
    <p id="dbgReason">–</p>
    <dl id="dbg"></dl>
  </details>
</main>
<script>
  const $ = (id) => document.getElementById(id);
  const msg = $("msg");

  const ATTACHMENTS = {
    light:   { title: "Light attachment",           panel: "light" },
    gps_env: { title: "GPS & environment attachment", panel: "gpsenv" },
    none:    { title: "No attachment",              panel: "none" },
  };
  let current = null;

  // ---------- Light ----------
  const lamp = $("lamp"), stateEl = $("state"), btn = $("btn");
  const LIGHT_STATES = ["Off", "Spotlight", "Floodlight", "Ultra Bright", "Red Light", "Flashing Red Light"];
  let lightBusy = false; // a press (or state check) is in progress

  // Gives up on a request after `ms` so one stuck request can't freeze the page.
  async function fetchWithTimeout(path, ms) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    try {
      return await fetch(path, { cache: "no-store", signal: ctrl.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  // Shows the mode number sent by the hub. Returns false if it isn't one.
  function showLight(text) {
    const level = parseInt(text.trim(), 10);
    if (!(level >= 0 && level < LIGHT_STATES.length)) return false;
    lamp.classList.toggle("on", level > 0);
    lamp.dataset.level = level;
    stateEl.textContent = LIGHT_STATES[level];
    return true;
  }

  // Asks the hub which mode it thinks the lamp is in.
  async function syncLight() {
    try {
      const r = await fetchWithTimeout("/state", 4000);
      return r.ok && showLight(await r.text());
    } catch (e) {
      return false;
    }
  }

  async function pressLight() {
    if (lightBusy) return;
    lightBusy = true;
    btn.disabled = true;
    try {
      const r = await fetchWithTimeout("/toggle", 4000);
      const text = await r.text();
      if (r.ok && showLight(text)) msg.textContent = "";
      else if (r.status === 409) msg.textContent = "The hub doesn't see the light plugged in, so it didn't press the button.";
      else msg.textContent = "The hub couldn't change the light (" + r.status + ").";
    } catch (e) {
      // The press may still have happened, so never send it again
      // automatically: just ask the hub what it now thinks the mode is.
      msg.textContent = "No reply from the hub. Checking the light's state…";
      msg.textContent = (await syncLight())
        ? "The reply got lost; this is the hub's current light mode."
        : "Lost connection to the ESP32.";
    } finally {
      btn.disabled = false;
      lightBusy = false;
    }
  }
  btn.addEventListener("click", pressLight);

  // Corrects the hub's idea of the lamp's mode without pressing the button.
  const syncSel = $("syncSel");
  syncSel.addEventListener("change", async () => {
    if (syncSel.value === "" || lightBusy) return;
    lightBusy = true;
    btn.disabled = syncSel.disabled = true;
    try {
      const r = await fetchWithTimeout("/sync?mode=" + syncSel.value, 4000);
      msg.textContent = (r.ok && showLight(await r.text())) ? "" : "The hub couldn't update the light mode.";
    } catch (e) {
      msg.textContent = "Lost connection to the ESP32.";
    } finally {
      syncSel.value = "";
      btn.disabled = syncSel.disabled = false;
      lightBusy = false;
    }
  });

  // ---------- GPS + environment ----------
  const fmt = (v, digits, unit) => (v === null || v === undefined) ? "–" : Number(v).toFixed(digits) + unit;
  const set = (id, text) => { $(id).textContent = text; };

  function iaqColour(iaq) {
    if (iaq <= 100) return "var(--good)";
    if (iaq <= 150) return "var(--fair)";
    if (iaq <= 250) return "var(--poor)";
    return "var(--bad)";
  }
  function compass(deg) {
    const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
    return dirs[Math.round(deg / 45) % 8];
  }

  function showGpsEnv(d, ageMs) {
    if (!d) {
      set("age", "Waiting for data from the attachment…");
      return;
    }

    // Air quality
    const bar = $("iaqBar");
    if (d.iaq === null) {
      set("iaq", "–");
      set("iaqRating", d.iaq_rating || "–");
      bar.style.width = "0";
    } else {
      set("iaq", Math.round(d.iaq));
      set("iaqRating", d.iaq_rating);
      bar.style.width = Math.min(100, d.iaq / 5) + "%";
      bar.style.background = iaqColour(d.iaq);
    }

    // Environment
    set("temp", fmt(d.temp_c, 1, " °C"));
    set("hum",  fmt(d.humidity_pct, 1, " %"));
    set("pres", fmt(d.pressure_hpa, 1, " hPa"));
    set("gas",  fmt(d.gas_kohm, 1, " kΩ"));

    // GPS
    const fix = $("fix");
    fix.textContent = d.fix ? "Fix" : "Searching…";
    fix.className = "badge " + (d.fix ? "ok" : "warn");
    set("pos", d.fix ? d.lat.toFixed(6) + ", " + d.lon.toFixed(6) : "–");
    set("alt",   fmt(d.alt_m, 1, " m"));
    set("speed", fmt(d.speed_kmh, 1, " km/h"));
    set("course", d.course_deg === null ? "–" : Math.round(d.course_deg) + "° " + compass(d.course_deg));
    set("sats", d.sats === null ? "–" : d.sats);
    set("hdop", fmt(d.hdop, 1, ""));
    set("utc", d.utc ? d.utc.replace("T", " ").replace("Z", "") : "–");
    set("gpsData", d.gps_chars === undefined ? "–"
      : d.gps_chars + " bytes, " + (d.gps_good_sentences ?? 0) + " valid sentences"
        + (d.gps_bad_checksums ? ", " + d.gps_bad_checksums + " garbled" : ""));
    set("rssi", d.rssi === null || d.rssi === undefined ? "–"
      : d.rssi + " dBm (" + (d.rssi >= -60 ? "strong" : d.rssi >= -70 ? "good" : d.rssi >= -80 ? "weak" : "very weak") + ")");

    // Freshness and errors from the attachment
    const secs = Math.round((ageMs || 0) / 1000);
    set("age", secs <= 1 ? "Updated just now" : "Updated " + secs + " s ago");
    if (ageMs > 10000) msg.textContent = "No new data from the attachment for " + secs + " s.";
    else if (d.error) msg.textContent = d.error;
    else msg.textContent = "";
  }

  // ---------- Which attachment is plugged in ----------
  function showAttachment(kind) {
    if (!ATTACHMENTS[kind]) kind = "none";
    if (kind === current) return;
    current = kind;
    const a = ATTACHMENTS[kind];
    set("title", a.title);
    for (const k in ATTACHMENTS) $(ATTACHMENTS[k].panel).hidden = (k !== kind);
    msg.textContent = "";
    if (kind === "light") syncLight();
  }

  // ---------- Troubleshooting ----------
  function showDebug(d) {
    set("dbgReason", d.reason);
    const rows = [
      ["D- (GPIO" + d.dm_pin + ")", d.dm],
      ["D+ (GPIO" + d.dp_pin + ")", d.dp],
      ["Light expects", "D- LOW, D+ LOW"],
      ["GPS + env expects", "D- HIGH, D+ LOW"],
      ["WiFi devices", d.wifi_clients],
      ["Packets received", d.packets + (d.packets_rejected ? " (" + d.packets_rejected + " rejected)" : "")],
      ["Last packet", d.last_packet_ms === null ? "never" : Math.round(d.last_packet_ms / 1000) + " s ago from " + d.last_sender],
    ];
    const dl = $("dbg");
    dl.replaceChildren();
    for (const [k, v] of rows) {
      const dt = document.createElement("dt"); dt.textContent = k;
      const dd = document.createElement("dd"); dd.textContent = v;
      dl.append(dt, dd);
    }
  }

  // Only one status request at a time, and none while a button press is in
  // progress: the hub answers one request at a time, so the press goes first.
  let polling = false;
  async function poll() {
    if (polling || lightBusy) return;
    polling = true;
    try {
      const s = await (await fetchWithTimeout("/status", 4000)).json();
      showAttachment(s.attachment);
      if (msg.textContent === "Lost connection to the ESP32.") msg.textContent = "";
      set("sub", s.attachment === "none" ? "Nothing detected on USB-C" : "Detected on USB-C");
      if (s.attachment === "gps_env") showGpsEnv(s.data, s.age_ms);
      if (s.debug) showDebug(s.debug);
    } catch (e) {
      set("sub", "Not connected");
      msg.textContent = "Lost connection to the ESP32.";
    } finally {
      polling = false;
    }
  }
  poll();
  setInterval(poll, 2000);
</script>
</body>
</html>
)rawliteral";
