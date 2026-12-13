import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import NoiseName from './components/NoiseName.jsx'
import { Cat, blip } from './components/bits.jsx'
import { T, PROJECTS } from './data.js'

const LINKS = {
  email: 'mailto:jwagnerpenagos@gmail.com',
  linkedin: 'https://www.linkedin.com/in/jos%C3%A9-felipe-wagner-penagos-20406b401/',
  github: 'https://github.com/jwagnerpenagos-ai',
  cv: null, // se activa cuando el CV esté actualizado: '/cv/CV_JoseFelipeWagnerPenagos.pdf'
}

function initialLang() {
  try { const s = localStorage.getItem('lang'); if (s) return s } catch { /* */ }
  return (navigator.language || 'es').startsWith('es') ? 'es' : 'en'
}

export default function App() {
  const [lang, setLang] = useState(initialLang)
  const [sound, setSound] = useState(false)
  const t = T[lang]

  useEffect(() => {
    document.documentElement.lang = lang
    document.title = lang === 'es' ? 'Gativiri · José Felipe Wagner Penagos' : 'Gativiri · José Felipe Wagner Penagos · Portfolio'
    try { localStorage.setItem('lang', lang) } catch { /* */ }
  }, [lang])

  return (
    <>
      <a className="skip" href="#misiones">{t.nav.missions}</a>
      <Hud t={t} lang={lang} setLang={setLang} sound={sound} setSound={setSound} />
      <main>
        <Hero t={t} sound={sound} />
        <Missions t={t} lang={lang} sound={sound} />
        <Loadout t={t} />
        <Lore t={t} />
        <Coop t={t} />
      </main>
      <footer className="footer">
        <Cat size={20} />
        <p>{t.footer}</p>
      </footer>
    </>
  )
}

function Hud({ t, lang, setLang, sound, setSound }) {
  return (
    <header className="hud">
      <a href="#top" className="hud-tag" aria-label="Gativiri, inicio">
        <Cat size={26} />
        <span>GATIVIRI</span>
      </a>
      <nav aria-label="Secciones">
        <a href="#misiones">{t.nav.missions}</a>
        <a href="#loadout">{t.nav.loadout}</a>
        <a href="#lore">{t.nav.lore}</a>
        <a href="#coop">{t.nav.coop}</a>
      </nav>
      <div className="hud-controls">
        <button type="button" className={`chip ${sound ? 'on' : ''}`} aria-pressed={sound} onClick={() => { setSound(!sound); blip('select', true) }}>
          <span aria-hidden="true">♪</span> <span className="hide-sm">{t.sound}</span> <span className="mono">{sound ? 'ON' : 'OFF'}</span>
        </button>
        <button type="button" className="chip lang" onClick={() => setLang(lang === 'es' ? 'en' : 'es')} aria-label="Cambiar idioma / Change language">
          {t.lang}
        </button>
      </div>
    </header>
  )
}

function Hero({ t, sound }) {
  const nameRef = useRef(null)
  const stepRef = useRef(null)
  const reduce = useReducedMotion()
  const onStep = useCallback((v) => { if (stepRef.current) stepRef.current.textContent = v.toFixed(2) }, [])

  const start = () => {
    blip('start', sound)
    document.getElementById('misiones')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' })
  }
  useEffect(() => {
    const k = (e) => { if (e.key === 'Enter' && window.scrollY < 200 && document.activeElement === document.body) start() }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  })

  const enter = (d) => ({ initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { delay: d, duration: 0.5, ease: 'easeOut' } })

  return (
    <section className="hero" id="top" aria-labelledby="hero-name">
      <div className="frame" aria-hidden="true"><i /><i /><i /><i /></div>
      <h1 id="hero-name" className="sr-only">José Felipe Wagner Penagos (Gativiri)</h1>

      <div className="hero-name">
        <NoiseName ref={nameRef} onStep={onStep} />
      </div>

      <div className="hero-bottom">
        <motion.dl className="player" {...enter(2.2)}>
          <div><dt>{t.hero.player}</dt><dd>Gativiri</dd></div>
          <div><dt>{t.hero.class}</dt><dd>{t.hero.classV}</dd></div>
          <div><dt>{t.hero.level}</dt><dd>{t.hero.levelV}</dd></div>
          <div><dt>{t.hero.base}</dt><dd>{t.hero.baseV}</dd></div>
          <div className="xp">
            <dt>{t.hero.xp}</dt>
            <dd>
              <span className="bar" role="meter" aria-valuemin={0} aria-valuemax={10} aria-valuenow={7} aria-label={t.hero.xp}>
                {Array.from({ length: 10 }, (_, i) => <i key={i} className={i < 7 ? 'full' : ''} />)}
              </span>
              <span className="mono">7/10</span>
            </dd>
          </div>
        </motion.dl>

        <motion.div className="hero-cta" {...enter(2.5)}>
          <p className="tagline">{t.hero.tagline}</p>
          <div className="row">
            <button type="button" className="btn start" onClick={start}>
              <span className="tri" aria-hidden="true">▶</span> {t.hero.start}
            </button>
            {LINKS.cv && <a className="btn ghost" href={LINKS.cv} download>{t.hero.cv}</a>}
          </div>
          <p className="hint">{t.hero.startHint}</p>
        </motion.div>
      </div>

      <div className="sampler" aria-hidden="true">
        <span className="mono">t = <b ref={stepRef}>1.00</b></span>
        <button type="button" className="link-btn" onClick={() => { blip('select', sound); nameRef.current?.regenerate() }}>
          ↻ {t.hero.regen}
        </button>
      </div>
    </section>
  )
}

function Missions({ t, lang, sound }) {
  const [sel, setSel] = useState(0)
  const [open, setOpen] = useState(null)
  const listRef = useRef(null)
  const p = PROJECTS[sel]
  const c = p[lang]

  const choose = (i) => { if (i !== sel) blip('move', sound); setSel(i) }
  const onKey = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); const n = (sel + 1) % PROJECTS.length; choose(n); listRef.current?.children[n]?.focus() }
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); const n = (sel - 1 + PROJECTS.length) % PROJECTS.length; choose(n); listRef.current?.children[n]?.focus() }
  }

  return (
    <section className="section missions" id="misiones" aria-labelledby="m-title">
      <header className="section-head">
        <h2 id="m-title">{t.missions.title}</h2>
        <p>{t.missions.sub}</p>
      </header>

      <div className="mission-grid" style={{ '--accent': p.color }}>
        <div className="mission-list" role="tablist" aria-label={t.missions.title} ref={listRef} onKeyDown={onKey}>
          {PROJECTS.map((pr, i) => (
            <button
              key={pr.id} role="tab" type="button" aria-selected={i === sel} tabIndex={i === sel ? 0 : -1}
              className="mission" style={{ '--c': pr.color }} onClick={() => choose(i)}
            >
              <span className="m-code mono">{pr.code}</span>
              <span className="m-name">{pr.name}</span>
              <span className="m-kind">{pr[lang].kind}</span>
            </button>
          ))}
          <p className="kbd-hint mono">{t.missions.kbd}</p>
        </div>

        <AnimatePresence mode="wait">
          <motion.article
            key={p.id + lang} className="mission-card" role="tabpanel"
            initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.28 }}
          >
            <Screen p={p} t={t} onPlay={() => { blip('select', sound); setOpen(p) }} />
            <div className="card-body">
              <p className="m-kind-lg mono">{p.code} · {c.kind}</p>
              <h3>{p.name}</h3>
              <p className="pitch">{c.pitch}</p>
              <ul className="stats">
                {c.stats.map(([v, k]) => <li key={k}><b>{v}</b><span>{k}</span></li>)}
              </ul>
              <ul className="points">{c.points.map((x) => <li key={x}>{x}</li>)}</ul>
              <p className="role"><b>{t.missions.role}:</b> {c.role}</p>
              <ul className="chips" aria-label={t.missions.stack}>{p.stack.map((s) => <li key={s}>{s}</li>)}</ul>
              <div className="row">
                {(p.video || p.youtube) && <button type="button" className="btn start sm" onClick={() => { blip('select', sound); setOpen(p) }}>▶ {t.missions.play}</button>}
                {p.repo && <a className="btn ghost sm" href={p.repo} target="_blank" rel="noopener">{t.missions.code}</a>}
              </div>
            </div>
          </motion.article>
        </AnimatePresence>
      </div>

      <AnimatePresence>{open && <VideoModal p={open} t={t} onClose={() => setOpen(null)} />}</AnimatePresence>
    </section>
  )
}

function Screen({ p, t, onPlay }) {
  const playable = p.video || p.youtube
  return (
    <div className="screen">
      <div className="screen-bar mono" aria-hidden="true"><span /><span /><span /> {p.code}</div>
      {p.teaser ? (
        <video className="screen-media" src={p.teaser} poster={p.still || undefined} autoPlay muted loop playsInline preload="metadata" aria-hidden="true" />
      ) : p.still ? (
        <img className="screen-media" src={p.still} alt="" />
      ) : (
        <div className="screen-empty mono" aria-hidden="true">{!playable && <><Cat size={44} /><span>{t.missions.soon}</span></>}</div>
      )}
      {playable && (
        <button type="button" className="screen-play" onClick={onPlay} aria-label={`${t.missions.play}: ${p.name}`}>
          <span>▶</span>
        </button>
      )}
    </div>
  )
}

function VideoModal({ p, t, onClose }) {
  const ref = useRef(null)
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose()
    addEventListener('keydown', k)
    ref.current?.focus()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { removeEventListener('keydown', k); document.body.style.overflow = prev }
  }, [onClose])
  const yt = !p.video && p.youtube ? p.youtube.split('/').pop().split('?')[0] : null
  return (
    <motion.div className="modal" role="dialog" aria-modal="true" aria-label={p.name} onClick={onClose}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div className="modal-box" onClick={(e) => e.stopPropagation()} initial={{ scale: 0.94, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96, opacity: 0 }}>
        <div className="modal-head">
          <span className="mono">{p.code} · {p.name}</span>
          <button ref={ref} type="button" className="chip" onClick={onClose}>✕ {t.missions.close}</button>
        </div>
        {p.video ? (
          <video className="modal-video" src={p.video} controls autoPlay playsInline poster={p.still || undefined} />
        ) : (
          <iframe className="modal-video" src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0`} title={p.name}
            allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
        )}
      </motion.div>
    </motion.div>
  )
}

const reveal = { initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-80px' }, transition: { duration: 0.5 } }

function Loadout({ t }) {
  return (
    <section className="section" id="loadout" aria-labelledby="l-title">
      <header className="section-head">
        <h2 id="l-title">{t.loadout.title}</h2>
        <p>{t.loadout.sub}</p>
      </header>
      <motion.div className="loadout" {...reveal}>
        {t.loadout.groups.map((g, i) => (
          <div className="slot" key={g.k}>
            <span className="slot-key mono">{['Q', 'W', 'E', 'R'][i]}</span>
            <h3>{g.k}</h3>
            <ul>{g.v.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
        ))}
      </motion.div>
    </section>
  )
}

function Lore({ t }) {
  return (
    <section className="section" id="lore" aria-labelledby="lo-title">
      <header className="section-head"><h2 id="lo-title">{t.lore.title}</h2></header>
      <motion.div className="lore" {...reveal}>
        <div className="lore-text">{t.lore.p.map((x) => <p key={x}>{x}</p>)}</div>
        <aside className="quest">
          <div><span className="mono">{t.lore.quest}</span><p>{t.lore.questV}</p></div>
          <div><span className="mono">{t.lore.langs}</span><p>{t.lore.langsV}</p></div>
        </aside>
      </motion.div>
    </section>
  )
}

function Coop({ t }) {
  return (
    <section className="section coop" id="coop" aria-labelledby="c-title">
      <motion.div {...reveal}>
        <h2 id="c-title">{t.coop.title}</h2>
        <p>{t.coop.sub}</p>
        <div className="row">
          <a className="btn start" href={LINKS.email}>{t.coop.email}</a>
          <a className="btn ghost" href={LINKS.linkedin} target="_blank" rel="noopener">LinkedIn</a>
          <a className="btn ghost" href={LINKS.github} target="_blank" rel="noopener">GitHub</a>
          {LINKS.cv && <a className="btn ghost" href={LINKS.cv} download>CV</a>}
        </div>
        <p className="mono mail">jwagnerpenagos@gmail.com</p>
      </motion.div>
    </section>
  )
}
