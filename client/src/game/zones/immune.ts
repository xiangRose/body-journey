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
import {
  addImmuneCastleGate,
  addLymphGatehouse,
  addSpleenCitadel,
  addThymusAcademy
} from '../organBuildings'
import { scatterMicroProps } from '../visualKit'
import type { InteriorZone, LandmarkDef, NpcDef, ZoneContent } from '../types'

const RADIUS = 36
const TEAL = 0x5eead4

function addLymphNetwork(root: THREE.Group) {
  const hubs: THREE.Vector3[] = [
    new THREE.Vector3(-14, 2, -4),
    new THREE.Vector3(0, 2, -8),
    new THREE.Vector3(15, 2, -6),
    new THREE.Vector3(-6, 1.5, 2),
    new THREE.Vector3(8, 1.5, 0)
  ]
  addCapillary(root, hubs[0], hubs[1], 0.28, TEAL)
  addCapillary(root, hubs[1], hubs[2], 0.28, TEAL)
  addCapillary(root, hubs[3], hubs[1], 0.22, 0x38bdf8)
  addCapillary(root, hubs[4], hubs[2], 0.22, 0x38bdf8)
  addCapillary(root, hubs[0], hubs[3], 0.2, 0x38bdf8)
}

function buildImmuneLandmarks(): LandmarkDef[] {
  return [
    {
      id: 'thymus',
      name: '胸腺训练场',
      scientificName: 'Thymus 胸腺',
      position: new THREE.Vector3(-14, 0, -4),
      greet: '【解剖部位】胸腺位于胸骨后方，儿童期较大，青春期后逐渐退化。',
      lines: [
        '【人体作用】T 淋巴细胞在此分化、成熟并获得「识别自我」的能力，是适应性免疫的关键器官。',
        '【与防癌相关】健全的 T 细胞免疫监视能识别并清除部分异常增殖细胞；长期免疫低下会削弱这道防线。',
        '【权威参考】国家癌症中心 · 免疫与健康科普资料；Abbas《细胞与分子免疫学》'
      ]
    },
    {
      id: 'lymph_node',
      name: '淋巴结关卡',
      scientificName: 'Lymph node 淋巴结',
      position: new THREE.Vector3(0, 0, -8),
      greet: '【解剖部位】淋巴结遍布全身（颈部、腋窝、腹腔等），是淋巴系统中的「过滤站」。',
      lines: [
        '【人体作用】捕获淋巴液中的病原体、异常细胞与抗原，启动 T/B 细胞免疫应答。',
        '【与防癌相关】部分癌症首先表现为淋巴结肿大，但肿大也常见于感染；需由医生鉴别。',
        '【权威参考】WHO · 癌症筛查科普；CSCO 肿瘤诊疗指南相关章节'
      ]
    },
    {
      id: 'spleen',
      name: '脾脏堡垒',
      scientificName: 'Spleen 脾脏',
      position: new THREE.Vector3(15, 0, -6),
      greet: '【解剖部位】脾脏位于左上腹，胃的后方，是人体最大的淋巴器官之一。',
      lines: [
        '【人体作用】过滤血液、清除衰老红细胞、储存血小板，并产生免疫应答。',
        '【与防癌相关】脾脏参与全身免疫监视；某些血液系统肿瘤与免疫功能紊乱相关，需规范体检。',
        '【权威参考】国家癌症中心；内科学教材脾脏功能章节'
      ]
    },
    {
      id: 'lymphatic',
      name: '淋巴导管',
      scientificName: 'Lymphatic vessel 淋巴管',
      position: new THREE.Vector3(2, 0, -2),
      greet: '【解剖部位】淋巴管网络与静脉系统并行，遍布组织间隙，最终汇入静脉血循环。',
      lines: [
        '【人体作用】回收组织液形成淋巴，运输免疫细胞与抗原，维持体液平衡。',
        '【与防癌相关】淋巴道是肿瘤转移的途径之一（淋巴转移），早期筛查与规范分期很重要。',
        '【权威参考】WHO/IARC 肿瘤分期手册；国家癌症中心科普'
      ]
    },
    {
      id: 'barrier',
      name: '免疫屏障城门',
      scientificName: 'Immune barrier 免疫屏障',
      position: new THREE.Vector3(0, 0, -15),
      greet: '【解剖对应】皮肤黏膜屏障 + 先天免疫（巨噬细胞、NK 细胞等）构成机体第一道防线。',
      lines: [
        '【人体作用】物理屏障阻挡病原体，先天免疫细胞快速应答；是免疫「城堡」的外墙。',
        '【与防癌相关】慢性感染与慢性炎症可损伤屏障、增加部分癌症风险；戒烟、限酒、接种疫苗有助维护。',
        '【权威参考】WHO；国家癌症中心 · 癌症预防科普'
      ]
    }
  ]
}

export function createImmuneZone(): ZoneContent {
  const root = new THREE.Group()
  const colliders: THREE.Box3[] = []
  const interiorZones: InteriorZone[] = []
  const landmarks = buildImmuneLandmarks()

  buildCircularGround(root, RADIUS, 0x1e3a5f, 0x2c4a6e, TEAL)
  buildBoundaryWalls(root, colliders, RADIUS, 0x3d6a9a, 16)
  scatterMicroProps(root, RADIUS, 60, [TEAL, 0x38bdf8, 0x7c3aed, 0xffd166])

  addImmuneCastleGate(root, colliders, interiorZones)
  addThymusAcademy(root, colliders, interiorZones)
  addLymphGatehouse(root, 0, -8, colliders, interiorZones, '淋巴结关卡', 'lymph_node')
  addLymphGatehouse(root, -6, 2, colliders, interiorZones, '淋巴前哨', 'lymph_outpost')
  addLymphGatehouse(root, 8, 0, colliders, interiorZones, '淋巴前哨', 'lymph_outpost')
  addSpleenCitadel(root, colliders, interiorZones)
  addLymphNetwork(root)

  addCell(root, -8, 1.4, 6, 1.5, TEAL, 0x99f6e4, 0.4)
  addCell(root, 6, 1.3, 5, 1.4, 0x38bdf8, 0x7dd3fc, 0.9)
  addCell(root, 0, 1.6, -4, 1.7, 0x2dd4bf, TEAL, 1.2)

  const skipKiosk = new Set(['thymus', 'lymph_node', 'spleen', 'barrier'])
  landmarks.forEach((lm) => {
    if (!skipKiosk.has(lm.id)) addLandmarkKiosk(root, lm, TEAL, colliders, interiorZones)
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
      id: 'tcell_patrol',
      name: 'T 细胞巡逻兵',
      emoji: '⚔️',
      position: new THREE.Vector3(-1, 0, 6),
      role: 'tcell',
      greet: '立正！这里是免疫中枢——全身免疫监视的前线基地。',
      lines: [
        '我负责巡逻并识别「走歪了」的异常细胞。我的战友们大多在骨髓出生，在胸腺完成训练。',
        '走近发光圆环，按 E 可阅读各结构的解剖说明。',
        '左侧是胸腺，中央是淋巴结，右侧紫色的是脾脏。'
      ]
    },
    {
      id: 'bcell_workshop',
      name: 'B 细胞抗体工坊',
      emoji: '🛡️',
      position: new THREE.Vector3(12, 0, -2),
      role: 'bcell',
      greet: '欢迎参观抗体工坊！脾脏和淋巴结里都有我们的生产线。',
      lines: [
        '遇到抗原后，B 细胞会分化并产生特异性抗体，标记病原体供清除。',
        '疫苗的原理就是「提前训练」免疫系统产生记忆细胞。',
        '规律作息、均衡营养，能让免疫系统维持稳定产能。'
      ]
    },
    {
      id: 'dendritic_guide',
      name: '树突状细胞向导',
      emoji: '🔬',
      position: new THREE.Vector3(-5, 0, 0),
      role: 'dendritic',
      greet: '我是树突状细胞，负责收集情报并呈递给 T 细胞。',
      lines: [
        '淋巴结是情报交汇点：我在这里把捕获的抗原「展示」给 T 细胞。',
        '先天免疫与适应性免疫在此协同——就像城堡里的通讯系统。',
        '慢性压力、睡眠不足会削弱免疫通讯效率，这是有研究支持的。'
      ]
    }
  ]
  npcs.forEach((n) => addNpcMesh(root, n, TEAL, 0x99f6e4))

  const particles = buildParticles(root, RADIUS, 0xa7f3d0, 320)

  return {
    id: 'immune',
    label: '免疫中枢',
    sub: '免疫系统 · 器官网络',
    root,
    colliders,
    npcs,
    landmarks,
    interiorZones,
    portals: [returnPortal],
    bobMeshes: collectBobMeshes(root),
    particles,
    portalMeshes,
    signBoards: collectSignBoards(root),
    spawn: new THREE.Vector3(0, 1.7, 10),
    boundaryRadius: RADIUS,
    atmosphere: {
      background: 0x0a1628,
      fog: 0x1e3a5f,
      fogDensity: 0.028,
      hemiSky: 0x99f6e4,
      hemiGround: 0x0f2744,
      sun: 0xa7f3d0,
      rim: TEAL
    }
  }
}
