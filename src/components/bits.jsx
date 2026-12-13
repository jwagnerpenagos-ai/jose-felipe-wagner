// Piezas pequeñas: el gato pixelado de Gativiri y los sonidos 8-bit.

// Gato pixelado original: cabeza con orejas y ojos ámbar.
const CAT = [
  '1.........1.',
  '11.......11.',
  '111111111111',
  '111111111111',
  '11e11111e111',
  '11e11111e111',
  '111111111111',
  '1111n11n1111',
  '.1111nn1111.',
  '..11111111..',
]
export function Cat({ size = 28, title = 'Gativiri' }) {
  const px = []
  CAT.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c === '.') return
      const fill = c === 'e' ? 'var(--primary)' : c === 'n' ? 'var(--pink)' : 'var(--ink-2)'
      px.push(<rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={fill} />)
    }),
  )
  return (
    <svg className="cat" width={size} height={(size * 10) / 12} viewBox="0 0 12 10" role="img" aria-label={title} shapeRendering="crispEdges">
      {px}
    </svg>
  )
}

// Sonidos cortos generados con Web Audio (apagados por defecto).
let ctx
export function blip(kind = 'move', on = false) {
  if (!on) return
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)()
    const o = ctx.createOscillator(), g = ctx.createGain()
    const now = ctx.currentTime
    const f = { move: [520, 660], select: [440, 880], start: [330, 990] }[kind] || [500, 600]
    o.type = 'square'
    o.frequency.setValueAtTime(f[0], now)
    o.frequency.exponentialRampToValueAtTime(f[1], now + (kind === 'start' ? 0.25 : 0.07))
    g.gain.setValueAtTime(0.05, now)
    g.gain.exponentialRampToValueAtTime(0.0001, now + (kind === 'start' ? 0.3 : 0.1))
    o.connect(g).connect(ctx.destination)
    o.start(now); o.stop(now + 0.32)
  } catch { /* sin audio, sin problema */ }
}
