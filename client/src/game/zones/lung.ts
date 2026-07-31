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
import { addAlveoliPalace } from '../organBuildings'
import { scatterMicroProps } from '../visualKit'
import type { InteriorZone, LandmarkDef, NpcDef, ZoneContent } from '../types'
import { getWorldModifiers } from '../worldState/worldStateStore'

const RADIUS = 36

function addAlveoliCluster(
  root: THREE.Group,
  cx: number,
  cz: number,
  count: number,
  baseR: number,
  tint: number
) {
  const group = new THREE.Group()
  group.position.set(cx, 0, cz)
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2
    const r = baseR * (0.4 + (i % 3) * 0.25)
    const y = 1.2 + (i % 4) * 0.9
  const sac = new THREE.Mesh(
      new THREE.SphereGeometry(0.55 + (i % 3) * 0.2, 12, 12),
      makeToon(tint, tint, 0.18)
    )
    sac.position.set(Math.cos(a) * r, y, Math.sin(a) * r)
    sac.userData.bob = i * 0.4
    sac.userData.baseY = y
    sac.castShadow = true
    group.add(sac)
  }
  root.add(group)
}

function addBronchialTree(root: THREE.Group, colliders: THREE.Box3[]) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 2.2, 10, 12),
    makeToon(0x8a9bb5, 0x93c5fd, 0.15)
  )
  trunk.position.set(0, 5, -10)
  trunk.castShadow = true
  root.add(trunk)
  colliders.push(new THREE.Box3().setFromObject(trunk))

  const branches: Array<[number, number, number, number]> = [
    [0, 9, -10, -0.6],
    [0, 9, -10, 0.6],
    [0, 11, -10, 0],
    [-2, 8, -8, -0.4],
    [2, 8, -8, 0.4]
  ]
  branches.forEach(([x, y, z, tilt], i) => {
    const branch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.55, 5, 8),
      makeToon(0x93c5fd, 0x63b3ed, 0.2)
    )
    branch.position.set(x, y, z)
    branch.rotation.z = tilt
    branch.rotation.x = -0.5 + i * 0.1
    root.add(branch)
    addCapillary(
      root,
      new THREE.Vector3(x, y, z),
      new THREE.Vector3(x + tilt * 3, y + 2.5, z + 2),
      0.22,
      0x90cdf4
    )
  })
}

function addWatchTower(root: THREE.Group, colliders: THREE.Box3[]) {
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(3.5, 4.5, 2, 12),
    makeToon(0x6b7f99, 0x4a5568, 0.1)
  )
  base.position.set(0, 1, -20)
  base.castShadow = true
  root.add(base)
  colliders.push(new THREE.Box3().setFromObject(base))

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(1.8, 2.4, 14, 10),
    makeToon(0x8a9bb5, 0x93c5fd, 0.22)
  )
  shaft.position.set(0, 9, -20)
  shaft.castShadow = true
  root.add(shaft)
  colliders.push(new THREE.Box3().setFromObject(shaft))

  const balcony = new THREE.Mesh(
    new THREE.TorusGeometry(2.8, 0.35, 8, 20),
    makeToon(0xb0c4de, 0x93c5fd, 0.25)
  )
  balcony.rotation.x = Math.PI / 2
  balcony.position.set(0, 15.5, -20)
  root.add(balcony)

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    makeToon(0x63b3ed, 0x93c5fd, 0.35)
  )
  dome.position.set(0, 16, -20)
  root.add(dome)

  const beacon = new THREE.PointLight(0x93c5fd, 2.5, 22)
  beacon.position.set(0, 17.5, -20)
  beacon.userData.beacon = true
  root.add(beacon)
}

function addCiliaRow(root: THREE.Group, x0: number, z0: number, x1: number, z1: number, count: number) {
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1)
    const x = x0 + (x1 - x0) * t
    const z = z0 + (z1 - z0) * t
    const cilia = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 1.4, 5),
      makeToon(0xb8d4f0, 0x93c5fd, 0.15)
    )
    cilia.position.set(x, 0.7, z)
    cilia.userData.cilia = true
    cilia.userData.ciliaPhase = i * 0.5
    root.add(cilia)
    const twin = cilia.clone()
    twin.position.set(x + 0.35, 0.65, z + 0.25)
    twin.userData.cilia = true
    twin.userData.ciliaPhase = i * 0.5 + 1
    root.add(twin)
  }
}

function addSmokeZone(root: THREE.Group) {
  const hazard = new THREE.Group()
  hazard.position.set(14, 0, -4)

  for (let i = 0; i < 4; i++) {
    const stack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.7, 2.5, 8),
      makeToon(0x4a5568, 0x2d3748, 0.05)
    )
    stack.position.set(i * 1.8 - 2.7, 1.25, 0)
    hazard.add(stack)
  }

  const warn = new THREE.Mesh(
    new THREE.BoxGeometry(3.5, 2, 0.3),
    makeToon(0x718096, 0xff6b6b, 0.2)
  )
  warn.position.set(0, 3.5, 0)
  hazard.add(warn)

  for (let i = 0; i < 5; i++) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(2.5 + i * 0.8, 12, 12),
      new THREE.MeshBasicMaterial({
        color: 0x8899aa,
        transparent: true,
        opacity: 0.1 + i * 0.03,
        depthWrite: false
      })
    )
    puff.position.set((i - 2) * 1.5, 3 + i * 1.2, (i % 2) * 1.5)
    puff.userData.smokePuff = true
    puff.userData.smokeBase = puff.position.clone()
    puff.userData.smokePhase = i * 1.3
    hazard.add(puff)
  }

  root.add(hazard)
}

function buildSmokeParticles(root: THREE.Group): THREE.Points {
  const count = 280
  const pos = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    pos[i * 3] = 8 + Math.random() * 18
    pos[i * 3 + 1] = 0.5 + Math.random() * 6
    pos[i * 3 + 2] = -12 + Math.random() * 14
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const pts = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      color: 0x94a3b8,
      size: 0.22,
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    })
  )
  pts.userData.smokeParticles = true
  root.add(pts)
  return pts
}

function buildLungAnimate(root: THREE.Group, smokePts: THREE.Points): (elapsed: number) => void {
  const smokes: THREE.Mesh[] = []
  const cilia: THREE.Mesh[] = []
  const beacons: THREE.PointLight[] = []

  root.traverse((obj) => {
    if (obj.userData.smokePuff) smokes.push(obj as THREE.Mesh)
    if (obj.userData.cilia) cilia.push(obj as THREE.Mesh)
    if (obj.userData.beacon) beacons.push(obj as THREE.PointLight)
  })

  return (elapsed: number) => {
    const lung = getWorldModifiers().lung

    smokes.forEach((puff) => {
      const base = puff.userData.smokeBase as THREE.Vector3
      const phase = puff.userData.smokePhase as number
      puff.position.x = base.x + Math.sin(elapsed * 0.4 * lung.smokeRate + phase) * 0.8
      puff.position.y = base.y + Math.sin(elapsed * 0.6 * lung.smokeRate + phase) * 0.5
      puff.scale.setScalar(1 + Math.sin(elapsed * 0.8 + phase) * 0.08)
    })

    cilia.forEach((c) => {
      const phase = c.userData.ciliaPhase as number
      c.rotation.x = Math.sin(elapsed * 3 * lung.ciliaSpeed + phase) * 0.35 - 0.1
    })

    beacons.forEach((light, i) => {
      light.intensity = (2 + Math.sin(elapsed * 2 + i) * 0.8) * lung.ciliaSpeed
    })

    const attr = smokePts.geometry.attributes.position
    for (let i = 0; i < attr.count; i++) {
      let y = attr.getY(i) + 0.012 * lung.smokeRate
      if (y > 9) y = 0.5
      attr.setY(i, y)
    }
    attr.needsUpdate = true
  }
}

export function createLungZone(): ZoneContent {
  const root = new THREE.Group()
  const colliders: THREE.Box3[] = []
  const interiorZones: InteriorZone[] = []

  buildCircularGround(root, RADIUS, 0x3d4f63, 0x5a6d82, 0x93c5fd)
  buildBoundaryWalls(root, colliders, RADIUS, 0x4a5f75, 18)
  scatterMicroProps(root, RADIUS, 55, [0x93c5fd, 0xbae6fd, 0x64748b, 0xffffff])

  // 主通道纤毛
  addCiliaRow(root, -3, 10, -3, -6, 10)
  addCiliaRow(root, 3, 10, 3, -6, 10)

  addBronchialTree(root, colliders)
  addWatchTower(root, colliders)

  // 左右肺泡群
  addAlveoliCluster(root, -14, -2, 14, 3.5, 0x90cdf4)
  addAlveoliCluster(root, 14, -2, 12, 3, 0x7dd3fc)
  addAlveoliCluster(root, -10, -16, 10, 2.8, 0xbee3f8)
  addAlveoliPalace(root, colliders, interiorZones)

  // 清洁区细胞
  addCell(root, -6, 1.4, 2, 1.6, 0x90cdf4, 0xbee3f8, 0.5)
  addCell(root, -9, 1.2, 5, 1.3, 0x63b3ed, 0x90cdf4, 1.1)
  addCell(root, 5, 1.5, 0, 1.8, 0x7dd3fc, 0xc4e0ff, 0.3)

  // 烟雾污染区
  addSmokeZone(root)
  addCell(root, 16, 1.3, -6, 1.4, 0x718096, 0xa0aec0, 2)

  // 气道连接
  addCapillary(root, new THREE.Vector3(0, 3, 4), new THREE.Vector3(0, 6, -8), 0.5, 0x90cdf4)
  addCapillary(root, new THREE.Vector3(-8, 2, 0), new THREE.Vector3(0, 5, -10), 0.35, 0x63b3ed)
  addCapillary(root, new THREE.Vector3(10, 2, -2), new THREE.Vector3(2, 6, -12), 0.35, 0x63b3ed)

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
      id: 'cilia_captain',
      name: '纤毛清扫队长',
      emoji: '🫁',
      position: new THREE.Vector3(-2, 0, 4),
      role: 'cilia',
      greet: '欢迎来到肺部哨塔！我们是气道里的纤毛清扫队。',
      lines: [
        '前方主塔负责监测空气质量。右侧烟雾区是烟草留下的污染——浓度越高，我们的清扫越吃力。',
        '左侧肺泡群是气体交换的「葡萄园」，保持清洁对全身供氧至关重要。',
        '记住：远离烟草，雾就会慢慢散去。'
      ]
    },
    {
      id: 'alveoli_sprite',
      name: '肺泡小精灵',
      emoji: '✨',
      position: new THREE.Vector3(-14, 0, -1),
      role: 'alveoli',
      greet: '嗨！我是肺泡小精灵，负责交换氧气～',
      lines: [
        '看到那些葡萄串一样的泡泡了吗？那就是肺泡，氧气从这里进入血液。',
        '烟雾颗粒会堵住我们的通道，让交换变得困难。',
        '多来清洁区呼吸，这里空气最好！'
      ]
    },
    {
      id: 'smoke_watcher',
      name: '雾霾信使',
      emoji: '🌫️',
      position: new THREE.Vector3(13, 0, -3),
      role: 'smoke',
      greet: '……咳咳，你闻到焦油味了吗？',
      lines: [
        '这片灰雾是吸烟和二手烟的残留。WHO 将烟草列为一类健康危害。',
        '但好消息是：戒烟后，纤毛会逐渐恢复清扫能力，肺功能也会改善。',
        '别在这里待太久，去哨塔高处看看风景吧。'
      ]
    }
  ]
  npcs.forEach((n) => addNpcMesh(root, n, 0x93c5fd, 0xbee3f8))

  const landmarks: LandmarkDef[] = [
    {
      id: 'bronchus',
      name: '支气管树',
      scientificName: 'Bronchus 支气管',
      position: new THREE.Vector3(0, 0, -10),
      greet: '【解剖部位】气管在肺门分为左、右主支气管，在肺内逐级分支，构成支气管树。',
      lines: [
        '【人体作用】输送空气至肺泡，黏膜分泌黏液、纤毛摆动清除异物。',
        '【与防癌相关】吸烟直接损伤支气管上皮，是肺癌最主要的可控危险因素。',
        '【权威参考】WHO《中国吸烟危害健康报告》；国家癌症中心肺癌筛查指南'
      ]
    },
    {
      id: 'alveoli',
      name: '肺泡群',
      scientificName: 'Alveolus 肺泡',
      position: new THREE.Vector3(-14, 0, -2),
      greet: '【解剖部位】肺泡是肺末端直径约 0.2 mm 的囊状结构，成人总数约 3–4 亿个。',
      lines: [
        '【人体作用】气体交换场所：氧气进入血液，二氧化碳排出，由薄层上皮与毛细血管完成。',
        '【与防癌相关】长期烟雾暴露会损害肺泡-毛细血管屏障，降低气体交换效率。',
        '【权威参考】组织学与生理学教材；WHO 呼吸系统健康科普'
      ]
    },
    {
      id: 'cilia',
      name: '纤毛清扫带',
      scientificName: 'Cilia 纤毛',
      position: new THREE.Vector3(0, 0, 2),
      greet: '【解剖部位】呼吸道上皮细胞表面的微细毛状结构，以协调摆动为「黏液-纤毛清除系统」。',
      lines: [
        '【人体作用】将黏液及黏附的灰尘、病原体向咽部运送并排出，保护深部气道。',
        '【与防癌相关】吸烟会抑制纤毛功能；戒烟后纤毛功能可逐步恢复，这是戒烟获益的生理基础之一。',
        '【权威参考】美国癌症协会戒烟获益数据；国家卫健委控烟健康教育'
      ]
    },
    {
      id: 'smoke_zone',
      name: '烟草污染区',
      scientificName: 'Tobacco smoke 烟草烟雾',
      position: new THREE.Vector3(14, 0, -4),
      greet: '【对应现实】烟草燃烧产生的焦油、尼古丁及多种致癌物（如苯并芘）形成的暴露环境。',
      lines: [
        '【人体作用】无生理功能，属于外源性毒物，损害呼吸道与肺泡上皮 DNA。',
        '【与防癌相关】烟草被 IARC 列为一级致癌物；戒烟在任何年龄都能降低肺癌等多种癌症风险。',
        '【权威参考】WHO/IARC；中国吸烟危害健康报告'
      ]
    }
  ]

  landmarks.forEach((lm) => addLandmarkKiosk(root, lm, 0x93c5fd, colliders, interiorZones))

  const ambientPts = buildParticles(root, RADIUS, 0xc4e0ff, 200)
  const smokePts = buildSmokeParticles(root)
  const customAnimate = buildLungAnimate(root, smokePts)

  return {
    id: 'lung',
    label: '肺部哨塔',
    sub: '雾塔·烟草',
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
      background: 0x141e2b,
      fog: 0x5a6d82,
      fogDensity: 0.042,
      hemiSky: 0xb8d4f0,
      hemiGround: 0x1e293b,
      sun: 0xc4d8f0,
      rim: 0x63b3ed
    },
    customAnimate
  }
}
