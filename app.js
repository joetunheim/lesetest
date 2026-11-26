(() => {
  const C = window.LESETEST_CONFIG;
  const T = window.LESETEST_TEXT;
  const $ = (id) => document.getElementById(id);
  const GRAPH = "https://graph.microsoft.com/v1.0";

  const state = {
    name: "",
    klasse: sessionStorage.getItem("lesetest.klasse") || "",
    listened: sessionStorage.getItem("lesetest.listened") === "1",
    recording: null, // { recorder, stream, chunks, audioCtx, started }
    file: null,      // { blob, name }
  };

  // ---------- Bildschirme ----------
  function show(id) {
    document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("is-active", s.id === id));
    window.scrollTo(0, 0);
  }
  function showEnd(part) {
    show("screen-end");
    ["end-saving", "end-ok", "end-error", "end-mic"].forEach((p) => ($(p).hidden = p !== part));
  }

  // ---------- Startseite ----------
  function renderWho() {
    const probe = !Auth.enabled;
    $("probe-note").hidden = !probe;
    if (probe) {
      $("who-manual").hidden = false;
      state.name = $("input-name").value.trim();
    } else {
      const s = Auth.session();
      $("who-login").hidden = Boolean(s);
      $("who-signed").hidden = !s;
      state.name = s ? s.name : "";
      if (s) $("who-name").textContent = s.name;
    }
    $("step-who").classList.toggle("is-done", Boolean(state.name));
  }

  function renderClasses() {
    const box = $("class-pills");
    box.innerHTML = "";
    C.classes.forEach((k) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pill";
      b.textContent = k;
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(k === state.klasse));
      b.onclick = () => {
        state.klasse = k;
        sessionStorage.setItem("lesetest.klasse", k);
        renderClasses();
        updateStart();
      };
      box.appendChild(b);
    });
    $("step-class").classList.toggle("is-done", Boolean(state.klasse));
  }

  function updateStart() {
    const missing = !state.name
      ? (Auth.enabled ? "Melde dich zuerst an." : "Schreib zuerst deinen Namen.")
      : !state.klasse ? "Wähle deine Klasse."
      : !state.listened ? "Hör dir die Anweisung bis zum Schluss an."
      : "";
    $("btn-start").disabled = Boolean(missing);
    $("start-hint").textContent = missing;
    $("step-listen").classList.toggle("is-done", state.listened);
  }

  // Anweisung
  const audio = $("audio-instruction");
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  $("btn-play").onclick = () => (audio.paused ? audio.play() : audio.pause());
  audio.onplay = () => $("btn-play").classList.add("is-playing");
  audio.onpause = () => $("btn-play").classList.remove("is-playing");
  audio.onloadedmetadata = () => ($("play-time").textContent = fmt(audio.duration));
  audio.ontimeupdate = () => {
    if (!audio.duration) return;
    $("track-fill").style.width = `${(audio.currentTime / audio.duration) * 100}%`;
    $("play-time").textContent = fmt(audio.duration - audio.currentTime);
  };
  audio.onended = () => {
    state.listened = true;
    sessionStorage.setItem("lesetest.listened", "1");
    audio.currentTime = 0;
    $("track-fill").style.width = "100%";
    updateStart();
  };

  $("btn-login").onclick = () => Auth.login();
  $("btn-switch").onclick = () => { Auth.clear(); Auth.login(); };
  $("input-name").oninput = () => { renderWho(); updateStart(); };
  $("btn-start").onclick = startReading;

  // ---------- Lesen + Aufnahme ----------
  function renderText() {
    $("text-title").textContent = T.title;
    $("text-body").innerHTML = "";
    T.paragraphs.forEach((p) => {
      const el = document.createElement("p");
      el.textContent = p;
      $("text-body").appendChild(el);
    });
  }

  async function startReading() {
    audio.pause();
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } });
    } catch (e) {
      showEnd("end-mic");
      return;
    }

    renderText();
    $("paper").classList.remove("is-visible");
    show("screen-read");
    $("countdown").classList.add("is-on");

    const recorder = new MediaRecorder(stream);
    const chunks = [];
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    recorder.start(1000);
    const audioCtx = new AudioContext();
    state.recording = { recorder, stream, chunks, audioCtx, started: new Date() };
    runMeter(stream, audioCtx);

    for (const n of ["3", "2", "1"]) {
      const el = $("countdown-num");
      el.textContent = n;
      el.style.animation = "none";
      void el.offsetWidth;
      el.style.animation = "";
      await new Promise((r) => setTimeout(r, 1000));
    }
    $("countdown").classList.remove("is-on");
    $("paper").classList.add("is-visible");

    state.recording.limit = setTimeout(finish, C.maxSeconds * 1000);
  }

  function runMeter(stream, ctx) {
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const data = new Uint8Array(analyser.fftSize);
    const bars = document.querySelectorAll(".meter i");
    const tick = () => {
      if (!state.recording) return;
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (const v of data) sum += ((v - 128) / 128) ** 2;
      const level = Math.min(1, Math.sqrt(sum / data.length) * 6);
      bars.forEach((b, i) => {
        const on = level > i / bars.length;
        b.style.height = `${on ? 6 + (i + 1) * 2.8 : 4}px`;
        b.style.opacity = on ? 1 : 0.35;
      });
      requestAnimationFrame(tick);
    };
    tick();
  }

  $("btn-done").onclick = finish;
  $("btn-done-top").onclick = finish;

  async function finish() {
    const rec = state.recording;
    if (!rec) return;
    state.recording = null;
    clearTimeout(rec.limit);
    showEnd("end-saving");
    setProgress(0);

    const stopped = new Promise((r) => (rec.recorder.onstop = r));
    rec.recorder.stop();
    await stopped;
    rec.stream.getTracks().forEach((t) => t.stop());
    rec.audioCtx.close();

    const raw = new Blob(rec.chunks, { type: rec.recorder.mimeType });
    let blob = raw, ext = extensionFor(raw.type);
    try {
      blob = await toWav(raw, C.sampleRate);
      ext = "wav";
    } catch (e) {
      console.warn("WAV-Umwandlung fehlgeschlagen, speichere Original", e);
    }
    state.file = { blob, name: fileName(rec.started, ext) };
    save();
  }

  async function save() {
    showEnd("end-saving");
    if (!Auth.enabled) {
      download();
      done("Probemodus: Die Aufnahme wurde auf diesem Gerät gespeichert.");
      return;
    }
    try {
      await upload(state.file);
      done("Deine Aufnahme ist gespeichert. Du kannst das Fenster jetzt schliessen.");
      Auth.clear();
      sessionStorage.removeItem("lesetest.listened");
      sessionStorage.removeItem("lesetest.klasse");
    } catch (e) {
      console.error(e);
      $("error-detail").textContent = `Fehler: ${e.message}`;
      showEnd("end-error");
    }
  }

  function done(text) {
    $("ok-title").textContent = state.name ? `Geschafft, ${state.name}!` : "Geschafft!";
    $("ok-text").textContent = text;
    showEnd("end-ok");
  }

  $("btn-retry").onclick = save;
  $("btn-download").onclick = download;

  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(state.file.blob);
    a.download = state.file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  // ---------- Dateiname ----------
  function fileName(date, ext) {
    const p = (n) => String(n).padStart(2, "0");
    const stamp = `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}_${p(date.getHours())}-${p(date.getMinutes())}`;
    const clean = (s) => s.normalize("NFC").replace(/[\\/:*?"<>|#%{}~&]/g, "").trim().replace(/\s+/g, "_");
    return `${clean(state.klasse)}_${clean(state.name) || "ohne-Name"}_${stamp}.${ext}`;
  }
  function extensionFor(type) {
    if (type.includes("webm")) return "webm";
    if (type.includes("ogg")) return "ogg";
    if (type.includes("mp4") || type.includes("aac")) return "m4a";
    return "audio";
  }

  // ---------- WAV (Mono, 16 Bit) ----------
  async function toWav(blob, rate) {
    const ctx = new OfflineAudioContext(1, 1, rate);
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
    const len = buf.length;
    const mono = new Float32Array(len);
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) mono[i] += d[i] / buf.numberOfChannels;
    }
    const out = new DataView(new ArrayBuffer(44 + len * 2));
    const str = (o, s) => [...s].forEach((ch, i) => out.setUint8(o + i, ch.charCodeAt(0)));
    str(0, "RIFF"); out.setUint32(4, 36 + len * 2, true); str(8, "WAVE");
    str(12, "fmt "); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
    out.setUint32(24, buf.sampleRate, true); out.setUint32(28, buf.sampleRate * 2, true);
    out.setUint16(32, 2, true); out.setUint16(34, 16, true);
    str(36, "data"); out.setUint32(40, len * 2, true);
    for (let i = 0; i < len; i++) {
      const s = Math.max(-1, Math.min(1, mono[i]));
      out.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
    return new Blob([out], { type: "audio/wav" });
  }

  // ---------- Upload nach OneDrive (Microsoft Graph) ----------
  function setProgress(f) { $("upload-fill").style.width = `${Math.round(f * 100)}%`; }

  async function graph(path, opts = {}) {
    const s = Auth.session();
    if (!s) throw new Error("Die Anmeldung ist abgelaufen.");
    const res = await fetch(GRAPH + path, {
      ...opts,
      headers: { Authorization: `Bearer ${s.accessToken}`, "Content-Type": "application/json", ...(opts.headers || {}) },
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error?.message || `HTTP ${res.status}`);
    return body;
  }

  async function upload({ blob, name }) {
    const enc = btoa(unescape(encodeURIComponent(C.uploadFolderShareUrl)))
      .replace(/=+$/, "").replace(/\//g, "_").replace(/\+/g, "-");
    const folder = await graph(`/shares/u!${enc}/driveItem`, { headers: { Prefer: "redeemSharingLink" } });
    const driveId = folder.parentReference.driveId;
    const session = await graph(
      `/drives/${driveId}/items/${folder.id}:/${encodeURIComponent(name)}:/createUploadSession`,
      { method: "POST", body: JSON.stringify({ item: { "@microsoft.graph.conflictBehavior": "rename" } }) },
    );

    const CHUNK = 320 * 1024 * 10; // Vielfaches von 320 KiB
    for (let start = 0; start < blob.size; start += CHUNK) {
      const end = Math.min(start + CHUNK, blob.size);
      const res = await fetch(session.uploadUrl, {
        method: "PUT",
        headers: { "Content-Range": `bytes ${start}-${end - 1}/${blob.size}` },
        body: blob.slice(start, end),
      });
      if (!res.ok) throw new Error(`Upload HTTP ${res.status}`);
      setProgress(end / blob.size);
    }
  }

  // ---------- Start ----------
  (async () => {
    renderClasses();
    let authError = "";
    try {
      if (Auth.enabled) await Auth.handleRedirect();
    } catch (e) {
      authError = `Anmeldung hat nicht geklappt: ${e.message}`;
    }
    renderWho();
    updateStart();
    if (authError) $("start-hint").textContent = authError;
    if (state.listened) $("track-fill").style.width = "100%";
  })();
})();
