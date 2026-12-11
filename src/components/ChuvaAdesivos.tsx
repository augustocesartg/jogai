import { useEffect, useRef, type ComponentType } from 'react'
import { marcarVitoria } from '../plataforma/saudacao'

type Props = {
  /** ícone do jogo, desenhado em cada adesivo */
  Icone: ComponentType<{ size?: number; stroke?: number }>
  /** onde foi a vitória ("no É top"), para o mascote comentar na home */
  onde: string
  /** cobre a tela toda (fora da janela de fim de jogo) */
  fixa?: boolean
}

type Adesivo = { x: number; y: number; vx: number; vy: number; a: number; va: number; s: number; cor: string; parado: number }

const GRAVIDADE = 0.32
const QUIQUE = 0.38
const ATRITO = 0.82

/** na vitória, adesivos com o ícone do jogo caem, quicam e assentam no fundo da tela */
export function ChuvaAdesivos({ Icone, onde, fixa }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const molde = useRef<HTMLSpanElement>(null)

  useEffect(() => marcarVitoria(onde), [onde])

  useEffect(() => {
    const cv = canvas.current
    const svg = molde.current?.querySelector('svg')
    const ctx = cv?.getContext('2d')
    if (!cv || !svg || !ctx) return

    const css = getComputedStyle(cv)
    const cor = (v: string) => css.getPropertyValue(v).trim()
    const tinta = cor('--ink') || '#1b1340'
    const doJogo = cor('--jogo') || '#ffc83d'
    const outras = ['--y', '--m', '--p', '--v'].map(cor).filter((c) => c && c !== doJogo)

    const { width: w, height: h } = cv.getBoundingClientRect()
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    cv.width = Math.round(w * dpr)
    cv.height = Math.round(h * dpr)
    ctx.scale(dpr, dpr)

    const desenho = new Image()
    desenho.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.outerHTML.replaceAll('currentColor', tinta))

    const quantos = Math.round(Math.min(30, Math.max(14, (w * h) / 14000)))
    const lado = Math.max(36, Math.min(52, w / 9))
    const adesivos: Adesivo[] = Array.from({ length: quantos }, (_, i) => ({
      x: lado + Math.random() * (w - lado * 2),
      y: -lado - i * (lado * 0.9) - Math.random() * 40,
      vx: (Math.random() - 0.5) * 3,
      vy: Math.random() * 2,
      a: (Math.random() - 0.5) * 1.2,
      va: (Math.random() - 0.5) * 0.12,
      s: lado * (0.82 + Math.random() * 0.3),
      cor: i % 3 === 2 && outras.length ? outras[Math.floor(i / 3) % outras.length] : doJogo,
      parado: 0,
    }))

    const desenhar = () => {
      ctx.clearRect(0, 0, w, h)
      for (const p of adesivos) {
        const m = p.s / 2
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.a)
        ctx.fillStyle = tinta
        ctx.beginPath()
        ctx.roundRect(-m + 2, -m + 3, p.s, p.s, p.s * 0.26)
        ctx.fill()
        ctx.fillStyle = p.cor
        ctx.strokeStyle = tinta
        ctx.lineWidth = 2.5
        ctx.beginPath()
        ctx.roundRect(-m, -m, p.s, p.s, p.s * 0.26)
        ctx.fill()
        ctx.stroke()
        if (desenho.complete && desenho.naturalWidth) {
          const t = p.s * 0.56
          ctx.drawImage(desenho, -t / 2, -t / 2, t, t)
        }
        ctx.restore()
      }
    }

    // sem movimento: os adesivos já aparecem assentados no fundo
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      adesivos.forEach((p, i) => {
        p.x = ((i + 0.5) * w) / adesivos.length
        p.y = h - p.s / 2 - (i % 2) * (p.s * 0.45)
      })
      desenho.onload = desenhar
      desenhar()
      return
    }

    let quadro = 0
    let antes = performance.now()
    const inicio = antes
    const passo = (agora: number) => {
      const k = Math.min(2, (agora - antes) / 16.7)
      antes = agora
      for (const p of adesivos) {
        p.vy += GRAVIDADE * k
        p.x += p.vx * k
        p.y += p.vy * k
        p.a += p.va * k
        const m = p.s / 2
        if (p.y > h - m) {
          p.y = h - m
          p.vy *= -QUIQUE
          p.vx *= ATRITO
          p.va *= ATRITO
          if (Math.abs(p.vy) < 0.8) p.vy = 0
        }
        if (p.x < m || p.x > w - m) {
          p.x = Math.max(m, Math.min(w - m, p.x))
          p.vx *= -0.5
        }
      }
      // adesivos se empurram e empilham, em vez de se atravessarem
      for (let i = 0; i < adesivos.length; i++) {
        for (let j = i + 1; j < adesivos.length; j++) {
          const a = adesivos[i]
          const b = adesivos[j]
          const dx = b.x - a.x
          const dy = b.y - a.y
          const min = (a.s + b.s) * 0.42
          const d = Math.hypot(dx, dy)
          if (d > 0 && d < min) {
            const nx = dx / d
            const ny = dy / d
            const empurra = (min - d) / 2
            a.x -= nx * empurra
            a.y -= ny * empurra
            b.x += nx * empurra
            b.y += ny * empurra
            const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny
            if (rel < 0) {
              const imp = rel * 0.6
              a.vx += imp * nx
              a.vy += imp * ny
              b.vx -= imp * nx
              b.vy -= imp * ny
            }
          }
        }
      }
      let mexendo = false
      for (const p of adesivos) {
        p.parado = Math.abs(p.vx) + Math.abs(p.vy) < 0.15 && p.y > 0 ? p.parado + 1 : 0
        if (p.parado < 20) mexendo = true
        else p.va = 0
      }
      desenhar()
      if (mexendo && agora - inicio < 7000) quadro = requestAnimationFrame(passo)
    }
    quadro = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(quadro)
  }, [])

  return (
    <>
      <canvas ref={canvas} className={fixa ? 'chuva-adesivos fixa' : 'chuva-adesivos'} aria-hidden="true" />
      <span ref={molde} hidden>
        <Icone size={48} stroke={2.25} />
      </span>
    </>
  )
}
