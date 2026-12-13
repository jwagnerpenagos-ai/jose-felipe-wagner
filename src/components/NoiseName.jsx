import { useEffect, useRef, forwardRef, useImperativeHandle } from 'react'

// El nombre se "desruida" como en un modelo de difusión.
// Las partículas salen de posiciones aleatorias y llegan a las letras;
// el cursor (o el dedo) vuelve a meterles ruido.
const COLORS = ['#00E0C6', '#8B7CFF', '#FF3D81']

function mix(a, b, k) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16)
  const ch = (s) => [(pa >> s) & 255, (pb >> s) & 255]
  const [r1, r2] = ch(16), [g1, g2] = ch(8), [b1, b2] = ch(0)
  return `rgb(${(r1 + (r2 - r1) * k) | 0},${(g1 + (g2 - g1) * k) | 0},${(b1 + (b2 - b1) * k) | 0})`
}
const grad = (k) => (k < 0.5 ? mix(COLORS[0], COLORS[1], k * 2) : mix(COLORS[1], COLORS[2], (k - 0.5) * 2))
const gauss = () => {
  let u = 0, v = 0
  while (!u) u = Math.random()
  while (!v) v = Math.random()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

const NoiseName = forwardRef(function NoiseName({ onStep }, ref) {
  const canvasRef = useRef(null)
  const api = useRef({})

  useImperativeHandle(ref, () => ({ regenerate: () => api.current.regen?.() }))

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    let W = 0, H = 0, parts = [], start = 0, raf = 0, t = 1
    const mouse = { x: -1e4, y: -1e4 }
    const DURATION = 2400

    function targets() {
      const off = document.createElement('canvas')
      off.width = W; off.height = H
      const o = off.getContext('2d')
      const narrow = W < 640
      const lines = narrow ? ['JOSÉ', 'FELIPE', 'WAGNER', 'PENAGOS'] : ['JOSÉ FELIPE', 'WAGNER PENAGOS']
      let size = 200
      o.font = `700 ${size}px "Chakra Petch", sans-serif`
      const widest = Math.max(...lines.map((l) => o.measureText(l).width))
      size = Math.min((size * W) / widest, (H / lines.length) * 0.78, 168)
      o.font = `700 ${size}px "Chakra Petch", sans-serif`
      o.fillStyle = '#fff'
      lines.forEach((l, i) => o.fillText(l, 0, size * (0.82 + i * 0.98)))
      const gap = narrow ? 3 : 4
      const data = o.getImageData(0, 0, W, H).data
      const pts = []
      for (let y = 0; y < H; y += gap)
        for (let x = 0; x < W; x += gap) if (data[(y * W + x) * 4 + 3] > 128) pts.push([x, y])
      return { pts, gap }
    }

    function build() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      W = canvas.clientWidth; H = canvas.clientHeight
      canvas.width = W * dpr; canvas.height = H * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const { pts, gap } = targets()
      const spread = Math.max(W, H) * 0.5
      parts = pts.map(([x, y]) => ({ x, y, nx: gauss() * spread, ny: gauss() * spread * 0.5, heat: 0, s: gap - 1, c: grad(x / W) }))
    }

    function draw() {
      ctx.clearRect(0, 0, W, H)
      const tt = t * t * (3 - 2 * t)
      let hot = 0
      for (const p of parts) {
        const dx = p.x - mouse.x, dy = p.y - mouse.y
        if (dx * dx + dy * dy < 7000) p.heat = Math.min(1, p.heat + 0.14)
        else p.heat *= 0.93
        if (p.heat > 0.02) hot++
        const s = tt + p.heat * 0.07
        const j = s > 0.002 ? s * 6 : 0
        ctx.globalAlpha = 0.3 + 0.7 * (1 - Math.min(1, s * 1.5))
        ctx.fillStyle = p.c
        ctx.fillRect(p.x + p.nx * s + (Math.random() - 0.5) * j, p.y + p.ny * s + (Math.random() - 0.5) * j, p.s, p.s)
      }
      ctx.globalAlpha = 1
      onStep?.(tt)
      return hot
    }

    function loop(now) {
      if (!start) start = now
      t = Math.max(0, 1 - (now - start) / DURATION)
      const hot = draw()
      raf = t > 0 || hot > 0 ? requestAnimationFrame(loop) : 0
    }
    function run(fromNoise) {
      cancelAnimationFrame(raf)
      if (reduce) { t = 0; draw(); return }
      if (fromNoise) { start = 0; t = 1 } else start = performance.now() - DURATION
      raf = requestAnimationFrame(loop)
    }
    const wake = () => { if (!raf && !reduce) { start = performance.now() - DURATION; raf = requestAnimationFrame(loop) } }
    const move = (e) => {
      const r = canvas.getBoundingClientRect()
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top
      wake()
    }
    const leave = () => { mouse.x = mouse.y = -1e4 }
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerdown', move)
    canvas.addEventListener('pointerleave', leave)

    api.current.regen = () => {
      const sp = Math.max(W, H) * 0.5
      parts.forEach((p) => { p.nx = gauss() * sp; p.ny = gauss() * sp * 0.5 })
      run(true)
    }

    let rt
    const ro = new ResizeObserver(() => {
      clearTimeout(rt)
      rt = setTimeout(() => {
        if (Math.abs(canvas.clientWidth - W) > 30 || Math.abs(canvas.clientHeight - H) > 30) { build(); run(false) }
      }, 150)
    })

    document.fonts.load('700 100px "Chakra Petch"').finally(() => {
      build(); run(true); ro.observe(canvas)
    })
    return () => {
      cancelAnimationFrame(raf); ro.disconnect()
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerdown', move)
      canvas.removeEventListener('pointerleave', leave)
    }
  }, [onStep])

  return <canvas ref={canvasRef} className="noise-name" aria-hidden="true" />
})

export default NoiseName
