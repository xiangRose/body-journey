import * as THREE from 'three'
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js'

const MOVE_SPEED = 14
const DEFAULT_EYE_HEIGHT = 1.7
const MIN_EYE_HEIGHT = 0.5
const MAX_EYE_HEIGHT = 14
const HEIGHT_SPEED = 7
const WHEEL_HEIGHT_STEP = 0.35
const PLAYER_RADIUS = 0.55
const BODY_HEIGHT = 1.6
const FOV_LOW = 68
const FOV_HIGH = 82
const UP = new THREE.Vector3(0, 1, 0)

export class PlayerController {
  readonly camera: THREE.PerspectiveCamera
  readonly controls: PointerLockControls
  private readonly keys = new Set<string>()
  private readonly input = new THREE.Vector2()
  private readonly forward = new THREE.Vector3()
  private readonly right = new THREE.Vector3()
  private readonly moveDelta = new THREE.Vector3()
  private colliders: THREE.Box3[]
  private boundaryRadius = 42
  private movementEnabled = true
  private eyeHeight = DEFAULT_EYE_HEIGHT
  private readonly dom: HTMLElement
  private readonly onKeyDown = (e: KeyboardEvent) => {
    this.keys.add(e.code)
    if (
      [
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'Space',
        'ControlLeft',
        'ControlRight'
      ].includes(e.code)
    ) {
      e.preventDefault()
    }
  }
  private readonly onKeyUp = (e: KeyboardEvent) => this.keys.delete(e.code)
  private readonly onWheel = (e: WheelEvent) => {
    if (!this.controls.isLocked || !this.movementEnabled) return
    e.preventDefault()
    this.eyeHeight = THREE.MathUtils.clamp(
      this.eyeHeight - Math.sign(e.deltaY) * WHEEL_HEIGHT_STEP,
      MIN_EYE_HEIGHT,
      MAX_EYE_HEIGHT
    )
    this.syncCameraFov()
  }

  constructor(
    camera: THREE.PerspectiveCamera,
    dom: HTMLElement,
    colliders: THREE.Box3[],
    boundaryRadius: number,
    spawn: THREE.Vector3
  ) {
    this.camera = camera
    this.dom = dom
    this.colliders = colliders
    this.boundaryRadius = boundaryRadius
    this.controls = new PointerLockControls(camera, dom)
    this.eyeHeight = spawn.y || DEFAULT_EYE_HEIGHT
    this.controls.getObject().position.copy(spawn)

    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)
    dom.addEventListener('wheel', this.onWheel, { passive: false })
  }

  get isLocked(): boolean {
    return this.controls.isLocked
  }

  get height(): number {
    return this.eyeHeight
  }

  get heightLabel(): string {
    if (this.eyeHeight < 1.2) return '贴地视角'
    if (this.eyeHeight > 6) return '俯瞰视角'
    return '行走视角'
  }

  requestLock(): void {
    this.controls.lock()
  }

  unlock(): void {
    this.controls.unlock()
  }

  setMovementEnabled(enabled: boolean): void {
    this.movementEnabled = enabled
    if (!enabled) this.keys.clear()
  }

  setWorld(colliders: THREE.Box3[], boundaryRadius: number, spawn: THREE.Vector3): void {
    this.colliders = colliders
    this.boundaryRadius = boundaryRadius
    this.eyeHeight = spawn.y || DEFAULT_EYE_HEIGHT
    this.controls.getObject().position.copy(spawn)
    this.controls.getObject().rotation.set(0, 0, 0)
    this.camera.rotation.set(0, 0, 0)
    this.syncCameraFov()
  }

  update(dt: number): void {
    if (!this.controls.isLocked || !this.movementEnabled) return

    this.updateHeight(dt)

    this.input.set(0, 0)
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) this.input.y += 1
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) this.input.y -= 1
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) this.input.x += 1
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) this.input.x -= 1

    this.moveDelta.set(0, 0, 0)
    if (this.input.lengthSq() > 0) {
      this.input.normalize()
      this.camera.getWorldDirection(this.forward)
      this.forward.y = 0
      this.forward.normalize()
      this.right.crossVectors(this.forward, UP).normalize()

      this.moveDelta
        .copy(this.forward)
        .multiplyScalar(this.input.y)
        .addScaledVector(this.right, this.input.x)
        .normalize()
        .multiplyScalar(MOVE_SPEED * dt)
    }

    const obj = this.controls.getObject()
    const next = obj.position.clone()
    next.x += this.moveDelta.x
    next.z += this.moveDelta.z
    next.y = this.eyeHeight

    if (!this.hitsWall(next)) {
      obj.position.x = next.x
      obj.position.z = next.z
    } else {
      const tryX = obj.position.clone()
      tryX.x = next.x
      tryX.y = this.eyeHeight
      if (!this.hitsWall(tryX)) obj.position.x = next.x
      const tryZ = obj.position.clone()
      tryZ.z = next.z
      tryZ.y = this.eyeHeight
      if (!this.hitsWall(tryZ)) obj.position.z = next.z
    }

    clampToBoundary(obj.position, this.boundaryRadius)
    obj.position.y = this.eyeHeight
  }

  getPosition(): THREE.Vector3 {
    return this.controls.getObject().position.clone()
  }

  private updateHeight(dt: number): void {
    let delta = 0
    if (this.keys.has('Space')) delta += HEIGHT_SPEED * dt
    if (this.keys.has('ControlLeft') || this.keys.has('ControlRight')) delta -= HEIGHT_SPEED * dt
    if (delta === 0) return

    this.eyeHeight = THREE.MathUtils.clamp(this.eyeHeight + delta, MIN_EYE_HEIGHT, MAX_EYE_HEIGHT)
    this.syncCameraFov()
  }

  private syncCameraFov(): void {
    const t = THREE.MathUtils.inverseLerp(MIN_EYE_HEIGHT, MAX_EYE_HEIGHT, this.eyeHeight)
    this.camera.fov = THREE.MathUtils.lerp(FOV_LOW, FOV_HIGH, t)
    this.camera.updateProjectionMatrix()
  }

  private hitsWall(pos: THREE.Vector3): boolean {
    const bodyBottom = Math.max(0, pos.y - BODY_HEIGHT)
    const playerBox = new THREE.Box3(
      new THREE.Vector3(pos.x - PLAYER_RADIUS, bodyBottom, pos.z - PLAYER_RADIUS),
      new THREE.Vector3(pos.x + PLAYER_RADIUS, pos.y + 0.2, pos.z + PLAYER_RADIUS)
    )
    for (const box of this.colliders) {
      if (playerBox.intersectsBox(box)) return true
    }
    const dist = Math.hypot(pos.x, pos.z)
    if (dist > this.boundaryRadius - PLAYER_RADIUS - 1) return true
    return false
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('keyup', this.onKeyUp)
    this.dom.removeEventListener('wheel', this.onWheel)
    this.controls.dispose()
  }
}

function clampToBoundary(pos: THREE.Vector3, radius: number) {
  const dist = Math.hypot(pos.x, pos.z)
  const max = radius - PLAYER_RADIUS - 1.5
  if (dist > max) {
    const s = max / dist
    pos.x *= s
    pos.z *= s
  }
}
