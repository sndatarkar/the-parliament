"use client"

import { useEffect, useRef, useState } from "react"
import { Scissors } from "lucide-react"
import { HOUSE_COLORS } from "./house-confetti"

const RIBBON_Y = 150
const STRIPE = 9 // px per house colour
const LINKS = 30
const BOW_AT = 15 // the bow sits in the middle...
const CUT_AT = 19 // ...and the scissors cut just beside it, so it swings away on its half
const CLOSE_MS = 620 // scissors slide in and snap shut
const LEAVE_MS = 1500 // after the snip: let go of the walls
const DONE_MS = 2350 // after the snip: the last cannon shot has fired
const CANVAS_H = 620

type Dot = { x: number; y: number; px: number; py: number }

const ease = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3

/** A cloth ribbon hung across the page. The button brings in scissors, which cut it for real. */
export function RibbonCut({ onSnip, onDone }: { onSnip: () => void; onDone: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const startedAt = useRef<number | null>(null)
  const [started, setStarted] = useState(false)
  const callbacks = useRef({ onSnip, onDone })

  useEffect(() => { callbacks.current = { onSnip, onDone } }, [onSnip, onDone])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const W = canvas.clientWidth
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = W * dpr
    canvas.height = CANVAS_H * dpr
    ctx.scale(dpr, dpr)

    const gap = (W + 24) / LINKS
    const dots: Dot[] = Array.from({ length: LINKS + 1 }, (_, i) => {
      const x = -12 + i * gap
      const y = RIBBON_Y + Math.sin((i / LINKS) * Math.PI) * 10
      return { x, y, px: x, py: y }
    })
    const stone = canvas.closest("[data-stone]")?.getBoundingClientRect()
    const bowSize = W < 700 ? 0.95 : 1.2
    const loop = new Path2D("M0 0C-20-46-92-52-90-6S-26 34 0 0z")

    let snipped = false
    let time = 0

    function step(dt: number, sinceSnip: number) {
      time += dt
      for (let i = 0; i <= LINKS; i++) {
        const d = dots[i]
        const held = (i === 0 || i === LINKS) && sinceSnip < LEAVE_MS
        if (held) continue
        const vx = (d.x - d.px) * 0.988, vy = (d.y - d.py) * 0.988
        d.px = d.x
        d.py = d.y
        const breeze = snipped ? 0 : Math.sin(time * 2.1 + i * 0.45) * 130
        d.x += vx
        d.y += vy + (1150 + breeze) * dt * dt
      }
      for (let k = 0; k < 14; k++) {
        for (let i = 0; i < LINKS; i++) {
          if (snipped && i === CUT_AT) continue
          const a = dots[i], b = dots[i + 1]
          const dx = b.x - a.x, dy = b.y - a.y
          const len = Math.hypot(dx, dy) || 1
          const pull = (len - gap * 1.004) / len
          const aHeld = i === 0 && sinceSnip < LEAVE_MS, bHeld = i + 1 === LINKS && sinceSnip < LEAVE_MS
          const share = aHeld || bHeld ? 1 : 0.5
          if (!aHeld) { a.x += dx * pull * share; a.y += dy * pull * share }
          if (!bHeld) { b.x -= dx * pull * share; b.y -= dy * pull * share }
        }
        // Stiffness, so a cut end curls instead of folding into a sharp point.
        for (let i = 1; i < LINKS - 2; i++) {
          if (snipped && (i === CUT_AT || i + 1 === CUT_AT)) continue
          const a = dots[i], b = dots[i + 2]
          const dx = b.x - a.x, dy = b.y - a.y
          const len = Math.hypot(dx, dy) || 1
          const push = Math.min(0, (len - gap * 1.93) / len) * 0.3
          a.x += dx * push; a.y += dy * push
          b.x -= dx * push; b.y -= dy * push
        }
      }
    }

    function strip(from: number, to: number) {
      const c = ctx!
      const normals: { x: number; y: number }[] = []
      for (let i = from; i <= to; i++) {
        const a = dots[Math.max(from, i - 1)], b = dots[Math.min(to, i + 1)]
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1
        normals.push({ x: -(b.y - a.y) / len, y: (b.x - a.x) / len })
      }
      const at = (i: number, off: number) => {
        const d = dots[i], n = normals[i - from]
        return [d.x + n.x * off, d.y + n.y * off] as const
      }
      const half = (HOUSE_COLORS.length * STRIPE) / 2
      const band = (top: number, bottom: number, a: number, b: number) => {
        c.beginPath()
        for (let i = a; i <= b; i++) c.lineTo(...at(i, top))
        for (let i = b; i >= a; i--) c.lineTo(...at(i, bottom))
        c.closePath()
        c.fill()
      }
      HOUSE_COLORS.forEach((color, s) => {
        c.fillStyle = color
        band(-half + s * STRIPE, -half + (s + 1) * STRIPE + (s < HOUSE_COLORS.length - 1 ? 0.6 : 0), from, to)
      })
      // Satin: folds catch the light where the cloth bends, and the lower edge turns away from it.
      const first = dots[from].x, last = dots[to].x
      const satin = c.createLinearGradient(first, 0, last === first ? first + 1 : last, 0)
      for (let i = from; i <= to; i++) {
        const shine = Math.sin(i * 0.42 + dots[i].y * 0.02 + time * 1.3)
        satin.addColorStop((i - from) / (to - from), `rgba(255,255,255,${(0.13 + shine * 0.13).toFixed(3)})`)
      }
      c.fillStyle = satin
      band(-half, half, from, to)
      c.fillStyle = "rgba(255,255,255,0.28)"
      band(-half, -half + 1.5, from, to)
      c.fillStyle = "rgba(0,0,0,0.12)"
      band(half - 5, half, from, to)
    }

    // The ribbon's shadow falls on the stone only, not on the sky either side of it.
    function drawShadow(from: number, to: number) {
      if (!stone) return
      const c = ctx!
      const left = stone.left - canvas!.getBoundingClientRect().left
      c.save()
      c.beginPath()
      c.rect(left, 0, stone.width, CANVAS_H)
      c.clip()
      c.lineJoin = "round"
      c.strokeStyle = "rgba(0,0,0,0.22)"
      for (const [drop, width] of [[16, 60], [12, 54]]) {
        c.lineWidth = width
        c.beginPath()
        for (let i = from; i <= to; i++) c.lineTo(dots[i].x, dots[i].y + drop)
        c.stroke()
      }
      c.restore()
    }

    // Tied from the same cloth: three house colours in the left loop and tail, three in the right.
    function drawBow() {
      const c = ctx!
      const a = dots[BOW_AT - 1], b = dots[BOW_AT + 1], d = dots[BOW_AT]
      c.save()
      c.translate(d.x, d.y)
      c.rotate(Math.atan2(b.y - a.y, b.x - a.x))
      for (const side of [1, -1]) {
        const colors = side === 1 ? HOUSE_COLORS.slice(0, 3) : HOUSE_COLORS.slice(3).reverse()
        c.save()
        c.scale(side * bowSize, bowSize)
        const mix = (from: number, to: number, f: number) => from + (to - from) * f
        const end = (f: number) => [mix(-52, -16, f), mix(80, 92, f) - (1 - Math.abs(2 * f - 1)) * 15] as const
        colors.forEach((color, k) => {
          const f = k / 3, g = (k + 1) / 3
          c.fillStyle = color
          c.beginPath()
          c.moveTo(mix(-8, 6, f), 4)
          c.quadraticCurveTo(mix(-18, 2, f), 38, ...end(f))
          c.lineTo(...end((f + g) / 2))
          c.lineTo(...end(g))
          c.quadraticCurveTo(mix(-18, 2, g), 38, mix(-8, 6, g), 4)
          c.fill()
        })
        colors.forEach((color, k) => {
          c.save()
          c.scale(1 - k * 0.2, 1 - k * 0.24)
          c.fillStyle = color
          c.fill(loop)
          c.restore()
        })
        // The hollow of the loop, then the crease where it gathers into the knot.
        c.save()
        c.scale(0.42, 0.3)
        c.fillStyle = "rgba(60,10,20,0.45)"
        c.fill(loop)
        c.restore()
        const gather = c.createLinearGradient(-34, 0, 0, 0)
        gather.addColorStop(0, "rgba(0,0,0,0)")
        gather.addColorStop(1, "rgba(0,0,0,0.35)")
        c.fillStyle = gather
        c.fill(loop)
        c.restore()
      }
      c.scale(bowSize, bowSize)
      HOUSE_COLORS.forEach((color, k) => {
        c.fillStyle = color
        c.fillRect(-11, -15 + k * 5, 22, 5.4)
      })
      const round = c.createLinearGradient(-11, 0, 11, 0)
      round.addColorStop(0, "rgba(0,0,0,0.3)")
      round.addColorStop(0.4, "rgba(255,255,255,0.3)")
      round.addColorStop(1, "rgba(0,0,0,0.3)")
      c.fillStyle = round
      c.fillRect(-11, -15, 22, 30.4)
      c.restore()
    }

    // Upright scissors: blades point up at the ribbon, finger rings below.
    function drawScissors(x: number, y: number, angle: number) {
      const c = ctx!
      for (const side of [-1, 1]) {
        c.save()
        c.translate(x, y)
        c.scale(side, 1)
        c.rotate(angle)
        c.fillStyle = side < 0 ? "#dfe6ec" : "#b9c4ce"
        c.strokeStyle = "#5d6b78"
        c.lineWidth = 1.2
        c.beginPath()
        c.moveTo(-6, 6)
        c.lineTo(-5, -84)
        c.quadraticCurveTo(1, -96, 3, -84)
        c.lineTo(7, 6)
        c.closePath()
        c.fill()
        c.stroke()
        c.lineWidth = 9
        c.strokeStyle = "#e8503a"
        c.beginPath()
        c.moveTo(0, 6)
        c.lineTo(-7, 30)
        c.stroke()
        c.beginPath()
        c.ellipse(-15, 50, 13, 20, 0.25, 0, Math.PI * 2)
        c.stroke()
        c.restore()
      }
      c.fillStyle = "#5d6b78"
      c.beginPath()
      c.arc(x, y, 5, 0, Math.PI * 2)
      c.fill()
    }

    let frame = 0
    let last = performance.now()
    let owed = 0
    let finished = false
    let away = 0 // where the scissors were when they closed

    function tick(now: number) {
      const c = ctx!
      const since = startedAt.current === null ? -1 : now - startedAt.current
      const sinceSnip = since - CLOSE_MS
      if (since >= 0 && (sinceSnip >= 0 || calm) && !snipped) {
        snipped = true
        // The cloth was under tension: both new ends jump back.
        for (const [i, kick] of [[CUT_AT, -3], [CUT_AT + 1, 3]] as const) { dots[i].px -= kick; dots[i].py += 2 }
        callbacks.current.onSnip()
      }
      if (!finished && since >= 0 && (calm ? since > 400 : sinceSnip > DONE_MS)) {
        finished = true
        callbacks.current.onDone()
        return
      }

      owed = Math.min(owed + (now - last) / 1000, 0.05)
      last = now
      while (owed >= 1 / 120) {
        if (!calm) step(1 / 120, sinceSnip)
        owed -= 1 / 120
      }

      c.clearRect(0, 0, W, CANVAS_H)
      if (!(calm && snipped)) {
        if (snipped) { drawShadow(0, CUT_AT); drawShadow(CUT_AT + 1, LINKS) } else drawShadow(0, LINKS)
        if (snipped) { strip(0, CUT_AT); strip(CUT_AT + 1, LINKS) } else strip(0, LINKS)
        drawBow()
      }
      if (since >= 0 && !calm) {
        const target = dots[CUT_AT]
        if (!snipped) away = (target.x + dots[CUT_AT + 1].x) / 2
        const arrive = ease(since / 420), leave = sinceSnip > 160 ? ((sinceSnip - 160) / 520) ** 2 : 0
        const shut = Math.min(1, Math.max(0, (since - 470) / (CLOSE_MS - 470)))
        const y = RIBBON_Y + 52 + (1 - arrive) * 420 + leave * 520
        if (y < CANVAS_H + 110) drawScissors(away, y, 0.36 * (1 - shut) + 0.02)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  function cut() {
    if (startedAt.current !== null) return
    startedAt.current = performance.now()
    setStarted(true)
    // If a phone cannot draw the ribbon, nobody gets stuck here: move on regardless.
    setTimeout(() => callbacks.current.onDone(), 4500)
  }

  return (
    <>
      {/* Wider than the stone: the ribbon runs from one edge of the screen to the other. */}
      <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute -top-32 left-1/2 z-10 w-screen -translate-x-1/2" style={{ height: CANVAS_H }} />
      <button
        type="button"
        onClick={cut}
        disabled={started}
        className={`absolute inset-x-0 bottom-0 mx-auto inline-flex w-full max-w-sm items-center justify-center gap-3 rounded-[5px] bg-brand-600 px-6 py-4 text-lg font-bold text-white transition-colors hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/70 ${started ? "opacity-0" : ""}`}
      >
        <Scissors size={22} aria-hidden /> Cut the ribbon
      </button>
    </>
  )
}
