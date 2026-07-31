import * as THREE from 'three'
import {
  addCapillary,
  addCell,
  addNpcMesh,
  addPortalMesh,
  buildBoundaryWalls,
  buildCircularGround,
  buildParticles,
  collectBobMeshes
} from '../primitives'
import { collectSignBoards } from '../textSprite'
import { addMarrowShrine } from '../organBuildings'
import { addHematopoieticMonument, scatterMicroProps } from '../visualKit'
import type { InteriorZone, PortalDef, ZoneContent } from '../types'

const RADIUS = 42

export function createHubZone(): ZoneContent {
  const root = new THREE.Group()
  const colliders: THREE.Box3[] = []
  const interiorZones: InteriorZone[] = []

  buildCircularGround(root, RADIUS, 0x3d2060, 0x5a2d80, 0xff6b9d)
  buildBoundaryWalls(root, colliders, RADIUS, 0x6b3f9a, 24)
  scatterMicroProps(root, RADIUS, 80, [0xff6b9d, 0x5eead4, 0xffd166, 0xc084fc, 0x93c5fd])

  const decor = new THREE.Group()
  root.add(decor)
  const spots: Array<[number, number, number, number, number, number]> = [
    [-18, 1.2, -10, 2.2, 0xff6b9d, 0xffb3d9],
    [14, 1.5, -16, 1.8, 0x5eead4, 0xa7f3d0],
    [-8, 1, 16, 2.5, 0xffd166, 0xffe8a3],
    [20, 1.3, 8, 1.6, 0x93c5fd, 0xc4e0ff],
    [-22, 1.4, 12, 1.9, 0xc084fc, 0xe9d5ff],
    [16, 1.1, 14, 2.1, 0x4ade80, 0x86efac]
  ]
  spots.forEach(([x, y, z, r, c1, c2], i) => addCell(decor, x, y, z, r, c1, c2, i * 0.7))

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const x1 = Math.cos(a) * 10
    const z1 = Math.sin(a) * 10
    const x2 = Math.cos(a + 0.4) * 18
    const z2 = Math.sin(a + 0.4) * 18
    addCapillary(decor, new THREE.Vector3(x1, 1.8, z1), new THREE.Vector3(x2, 2.2, z2), 0.28, 0xff4d6d)
  }

  addHematopoieticMonument(root)
  addMarrowShrine(root, colliders, interiorZones)

  const portals: PortalDef[] = [
    { target: 'immune', label: '免疫中枢', sub: '城堡·监视', color: 0x5eead4, position: new THREE.Vector3(-28, 0, -8) },
    { target: 'vessel', label: '血管高速', sub: '管道·炎症', color: 0xff4d6d, position: new THREE.Vector3(28, 0, -10) },
    { target: 'gut', label: '肠道花园', sub: '草地·饮食', color: 0x4ade80, position: new THREE.Vector3(-26, 0, 22) },
    { target: 'lung', label: '肺部哨塔', sub: '雾塔·烟草', color: 0x93c5fd, position: new THREE.Vector3(24, 0, 20) },
    { target: 'clock', label: '作息灯塔', sub: '钟楼·睡眠', color: 0xc084fc, position: new THREE.Vector3(0, 0, -32) }
  ]

  const portalMeshes = portals.map((p) => addPortalMesh(root, p))

  const npcs = [
    {
      id: 'mentor',
      name: '巨噬细胞导师',
      emoji: '🦠',
      position: new THREE.Vector3(4, 0, 6),
      role: 'macrophage',
      greet: '欢迎来到骨髓广场！走向发光传送门，可以进入不同器官区域。',
      lines: ['每个传送门通往一座器官城市，按 E 键即可穿越。', '探索完记得从回程门回到广场。']
    },
    {
      id: 'tcell',
      name: 'T 细胞巡逻兵',
      emoji: '⚔️',
      position: new THREE.Vector3(-12, 0, -6),
      role: 'tcell',
      greet: '站住！免疫中枢入口就在那边的青色传送门。',
      lines: ['进去之后小心雾霾……我是说，炎症雾气！']
    }
  ]
  npcs.forEach((n) => addNpcMesh(root, n))

  const particles = buildParticles(root, RADIUS, 0xffb3e6, 600)

  return {
    id: 'hub',
    label: '骨髓广场',
    sub: '细胞城市枢纽',
    root,
    colliders,
    npcs,
    landmarks: [],
    interiorZones,
    portals,
    bobMeshes: collectBobMeshes(root),
    particles,
    portalMeshes,
    signBoards: collectSignBoards(root),
    spawn: new THREE.Vector3(0, 1.7, 12),
    boundaryRadius: RADIUS,
    atmosphere: {
      background: 0x1a0a2e,
      fog: 0x2a1248,
      fogDensity: 0.018,
      hemiSky: 0xffc4e8,
      hemiGround: 0x1a0830,
      sun: 0xffe0f5,
      rim: 0x5eead4
    }
  }
}
