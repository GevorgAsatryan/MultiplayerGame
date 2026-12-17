/* Small effects for the player page: sounds (Web Audio, no files), confetti, calendar download.
 * Everything is optional: if the browser blocks audio or the user prefers reduced motion, the game still works. */
(() => {
  "use strict";
  const KEY = "dq_sound";
  const reduced = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let ctx = null;
  let on = true;
  try { on = localStorage.getItem(KEY) !== "off"; } catch (_) { /* storage off */ }

  function audio() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (_) { ctx = null; }
    return ctx;
  }
  // notes: [frequency Hz, start s, length s]
  function play(notes, type, gain) {
    if (!on) return;
    const a = audio(); if (!a) return;
    if (a.state === "suspended") a.resume().catch(() => {});
    const t0 = a.currentTime;
    for (const [f, at, len] of notes) {
      const o = a.createOscillator(), g = a.createGain();
      o.type = type || "triangle"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + at);
      g.gain.exponentialRampToValueAtTime(gain || 0.18, t0 + at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + len);
      o.connect(g); g.connect(a.destination);
      o.start(t0 + at); o.stop(t0 + at + len + 0.05);
    }
  }
  const SOUNDS = {
    good: () => play([[660, 0, 0.12], [880, 0.1, 0.2]]),
    bad: () => play([[220, 0, 0.18], [165, 0.14, 0.28]], "sawtooth", 0.1),
    tick: () => play([[1000, 0, 0.05]], "square", 0.05),
    win: () => play([[523, 0, 0.14], [659, 0.14, 0.14], [784, 0.28, 0.14], [1047, 0.42, 0.4]]),
    done: () => play([[523, 0, 0.12], [392, 0.14, 0.25]]),
    tie: () => play([[440, 0, 0.14], [440, 0.2, 0.14], [554, 0.4, 0.3]]),
    click: () => play([[520, 0, 0.05]], "triangle", 0.08),
  };

  function confetti(ms) {
    if (reduced()) return;
    const c = document.createElement("canvas");
    c.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:50";
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = innerWidth * dpr; c.height = innerHeight * dpr;
    document.body.append(c);
    const g = c.getContext("2d"); g.scale(dpr, dpr);
    const colors = ["#ffcf3a", "#ff6b5a", "#2fd6a0", "#6cc8ff", "#ffffff", "#0f1235"];
    const bits = Array.from({ length: 140 }, () => ({
      x: innerWidth / 2 + (Math.random() - 0.5) * 120, y: innerHeight * 0.35,
      vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 15 - 4,
      s: 6 + Math.random() * 8, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.4,
      c: colors[(Math.random() * colors.length) | 0],
    }));
    const end = performance.now() + (ms || 3200);
    (function frame(now) {
      g.clearRect(0, 0, innerWidth, innerHeight);
      for (const b of bits) {
        b.vy += 0.38; b.vx *= 0.99; b.x += b.vx; b.y += b.vy; b.r += b.vr;
        g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.fillStyle = b.c; g.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2); g.restore();
      }
      if (now < end) requestAnimationFrame(frame); else c.remove();
    })(performance.now());
  }

  // Calendar reminder (.ics) built in the browser. dates: Date objects.
  function ics(title, start, end, description) {
    const z = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
    const esc = (s) => String(s).replace(/[\\;,]/g, (m) => "\\" + m).replace(/\n/g, "\\n");
    const text = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Duel Quiz//EN", "BEGIN:VEVENT",
      "UID:" + z(start) + "-" + Math.random().toString(36).slice(2) + "@duelquiz",
      "DTSTAMP:" + z(new Date()), "DTSTART:" + z(start), "DTEND:" + z(end),
      "SUMMARY:" + esc(title), "DESCRIPTION:" + esc(description || ""),
      "BEGIN:VALARM", "TRIGGER:-PT10M", "ACTION:DISPLAY", "DESCRIPTION:" + esc(title), "END:VALARM",
      "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/calendar" }));
    a.download = (title.replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 40) || "quiz") + ".ics";
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  window.DuelFx = {
    get soundOn() { return on; },
    setSound(v) { on = !!v; try { localStorage.setItem(KEY, on ? "on" : "off"); } catch (_) { /* storage off */ } if (on) SOUNDS.click(); },
    sound(name) { const f = SOUNDS[name]; if (f) f(); },
    confetti, ics,
  };
})();
