import * as THREE from 'three'
import type { NpcDef, PortalDef } from './types'
import { createPortalSign } from './textSprite'
import { createPersonifiedCell } from './cellCharacter'
import { addGroundLayers, applyCelShading } from './visualKit'

export function makeToon(color: number, emissive = 0x000000, emissiveInt = 0): THREE.MeshToonMaterial {
  return applyCelShading(
    new THREE.MeshToonMaterial({
      color,
      emissive: new THREE.Color(emissive || color),
      emissiveIntensity: emissiveInt
    })
  )
}

export function addCell(
  group: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  radius: number,
  shellColor: number,
  nucleusColor: number,
  bob = 0
): THREE.Mesh {
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 24, 24),
    makeToon(shellColor, shellColor, 0.15)
  )
  shell.position.set(x, y, z)
  shell.castShadow = true
  shell.receiveShadow = true
  shell.userData.bob = bob
  shell.userData.baseY = y

  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.38, 16, 16),
    makeToon(nucleusColor, nucleusColor, 0.35)
  )
  nucleus.position.set(radius * 0.22, radius * 0.12, radius * 0.1)
  shell.add(nucleus)

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 1.05, radius * 0.06, 8, 32),
    makeToon(0xffffff, 0xffffff, 0.2)
  )
  ring.rotation.x = Math.PI / 2
  shell.add(ring)

  group.add(shell)
  return shell
}

export function addCapillary(
  group: THREE.Object3D,
  from: THREE.Vector3,
  to: THREE.Vector3,
  radius: number,
  color: number
) {
  const dir = new THREE.Vector3().subVectors(to, from)
  const len = dir.length()
  if (len < 0.01) return
  const geo = new THREE.CylinderGeometry(radius, radius * 0.9, len, 12, 1, true)
  const mat = new THREE.MeshToonMaterial({
    color,
    emissive: new THREE.Color(color),
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide
  })
  const tube = new THREE.Mesh(geo, mat)
  const mid = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5)
  tube.position.copy(mid)
  tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())
  group.add(tube)
}

export function addPortalMesh(group: THREE.Object3D, def: PortalDef, scale = 1): THREE.Group {
  const root = new THREE.Group()
  root.position.copy(def.position)
  root.userData.portal = def

  const spin = new THREE.Group()
  spin.userData.portalSpin = true
  root.add(spin)

  const frame = new THREE.Mesh(
    new THREE.TorusGeometry(3.2 * scale, 0.35 * scale, 12, 48),
    makeToon(def.color, def.color, 0.5)
  )
  frame.rotation.x = Math.PI / 2
  frame.userData.portalPulse = true
  spin.add(frame)

  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(2.8 * scale, 32),
    new THREE.MeshBasicMaterial({
      color: def.color,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide
    })
  )
  disc.rotation.x = -Math.PI / 2
  disc.position.y = 0.05
  disc.userData.portalPulse = true
  spin.add(disc)

  const sign = createPortalSign({
    title: def.label,
    subtitle: def.sub,
    accent: def.color,
    scale,
    action: def.target === 'hub' ? '按 E 返回' : '按 E 进入'
  })
  const inward = new THREE.Vector3().subVectors(new THREE.Vector3(0, 0, 0), def.position)
  inward.y = 0
  if (inward.lengthSq() < 0.01) inward.set(0, 0, -1)
  inward.normalize().multiplyScalar(5.2 * scale)
  sign.position.copy(inward)
  root.add(sign)

  group.add(root)
  return root
}

export function addNpcMesh(group: THREE.Object3D, def: NpcDef, shell = 0xb88cff, nucleus = 0xff8ec8): THREE.Group {
  const character = createPersonifiedCell(def, shell, nucleus)
  group.add(character)
  return character
}

export function buildParticles(scene: THREE.Object3D, radius: number, color: number, count = 400): THREE.Points {
  const pos = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const r = Math.random() * radius * 0.95
    const t = Math.random() * Math.PI * 2
    pos[i * 3] = Math.cos(t) * r
    pos[i * 3 + 1] = 1 + Math.random() * 8
    pos[i * 3 + 2] = Math.sin(t) * r
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const mat = new THREE.PointsMaterial({
    color,
    size: 0.18,
    transparent: true,
    opacity: 0.75,
    depthWrite: false
  })
  const pts = new THREE.Points(geo, mat)
  scene.add(pts)
  return pts
}

export function buildCircularGround(
  group: THREE.Object3D,
  radius: number,
  outer: number,
  inner: number,
  accent = inner
) {
  addGroundLayers(group, radius, outer, inner, accent)
}

export function buildBoundaryWalls(
  group: THREE.Object3D,
  colliders: THREE.Box3[],
  radius: number,
  color: number,
  segments = 16
) {
  const wallMat = makeToon(color, color, 0.08)
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2
    const x = Math.cos(a) * (radius - 1.5)
    const z = Math.sin(a) * (radius - 1.5)
    const wall = new THREE.Mesh(new THREE.BoxGeometry(7, 5, 2), wallMat)
    wall.position.set(x, 2.5, z)
    wall.rotation.y = -a + Math.PI / 2
    wall.castShadow = true
    group.add(wall)
    colliders.push(new THREE.Box3().setFromObject(wall))
  }
}

export function collectBobMeshes(root: THREE.Object3D): THREE.Object3D[] {
  const list: THREE.Object3D[] = []
  root.traverse((obj) => {
    if (obj.userData.bob !== undefined) {
      list.push(obj)
    }
  })
  return list
}
