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
import { addMicrobiomeVillage, addVilliGreenhouse } from '../organBuildings'
import { scatterMicroProps } from '../visualKit'
import type { InteriorZone, LandmarkDef, NpcDef, ZoneContent } from '../types'
import { getWorldModifiers } from '../worldState/worldStateStore'

const RADIUS = 36
const GREEN = 0x4ade80
const GREEN_DARK = 0x16a34a
const SOIL = 0x3d5c3a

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
    makeToon(0xd9f99d, color, 0.2)
  )
  post.position.copy(lm.position)
  post.position.y = 0.55
  root.add(post)
}

function addVilliField(root: THREE.Group, cx: number, cz: number, rows: number, cols: number) {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const villus = new THREE.Mesh(
        new THREE.ConeGeometry(0.22, 1.6, 6),
        makeToon(0x86efac, GREEN, 0.18)
      )
      villus.position.set(cx + c * 0.9, 0.8, cz + r * 0.85)
      villus.userData.villiSway = true
      villus.userData.villiPhase = r * 0.6 + c * 0.4
      root.add(villus)
    }
  }
}

function addIntestinalLoop(root: THREE.Group, colliders: THREE.Box3[]) {
  const loop = new THREE.Mesh(
    new THREE.TorusGeometry(8, 1.8, 12, 32),
    makeToon(0x5fc27e, GREEN_DARK, 0.15)
  )
  loop.rotation.x = Math.PI / 2
  loop.position.set(0, 1.8, -6)
  loop.castShadow = true
  root.add(loop)
  colliders.push(new THREE.Box3().setFromObject(loop))

  const inner = new THREE.Mesh(
    new THREE.TorusGeometry(5.5, 1.2, 10, 28),
    makeToon(0x86efac, GREEN, 0.12)
  )
  inner.rotation.x = Math.PI / 2
  inner.position.set(0, 1.6, -6)
  root.add(inner)
}

function addMicrobiomeGarden(root: THREE.Group) {
  const colors = [0x4ade80, 0xfbbf24, 0xa78bfa, 0x38bdf8, 0xf472b6]
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2
    const r = 4 + (i % 4) * 1.2
    const color = colors[i % colors.length]
    const bug = new THREE.Mesh(
      new THREE.SphereGeometry(0.35 + (i % 3) * 0.12, 10, 10),
      makeToon(color, color, 0.25)
    )
    bug.position.set(14 + Math.cos(a) * r, 0.5 + (i % 3) * 0.3, -2 + Math.sin(a) * r)
    bug.userData.bob = i * 0.5
    bug.userData.baseY = bug.position.y
    root.add(bug)
  }

  const bed = new THREE.Mesh(
    new THREE.CylinderGeometry(6, 6.5, 0.4, 20),
    makeToon(SOIL, 0x2d4a32, 0.1)
  )
  bed.position.set(14, 0.2, -2)
  bed.receiveShadow = true
  root.add(bed)
}

function addFiberPlots(root: THREE.Group) {
  const plots: Array<[number, number, number]> = [
    [-12, 0, 8, 0x22c55e],
    [-8, 0, 10, 0x4ade80],
    [-10, 0, 12, 0x86efac]
  ]
  plots.forEach(([x, , z, color], i) => {
    const plot = new THREE.Mesh(
      new THREE.BoxGeometry(3, 0.3, 3),
      makeToon(0x5c4033, 0x3d2b1f, 0.05)
    )
    plot.position.set(x, 0.15, z)
    root.add(plot)

    for (let j = 0; j < 5; j++) {
      const veg = new THREE.Mesh(
        new THREE.ConeGeometry(0.25, 1.2 + (j % 2) * 0.4, 5),
        makeToon(color, GREEN_DARK, 0.2)
      )
      veg.position.set(x + (j - 2) * 0.5, 0.8, z + ((j % 3) - 1) * 0.5)
      veg.userData.villiSway = true
      veg.userData.villiPhase = i + j
      root.add(veg)
    }
  })
}

function addPeyersPatch(root: THREE.Group, colliders: THREE.Box3[]) {
  const patch = new THREE.Mesh(
    new THREE.SphereGeometry(1.8, 14, 12),
    makeToon(0x5eead4, 0x2dd4bf, 0.2)
  )
  patch.scale.set(1.6, 0.7, 1.2)
  patch.position.set(-6, 1.2, -4)
  patch.castShadow = true
  root.add(patch)
  colliders.push(new THREE.Box3().setFromObject(patch))
}

function addProcessedMeatZone(root: THREE.Group) {
  const zone = new THREE.Group()
  zone.position.set(-15, 0, -10)

  for (let i = 0; i < 4; i++) {
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 1, 1.4),
      makeToon(0x9ca3af, 0x6b7280, 0.08)
    )
    crate.position.set(i * 1.6 - 2.4, 0.5, 0)
    zone.add(crate)

    const label = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.5, 0.1),
      makeToon(0xf87171, 0xdc2626, 0.25)
    )
    label.position.set(i * 1.6 - 2.4, 1.2, 0.75)
    zone.add(label)
  }

  const haze = new THREE.Mesh(
    new THREE.SphereGeometry(4, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0x9ca3af, transparent: true, opacity: 0.08 })
  )
  haze.position.y = 2
  zone.add(haze)
  root.add(zone)
}

function addFermentCorner(root: THREE.Group) {
  for (let i = 0; i < 3; i++) {
    const jar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.55, 1.4, 10),
      makeToon(0xfde68a, 0xfbbf24, 0.15)
    )
    jar.position.set(8 + i * 1.2, 0.7, 10)
    root.add(jar)

    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 0.15, 10),
      makeToon(0xd97706, 0xb45309, 0.1)
    )
    lid.position.set(8 + i * 1.2, 1.45, 10)
    root.add(lid)
  }
}

function buildSporeParticles(root: THREE.Group): THREE.Points {
  const count = 200
  const pos = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const r = Math.random() * RADIUS * 0.85
    const t = Math.random() * Math.PI * 2
    pos[i * 3] = Math.cos(t) * r
    pos[i * 3 + 1] = 0.5 + Math.random() * 4
    pos[i * 3 + 2] = Math.sin(t) * r
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const pts = new THREE.Points(
    geo,
    new THREE.PointsMaterial({ color: 0xbbf7d0, size: 0.15, transparent: true, opacity: 0.6 })
  )
  pts.userData.sporeParticles = true
  root.add(pts)
  return pts
}

function buildGutAnimate(root: THREE.Group, spores: THREE.Points): (elapsed: number) => void {
  const villi: THREE.Mesh[] = []
  root.traverse((obj) => {
    if (obj.userData.villiSway) villi.push(obj as THREE.Mesh)
  })

  return (elapsed: number) => {
    const gut = getWorldModifiers().gut

    villi.forEach((v) => {
      const phase = v.userData.villiPhase as number
      v.rotation.x = Math.sin(elapsed * 2 * gut.villiSway + phase) * 0.12 - 0.05
      v.rotation.z = Math.cos(elapsed * 1.6 * gut.villiSway + phase) * 0.08
    })

    const attr = spores.geometry.attributes.position
    for (let i = 0; i < attr.count; i++) {
      let y = attr.getY(i) + (0.008 + Math.sin(elapsed + i) * 0.002) * gut.sporeRate
      if (y > 5) y = 0.5
      attr.setY(i, y)
    }
    attr.needsUpdate = true
  }
}

function buildGutLandmarks(): LandmarkDef[] {
  return [
    {
      id: 'small_intestine',
      name: '小肠田园',
      scientificName: 'Small intestine 小肠',
      position: new THREE.Vector3(-8, 0, -6),
      greet: '【解剖部位】小肠长约 5–7 米，分十二指肠、空肠、回肠，是消化吸收的主战场。',
      lines: [
        '【人体作用】消化酶分解食物，肠绒毛极大增加吸收面积，将营养送入血液。',
        '【与防癌相关】均衡饮食、充足膳食纤维有助于维持肠道健康；极端节食或营养不良会削弱黏膜屏障。',
        '【权威参考】中国居民膳食指南；国家癌症中心营养与癌症预防科普'
      ]
    },
    {
      id: 'large_intestine',
      name: '大肠林地',
      scientificName: 'Large intestine 大肠',
      position: new THREE.Vector3(12, 0, -4),
      greet: '【解剖部位】大肠包括盲肠、结肠、直肠，主要回收水分、形成粪便。',
      lines: [
        '【人体作用】容纳肠道菌群发酵残渣，吸收水分与电解质；直肠负责排便反射。',
        '【与防癌相关】结直肠癌筛查（肠镜）针对大肠；高危人群应按指南定期筛查。',
        '【权威参考】国家癌症中心结直肠癌筛查指南；WHO 癌症预防手册'
      ]
    },
    {
      id: 'microbiome',
      name: '菌群花园',
      scientificName: 'Gut microbiota 肠道菌群',
      position: new THREE.Vector3(14, 0, -2),
      greet: '【解剖部位】定植于肠道的约 1000 种微生物群落，以结肠密度最高。',
      lines: [
        '【人体作用】发酵膳食纤维产生短链脂肪酸（如丁酸），滋养肠上皮、抑制炎症。',
        '【与防癌相关】多样性的菌群与较低结直肠癌风险相关；抗生素滥用、高糖低纤饮食会破坏菌群。',
        '【权威参考】Nature Reviews Microbiology；中国营养学会益生菌/益生元共识'
      ]
    },
    {
      id: 'villi',
      name: '肠绒毛草甸',
      scientificName: 'Intestinal villus 肠绒毛',
      position: new THREE.Vector3(-10, 0, 6),
      greet: '【解剖部位】小肠黏膜向肠腔突出的指状突起，表面还有微绒毛，大大扩展吸收面积。',
      lines: [
        '【人体作用】增加表面积达 200–300 平方米，是营养进入体内的关键结构。',
        '【与防癌相关】酒精、某些药物或严重感染可损伤绒毛；长期健康饮食有助于维持黏膜完整。',
        '【权威参考】组织学教材；消化系统疾病诊疗规范'
      ]
    },
    {
      id: 'galt',
      name: '黏膜免疫绿洲',
      scientificName: 'GALT 肠道相关淋巴组织',
      position: new THREE.Vector3(-6, 0, -4),
      greet: '【解剖部位】包括派尔斑、肠系膜淋巴结等，是肠道黏膜免疫的核心。',
      lines: [
        '【人体作用】分辨食物抗原与病原体，分泌 IgA 抗体，防止有害菌定植。',
        '【与防癌相关】慢性肠道炎症（如长期未控制的炎症性肠病）会增加部分肠道肿瘤风险，需规范随访。',
        '【权威参考】CSCO 结直肠癌诊疗指南；中华消化杂志相关共识'
      ]
    },
    {
      id: 'processed_meat',
      name: '加工肉警示区',
      scientificName: 'Processed meat 加工肉类',
      position: new THREE.Vector3(-15, 0, -10),
      greet: '【对应现实】培根、香肠、火腿等经腌制、熏制、发酵处理的肉类。',
      lines: [
        '【人体作用】无生理功能，含亚硝胺等潜在致癌物前体。',
        '【与防癌相关】WHO/IARC 将加工肉类列为 **1 类致癌物**（对人类的致癌证据充分），与结直肠癌风险升高相关。',
        '【权威参考】WHO/IARC Group 1 分类；国家癌症中心 · 防癌饮食建议'
      ]
    }
  ]
}

export function createGutZone(): ZoneContent {
  const root = new THREE.Group()
  const colliders: THREE.Box3[] = []
  const interiorZones: InteriorZone[] = []
  const landmarks = buildGutLandmarks()

  buildCircularGround(root, RADIUS, 0x1a4d2e, 0x2d6a4f, GREEN)
  buildBoundaryWalls(root, colliders, RADIUS, 0x3d8b63, 16)
  scatterMicroProps(root, RADIUS, 65, [GREEN, 0xfde047, 0xf472b6, 0x86efac])

  addIntestinalLoop(root, colliders)
  addVilliGreenhouse(root, colliders, interiorZones)
  addMicrobiomeVillage(root)
  addVilliField(root, -11, 5, 6, 8)
  addVilliField(root, -9, -8, 4, 5)
  addMicrobiomeGarden(root)
  addFiberPlots(root)
  addPeyersPatch(root, colliders)
  addProcessedMeatZone(root)
  addFermentCorner(root)

  addCapillary(root, new THREE.Vector3(-8, 1, 0), new THREE.Vector3(0, 1.5, -6), 0.3, GREEN)
  addCapillary(root, new THREE.Vector3(10, 1, -2), new THREE.Vector3(0, 1.2, -5), 0.25, 0x86efac)

  addCell(root, 6, 1.3, 2, 1.5, GREEN, 0x86efac, 0.3)
  addCell(root, -4, 1.4, 8, 1.4, 0x22c55e, 0xbbf7d0, 0.8)

  const skipKiosk = new Set(['villi'])
  landmarks.forEach((lm) => {
    if (!skipKiosk.has(lm.id)) addLandmarkKiosk(root, lm, GREEN, colliders, interiorZones)
  })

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
      id: 'probiotic_sprite',
      name: '益生菌小精灵',
      emoji: '🦠',
      position: new THREE.Vector3(12, 0, 0),
      role: 'probiotic',
      greet: '欢迎来菌群花园！我们是住在肠道里的「好邻居」。',
      lines: [
        '发酵食物（酸奶、泡菜）和膳食纤维是我们最爱的「肥料」。',
        '我们产生的短链脂肪酸能滋养肠壁，帮身体维持低炎症状态。',
        '少吃加工肉、多吃全谷蔬果，花园就会越来越繁茂！'
      ]
    },
    {
      id: 'epithelial_gardener',
      name: '肠上皮园丁',
      emoji: '🌱',
      position: new THREE.Vector3(-8, 0, 4),
      role: 'epithelial',
      greet: '我负责维护肠绒毛这片「吸收草甸」。',
      lines: [
        '每一根绒毛都像小手指，把营养捞进身体。',
        '酒精、过热食物或极端饮食都会让我们「割伤」。',
        '温水、温和饮食、细嚼慢咽，是对我们最好的照顾。'
      ]
    },
    {
      id: 'fiber_messenger',
      name: '膳食纤维使者',
      emoji: '🥦',
      position: new THREE.Vector3(-10, 0, 10),
      role: 'fiber',
      greet: '我是不可消化的膳食纤维，但我的作用可大了！',
      lines: [
        '我能增加粪便体积、促进蠕动，缩短有害物质与肠壁接触时间。',
        '可溶性纤维（燕麦、豆类）还是益生菌的「口粮」。',
        '中国膳食指南建议成人每天摄入 25–30 克膳食纤维，大多数人还没达标哦。'
      ]
    }
  ]
  npcs.forEach((n) => addNpcMesh(root, n, GREEN, 0x86efac))

  const ambientPts = buildParticles(root, RADIUS, 0xbbf7d0, 280)
  const sporePts = buildSporeParticles(root)
  const customAnimate = buildGutAnimate(root, sporePts)

  return {
    id: 'gut',
    label: '肠道花园',
    sub: '消化系统 · 黏膜与菌群',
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
      background: 0x071810,
      fog: 0x1a4d2e,
      fogDensity: 0.024,
      hemiSky: 0xbbf7d0,
      hemiGround: 0x0a1f14,
      sun: 0xd9f99d,
      rim: GREEN
    },
    customAnimate
  }
}
