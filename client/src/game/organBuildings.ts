import * as THREE from 'three'
import type { InteriorZone } from './types'
import { addEnterableHall, addFacadeNameplate } from './buildingInterior'
import { applyCelShading } from './visualKit'

function toon(color: number, emissive = color, intensity = 0.2): THREE.MeshToonMaterial {
  return applyCelShading(
    new THREE.MeshToonMaterial({
      color,
      emissive: new THREE.Color(emissive),
      emissiveIntensity: intensity
    })
  )
}

/** 胸腺学院：T 细胞训练营城堡 */
export function addThymusAcademy(
  parent: THREE.Object3D,
  colliders: THREE.Box3[],
  interiorZones: InteriorZone[]
) {
  const root = new THREE.Group()
  root.position.set(-14, 0, -4)

  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 7, 0.6, 16), toon(0x3d6a9a, 0x2c4a6e, 0.1))
  plaza.position.y = 0.3
  root.add(plaza)

  addEnterableHall(
    root,
    new THREE.Vector3(0, 0, 0),
    0,
    {
      id: 'thymus',
      name: '胸腺学院',
      subtitle: 'Thymus · T 细胞训练营',
      accent: 0x5eead4,
      wallColor: 0x3d6a9a,
      floorColor: 0x2c4a6e,
      lightColor: 0x5eead4,
      width: 7,
      depth: 5.5,
      height: 5,
      doorWidth: 3
    },
    colliders,
    interiorZones
  )

  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.5, 2.5, 4), toon(0x38bdf8, 0x0ea5e9, 0.3))
  roof.position.set(0, 6.8, 0)
  roof.rotation.y = Math.PI / 4
  root.add(roof)

  for (const side of [-1, 1]) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.5, 8, 10), toon(0x4a6fa5, 0x2c4a6e, 0.15))
    tower.position.set(side * 4.5, 4, 2)
    tower.castShadow = true
    root.add(tower)
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.8, 8), toon(0x5eead4, 0x5eead4, 0.4))
    cap.position.set(side * 4.5, 8.8, 2)
    root.add(cap)
  }

  parent.add(root)
}

/** 淋巴结关卡：发光门楼 + 可进入内部 */
export function addLymphGatehouse(
  parent: THREE.Object3D,
  x: number,
  z: number,
  colliders: THREE.Box3[],
  interiorZones: InteriorZone[],
  label = '淋巴结关卡',
  id = 'lymph_node'
) {
  const gate = new THREE.Group()
  gate.position.set(x, 0, z)

  addEnterableHall(
    gate,
    new THREE.Vector3(0, 0, 0),
    0,
    {
      id: `${id}_${x}_${z}`,
      name: label,
      subtitle: 'Lymph node · 免疫过滤站',
      accent: 0x38bdf8,
      wallColor: 0x2c4a6e,
      floorColor: 0x1e3a5f,
      lightColor: 0x5eead4,
      width: 4.2,
      depth: 3.8,
      height: 4.2,
      doorWidth: 2.4
    },
    colliders,
    interiorZones
  )

  const core = new THREE.Mesh(new THREE.SphereGeometry(0.65, 14, 14), toon(0xffd166, 0xffd166, 0.55))
  core.position.set(0, 2.2, 0)
  core.userData.bob = x + z
  core.userData.baseY = 2.2
  gate.add(core)

  parent.add(gate)
}

/** 脾脏堡垒：带城墙的免疫仓库 */
export function addSpleenCitadel(
  parent: THREE.Object3D,
  colliders: THREE.Box3[],
  interiorZones: InteriorZone[]
) {
  const root = new THREE.Group()
  root.position.set(15, 0, -6)

  const wall = new THREE.Mesh(new THREE.TorusGeometry(4.5, 0.5, 8, 24), toon(0x5b21b6, 0x4c1d95, 0.15))
  wall.rotation.x = Math.PI / 2
  wall.position.y = 0.5
  root.add(wall)

  addEnterableHall(
    root,
    new THREE.Vector3(0, 0, 2.5),
    0,
    {
      id: 'spleen',
      name: '脾脏堡垒',
      subtitle: 'Spleen · 免疫仓库',
      accent: 0xa78bfa,
      wallColor: 0x5b21b6,
      floorColor: 0x4c1d95,
      lightColor: 0xc084fc,
      width: 5.5,
      depth: 4.5,
      height: 4.5,
      doorWidth: 2.8
    },
    colliders,
    interiorZones
  )

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1.8, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    toon(0xa78bfa, 0x7c3aed, 0.35)
  )
  dome.position.set(0, 4.8, -0.5)
  root.add(dome)

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.65, 2.2, 8), toon(0x6d28d9))
    turret.position.set(Math.cos(a) * 3.8, 1.1, Math.sin(a) * 3.8)
    root.add(turret)
  }

  parent.add(root)
}

/** 肺泡水晶宫 */
export function addAlveoliPalace(parent: THREE.Object3D, colliders: THREE.Box3[], interiorZones: InteriorZone[]) {
  const root = new THREE.Group()
  root.position.set(12, 0, -6)

  const platform = new THREE.Mesh(new THREE.CylinderGeometry(5, 5.5, 0.7, 14), toon(0x6b7f99, 0x4a5568, 0.1))
  platform.position.y = 0.35
  root.add(platform)

  addEnterableHall(
    root,
    new THREE.Vector3(0, 0, 0),
    0,
    {
      id: 'alveoli',
      name: '肺泡水晶宫',
      subtitle: 'Alveoli · 气体交换殿',
      accent: 0x93c5fd,
      wallColor: 0x5a6d82,
      floorColor: 0x3d4f63,
      lightColor: 0xbfdbfe,
      width: 6,
      depth: 5,
      height: 4.2,
      doorWidth: 2.8
    },
    colliders,
    interiorZones
  )

  const bubbles: Array<[number, number, number, number]> = [
    [0, 4.8, 0, 1.2],
    [-1.8, 4.2, 1, 0.85],
    [1.6, 4.4, -1, 0.9]
  ]
  bubbles.forEach(([bx, by, bz, r], i) => {
    const sac = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 16), toon(0xbfdbfe, 0x93c5fd, 0.35))
    sac.position.set(bx, by, bz)
    sac.userData.bob = i * 0.7
    sac.userData.baseY = by
    root.add(sac)
  })

  parent.add(root)
}

/** 肠绒毛温室 */
export function addVilliGreenhouse(parent: THREE.Object3D, colliders: THREE.Box3[], interiorZones: InteriorZone[]) {
  const root = new THREE.Group()
  root.position.set(-10, 0, 4)

  addEnterableHall(
    root,
    new THREE.Vector3(0, 0, 0),
    0,
    {
      id: 'villi',
      name: '肠绒毛温室',
      subtitle: 'Villi · 营养吸收馆',
      accent: 0x4ade80,
      wallColor: 0x166534,
      floorColor: 0x14532d,
      lightColor: 0x86efac,
      width: 8,
      depth: 6.5,
      height: 4.5,
      doorWidth: 3.2
    },
    colliders,
    interiorZones
  )

  for (let i = 0; i < 8; i++) {
    const x = -3 + (i % 4) * 2
    const z = -1.5 + Math.floor(i / 4) * 2.5
    const villus = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 1.8, 8), toon(0x4ade80, 0x22c55e, 0.25))
    villus.position.set(x, 1.2, z)
    root.add(villus)
  }

  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0, 5.5, 2, 4), toon(0xbbf7d0, 0x4ade80, 0.2))
  roof.position.y = 5.2
  roof.rotation.y = Math.PI / 4
  root.add(roof)

  parent.add(root)
}

/** 心脏泵站候车厅 */
export function addHeartTerminal(parent: THREE.Object3D, colliders: THREE.Box3[], interiorZones: InteriorZone[]) {
  const root = new THREE.Group()
  root.position.set(0, 0, -22)

  const deck = new THREE.Mesh(new THREE.CylinderGeometry(7, 8, 0.8, 16), toon(0x7f1d3a, 0x5c1a2e, 0.12))
  deck.position.y = 0.4
  root.add(deck)

  addEnterableHall(
    root,
    new THREE.Vector3(0, 0, 0),
    0,
    {
      id: 'heart_terminal',
      name: '心脏泵站',
      subtitle: 'Heart · 循环候车厅',
      accent: 0xff4d6d,
      wallColor: 0x7f1d3a,
      floorColor: 0x5c1a2e,
      lightColor: 0xff8fa3,
      width: 7.5,
      depth: 6,
      height: 5.5,
      doorWidth: 3.5
    },
    colliders,
    interiorZones
  )

  const canopyTop = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.4, 7), toon(0xff6b6b, 0xff4d6d, 0.3))
  canopyTop.position.y = 6.2
  root.add(canopyTop)

  parent.add(root)
}

/** 菌群蘑菇村 */
export function addMicrobiomeVillage(parent: THREE.Object3D) {
  const root = new THREE.Group()
  root.position.set(10, 0, 8)

  addFacadeNameplate(root, new THREE.Vector3(0, 3.2, 3), '菌群蘑菇村', 'Microbiome · 共生部落', 0x86efac)

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    const r = 2 + (i % 2)
    const x = Math.cos(a) * r
    const z = Math.sin(a) * r
    const colors = [0x86efac, 0xfde047, 0xc084fc, 0xf472b6, 0x60a5fa]
    const col = colors[i]

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 1.2, 8), toon(0xfef9c3))
    stem.position.set(x, 0.6, z)
    root.add(stem)
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.9, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      toon(col, col, 0.35)
    )
    cap.position.set(x, 1.2, z)
    cap.userData.bob = i
    cap.userData.baseY = 1.2
    root.add(cap)
  }

  parent.add(root)
}

/** 免疫中枢城门 */
export function addImmuneCastleGate(
  parent: THREE.Object3D,
  colliders: THREE.Box3[],
  interiorZones: InteriorZone[]
) {
  const gate = new THREE.Group()
  gate.position.set(0, 0, -16)

  const towerL = new THREE.Mesh(new THREE.BoxGeometry(3, 10, 3), toon(0x3d6a9a, 0x2c4a6e, 0.12))
  towerL.position.set(-5, 5, 0)
  towerL.castShadow = true
  gate.add(towerL)
  colliders.push(new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(-5, 5, -16), new THREE.Vector3(3, 10, 3)))

  const towerR = towerL.clone()
  towerR.position.x = 5
  gate.add(towerR)
  colliders.push(new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(5, 5, -16), new THREE.Vector3(3, 10, 3)))

  addEnterableHall(
    gate,
    new THREE.Vector3(0, 0, 1.5),
    0,
    {
      id: 'barrier',
      name: '免疫屏障城门',
      subtitle: 'Immune barrier · 第一道防线',
      accent: 0x5eead4,
      wallColor: 0x3d6a9a,
      floorColor: 0x1e3a5f,
      lightColor: 0x99f6e4,
      width: 8,
      depth: 5,
      height: 5.5,
      doorWidth: 4
    },
    colliders,
    interiorZones
  )

  const towerCapL = new THREE.Mesh(new THREE.ConeGeometry(2.2, 2.5, 4), toon(0x5eead4, 0x5eead4, 0.35))
  towerCapL.position.set(-5, 11.5, 0)
  towerCapL.rotation.y = Math.PI / 4
  gate.add(towerCapL)
  const towerCapR = towerCapL.clone()
  towerCapR.position.x = 5
  gate.add(towerCapR)

  parent.add(gate)
}

/** 骨髓广场：造血树神殿门厅 */
export function addMarrowShrine(
  parent: THREE.Object3D,
  colliders: THREE.Box3[],
  interiorZones: InteriorZone[]
) {
  addEnterableHall(
    parent,
    new THREE.Vector3(0, 0, 4),
    Math.PI,
    {
      id: 'marrow_shrine',
      name: '造血神殿',
      subtitle: 'Bone marrow · 细胞之源',
      accent: 0xff6b9d,
      wallColor: 0x5a2d80,
      floorColor: 0x3d2060,
      lightColor: 0xffd166,
      width: 6,
      depth: 5,
      height: 4.5,
      doorWidth: 3
    },
    colliders,
    interiorZones
  )
}

/** 作息灯塔底舱 */
export function addLighthouseHall(
  parent: THREE.Object3D,
  colliders: THREE.Box3[],
  interiorZones: InteriorZone[]
) {
  addEnterableHall(
    parent,
    new THREE.Vector3(0, 0, -18),
    0,
    {
      id: 'clock_hall',
      name: '灯塔底舱',
      subtitle: 'SCN · 节律控制室',
      accent: 0xc084fc,
      wallColor: 0x4c2a7a,
      floorColor: 0x2e1a4d,
      lightColor: 0xfde68a,
      width: 6.5,
      depth: 5.5,
      height: 4.8,
      doorWidth: 3
    },
    colliders,
    interiorZones
  )
}
