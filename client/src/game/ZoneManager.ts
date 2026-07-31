import * as THREE from 'three'
import type { ZoneContent, ZoneId } from './types'
import { getZone } from './zones'
import { updateSignBillboards } from './textSprite'
import { addSkyDome } from './visualKit'
import { applyWorldStateVisuals, getWorldModifiers } from './worldState/worldStateStore'
import { getAtmosphereBlend, getZoneParticleSpeed } from './worldState/worldStateTypes'

export class ZoneManager {
  readonly scene: THREE.Scene
  private current: ZoneContent
  private hemi: THREE.HemisphereLight
  private sun: THREE.DirectionalLight
  private rim: THREE.PointLight
  private fog: THREE.FogExp2
  private skyDome: THREE.Mesh | null = null
  private baseSunIntensity = 1.4
  private baseHemiIntensity = 1.1
  private baseRimIntensity = 2.2

  constructor(scene: THREE.Scene) {
    this.scene = scene
    this.fog = new THREE.FogExp2(0x2a1248, 0.018)
    scene.fog = this.fog

    this.hemi = new THREE.HemisphereLight(0xffc4e8, 0x1a0830, 1.1)
    scene.add(this.hemi)

    this.sun = new THREE.DirectionalLight(0xffe0f5, 1.4)
    this.sun.position.set(12, 28, 8)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(2048, 2048)
    this.sun.shadow.camera.near = 0.5
    this.sun.shadow.camera.far = 80
    this.sun.shadow.camera.left = -40
    this.sun.shadow.camera.right = 40
    this.sun.shadow.camera.top = 40
    this.sun.shadow.camera.bottom = -40
    scene.add(this.sun)

    this.rim = new THREE.PointLight(0x5eead4, 2.2, 60)
    this.rim.position.set(-15, 8, -10)
    scene.add(this.rim)

    this.current = getZone('hub')
    scene.add(this.current.root)
    this.applyAtmosphere(this.current)
  }

  get zone(): ZoneContent {
    return this.current
  }

  load(id: ZoneId): ZoneContent {
    if (this.current.id === id) return this.current

    this.scene.remove(this.current.root)
    this.current = getZone(id)
    this.scene.add(this.current.root)
    this.applyAtmosphere(this.current)
    return this.current
  }

  refreshWorldState(): void {
    this.applyAtmosphere(this.current)
    applyWorldStateVisuals(this.current)
  }

  private applyAtmosphere(zone: ZoneContent) {
    const a = zone.atmosphere
    const mods = getWorldModifiers()
    const blend = getAtmosphereBlend(zone.id, mods)
    this.scene.background = null
    this.fog.color.setHex(a.fog)
    this.fog.density = a.fogDensity * blend.fogMul
    this.hemi.color.setHex(a.hemiSky)
    this.hemi.groundColor.setHex(a.hemiGround)
    this.hemi.intensity = this.baseHemiIntensity * blend.lightMul
    this.sun.color.setHex(a.sun)
    this.sun.intensity = this.baseSunIntensity * blend.lightMul
    this.rim.color.setHex(a.rim)
    this.rim.intensity = this.baseRimIntensity * blend.rimMul

    if (this.skyDome) this.scene.remove(this.skyDome)
    this.skyDome = addSkyDome(this.scene, a.hemiSky, a.background)
    applyWorldStateVisuals(zone, mods)
  }

  animate(elapsed: number, camera: THREE.Camera) {
    const mods = getWorldModifiers()
    const particleSpeed = getZoneParticleSpeed(this.current.id, mods)
    const portalPulse = this.current.id === 'hub' ? mods.hub.portalPulse : 1

    if (this.skyDome) {
      this.skyDome.position.set(camera.position.x, 0, camera.position.z)
    }
    this.current.bobMeshes.forEach((mesh) => {
      const base = mesh.userData.baseY as number
      const phase = mesh.userData.bob as number
      mesh.position.y = base + Math.sin(elapsed * 1.6 + phase) * 0.25
      mesh.rotation.y = elapsed * 0.25 + phase
    })

    this.current.portalMeshes.forEach((portal, i) => {
      const spin = portal.children.find((c) => c.userData.portalSpin) as THREE.Group | undefined
      if (spin) spin.rotation.y = elapsed * 0.4 * portalPulse + i * 0.5

      portal.traverse((child) => {
        if (!child.userData.portalPulse) return
        const pulse = 1 + Math.sin(elapsed * 2.5 + i) * 0.06 * portalPulse
        child.scale.setScalar(pulse)
      })
    })

    updateSignBillboards(this.current.signBoards, camera)

    this.current.customAnimate?.(elapsed)

    const pts = this.current.particles
    if (!pts) return
    const pos = pts.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      let y = pos.getY(i) + Math.sin(elapsed + i) * 0.003 * particleSpeed
      if (y > 10) y = 1
      pos.setY(i, y)
    }
    pos.needsUpdate = true
  }
}
