/* ============================================================
   Hero: el nombre se "genera" desde ruido, como en un modelo
   de difusión. Cada partícula parte de una posición ruidosa y
   se "desruida" hasta su lugar en las letras. El cursor vuelve
   a añadir ruido localmente.
   ============================================================ */
(() => {
  const canvas = document.getElementById("noise");
  const ctx = canvas.getContext("2d");
  const stepEl = document.getElementById("step");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let W, H, dpr, parts = [], t = 1, start = 0, raf = 0;
  const mouse = { x: -1e4, y: -1e4 };
  const DURATION = 2600;
  const COLORS = ["#FF5C8A", "#FFC857", "#4FE3C1"];

  function mix(a, b, k) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const r = (pa >> 16) + (((pb >> 16) - (pa >> 16)) * k);
    const g = ((pa >> 8) & 255) + ((((pb >> 8) & 255) - ((pa >> 8) & 255)) * k);
    const bl = (pa & 255) + (((pb & 255) - (pa & 255)) * k);
    return `rgb(${r | 0},${g | 0},${bl | 0})`;
  }
  function gradient(k) { return k < .5 ? mix(COLORS[0], COLORS[1], k * 2) : mix(COLORS[1], COLORS[2], (k - .5) * 2); }
  function gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

  function targets() {
    const off = document.createElement("canvas");
    off.width = W; off.height = H;
    const o = off.getContext("2d");
    const pad = Math.max(20, Math.min(64, W * 0.05));
    const lines = W < 600 ? ["José", "Felipe", "Wagner", "Penagos"] : ["José Felipe", "Wagner Penagos"];
    let size = 200;
    o.font = `800 ${size}px "Bricolage Grotesque", sans-serif`;
    const widest = Math.max(...lines.map(l => o.measureText(l).width));
    size = Math.min(size * (W - pad * 2) / widest, H * (W < 600 ? 0.11 : 0.17), 190);
    o.font = `800 ${size}px "Bricolage Grotesque", sans-serif`;
    o.fillStyle = "#fff";
    o.textBaseline = "alphabetic";
    const top = Math.max(H * (W < 600 ? 0.1 : 0.18), 80);
    lines.forEach((l, i) => o.fillText(l, pad, top + size * (0.85 + i * 0.95)));
    const gap = W < 600 ? 3 : 4;
    const data = o.getImageData(0, 0, W, H).data;
    const pts = [];
    for (let y = 0; y < H; y += gap) for (let x = 0; x < W; x += gap) {
      if (data[(y * W + x) * 4 + 3] > 128) pts.push([x, y]);
    }
    return { pts, gap };
  }

  function build() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const { pts, gap } = targets();
    const spread = Math.max(W, H) * 0.45;
    parts = pts.map(([x, y]) => ({
      x, y,
      nx: gauss() * spread, ny: gauss() * spread * 0.6,
      heat: 0,
      size: gap - 1,
      color: gradient(x / W),
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    // t baja de 1 a 0 con una curva suave (más pasos al final, como un sampler)
    const tt = t * t * (3 - 2 * t);
    let hot = 0;
    for (const p of parts) {
      const dx = p.x - mouse.x, dy = p.y - mouse.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < 9000) p.heat = Math.min(1, p.heat + 0.12);
      else p.heat *= 0.94;
      if (p.heat > 0.02) hot++;
      const s = tt + p.heat * 0.08;
      const jitter = s > 0.002 ? s * 6 : 0;
      const x = p.x + p.nx * s + (Math.random() - .5) * jitter;
      const y = p.y + p.ny * s + (Math.random() - .5) * jitter;
      ctx.globalAlpha = 0.35 + 0.65 * (1 - Math.min(1, s * 1.5));
      ctx.fillStyle = p.color;
      ctx.fillRect(x, y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    stepEl.textContent = `t = ${tt.toFixed(2)}`;
    return hot;
  }

  function loop(now) {
    if (!start) start = now;
    t = Math.max(0, 1 - (now - start) / DURATION);
    const hot = draw();
    // seguimos animando mientras se esté desruidando o el cursor caliente partículas
    if (t > 0 || hot > 0) raf = requestAnimationFrame(loop);
    else raf = 0;
  }

  function run(fromNoise) {
    cancelAnimationFrame(raf);
    if (reduce) { t = 0; draw(); return; }
    if (fromNoise) { start = 0; t = 1; }
    else start = performance.now() - DURATION;
    raf = requestAnimationFrame(loop);
  }

  function wake() { if (!raf && !reduce) { start = performance.now() - DURATION; raf = requestAnimationFrame(loop); } }

  canvas.addEventListener("pointermove", e => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    wake();
  });
  canvas.addEventListener("pointerdown", e => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    wake();
  });
  canvas.addEventListener("pointerleave", () => { mouse.x = mouse.y = -1e4; });
  document.getElementById("regen").addEventListener("click", () => { parts.forEach(p => { p.nx = gauss() * Math.max(W, H) * .45; p.ny = gauss() * Math.max(W, H) * .27; }); run(true); });

  let rt;
  addEventListener("resize", () => {
    clearTimeout(rt);
    rt = setTimeout(() => { const w = canvas.clientWidth; if (Math.abs(w - W) > 40 || Math.abs(canvas.clientHeight - H) > 120) { build(); run(false); } }, 200);
  });

  document.fonts.load('800 100px "Bricolage Grotesque"').finally(() => { build(); run(true); });
})();

/* ============================================================
   BatGAN: slider de épocas
   ============================================================ */
(() => {
  const input = document.getElementById("epoch");
  const img = document.getElementById("epoch-img");
  const out = document.getElementById("epoch-out");
  const src = n => `/assets/batgan/epoca_${String(n).padStart(2, "0")}.webp`;
  // precarga para que el cambio sea inmediato
  let loaded = false;
  input.addEventListener("pointerdown", () => {
    if (loaded) return; loaded = true;
    for (let i = 1; i <= 15; i++) { const im = new Image(); im.src = src(i); }
  }, { once: true });
  input.addEventListener("input", () => { img.src = src(input.value); out.textContent = input.value; });
})();

/* ============================================================
   Neurona de riego: mismos pesos que el entrenamiento del repo
   ============================================================ */
(() => {
  const W_HUM = -19.5032, W_TEMP = 2.3101, BIAS = 7.4022, SCALE = [100, 50];
  const hum = document.getElementById("hum"), temp = document.getElementById("temp");
  const humOut = document.getElementById("hum-out"), tempOut = document.getElementById("temp-out");
  const verdict = document.getElementById("neuron-verdict"), prob = document.getElementById("neuron-p");
  window.updateNeuron = () => {
    const h = +hum.value, t = +temp.value;
    humOut.textContent = h; tempOut.textContent = t;
    const z = W_HUM * h / SCALE[0] + W_TEMP * t / SCALE[1] + BIAS;
    const p = 1 / (1 + Math.exp(-z));
    const L = I18N[document.documentElement.lang] || I18N.es;
    verdict.textContent = p >= 0.5 ? L["lab.water"] : L["lab.nowater"];
    verdict.style.color = p >= 0.5 ? "var(--aqua)" : "var(--sun)";
    prob.textContent = `${L["lab.prob"]} ${(p * 100).toFixed(1)}%`;
  };
  hum.addEventListener("input", updateNeuron);
  temp.addEventListener("input", updateNeuron);
})();

/* ============================================================
   Idiomas ES / EN
   ============================================================ */
const I18N = {
  es: {
    "hero.hintTouch": "toca para añadir ruido",
    "lab.water": "💧 Hay que regar", "lab.nowater": "🌤️ No hace falta regar", "lab.prob": "probabilidad de regar:",
  },
  en: {
    "skip": "Skip to projects",
    "nav.projects": "Projects", "nav.lab": "AI lab", "nav.about": "About", "nav.contact": "Contact",
    "hero.role": "Systems Engineering student building end to end with generative AI, RAG and automation.",
    "hero.cta": "See projects", "hero.regen": "Generate again", "hero.hint": "hover to add noise", "hero.hintTouch": "tap to add noise",
    "proj.title": "Projects",
    "batgan.real": "Real drawings", "batgan.gen": "Generated by the GAN, epoch", "batgan.slider": "Drag to watch it learn",
    "batgan.altReal": "Real bat drawings from the Quick, Draw! dataset", "batgan.altGen": "Drawings generated by the GAN",
    "batgan.desc": "A deep convolutional GAN (DCGAN) that learns to draw bats from 20,000 sketches in Google's Quick, Draw! dataset. It comes with a web lab where the same network trains live in the browser, with editable hyperparameters and a view into every layer.",
    "common.demo": "Try the demo", "common.code": "View code", "common.wip": "in progress",
    "rag.aria": "Example conversation with the chatbot",
    "rag.q1": "What is Latinoamérica Comparte?",
    "rag.r1": "3 chunks retrieved · FAISS + hybrid search",
    "rag.a1": "It answers only with what it finds in the organization's documents.",
    "rag.q2": "Who won the last World Cup?",
    "rag.r2": "0 relevant chunks",
    "rag.title": "RAG chatbot for Latinoamérica Comparte",
    "rag.desc": "An assistant that answers questions about the organization's programs using its real documents. It retrieves context with local embeddings and a FAISS index, generates the answer with Llama on Groq, and when there isn't enough information it says so instead of making things up. (It answers in Spanish, as shown.)",
    "tic.aria": "Architecture: React talks to an API Gateway that routes to five Flask microservices backed by PostgreSQL",
    "tic.s1": "locations", "tic.s2": "devices", "tic.s3": "metrics", "tic.s4": "alerts",
    "tic.title": "Hospital IT Infrastructure Platform",
    "tic.desc": "A platform to manage and monitor a hospital's IT infrastructure: locations, devices, metrics and alerts, with admin and read-only roles. The backend is a set of Flask microservices behind an API Gateway, all started with Docker Compose.",
    "ori.voice": "“Schedule my calculus exam for Thursday at 7”",
    "ori.s1": "Transcription", "ori.s2": "n8n figures out the intent",
    "ori.desc": "A personal assistant you talk to through Telegram voice notes. It turns what you say into calendar events, Drive lookups or alerts about important emails. It runs on n8n with Docker on Oracle Cloud's free tier.",
    "lab.title": "Generative AI lab",
    "lab.lead": "Short experiments with open models from Hugging Face: images, music and voice generated on my own machine.",
    "lab.altIsla": "Floating island with a giant tree above a sea of clouds, generated with SD-Turbo",
    "lab.altMeteoro": "Meteor in deep space, generated with Stable Diffusion XL",
    "lab.isla": "· text to image on CPU, 10 steps", "lab.meteoro": "· more steps, more detail",
    "lab.soundTitle": "Generated sound",
    "lab.music": "· stadium rock at 140 BPM from a text prompt",
    "lab.voice": "· Spanish text to speech with control over emotion and pace",
    "lab.neuronTitle": "Plant-watering neuron",
    "lab.neuron": "A single neuron written from scratch that decides whether to water a plant. Try it:",
    "lab.hum": "Soil moisture", "lab.temp": "Temperature",
    "lab.water": "💧 Water it", "lab.nowater": "🌤️ No need to water", "lab.prob": "probability of watering:",
    "about.title": "About me",
    "about.p1": "I'm José Felipe, a seventh-semester Systems Engineering student at Universidad Santo Tomás (Tunja), based in Duitama, Boyacá, Colombia.",
    "about.p2": "I like taking an idea all the way to something people can use: train the model, serve it through an API and give it an interface. At university I've worked on software quality and security, cloud computing, Big Data and generative AI, and I've taken part in team projects such as the HackTech 5.0 hackathon.",
    "about.p3": "I'm currently looking for an internship in a technology role. I speak Spanish and English.",
    "stack.lang": "Languages", "stack.ai": "AI & data", "stack.infra": "Infrastructure",
    "contact.title": "Let's talk",
    "contact.lead": "Reach out about internships, projects, or just to talk tech.",
    "footer": "Handmade with HTML, CSS and JavaScript. The name at the top is generated from noise every time the page loads.",
  },
};

(() => {
  const btn = document.getElementById("lang");
  const nodes = [...document.querySelectorAll("[data-i18n]")];
  const alts = [...document.querySelectorAll("[data-i18n-alt]")];
  const arias = [...document.querySelectorAll("[data-i18n-aria]")];
  // guardamos el español original del HTML
  if (matchMedia("(pointer: coarse)").matches) document.querySelector('[data-i18n="hero.hint"]').dataset.i18n = "hero.hintTouch";
  nodes.forEach(n => I18N.es[n.dataset.i18n] ??= n.textContent);
  alts.forEach(n => I18N.es[n.dataset.i18nAlt] ??= n.alt);
  arias.forEach(n => I18N.es[n.dataset.i18nAria] ??= n.getAttribute("aria-label"));

  function apply(lang) {
    const L = I18N[lang];
    document.documentElement.lang = lang;
    nodes.forEach(n => { const v = L[n.dataset.i18n]; if (v) n.textContent = v; });
    alts.forEach(n => { const v = L[n.dataset.i18nAlt]; if (v) n.alt = v; });
    arias.forEach(n => { const v = L[n.dataset.i18nAria]; if (v) n.setAttribute("aria-label", v); });
    btn.textContent = lang === "es" ? "EN" : "ES";
    document.title = lang === "es" ? "José Felipe Wagner Penagos · Ingeniería de Sistemas" : "José Felipe Wagner Penagos · Systems Engineering";
    window.updateNeuron?.();
    try { localStorage.setItem("lang", lang); } catch {}
  }

  let saved = null;
  try { saved = localStorage.getItem("lang"); } catch {}
  const initial = saved || (navigator.language || "es").startsWith("es") ? (saved || "es") : "en";
  apply(initial);
  btn.addEventListener("click", () => apply(document.documentElement.lang === "es" ? "en" : "es"));
})();
