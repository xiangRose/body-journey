import * as THREE from 'three'
import {
  addCell,
  addCapillary,
  addNpcMesh,
  addPortalMesh,
  buildBoundaryWalls,
  buildCircularGround,
  buildParticles,
  collectBobMeshes,
  makeToon
} from '../primitives'
import { collectSignBoards } from '../textSprite'
import { addLandmarkKiosk } from '../buildingInterior'
import { addLighthouseHall } from '../organBuildings'
import { scatterMicroProps } from '../visualKit'
import type { InteriorZone, LandmarkDef, NpcDef, ZoneContent } from '../types'
import { getWorldModifiers } from '../worldState/worldStateStore'

const RADIUS = 36
const PURPLE = 0xc084fc
const PURPLE_DARK = 0x7c3aed
const GOLD = 0xffd166

function addLandmarkBeacon(root: THREE.Group, lm: LandmarkDef, color: number) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.65, 0.07, 8, 24),
    makeToon(color, color, 0.45)
  )
  ring.rotation.x = Math.PI / 2
  ring.position.copy(lm.position)
  ring.position.y = 0.06
  root.add(ring)

  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.12, 1.1, 8),
    makeToon(0xe9d5ff, color, 0.2)
  )
  post.position.copy(lm.position)
  post.position.y = 0.55
  root.add(post)
}

function addLighthouseTower(root: THREE.Group, colliders: THREE.Box3[]) {
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 3, 16, 12),
    makeToon(PURPLE, PURPLE_DARK, 0.28)
  )
  shaft.position.set(0, 10, -18)
  shaft.castShadow = true
  root.add(shaft)
  colliders.push(new THREE.Box3().setFromObject(shaft))

  const lampRoom = new THREE.Mesh(
    new THREE.CylinderGeometry(2.8, 2.8, 2.5, 12),
    makeToon(0xfff3c4, GOLD, 0.4)
  )
  lampRoom.position.set(0, 19, -18)
  lampRoom.userData.beaconRoom = true
  root.add(lampRoom)

  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(3, 8, 8, 1, true),
    new THREE.MeshBasicMaterial({
      color: GOLD,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  )
  beam.rotation.x = Math.PI
  beam.position.set(0, 24, -18)
  beam.userData.lightBeam = true
  root.add(beam)

  const beacon = new THREE.PointLight(GOLD, 2.8, 28)
  beacon.position.set(0, 19.5, -18)
  beacon.userData.beacon = true
  root.add(beacon)

  // 钟面
  const face = new THREE.Mesh(
    new THREE.CircleGeometry(2.4, 32),
    makeToon(0xfff8e7, GOLD, 0.35)
  )
  face.position.set(0, 14, -16.2)
  root.add(face)

  const handH = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 1.8, 0.08),
    makeToon(0x2e1a4d)
  )
  handH.position.set(0, 14.6, -16.1)
  handH.userData.clockHand = true
  handH.userData.handType = 'hour'
  root.add(handH)

  const handM = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 2.4, 0.08),
    makeToon(0x5b3d99)
  )
  handM.position.set(0, 14.9, -16.05)
  handM.userData.clockHand = true
  handM.userData.handType = 'minute'
  root.add(handM)
}

function addScnCore(root: THREE.Group, colliders: THREE.Box3[]) {
  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(3, 3.5, 0.8, 14),
    makeToon(0x312e81, PURPLE_DARK, 0.15)
  )
  platform.position.set(-10, 0.4, -8)
  root.add(platform)

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(1.4, 16, 16),
    makeToon(0x818cf8, 0x6366f1, 0.45)
  )
  core.position.set(-10, 1.8, -8)
  core.userData.scnPulse = true
  root.add(core)
  colliders.push(new THREE.Box3().setFromObject(core))

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(2, 0.08, 8, 32),
    makeToon(0xa5b4fc, 0x818cf8, 0.5)
  )
  halo.rotation.x = Math.PI / 2
  halo.position.set(-10, 1.8, -8)
  halo.userData.scnRing = true
  root.add(halo)
}

function addPinealGland(root: THREE.Group, colliders: THREE.Box3[]) {
  const gland = new THREE.Mesh(
    new THREE.ConeGeometry(1.2, 2.4, 8),
    makeToon(PURPLE, PURPLE_DARK, 0.35)
  )
  gland.position.set(10, 2.2, -10)
  gland.rotation.z = 0.3
  gland.castShadow = true
  root.add(gland)
  colliders.push(new THREE.Box3().setFromObject(gland))

  for (let i = 0; i < 4; i++) {
    const drop = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 8, 8),
      makeToon(0xc4b5fd, 0xa78bfa, 0.4)
    )
    drop.position.set(10 + (i - 1.5) * 0.3, 3.5 - i * 0.4, -10)
    drop.userData.melatoninDrop = true
    drop.userData.dropPhase = i
    root.add(drop)
  }
}

function addDayNightPath(root: THREE.Group) {
  const dayArc = new THREE.Mesh(
    new THREE.TorusGeometry(12, 0.15, 8, 32, Math.PI),
    makeToon(GOLD, GOLD, 0.35)
  )
  dayArc.rotation.x = Math.PI / 2
  dayArc.rotation.z = Math.PI
  dayArc.position.set(0, 0.1, 0)
  root.add(dayArc)

  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(1.2, 16, 16),
    makeToon(GOLD, 0xfbbf24, 0.5)
  )
  sun.position.set(-10, 2, 0)
  sun.userData.orbitBody = true
  sun.userData.orbitRadius = 10
  sun.userData.orbitPhase = 0
  root.add(sun)

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(1, 16, 16),
    makeToon(0xe9d5ff, 0xc4b5fd, 0.4)
  )
  moon.position.set(10, 2, 0)
  moon.userData.orbitBody = true
  moon.userData.orbitRadius = 10
  moon.userData.orbitPhase = Math.PI
  root.add(moon)
}

function addBlueLightZone(root: THREE.Group) {
  const zone = new THREE.Group()
  zone.position.set(14, 0, 6)

  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 1.4, 0.15),
    new THREE.MeshBasicMaterial({ color: 0x60a5fa, emissive: 0x3b82f6, emissiveIntensity: 0.8 })
  )
  screen.position.set(0, 1.2, 0)
  zone.add(screen)

  const glare = new THREE.Mesh(
    new THREE.SphereGeometry(3, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.08, depthWrite: false })
  )
  glare.position.set(0, 1.2, 0)
  zone.add(glare)

  const bed = new THREE.Mesh(
    new THREE.BoxGeometry(3, 0.5, 4),
    makeToon(0x4c2a7a, PURPLE_DARK, 0.1)
  )
  bed.position.set(-2, 0.25, 0)
  zone.add(bed)

  root.add(zone)
}

function addSleepBeds(root: THREE.Group) {
  for (let i = 0; i < 3; i++) {
    const bed = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.4, 3.5),
      makeToon(0x5b3d99, PURPLE_DARK, 0.1)
    )
    bed.position.set(-12 + i * 5, 0.2, 10)
    root.add(bed)

    const pillow = new THREE.Mesh(
      new THREE.BoxGeometry(1, 0.25, 0.8),
      makeToon(0xe9d5ff, PURPLE, 0.15)
    )
    pillow.position.set(-12 + i * 5, 0.55, 11.2)
    root.add(pillow)
  }
}

function addStarField(root: THREE.Group) {
  for (let i = 0; i < 40; i++) {
    const star = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 6, 6),
      makeToon(0xffffff, GOLD, 0.6)
    )
    const a = Math.random() * Math.PI * 2
    const r = 8 + Math.random() * 24
    star.position.set(Math.cos(a) * r, 6 + Math.random() * 12, Math.sin(a) * r)
    star.userData.star = true
    star.userData.starPhase = i
    root.add(star)
  }
}

function buildMelatoninParticles(root: THREE.Group): THREE.Points {
  const count = 160
  const pos = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    pos[i * 3] = 8 + Math.random() * 6
    pos[i * 3 + 1] = 1 + Math.random() * 5
    pos[i * 3 + 2] = -14 + Math.random() * 6
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const pts = new THREE.Points(
    geo,
    new THREE.PointsMaterial({ color: 0xc4b5fd, size: 0.18, transparent: true, opacity: 0.7 })
  )
  pts.userData.melatoninParticles = true
  root.add(pts)
  return pts
}

function buildClockAnimate(root: THREE.Group, melatoninPts: THREE.Points): (elapsed: number) => void {
  const hands: THREE.Mesh[] = []
  const stars: THREE.Mesh[] = []
  const orbits: THREE.Mesh[] = []
  const drops: THREE.Mesh[] = []
  const beacons: THREE.PointLight[] = []
  const scnCores: THREE.Mesh[] = []
  const scnRings: THREE.Mesh[] = []

  root.traverse((obj) => {
    if (obj.userData.clockHand) hands.push(obj as THREE.Mesh)
    if (obj.userData.star) stars.push(obj as THREE.Mesh)
    if (obj.userData.orbitBody) orbits.push(obj as THREE.Mesh)
    if (obj.userData.melatoninDrop) drops.push(obj as THREE.Mesh)
    if (obj.userData.beacon) beacons.push(obj as THREE.PointLight)
    if (obj.userData.scnPulse) scnCores.push(obj as THREE.Mesh)
    if (obj.userData.scnRing) scnRings.push(obj as THREE.Mesh)
  })

  return (elapsed: number) => {
    const clock = getWorldModifiers().clock

    hands.forEach((h) => {
      const type = h.userData.handType as string
      h.rotation.z = type === 'hour' ? -elapsed * 0.15 * clock.handSpeed : -elapsed * 0.6 * clock.handSpeed
    })

    stars.forEach((s) => {
      const phase = s.userData.starPhase as number
      const scale = 0.8 + Math.sin(elapsed * 3 + phase) * 0.4 * clock.beaconMul
      s.scale.setScalar(scale)
    })

    orbits.forEach((body) => {
      const r = body.userData.orbitRadius as number
      const phase = body.userData.orbitPhase as number
      const t = elapsed * 0.12 * clock.handSpeed + phase
      body.position.x = Math.cos(t) * r
      body.position.z = Math.sin(t) * r
      body.position.y = 2 + Math.sin(t) * 1.5
    })

    drops.forEach((d) => {
      const phase = d.userData.dropPhase as number
      d.position.y = 3.2 - ((elapsed * 0.5 * clock.dropRate + phase) % 2)
    })

    beacons.forEach((light) => {
      light.intensity = (2.2 + Math.sin(elapsed * 1.8) * 0.9) * clock.beaconMul
    })

    scnCores.forEach((c) => {
      const s = 1 + Math.sin(elapsed * 2) * 0.08 * clock.beaconMul
      c.scale.setScalar(s)
    })
    scnRings.forEach((r) => {
      r.rotation.z = elapsed * 0.3 * clock.handSpeed
    })

    const attr = melatoninPts.geometry.attributes.position
    for (let i = 0; i < attr.count; i++) {
      let y = attr.getY(i) + 0.01 * clock.dropRate
      if (y > 8) y = 1
      attr.setY(i, y)
    }
    attr.needsUpdate = true
  }
}

function buildClockLandmarks(): LandmarkDef[] {
  return [
    {
      id: 'scn',
      name: '节律中枢',
      scientificName: 'SCN 视交叉上核',
      position: new THREE.Vector3(-10, 0, -8),
      greet: '【解剖部位】位于下丘脑双侧的视交叉上核（SCN），是人体生物钟的「主时钟」。',
      lines: [
        '【人体作用】接收视网膜光照信号，协调全身 24 小时节律，调控睡眠-觉醒、激素分泌与体温周期。',
        '【与防癌相关】节律紊乱会影响 DNA 修复与免疫节律；轮班工作者部分癌症风险升高，与节律失调有关。',
        '【权威参考】诺贝尔生理学或医学奖（2017）昼夜节律研究；IARC 轮班工作分类'
      ]
    },
    {
      id: 'pineal',
      name: '松果体塔',
      scientificName: 'Pineal gland 松果体',
      position: new THREE.Vector3(10, 0, -10),
      greet: '【解剖部位】位于大脑深处的小腺体，因形似松果而得名。',
      lines: [
        '【人体作用】夜间分泌褪黑素（melatonin），促进睡意，抑制褪黑素分泌与光照密切相关。',
        '【与防癌相关】褪黑素具有抗氧化、调节免疫节律的作用；夜间强光（尤其蓝光）会抑制分泌，影响睡眠质量。',
        '【权威参考】睡眠医学教材；中华神经科杂志昼夜节律相关共识'
      ]
    },
    {
      id: 'circadian',
      name: '昼夜轨道',
      scientificName: 'Circadian rhythm 昼夜节律',
      position: new THREE.Vector3(0, 0, 0),
      greet: '【生理概念】约 24 小时一轮的身体节律，由 SCN 主时钟同步全身「外周时钟」。',
      lines: [
        '【人体作用】协调睡眠、觉醒、代谢、激素、细胞修复等多种生理过程，形成可预测的「体内时间表」。',
        '【与防癌相关】长期熬夜、跨时区旅行、不规律作息会打乱节律，与多种慢性病及癌症风险升高相关。',
        '【权威参考】WHO 慢性病防控；国家癌症中心 · 生活方式与癌症预防'
      ]
    },
    {
      id: 'dna_repair',
      name: '睡眠修复站',
      scientificName: 'DNA repair during sleep',
      position: new THREE.Vector3(-12, 0, 10),
      greet: '【生理机制】深度睡眠阶段，身体加速蛋白质合成与 DNA 损伤修复，清除代谢废物。',
      lines: [
        '【人体作用】生长激素分泌高峰、脑脊液「冲洗」代谢产物（胶质淋巴系统），恢复神经与免疫机能。',
        '【与防癌相关】睡眠不足会削弱 DNA 修复能力与免疫监视；成人建议每晚 7–9 小时睡眠（美国睡眠医学会）。',
        '【权威参考】Nature Reviews Cancer；中国睡眠研究会推荐'
      ]
    },
    {
      id: 'blue_light',
      name: '蓝光干扰区',
      scientificName: 'Blue light exposure 蓝光暴露',
      position: new THREE.Vector3(14, 0, 6),
      greet: '【对应现实】手机、电脑屏幕发出的短波长蓝光，夜间使用会抑制褪黑素分泌。',
      lines: [
        '【人体作用】白天蓝光有助于维持清醒与节律；但睡前 1–2 小时接触会「欺骗」大脑以为仍是白天。',
        '【与防癌相关】睡眠质量下降间接影响免疫与 DNA 修复；建议睡前调暗屏幕、使用夜间模式。',
        '【权威参考】美国睡眠医学会睡前卫生建议；WHO 健康睡眠科普'
      ]
    },
    {
      id: 'melatonin',
      name: '褪黑素流',
      scientificName: 'Melatonin 褪黑素',
      position: new THREE.Vector3(10, 0, -6),
      greet: '【化学物质】由松果体在暗环境下分泌的吲哚类激素，俗称「脑中的安眠药」。',
      lines: [
        '【人体作用】诱导睡意、降低体温与警觉性，调节免疫与抗氧化系统。',
        '【与防癌相关】褪黑素本身不是抗癌药；作为节律信号，其正常分泌有助于维持修复窗口。保健品需遵医嘱，不自行滥用。',
        '【权威参考】国家药监局保健品警示；睡眠医学临床指南'
      ]
    }
  ]
}

export function createClockZone(): ZoneContent {
  const root = new THREE.Group()
  const colliders: THREE.Box3[] = []
  const interiorZones: InteriorZone[] = []
  const landmarks = buildClockLandmarks()

  buildCircularGround(root, RADIUS, 0x2e1a4d, 0x4c2a7a, PURPLE)
  buildBoundaryWalls(root, colliders, RADIUS, 0x5b3d99, 16)
  scatterMicroProps(root, RADIUS, 50, [PURPLE, GOLD, 0xe9d5ff, 0x818cf8])

  addDayNightPath(root)
  addLighthouseHall(root, colliders, interiorZones)
  addLighthouseTower(root, colliders)
  addScnCore(root, colliders)
  addPinealGland(root, colliders)
  addBlueLightZone(root)
  addSleepBeds(root)
  addStarField(root)

  addCapillary(root, new THREE.Vector3(-10, 2, -8), new THREE.Vector3(0, 10, -18), 0.2, 0x818cf8)
  addCapillary(root, new THREE.Vector3(10, 2, -10), new THREE.Vector3(0, 12, -18), 0.18, PURPLE)

  addCell(root, -4, 1.4, 4, 1.4, PURPLE, 0xe9d5ff, 0.6)
  addCell(root, 5, 1.3, -2, 1.3, GOLD, 0xfde68a, 1.1)

  landmarks.forEach((lm) => addLandmarkKiosk(root, lm, PURPLE, colliders, interiorZones))

  const returnPortal = {
    target: 'hub' as const,
    label: '返回骨髓广场',
    sub: '回程传送',
    color: 0xffd166,
    position: new THREE.Vector3(0, 0, 16)
  }
  const portalMeshes = [addPortalMesh(root, returnPortal, 1.1)]

  const npcs: NpcDef[] = [
    {
      id: 'pineal_keeper',
      name: '松果体守夜人',
      emoji: '🌙',
      position: new THREE.Vector3(8, 0, -8),
      role: 'pineal',
      greet: '夜深了……我是松果体的化身，负责在黑暗中释放褪黑素。',
      lines: [
        '光线是我的开关：白天几乎不工作，日落后才开始分泌。',
        '走向发光的松果体塔，你能看到紫色褪黑素液滴缓缓落下。',
        '睡前少看屏幕，就是在给我「下班」的机会。'
      ]
    },
    {
      id: 'rhythm_dispatcher',
      name: '昼夜节律调度员',
      emoji: '⏰',
      position: new THREE.Vector3(-2, 0, 2),
      role: 'rhythm',
      greet: '我负责协调全身 24 小时节律，总部在左侧的 SCN 节律中枢。',
      lines: [
        '地上金色弧线是昼夜轨道——太阳与月亮在此循环，象征觉醒与睡眠。',
        '长期熬夜等于让全城时钟错乱，DNA 修复队找不到上班时间。',
        '固定作息、规律光照，是重置节律最简单的方法。'
      ]
    },
    {
      id: 'sleep_coach',
      name: '睡眠卫生导师',
      emoji: '💤',
      position: new THREE.Vector3(-10, 0, 10),
      role: 'sleep',
      greet: '欢迎来到睡眠修复站！充足睡眠是身体最好的「夜间维修厂」。',
      lines: [
        '深度睡眠时，大脑会加速清除代谢废物，免疫系统也会重新整编。',
        '成人每晚 7–9 小时是多数人的推荐区间，但以睡醒后精神为准。',
        '右侧蓝光区展示了睡前刷手机的危害——尽量在睡前一小时远离屏幕。'
      ]
    }
  ]
  npcs.forEach((n) => addNpcMesh(root, n, PURPLE, 0xe9d5ff))

  const ambientPts = buildParticles(root, RADIUS, 0xe9d5ff, 250)
  const melatoninPts = buildMelatoninParticles(root)
  const customAnimate = buildClockAnimate(root, melatoninPts)

  return {
    id: 'clock',
    label: '作息灯塔',
    sub: '神经内分泌 · 昼夜节律',
    root,
    colliders,
    npcs,
    landmarks,
    interiorZones,
    portals: [returnPortal],
    bobMeshes: collectBobMeshes(root),
    particles: ambientPts,
    portalMeshes,
    signBoards: collectSignBoards(root),
    spawn: new THREE.Vector3(0, 1.7, 10),
    boundaryRadius: RADIUS,
    atmosphere: {
      background: 0x08041a,
      fog: 0x2e1a4d,
      fogDensity: 0.03,
      hemiSky: 0xc4b5fd,
      hemiGround: 0x12082a,
      sun: 0xffd166,
      rim: PURPLE
    },
    customAnimate
  }
}
