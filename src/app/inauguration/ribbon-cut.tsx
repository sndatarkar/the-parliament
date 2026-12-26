"use client"

import { useEffect, useRef, useState } from "react"
import { Scissors } from "lucide-react"
import { HOUSE_COLORS } from "./house-confetti"

const RIBBON_Y = 132
const STRIPE = 9 // px per house colour
const LINKS = 30
const BOW_AT = 13 // the bow sits in the middle...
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
  const [open, setOpen] = useState(false)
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
    const bow = {
      tails: HOUSE_COLORS.map((c, i) => ({ c, turn: ((50 - i * 20) * Math.PI) / 180 })),
      tail: new Path2D("M-5 2h10l3 50-8-6-8 6z"),
      left: new Path2D("M0 0C-22-34-58-34-56-3S-20 26 0 0z"),
      right: new Path2D("M0 0C22-34 58-34 56-3S20 26 0 0z"),
    }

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
      // Satin: folds catch the light where the cloth bends.
      for (let i = from; i < to; i++) {
        const shine = Math.sin(i * 0.42 + dots[i].y * 0.02 + time * 1.3)
        c.fillStyle = `rgba(255,255,255,${(0.11 + shine * 0.11).toFixed(3)})`
        band(-half, half, i, i + 1)
      }
    }

    function drawBow() {
      const c = ctx!
      const a = dots[BOW_AT - 1], b = dots[BOW_AT + 1], d = dots[BOW_AT]
      c.save()
      c.translate(d.x, d.y)
      c.rotate(Math.atan2(b.y - a.y, b.x - a.x))
      for (const t of bow.tails) {
        c.save()
        c.rotate(t.turn)
        c.fillStyle = t.c
        c.fill(bow.tail)
        c.restore()
      }
      c.fillStyle = "#e8503a"
      c.fill(bow.left)
      c.fillStyle = "#e75480"
      c.fill(bow.right)
      c.fillStyle = "#ffe135"
      c.beginPath()
      c.arc(0, 0, 11, 0, Math.PI * 2)
      c.fill()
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
        setOpen(true)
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
    <section className="mt-8 text-center">
      <h1 className="text-4xl leading-tight text-charcoal-800">Today&rsquo;s chief guest is you.</h1>
      <div className="relative -mx-5 mt-7 h-56 bg-white" aria-hidden>
        <p className={`pt-7 font-heading text-4xl font-extrabold text-brand-600 transition-transform duration-500 ease-out ${open ? "translate-y-10 scale-125" : ""}`}>
          nnawca.org
        </p>
        <canvas ref={canvasRef} className="pointer-events-none absolute inset-x-0 top-0 z-10 w-full" style={{ height: CANVAS_H }} />
      </div>
      <button
        type="button"
        onClick={cut}
        disabled={started}
        className={`mt-7 inline-flex w-full items-center justify-center gap-3 rounded-[5px] bg-brand-600 px-6 py-4 text-lg font-bold text-white shadow-md transition hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/40 sm:w-auto ${started ? "opacity-0" : ""}`}
      >
        <Scissors size={22} aria-hidden /> Cut the ribbon
      </button>
    </section>
  )
}
