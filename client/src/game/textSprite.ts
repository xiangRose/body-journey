import * as THREE from 'three'

export interface TextSignOptions {
  title: string
  subtitle: string
  accent: number
  scale?: number
  action?: string
}

const textureCache = new Map<string, THREE.CanvasTexture>()

function hexCss(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`
}

function cacheKey(opts: TextSignOptions): string {
  return `${opts.title}|${opts.subtitle}|${opts.accent}|${opts.scale ?? 1}|${opts.action ?? ''}`
}

function drawSignCanvas(opts: TextSignOptions): HTMLCanvasElement {
  const scale = opts.scale ?? 1
  const w = Math.round(512 * scale)
  const h = Math.round(200 * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas

  const accent = hexCss(opts.accent)
  const r = 22 * scale

  ctx.clearRect(0, 0, w, h)

  ctx.beginPath()
  ctx.roundRect(8, 8, w - 16, h - 16, r)
  ctx.fillStyle = 'rgba(18, 10, 36, 0.95)'
  ctx.fill()
  ctx.strokeStyle = accent
  ctx.lineWidth = 5 * scale
  ctx.stroke()

  ctx.beginPath()
  ctx.roundRect(8, 8, w - 16, 44 * scale, r)
  ctx.fillStyle = accent
  ctx.globalAlpha = 0.35
  ctx.fill()
  ctx.globalAlpha = 1

  ctx.fillStyle = '#ffffff'
  ctx.font = `bold ${42 * scale}px "PingFang SC", "Microsoft YaHei", sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(opts.title, w / 2, 78 * scale)

  ctx.fillStyle = '#c4b5fd'
  ctx.font = `${26 * scale}px "PingFang SC", "Microsoft YaHei", sans-serif`
  ctx.fillText(opts.subtitle, w / 2, 138 * scale)

  ctx.fillStyle = 'rgba(255,255,255,0.65)'
  ctx.font = `${20 * scale}px "PingFang SC", "Microsoft YaHei", sans-serif`
  ctx.fillText(opts.action ?? '按 E 进入', w / 2, 172 * scale)

  return canvas
}

function drawBuildingCanvas(opts: TextSignOptions): HTMLCanvasElement {
  const scale = opts.scale ?? 1
  const w = Math.round(480 * scale)
  const h = Math.round(176 * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas

  const accent = hexCss(opts.accent)
  const r = 18 * scale

  ctx.clearRect(0, 0, w, h)
  ctx.beginPath()
  ctx.roundRect(6, 6, w - 12, h - 12, r)
  ctx.fillStyle = 'rgba(12, 8, 28, 0.96)'
  ctx.fill()
  ctx.strokeStyle = accent
  ctx.lineWidth = 4 * scale
  ctx.stroke()

  ctx.fillStyle = accent
  ctx.font = `bold ${18 * scale}px "PingFang SC", "Microsoft YaHei", sans-serif`
  ctx.textAlign = 'center'
  ctx.fillText('▲ 建筑地标', w / 2, 34 * scale)

  ctx.fillStyle = '#ffffff'
  ctx.font = `bold ${36 * scale}px "PingFang SC", "Microsoft YaHei", sans-serif`
  ctx.textBaseline = 'middle'
  ctx.fillText(opts.title, w / 2, 78 * scale)

  ctx.fillStyle = '#a5b4fc'
  ctx.font = `${22 * scale}px "PingFang SC", "Microsoft YaHei", sans-serif`
  ctx.fillText(opts.subtitle, w / 2, 118 * scale)

  ctx.fillStyle = 'rgba(255,255,255,0.6)'
  ctx.font = `${18 * scale}px "PingFang SC", "Microsoft YaHei", sans-serif`
  ctx.fillText(opts.action ?? '进入参观', w / 2, 152 * scale)

  return canvas
}

function getBuildingTexture(opts: TextSignOptions): THREE.CanvasTexture {
  const key = `bld|${cacheKey(opts)}`
  let tex = textureCache.get(key)
  if (!tex) {
    tex = new THREE.CanvasTexture(drawBuildingCanvas(opts))
    tex.colorSpace = THREE.SRGBColorSpace
    tex.minFilter = THREE.LinearFilter
    tex.magFilter = THREE.LinearFilter
    textureCache.set(key, tex)
  }
  return tex
}

const postMat = new THREE.MeshToonMaterial({ color: 0xd8c8ff, emissive: 0x6b5b95, emissiveIntensity: 0.1 })

function buildSignPanel(
  texture: THREE.CanvasTexture,
  panelW: number,
  panelH: number,
  panelY: number,
  group: THREE.Group
) {
  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(panelW, panelH),
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: true,
      depthTest: true,
      side: THREE.FrontSide,
      alphaTest: 0.08
    })
  )
  panel.position.y = panelY
  panel.castShadow = false
  panel.userData.signBillboard = true
  group.add(panel)
}

/** 落地立柱建筑名牌（与传送门灯牌同结构，避免贴墙被遮挡） */
export function createBuildingNameplate(
  def: TextSignOptions & { y?: number }
): THREE.Group {
  const scale = def.scale ?? 1
  const group = new THREE.Group()
  group.userData.isSign = true

  const panelW = 4.6 * scale
  const panelH = 1.7 * scale
  const postH = 4.2 * scale
  const panelY = postH + panelH * 0.5 + 0.08 * scale

  const footing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32 * scale, 0.38 * scale, 0.12 * scale, 12),
    postMat
  )
  footing.position.y = 0.06 * scale
  footing.receiveShadow = true
  group.add(footing)

  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1 * scale, 0.14 * scale, postH, 10),
    postMat
  )
  post.position.y = postH * 0.5 + 0.12 * scale
  post.castShadow = true
  group.add(post)

  const bracket = new THREE.Mesh(
    new THREE.BoxGeometry(0.26 * scale, 0.26 * scale, 0.26 * scale),
    postMat
  )
  bracket.position.y = postH + 0.12 * scale
  group.add(bracket)

  buildSignPanel(getBuildingTexture(def), panelW, panelH, panelY, group)

  group.position.y = def.y ?? 0
  return group
}

function getSignTexture(opts: TextSignOptions): THREE.CanvasTexture {
  const key = cacheKey(opts)
  let tex = textureCache.get(key)
  if (!tex) {
    tex = new THREE.CanvasTexture(drawSignCanvas(opts))
    tex.colorSpace = THREE.SRGBColorSpace
    tex.minFilter = THREE.LinearFilter
    tex.magFilter = THREE.LinearFilter
    textureCache.set(key, tex)
  }
  return tex
}

/** 落地立柱 + 贴图面板，参与正常深度遮挡 */
export function createPortalSign(def: TextSignOptions & { y?: number }): THREE.Group {
  const scale = def.scale ?? 1
  const group = new THREE.Group()
  group.userData.isSign = true

  const panelW = 5.2 * scale
  const panelH = 2.1 * scale
  const postH = 4.6 * scale
  const panelY = postH + panelH * 0.5 + 0.08 * scale

  const footing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35 * scale, 0.42 * scale, 0.12 * scale, 12),
    postMat
  )
  footing.position.y = 0.06 * scale
  footing.receiveShadow = true
  group.add(footing)

  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11 * scale, 0.15 * scale, postH, 10),
    postMat
  )
  post.position.y = postH * 0.5 + 0.12 * scale
  post.castShadow = true
  post.receiveShadow = true
  group.add(post)

  const bracket = new THREE.Mesh(
    new THREE.BoxGeometry(0.28 * scale, 0.28 * scale, 0.28 * scale),
    postMat
  )
  bracket.position.y = postH + 0.12 * scale
  group.add(bracket)

  buildSignPanel(getSignTexture(def), panelW, panelH, panelY, group)

  group.position.y = def.y ?? 0
  return group
}

export function collectSignBoards(root: THREE.Object3D): THREE.Object3D[] {
  const list: THREE.Object3D[] = []
  root.traverse((obj) => {
    if (obj.userData.signBillboard) list.push(obj)
  })
  return list
}

const _worldPos = new THREE.Vector3()
const _parentQuat = new THREE.Quaternion()
const _parentEuler = new THREE.Euler(0, 0, 0, 'YXZ')

/** 仅绕 Y 轴朝向相机，避免 lookAt 翻转导致文字镜像 */
export function updateSignBillboards(boards: THREE.Object3D[], camera: THREE.Camera) {
  boards.forEach((board) => {
    board.getWorldPosition(_worldPos)
    const worldYaw = Math.atan2(
      camera.position.x - _worldPos.x,
      camera.position.z - _worldPos.z
    )

    if (board.parent) {
      board.parent.getWorldQuaternion(_parentQuat)
      _parentEuler.setFromQuaternion(_parentQuat, 'YXZ')
      board.rotation.set(0, worldYaw - _parentEuler.y, 0)
    } else {
      board.rotation.set(0, worldYaw, 0)
    }
  })
}
