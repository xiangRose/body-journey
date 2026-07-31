import * as THREE from 'three'
import type { InteriorZone, LandmarkDef } from './types'
import { createBuildingNameplate } from './textSprite'
import { applyCelShading } from './visualKit'

export interface EnterableBuildingConfig {
  name: string
  subtitle: string
  accent: number
  wallColor: number
  floorColor: number
  lightColor: number
  width: number
  depth: number
  height: number
  doorWidth?: number
  id?: string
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

function worldPoint(root: THREE.Object3D, local: THREE.Vector3): THREE.Vector3 {
  return local.clone().applyQuaternion(root.quaternion).add(root.position)
}

function pushWorldBox(colliders: THREE.Box3[], center: THREE.Vector3, size: THREE.Vector3) {
  colliders.push(new THREE.Box3().setFromCenterAndSize(center, size))
}

function registerInterior(
  zones: InteriorZone[],
  id: string,
  label: string,
  root: THREE.Object3D,
  localCenter: THREE.Vector3,
  size: THREE.Vector3,
  landmarkId?: string
) {
  const center = worldPoint(root, localCenter)
  zones.push({
    id,
    label,
    landmarkId,
    bounds: new THREE.Box3().setFromCenterAndSize(center, size)
  })
}

/** 带门洞的可进入厅堂：三面墙 + 门框 + 室内灯光与地板 */
export function addEnterableHall(
  parent: THREE.Object3D,
  position: THREE.Vector3,
  rotationY: number,
  config: EnterableBuildingConfig,
  colliders: THREE.Box3[],
  interiorZones: InteriorZone[]
): THREE.Group {
  const root = new THREE.Group()
  root.position.copy(position)
  root.rotation.y = rotationY

  const { width: w, depth: d, height: h } = config
  const doorW = config.doorWidth ?? Math.min(3.2, w * 0.42)
  const wallT = 0.35
  const halfW = w / 2
  const halfD = d / 2

  const mat = toon(config.wallColor, config.wallColor, 0.12)
  const floorMat = toon(config.floorColor, config.accent, 0.08)

  const porch = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 0.12, 1.4), floorMat)
  porch.position.set(0, 0.06, halfD + 0.55)
  root.add(porch)

  const matStrip = new THREE.Mesh(
    new THREE.BoxGeometry(doorW + 0.4, 0.04, 0.9),
    toon(config.accent, config.accent, 0.45)
  )
  matStrip.position.set(0, 0.08, halfD + 0.35)
  root.add(matStrip)

  const innerFloor = new THREE.Mesh(new THREE.BoxGeometry(w - 0.5, 0.1, d - 0.5), floorMat)
  innerFloor.position.set(0, 0.05, 0)
  innerFloor.receiveShadow = true
  root.add(innerFloor)

  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, 0.15, d - 0.3), mat)
  ceiling.position.set(0, h - 0.08, 0)
  root.add(ceiling)

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, wallT), mat)
  backWall.position.set(0, h / 2, -halfD)
  backWall.castShadow = true
  root.add(backWall)
  pushWorldBox(colliders, worldPoint(root, backWall.position), new THREE.Vector3(w, h, wallT))

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, h, d), mat)
  leftWall.position.set(-halfW, h / 2, 0)
  leftWall.castShadow = true
  root.add(leftWall)
  pushWorldBox(colliders, worldPoint(root, leftWall.position), new THREE.Vector3(wallT, h, d))

  const rightWall = leftWall.clone()
  rightWall.position.x = halfW
  root.add(rightWall)
  pushWorldBox(colliders, worldPoint(root, rightWall.position), new THREE.Vector3(wallT, h, d))

  const lintelH = h - 2.4
  const pillarW = (w - doorW) / 2
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(w, lintelH, wallT), mat)
  lintel.position.set(0, h - lintelH / 2, halfD)
  root.add(lintel)
  pushWorldBox(colliders, worldPoint(root, lintel.position), new THREE.Vector3(w, lintelH, wallT))

  const pillarL = new THREE.Mesh(new THREE.BoxGeometry(pillarW, 2.4, wallT), mat)
  pillarL.position.set(-halfW + pillarW / 2, 1.2, halfD)
  root.add(pillarL)
  pushWorldBox(colliders, worldPoint(root, pillarL.position), new THREE.Vector3(pillarW, 2.4, wallT))

  const pillarR = pillarL.clone()
  pillarR.position.x = halfW - pillarW / 2
  root.add(pillarR)
  pushWorldBox(colliders, worldPoint(root, pillarR.position), new THREE.Vector3(pillarW, 2.4, wallT))

  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.5, 0.25), toon(config.accent, config.accent, 0.35))
  frameL.position.set(-doorW / 2 - 0.1, 1.25, halfD + 0.1)
  root.add(frameL)
  const frameR = frameL.clone()
  frameR.position.x = doorW / 2 + 0.1
  root.add(frameR)

  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.55, h * 0.45),
    new THREE.MeshBasicMaterial({
      color: config.lightColor,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide
    })
  )
  glow.position.set(0, h * 0.45, -halfD + 0.25)
  root.add(glow)

  const innerLight = new THREE.PointLight(config.lightColor, 1.6, w + d)
  innerLight.position.set(0, h * 0.55, -0.5)
  root.add(innerLight)

  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 0.45), toon(config.accent, config.accent, 0.15))
  shelf.position.set(-halfW + 1.2, 0.55, -halfD + 0.8)
  root.add(shelf)

  const sign = createBuildingNameplate({
    title: config.name,
    subtitle: config.subtitle,
    accent: config.accent,
    scale: 0.68,
    action: '进入参观'
  })
  const signSide = Math.min(halfW - 0.6, w * 0.38)
  sign.position.set(-signSide, 0, halfD + 3.2)
  root.add(sign)

  parent.add(root)

  registerInterior(
    interiorZones,
    config.id ?? config.name,
    config.name,
    root,
    new THREE.Vector3(0, h / 2, 0),
    new THREE.Vector3(w - 0.8, h, d - 0.8),
    config.id
  )

  return root
}

/** 地标科普亭：小亭子 + 名牌 + 可走入内部 */
export function addLandmarkKiosk(
  parent: THREE.Object3D,
  lm: LandmarkDef,
  accent: number,
  colliders: THREE.Box3[],
  interiorZones: InteriorZone[]
) {
  const root = new THREE.Group()
  root.position.copy(lm.position)

  addEnterableHall(
    root,
    new THREE.Vector3(0, 0, 0),
    0,
    {
      id: lm.id,
      name: lm.name,
      subtitle: lm.scientificName,
      accent,
      wallColor: 0x2a2048,
      floorColor: 0x3d2f5c,
      lightColor: accent,
      width: 4.2,
      depth: 3.6,
      height: 3.4,
      doorWidth: 2.2
    },
    colliders,
    interiorZones
  )

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.1, 0.06, 8, 32),
    toon(accent, accent, 0.4)
  )
  ring.rotation.x = Math.PI / 2
  ring.position.set(0, 0.05, 2.4)
  root.add(ring)

  parent.add(root)
}

export function addFacadeNameplate(
  parent: THREE.Object3D,
  position: THREE.Vector3,
  name: string,
  subtitle: string,
  accent: number,
  rotationY = 0
) {
  const sign = createBuildingNameplate({
    title: name,
    subtitle,
    accent,
    scale: 0.75,
    action: '进入参观'
  })
  sign.position.set(position.x, 0, position.z + 2.5)
  sign.rotation.y = rotationY
  parent.add(sign)
}
