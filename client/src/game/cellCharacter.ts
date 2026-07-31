import * as THREE from 'three'
import type { CellRole, NpcDef } from './types'
import { applyCelShading } from './visualKit'

interface CellPalette {
  body: number
  nucleus: number
  accent: number
}

const ROLE_PALETTE: Partial<Record<CellRole, CellPalette>> = {
  macrophage: { body: 0xffb3c6, nucleus: 0xff6b9d, accent: 0xffd166 },
  tcell: { body: 0x5eead4, nucleus: 0x2dd4bf, accent: 0xffd166 },
  bcell: { body: 0x93c5fd, nucleus: 0x3b82f6, accent: 0xfde68a },
  dendritic: { body: 0xc4b5fd, nucleus: 0x8b5cf6, accent: 0xfbbf24 },
  rbc: { body: 0xff6b6b, nucleus: 0xdc2626, accent: 0xffffff },
  endothelial: { body: 0xfda4af, nucleus: 0xf43f5e, accent: 0x60a5fa },
  inflam: { body: 0xfbbf24, nucleus: 0xf59e0b, accent: 0xef4444 },
  probiotic: { body: 0x86efac, nucleus: 0x22c55e, accent: 0xfde047 },
  epithelial: { body: 0xa7f3d0, nucleus: 0x34d399, accent: 0xf472b6 },
  fiber: { body: 0x4ade80, nucleus: 0x16a34a, accent: 0xfef08a },
  cilia: { body: 0xbae6fd, nucleus: 0x38bdf8, accent: 0xffffff },
  alveoli: { body: 0xbfdbfe, nucleus: 0x60a5fa, accent: 0xe0f2fe },
  smoke: { body: 0x94a3b8, nucleus: 0x64748b, accent: 0xf87171 },
  pineal: { body: 0xc4b5fd, nucleus: 0x7c3aed, accent: 0xfde68a },
  rhythm: { body: 0xfde68a, nucleus: 0xf59e0b, accent: 0xc084fc },
  sleep: { body: 0xe9d5ff, nucleus: 0xa78bfa, accent: 0x93c5fd }
}

function toon(color: number, emissive = color, intensity = 0.2): THREE.MeshToonMaterial {
  return applyCelShading(
    new THREE.MeshToonMaterial({
      color,
      emissive: new THREE.Color(emissive),
      emissiveIntensity: intensity
    })
  )
}

function inferRole(id: string): CellRole {
  if (id.includes('mentor') || id.includes('macro')) return 'macrophage'
  if (id.includes('tcell')) return 'tcell'
  if (id.includes('bcell')) return 'bcell'
  if (id.includes('dendritic')) return 'dendritic'
  if (id.includes('rbc')) return 'rbc'
  if (id.includes('endothelial')) return 'endothelial'
  if (id.includes('inflam')) return 'inflam'
  if (id.includes('probiotic')) return 'probiotic'
  if (id.includes('epithelial')) return 'epithelial'
  if (id.includes('fiber')) return 'fiber'
  if (id.includes('cilia')) return 'cilia'
  if (id.includes('alveoli')) return 'alveoli'
  if (id.includes('smoke')) return 'smoke'
  if (id.includes('pineal')) return 'pineal'
  if (id.includes('rhythm')) return 'rhythm'
  if (id.includes('sleep')) return 'sleep'
  return 'default'
}

function addLimb(parent: THREE.Object3D, x: number, y: number, z: number, color: number) {
  const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.55, 6, 10), toon(color, color, 0.12))
  limb.position.set(x, y, z)
  limb.castShadow = true
  parent.add(limb)
}

function addFace(parent: THREE.Object3D, z = 0.95) {
  const eyeWhite = toon(0xffffff, 0xffffff, 0.05)
  const pupil = toon(0x1a1030)
  const blush = toon(0xff8fab, 0xff8fab, 0.35)

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), eyeWhite)
  eyeL.position.set(-0.32, 0.18, z)
  parent.add(eyeL)
  const eyeR = eyeL.clone()
  eyeR.position.x = 0.32
  parent.add(eyeR)

  const pupilL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), pupil)
  pupilL.position.set(-0.28, 0.14, z + 0.12)
  parent.add(pupilL)
  const pupilR = pupilL.clone()
  pupilR.position.x = 0.28
  parent.add(pupilR)

  const highlightL = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), toon(0xffffff, 0xffffff, 0.8))
  highlightL.position.set(-0.24, 0.2, z + 0.18)
  parent.add(highlightL)
  const highlightR = highlightL.clone()
  highlightR.position.x = 0.36
  parent.add(highlightR)

  const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), blush)
  cheekL.position.set(-0.5, -0.05, z + 0.05)
  parent.add(cheekL)
  const cheekR = cheekL.clone()
  cheekR.position.x = 0.5
  parent.add(cheekR)

  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.025, 6, 12, Math.PI), toon(0x4a2040))
  mouth.rotation.x = Math.PI
  mouth.position.set(0, -0.12, z + 0.08)
  parent.add(mouth)
}

function addNucleusBadge(parent: THREE.Object3D, color: number) {
  const badge = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), toon(color, color, 0.45))
  badge.position.set(0.15, -0.05, 0.75)
  parent.add(badge)
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.38, 0.04, 6, 20),
    toon(0xffffff, 0xffffff, 0.15)
  )
  ring.position.copy(badge.position)
  ring.rotation.y = 0.4
  parent.add(ring)
}

function addRoleProp(parent: THREE.Object3D, role: CellRole, accent: number) {
  switch (role) {
    case 'macrophage': {
      const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.65, 0.35, 10), toon(accent))
      hat.position.set(0, 1.15, 0)
      parent.add(hat)
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.5), toon(accent, accent, 0.3))
      flag.position.set(0.75, 0.5, 0.35)
      parent.add(flag)
      break
    }
    case 'tcell': {
      const helm = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.55, 6), toon(accent, accent, 0.35))
      helm.position.set(0, 1.2, 0)
      parent.add(helm)
      const sword = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.18), toon(0xe2e8f0, 0xffffff, 0.2))
      sword.position.set(0.85, 0.45, 0.2)
      sword.rotation.z = -0.35
      parent.add(sword)
      break
    }
    case 'bcell': {
      const apron = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.12), toon(0xffffff, accent, 0.15))
      apron.position.set(0, 0.1, 0.82)
      parent.add(apron)
      const yTool = new THREE.Group()
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 6), toon(accent))
      stem.position.y = 0.25
      yTool.add(stem)
      const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.35, 6), toon(accent))
      armL.position.set(-0.18, 0.42, 0)
      armL.rotation.z = 0.8
      yTool.add(armL)
      const armR = armL.clone()
      armR.position.x = 0.18
      armR.rotation.z = -0.8
      yTool.add(armR)
      yTool.position.set(-0.8, 0.6, 0.3)
      parent.add(yTool)
      break
    }
    case 'dendritic': {
      for (let i = 0; i < 4; i++) {
        const antler = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 0.7, 6), toon(accent))
        const a = (i / 4) * Math.PI * 2
        antler.position.set(Math.cos(a) * 0.35, 1.15, Math.sin(a) * 0.35)
        antler.rotation.x = Math.sin(a) * 0.5
        antler.rotation.z = Math.cos(a) * 0.5
        parent.add(antler)
      }
      break
    }
    case 'rbc': {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon(accent))
      cap.position.set(0, 1.05, 0)
      parent.add(cap)
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.4, 0.4), toon(0xfde68a, 0xfbbf24, 0.2))
      box.position.set(0.75, 0.35, 0.15)
      parent.add(box)
      break
    }
    case 'endothelial': {
      const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 6), toon(accent, accent, 0.35))
      shield.rotation.x = Math.PI / 2
      shield.position.set(0.8, 0.55, 0.25)
      parent.add(shield)
      break
    }
    case 'inflam': {
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.7, 6), toon(0xef4444, 0xf97316, 0.5))
      flame.position.set(0, 1.25, 0)
      parent.add(flame)
      break
    }
    case 'probiotic': {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon(0xfde047))
      cap.position.set(0, 1.2, 0)
      parent.add(cap)
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.35, 8), toon(0xfef9c3))
      stem.position.set(0, 1.05, 0)
      parent.add(stem)
      break
    }
    case 'epithelial': {
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.45, 8), toon(0xf472b6, 0xf472b6, 0.25))
      hat.position.set(0, 1.15, 0)
      parent.add(hat)
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.45, 8), toon(accent))
      can.position.set(0.75, 0.25, 0.2)
      parent.add(can)
      break
    }
    case 'fiber': {
      const banner = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.8, 0.45), toon(accent, accent, 0.35))
      banner.position.set(0.75, 0.55, 0.2)
      parent.add(banner)
      break
    }
    case 'cilia': {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.25, 10), toon(0x1e3a5f, accent, 0.2))
      cap.position.set(0, 1.15, 0)
      parent.add(cap)
      const broom = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 6), toon(0xfde68a))
      broom.position.set(-0.75, 0.35, 0.2)
      broom.rotation.z = 0.25
      parent.add(broom)
      break
    }
    case 'alveoli': {
      const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 12), toon(0xe0f2fe, accent, 0.4))
      bubble.position.set(-0.65, 0.75, -0.35)
      parent.add(bubble)
      break
    }
    case 'smoke': {
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.25, 0.15), toon(0x334155))
      mask.position.set(0, 0.05, 0.95)
      parent.add(mask)
      break
    }
    case 'pineal': {
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 6), toon(accent))
      staff.position.set(0.75, 0.45, 0.15)
      parent.add(staff)
      const moon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), toon(0xfde68a, 0xfde68a, 0.5))
      moon.position.set(0.75, 1, 0.15)
      parent.add(moon)
      break
    }
    case 'rhythm': {
      const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.1, 16), toon(0xffffff, accent, 0.3))
      clock.rotation.x = Math.PI / 2
      clock.position.set(0, 0.15, 0.88)
      parent.add(clock)
      break
    }
    case 'sleep': {
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.25, 0.45), toon(0xffffff, accent, 0.1))
      pillow.position.set(0.7, 0.2, 0.15)
      parent.add(pillow)
      break
    }
    default:
      break
  }
}

/** 《工作细胞》风拟人化细胞：圆滚滚身体 + 四肢 + 大眼睛 + 职业道具 */
export function createPersonifiedCell(
  def: NpcDef,
  shellColor?: number,
  nucleusColor?: number
): THREE.Group {
  const role = def.role ?? inferRole(def.id)
  const palette = ROLE_PALETTE[role] ?? {
    body: shellColor ?? 0xb88cff,
    nucleus: nucleusColor ?? 0xff8ec8,
    accent: 0xffd166
  }

  const root = new THREE.Group()
  root.position.copy(def.position)
  root.userData.npc = def
  root.userData.bob = 1.2
  root.userData.baseY = def.position.y

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.95, 20, 20), toon(palette.body, palette.body, 0.18))
  torso.position.y = 1.05
  torso.castShadow = true
  root.add(torso)

  const membrane = new THREE.Mesh(
    new THREE.TorusGeometry(1.02, 0.06, 8, 32),
    toon(0xffffff, palette.accent, 0.12)
  )
  membrane.rotation.x = Math.PI / 2
  membrane.position.y = 0.75
  root.add(membrane)

  addLimb(root, -0.55, 0.45, 0.15, palette.body)
  addLimb(root, 0.55, 0.45, 0.15, palette.body)
  addLimb(root, -0.35, 0.15, 0.2, palette.body)
  addLimb(root, 0.35, 0.15, 0.2, palette.body)

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.72, 18, 18), toon(palette.body, palette.body, 0.22))
  head.position.y = 1.85
  head.castShadow = true
  root.add(head)

  addFace(head, 0.62)
  if (role !== 'rbc') addNucleusBadge(torso, palette.nucleus)
  addRoleProp(root, role, palette.accent)

  const nameplate = new THREE.Mesh(
    new THREE.CircleGeometry(0.35, 16),
    toon(palette.accent, palette.accent, 0.35)
  )
  nameplate.position.set(0, 2.55, 0)
  root.add(nameplate)

  return root
}
