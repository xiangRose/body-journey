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
import { addHeartTerminal } from '../organBuildings'
import { scatterMicroProps } from '../visualKit'
import type { InteriorZone, LandmarkDef, NpcDef, ZoneContent } from '../types'
import { getWorldModifiers } from '../worldState/worldStateStore'

const RADIUS = 36
const ARTERY = 0xff4d6d
const VEIN = 0x6366f1
const ARTERY_DARK = 0xdc2626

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
    makeToon(0xffccd5, color, 0.2)
  )
  post.position.copy(lm.position)
  post.position.y = 0.55
  root.add(post)
}

function addArteryHighway(root: THREE.Group) {
  const segments = [
    { x: 0, z: 8, len: 14 },
    { x: 0, z: -4, len: 18 },
    { x: 0, z: -18, len: 10 }
  ]
  segments.forEach(({ x, z, len }) => {
    const tube = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.6, len, 16, 1, true),
      makeToon(ARTERY, ARTERY_DARK, 0.28)
    )
    tube.rotation.x = Math.PI / 2
    tube.position.set(x, 2.8, z)
    tube.castShadow = true
    root.add(tube)

    const inner = new THREE.Mesh(
      new THREE.CylinderGeometry(1.9, 2.3, len - 0.2, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xff8fa3, transparent: true, opacity: 0.25, side: THREE.DoubleSide })
    )
    inner.rotation.copy(tube.rotation)
    inner.position.copy(tube.position)
    root.add(inner)
  })
}

function addVeinReturn(root: THREE.Group) {
  const vein = new THREE.Mesh(
    new THREE.CylinderGeometry(1.6, 2, 28, 14, 1, true),
    makeToon(VEIN, 0x4f46e5, 0.22)
  )
  vein.rotation.x = Math.PI / 2
  vein.position.set(6, 2.2, -4)
  vein.castShadow = true
  root.add(vein)
}

function addCapillaryBed(root: THREE.Group) {
  const origin = new THREE.Vector3(-14, 1.5, -2)
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 4; j++) {
      const a = new THREE.Vector3(-16 + i * 2.2, 1.2 + (j % 2) * 0.4, -6 + j * 2.5)
      const b = new THREE.Vector3(-12 + i * 2, 1.4 + (j % 2) * 0.3, -4 + j * 2.2)
      addCapillary(root, a, b, 0.14, 0xfda4af)
    }
  }
  addCapillary(root, origin, new THREE.Vector3(-8, 1.6, 0), 0.35, ARTERY)
}

function addHeartStation(root: THREE.Group) {
  const heart = new THREE.Group()
  heart.position.set(0, 4, -24)

  const lobeL = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 16, 14),
    makeToon(ARTERY, ARTERY_DARK, 0.35)
  )
  lobeL.position.set(-1.4, 0, 0)
  lobeL.scale.set(1, 0.9, 0.85)
  heart.add(lobeL)

  const lobeR = lobeL.clone()
  lobeR.position.x = 1.4
  heart.add(lobeR)

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(2.5, 3, 1.5, 12),
    makeToon(0x9f1239, ARTERY_DARK, 0.15)
  )
  base.position.y = -2
  heart.add(base)

  heart.userData.heartPump = true
  root.add(heart)
}

function addInflammationZone(root: THREE.Group) {
  const zone = new THREE.Group()
  zone.position.set(3, 2.5, -10)

  for (let i = 0; i < 5; i++) {
    const plaque = new THREE.Mesh(
      new THREE.SphereGeometry(0.5 + i * 0.15, 10, 10),
      makeToon(0xfbbf24, 0xf59e0b, 0.25)
    )
    plaque.position.set(i * 0.4, i * 0.2, (i % 2) * 0.3)
    plaque.userData.plaque = true
    zone.add(plaque)
  }

  const haze = new THREE.Mesh(
    new THREE.SphereGeometry(3.5, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.1, depthWrite: false })
  )
  haze.userData.inflamHaze = true
  zone.add(haze)
  root.add(zone)
}

function addFlowLaneMarkers(root: THREE.Group) {
  for (let z = 6; z > -22; z -= 4) {
    const arrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.35, 0.9, 6),
      makeToon(0xff8fa3, ARTERY, 0.3)
    )
    arrow.rotation.x = Math.PI / 2
    arrow.position.set(-1.2, 2.8, z)
    arrow.userData.flowArrow = true
    root.add(arrow)
  }
}

function buildFlowParticles(root: THREE.Group): THREE.Points {
  const count = 120
  const pos = new Float32Array(count * 3)
  const speeds = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 1.5
    pos[i * 3 + 1] = 2.2 + Math.random() * 1.2
    pos[i * 3 + 2] = 8 - Math.random() * 30
    speeds[i] = 0.8 + Math.random() * 1.2
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('speed', new THREE.BufferAttribute(speeds, 1))
  const pts = new THREE.Points(
    geo,
    new THREE.PointsMaterial({ color: 0xff6b6b, size: 0.2, transparent: true, opacity: 0.85 })
  )
  pts.userData.flowParticles = true
  root.add(pts)
  return pts
}

function buildVesselAnimate(root: THREE.Group, flowPts: THREE.Points): (elapsed: number) => void {
  const hearts: THREE.Group[] = []
  const plaques: THREE.Mesh[] = []
  root.traverse((obj) => {
    if (obj.userData.heartPump) hearts.push(obj as THREE.Group)
    if (obj.userData.plaque) plaques.push(obj as THREE.Mesh)
  })

  return (elapsed: number) => {
    const flowMul = getWorldModifiers().vessel.flowSpeed
    const heartMul = getWorldModifiers().vessel.heartRate

    hearts.forEach((h) => {
      const s = 1 + Math.sin(elapsed * 2.8 * heartMul) * 0.06
      h.scale.set(s, s, s)
    })
    plaques.forEach((p, i) => {
      p.scale.setScalar(1 + Math.sin(elapsed * 1.5 + i) * 0.05)
    })

    const attr = flowPts.geometry.attributes.position
    const speeds = flowPts.geometry.attributes.speed
    for (let i = 0; i < attr.count; i++) {
      let z = attr.getZ(i) - speeds.getX(i) * 0.08 * flowMul
      if (z < -26) z = 8
      attr.setZ(i, z)
    }
    attr.needsUpdate = true
  }
}

function buildVesselLandmarks(): LandmarkDef[] {
  return [
    {
      id: 'artery',
      name: '动脉高速',
      scientificName: 'Artery 动脉',
      position: new THREE.Vector3(-2, 0, 0),
      greet: '【解剖部位】动脉将富含氧气的血液从心脏输送到全身组织，管壁厚、弹性大。',
      lines: [
        '【人体作用】维持组织灌注与氧供；大动脉壁含平滑肌，可调节血流与血压。',
        '【与防癌相关】高血压、肥胖等可损伤血管内皮，促慢性炎症，与多种慢性病及癌症风险相关。',
        '【权威参考】中国高血压防治指南；国家癌症中心 · 慢性病与癌症防控科普'
      ]
    },
    {
      id: 'vein',
      name: '静脉回廊',
      scientificName: 'Vein 静脉',
      position: new THREE.Vector3(6, 0, -2),
      greet: '【解剖部位】静脉将代谢后的血液送回心脏，管壁较薄，多数有静脉瓣防止倒流。',
      lines: [
        '【人体作用】回流二氧化碳与代谢废物；部分静脉参与营养吸收（如门静脉系统）。',
        '【与防癌相关】静脉系统本身少原发肿瘤，但它是肿瘤血行转移的通道之一，规范治疗与随访很重要。',
        '【权威参考】肿瘤学教材转移章节；NCCN 患者教育资料'
      ]
    },
    {
      id: 'capillary',
      name: '毛细血管网',
      scientificName: 'Capillary 毛细血管',
      position: new THREE.Vector3(-14, 0, -2),
      greet: '【解剖部位】微血管，管径仅约 8–10 μm，连接动脉与静脉，遍布各组织。',
      lines: [
        '【人体作用】物质交换场所：氧气、营养进入组织，二氧化碳与废物进入血液。',
        '【与防癌相关】新生血管（血管生成）与肿瘤生长、转移有关，是肿瘤研究的重要方向。',
        '【权威参考】生理学教材微循环章节；Nature Reviews Cancer 血管生成综述'
      ]
    },
    {
      id: 'endothelium',
      name: '内皮屏障',
      scientificName: 'Endothelium 血管内皮',
      position: new THREE.Vector3(0, 0, -8),
      greet: '【解剖部位】覆盖血管内壁的单层扁平上皮细胞，是血液与组织间的界面。',
      lines: [
        '【人体作用】维持血管通透性、抗凝血、调节血管舒张收缩，是血管健康的「保护层」。',
        '【与防癌相关】吸烟、高糖高脂、高血压可损伤内皮，诱发慢性炎症——全身炎症水平升高与多种癌症风险相关。',
        '【权威参考】WHO 慢性病防控；中华医学会心血管病学分会科普'
      ]
    },
    {
      id: 'inflammation',
      name: '炎症雾霾区',
      scientificName: 'Chronic inflammation 慢性炎症',
      position: new THREE.Vector3(3, 0, -10),
      greet: '【对应现实】血管内皮损伤后脂质沉积、免疫细胞浸润形成的慢性炎症状态（如动脉粥样硬化）。',
      lines: [
        '【人体作用】本是修复反应，但长期持续会成为「沉默的火焰」，影响全身代谢与免疫。',
        '【与防癌相关】肥胖相关慢性炎症被 WHO/IARC 关注；控体重、少糖脂、多运动可降低炎症标志物（如 CRP）。',
        '【权威参考】WHO；柳叶刀公共卫生研究；国家癌症中心 · 生活方式与癌症预防'
      ]
    }
  ]
}

export function createVesselZone(): ZoneContent {
  const root = new THREE.Group()
  const colliders: THREE.Box3[] = []
  const interiorZones: InteriorZone[] = []
  const landmarks = buildVesselLandmarks()

  buildCircularGround(root, RADIUS, 0x4a1525, 0x6b1d35, ARTERY)
  buildBoundaryWalls(root, colliders, RADIUS, 0x7f1d3a, 16)
  scatterMicroProps(root, RADIUS, 55, [ARTERY, VEIN, 0xfda4af, 0xfbbf24])

  addArteryHighway(root)
  addVeinReturn(root)
  addCapillaryBed(root)
  addHeartStation(root)
  addHeartTerminal(root, colliders, interiorZones)
  addInflammationZone(root)
  addFlowLaneMarkers(root)

  addCell(root, -10, 1.3, 6, 1.4, ARTERY, 0xff8fa3, 0.5)
  addCell(root, 10, 1.2, 4, 1.3, VEIN, 0xa5b4fc, 1)
  addCell(root, -6, 1.5, -14, 1.5, 0xfda4af, 0xfecdd3, 1.4)

  landmarks.forEach((lm) => addLandmarkKiosk(root, lm, ARTERY, colliders, interiorZones))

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
      id: 'rbc_courier',
      name: '红细胞快递员',
      emoji: '🔴',
      position: new THREE.Vector3(-1, 0, 5),
      role: 'rbc',
      greet: '嗨！我在动脉高速运送氧气，一刻不停！',
      lines: [
        '动脉里的血液是含氧的，呈鲜红色；静脉回心脏时氧气少，颜色偏暗。',
        '沿着地面红色管道往北走，尽头是「心脏泵站」——全身循环的起点。',
        '如果血管壁长出炎症雾霾，我们跑起来可就费劲了。'
      ]
    },
    {
      id: 'endothelial_guard',
      name: '内皮细胞守卫',
      emoji: '🛡️',
      position: new THREE.Vector3(0, 0, -7),
      role: 'endothelial',
      greet: '我贴在血管内壁，是血液与组织之间的最后一道屏障。',
      lines: [
        '高糖、高脂、烟草都会划伤我们，让「炎症雾霾」趁虚而入。',
        '控制血压、体重和饮食，是在保护整条血管高速。',
        '走近黄色斑块区，按 E 了解慢性炎症与癌症风险的关系。'
      ]
    },
    {
      id: 'inflam_messenger',
      name: '炎症调节者',
      emoji: '🔥',
      position: new THREE.Vector3(5, 0, -9),
      role: 'inflam',
      greet: '我不是敌人——短期炎症是修复；但长期不散就麻烦了。',
      lines: [
        '这里的黄色颗粒象征血管壁上的脂质沉积与慢性免疫浸润。',
        '规律运动能降低全身炎症水平，这是有大量流行病学证据的。',
        '改变生活方式，就是在帮血管「清淤」。'
      ]
    }
  ]
  npcs.forEach((n) => addNpcMesh(root, n, ARTERY, 0xff8fa3))

  const ambientPts = buildParticles(root, RADIUS, 0xff8fa3, 220)
  const flowPts = buildFlowParticles(root)
  const customAnimate = buildVesselAnimate(root, flowPts)

  return {
    id: 'vessel',
    label: '血管高速',
    sub: '循环系统 · 血管网络',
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
      background: 0x1a0810,
      fog: 0x5c1a2e,
      fogDensity: 0.032,
      hemiSky: 0xff8fa3,
      hemiGround: 0x2a0a14,
      sun: 0xff6b6b,
      rim: ARTERY
    },
    customAnimate
  }
}
