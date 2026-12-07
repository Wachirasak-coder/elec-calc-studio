import type { ReactNode } from 'react'

export function Diagram({ id }: { id?: string }) {
  if (!id) return null
  const graphic = graphics[id]
  if (!graphic) return null
  return (
    <figure className="diagram" aria-hidden="true">
      {graphic}
    </figure>
  )
}

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }

const graphics: Record<string, ReactNode> = {
  rlc: (
    <svg viewBox="0 0 320 96">
      <path {...stroke} d="M16 48h48" />
      <path {...stroke} d="M64 36h28v24H64z" />
      <path {...stroke} d="M92 48h36" />
      <path {...stroke} d="M128 48c8-18 16-18 24 0s16 18 24 0 16-18 24 0" />
      <path {...stroke} d="M224 48h20" />
      <path {...stroke} d="M244 32v32M268 32v32" />
      <path {...stroke} d="M268 48h36" />
      <text x="70" y="28" className="diagram-label">R</text>
      <text x="156" y="28" className="diagram-label">L</text>
      <text x="246" y="24" className="diagram-label">C</text>
    </svg>
  ),
  rc: (
    <svg viewBox="0 0 280 110">
      <path {...stroke} d="M24 70h40" />
      <path {...stroke} d="M64 58h36v24H64z" />
      <path {...stroke} d="M100 70h36" />
      <path {...stroke} d="M136 48v44M160 48v44" />
      <path {...stroke} d="M160 70h48" />
      <path {...stroke} d="M208 40v60" />
      <circle cx="208" cy="30" r="6" className="node" />
      <text x="72" y="50" className="diagram-label">R</text>
      <text x="140" y="40" className="diagram-label">C</text>
    </svg>
  ),
  pfc: (
    <svg viewBox="0 0 300 110">
      <path {...stroke} d="M20 30h260M20 80h80" />
      <path {...stroke} d="M100 62h28v36h-28z" />
      <path {...stroke} d="M128 80h152" />
      <path {...stroke} d="M170 30v18M190 30v18" />
      <path {...stroke} d="M180 48v32" />
      <text x="104" y="56" className="diagram-label">Load</text>
      <text x="168" y="96" className="diagram-label">C</text>
    </svg>
  ),
  cable: (
    <svg viewBox="0 0 320 90">
      <path {...stroke} d="M16 45h288" />
      <circle cx="16" cy="45" r="5" className="node" />
      <circle cx="304" cy="45" r="5" className="node" />
      <path {...stroke} d="M150 45v18" />
      <path {...stroke} d="M150 28c10 0 10 16 20 16s10-16 20-16" />
      <text x="70" y="32" className="diagram-label">L</text>
      <text x="250" y="32" className="diagram-label">ΔU</text>
    </svg>
  ),
  transformer: (
    <svg viewBox="0 0 280 110">
      <path {...stroke} d="M30 30v50M70 24c0 14 0 14 0 20s0 16 0 20 0 6 0 16" />
      <path {...stroke} d="M210 24c0 14 0 14 0 20s0 16 0 20 0 6 0 16" />
      <path {...stroke} d="M250 30v50" />
      <path {...stroke} d="M118 22v66M162 22v66" />
      <text x="40" y="102" className="diagram-label">V1</text>
      <text x="214" y="102" className="diagram-label">V2</text>
    </svg>
  ),
  motor: (
    <svg viewBox="0 0 220 120">
      <circle {...stroke} cx="110" cy="60" r="36" />
      <path {...stroke} d="M110 60l22-16" />
      <circle cx="110" cy="60" r="4" className="node" />
      <text x="96" y="112" className="diagram-label">M</text>
    </svg>
  ),
  three: (
    <svg viewBox="0 0 220 120">
      <path {...stroke} d="M40 90 L110 20 L180 90 Z" />
      <text x="96" y="78" className="diagram-label">P</text>
      <text x="48" y="84" className="diagram-label">Q</text>
      <text x="150" y="84" className="diagram-label">S</text>
    </svg>
  ),
  divider: (
    <svg viewBox="0 0 180 140">
      <path {...stroke} d="M90 16v20M70 36h40M90 56v16M70 72h40M90 92v28" />
      <text x="116" y="48" className="diagram-label">C1</text>
      <text x="116" y="84" className="diagram-label">C2</text>
    </svg>
  ),
  star: (
    <svg viewBox="0 0 200 140">
      <path {...stroke} d="M100 28 L100 70 L62 104 M100 70 L138 104" />
      <circle cx="100" cy="70" r="4" className="node" />
      <text x="88" y="24" className="diagram-label">A</text>
      <text x="46" y="122" className="diagram-label">B</text>
      <text x="140" y="122" className="diagram-label">C</text>
    </svg>
  ),
  earth: (
    <svg viewBox="0 0 160 140">
      <path {...stroke} d="M80 16v70" />
      <path {...stroke} d="M48 86h64M56 100h48M66 114h28" />
      <circle cx="80" cy="16" r="5" className="node" />
    </svg>
  ),
  resonance: (
    <svg viewBox="0 0 280 100">
      <path {...stroke} d="M16 78 C50 78 60 22 90 22 S130 78 160 78 200 22 230 22 270 78 270 78" />
      <path {...stroke} d="M150 22v56" className="accent-stroke" />
    </svg>
  ),
  ohm: (
    <svg viewBox="0 0 200 100">
      <path {...stroke} d="M30 60h30l18-28 22 48 18-28h32" />
      <text x="150" y="40" className="diagram-label">V</text>
    </svg>
  ),
}
