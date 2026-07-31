import type * as THREE from 'three'

export type ZoneId = 'hub' | 'immune' | 'vessel' | 'gut' | 'lung' | 'clock'

export interface LandmarkDef {
  id: string
  name: string
  scientificName: string
  position: THREE.Vector3
  greet: string
  lines: string[]
}

export type CellRole =
  | 'macrophage'
  | 'tcell'
  | 'bcell'
  | 'dendritic'
  | 'rbc'
  | 'endothelial'
  | 'inflam'
  | 'probiotic'
  | 'epithelial'
  | 'fiber'
  | 'cilia'
  | 'alveoli'
  | 'smoke'
  | 'pineal'
  | 'rhythm'
  | 'sleep'
  | 'default'

export interface NpcDef {
  id: string
  name: string
  emoji: string
  position: THREE.Vector3
  greet: string
  lines: string[]
  /** 拟人化造型与职业道具 */
  role?: CellRole
}

export interface PortalDef {
  target: ZoneId
  label: string
  sub: string
  color: number
  position: THREE.Vector3
}

export interface ZoneAtmosphere {
  background: number
  fog: number
  fogDensity: number
  hemiSky: number
  hemiGround: number
  sun: number
  rim: number
}

export interface InteriorZone {
  id: string
  label: string
  landmarkId?: string
  bounds: THREE.Box3
}

export interface ZoneContent {
  id: ZoneId
  label: string
  sub: string
  root: THREE.Group
  colliders: THREE.Box3[]
  npcs: NpcDef[]
  landmarks: LandmarkDef[]
  interiorZones: InteriorZone[]
  portals: PortalDef[]
  bobMeshes: THREE.Object3D[]
  particles: THREE.Points | null
  portalMeshes: THREE.Object3D[]
  signBoards: THREE.Object3D[]
  spawn: THREE.Vector3
  boundaryRadius: number
  atmosphere: ZoneAtmosphere
  /** 区域专属动画（烟雾、纤毛等） */
  customAnimate?: (elapsed: number) => void
}

export interface InteractTarget {
  kind: 'npc' | 'portal' | 'landmark'
  distance: number
  npc?: NpcDef
  portal?: PortalDef
  landmark?: LandmarkDef
}
