"use client"

import { useEffect, useRef } from "react"

// The six house colours, same values as --color-house-* in globals.css.
export const HOUSE_COLORS = ["#5a9bd5", "#70ad47", "#e8503a", "#ffe135", "#ff9933", "#e75480"]

type Piece = {
  kind: "ribbon" | "paper" | "dot"
  color: string
  back: string // the far side, seen as a piece turns over
  x: number; y: number; vx: number; vy: number
  size: number; spin: number; turn: number; tilt: number; delay: number
}

// A lighter tint, not a darker shade: darkened yellow and orange turn brown.
const lighter = (hex: string) =>
  `rgb(${[1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16); return Math.round(v + (255 - v) * 0.4) }).join(",")})`

// Four cannon shots with a drum-like beat: tush-tush, tush, tush.
const SHOTS: { at: number; from: ("left" | "right")[]; pieces: number; power: number }[] = [
  { at: 0, from: ["left"], pieces: 45, power: 1 },
  { at: 200, from: ["right"], pieces: 45, power: 1 },
  { at: 850, from: ["left", "right"], pieces: 64, power: 1.08 },
  { at: 1500, from: ["left", "right"], pieces: 90, power: 1.2 },
]
const LAST_MS = 8000

/** One celebration: four cannon shots from the lower corners, then ribbons drift down. */
export function HouseConfetti() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    const W = window.innerWidth, H = window.innerHeight
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = W * dpr
    canvas.height = H * dpr
    ctx.scale(dpr, dpr)
    ctx.lineCap = "round"

    const rand = (a: number, b: number) => a + Math.random() * (b - a)
    const piece = (i: number, over: Partial<Piece>): Piece => {
      const color = HOUSE_COLORS[i % HOUSE_COLORS.length]
      return {
        kind: "paper", color, back: lighter(color), x: 0, y: 0, vx: 0, vy: 0,
        size: rand(8, 13), spin: rand(4, 9), turn: rand(0, 6), tilt: rand(-0.6, 0.6), delay: 0, ...over,
      }
    }
    const pieces: Piece[] = []
    for (const shot of SHOTS) {
      for (let i = 0; i < shot.pieces; i++) {
        const dir = shot.from[i % shot.from.length] === "left" ? 1 : -1
        const angle = rand(1, 1.5) // radians above the horizon
        const speed = rand(0.45, 1.3) * shot.power * Math.sqrt(H) * 78
        pieces.push(piece(Math.floor(i / shot.from.length), {
          kind: i % 5 < 1 ? "ribbon" : i % 5 < 2 ? "dot" : "paper",
          x: dir > 0 ? -6 : W + 6, y: H * 0.94,
          vx: Math.cos(angle) * speed * dir * Math.min(1, W / 700 + 0.35), vy: -Math.sin(angle) * speed,
          delay: shot.at + rand(0, 35), // the whole load leaves at once, so each shot reads as a bang
        }))
      }
    }
    for (let i = 0; i < 24; i++) {
      pieces.push(piece(i, { kind: "ribbon", x: ((i * 7) % 24 + rand(0.2, 0.8)) * (W / 24), y: rand(-160, -60), vy: rand(60, 130), delay: SHOTS[3].at + rand(0, 2200) }))
    }

    function draw(p: Piece, t: number) {
      const c = ctx!
      const phase = p.turn + t * p.spin
      if (p.kind === "ribbon") {
        // A curling streamer: a wave whose near and far sides differ in shade.
        const step = 6, amp = p.size * 0.75
        c.lineWidth = p.size * 0.65
        for (let s = 0; s < 14; s++) {
          const a = phase * 0.6 + s * 0.62
          c.strokeStyle = Math.cos(a) > 0 ? p.color : p.back
          c.beginPath()
          c.moveTo(p.x + Math.sin(a) * amp + s * p.tilt * 3, p.y + s * step)
          c.lineTo(p.x + Math.sin(a + 0.62) * amp + (s + 1) * p.tilt * 3, p.y + (s + 1) * step)
          c.stroke()
        }
        return
      }
      const flip = Math.cos(phase)
      c.save()
      c.translate(p.x, p.y)
      c.rotate(p.tilt + phase * 0.3)
      c.scale(1, Math.max(0.12, Math.abs(flip)))
      c.fillStyle = flip > 0 ? p.color : p.back
      if (p.kind === "dot") {
        c.beginPath()
        c.arc(0, 0, p.size * 0.45, 0, Math.PI * 2)
        c.fill()
      } else c.fillRect(-p.size / 2, -p.size * 0.8, p.size, p.size * 1.6)
      c.restore()
    }

    let frame = 0
    let last = performance.now()
    const start = last
    function tick(now: number) {
      const age = now - start
      const dt = Math.min((now - last) / 1000, 0.04)
      last = now
      ctx!.clearRect(0, 0, W, H)
      if (age > LAST_MS) return
      ctx!.globalAlpha = Math.min(1, (LAST_MS - age) / 900)
      for (const p of pieces) {
        if (age < p.delay) continue
        const drag = p.kind === "ribbon" ? 2.6 : 2.3
        p.vx -= p.vx * drag * dt
        p.vy += (p.kind === "ribbon" ? 430 : 520) * dt - p.vy * drag * dt
        p.x += (p.vx + Math.sin(p.turn + (now / 1000) * 2) * 26) * dt
        p.y += p.vy * dt
        if (p.y < H + 120) draw(p, (now - start) / 1000)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-50 h-full w-full" />
}
