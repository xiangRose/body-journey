import * as THREE from 'three'

let celGradient: THREE.DataTexture | null = null

/** 赛璐璐渐变贴图，让 Toon 材质更有「卡通片」层次 */
export function getCelGradientMap(): THREE.DataTexture {
  if (celGradient) return celGradient
  const steps = 6
  const data = new Uint8Array(steps * 4)
  const stops = [0, 0.35, 0.55, 0.72, 0.88, 1]
  for (let i = 0; i < steps; i++) {
    const v = Math.round(stops[i] * 255)
    data[i * 4] = v
    data[i * 4 + 1] = v
    data[i * 4 + 2] = v
    data[i * 4 + 3] = 255
  }
  celGradient = new THREE.DataTexture(data, steps, 1, THREE.RGBAFormat)
  celGradient.minFilter = THREE.NearestFilter
  celGradient.magFilter = THREE.NearestFilter
  celGradient.needsUpdate = true
  return celGradient
}

export function applyCelShading(mat: THREE.MeshToonMaterial): THREE.MeshToonMaterial {
  mat.gradientMap = getCelGradientMap()
  return mat
}

export function addSkyDome(
  parent: THREE.Object3D,
  topColor: number,
  bottomColor: number,
  radius = 110
): THREE.Mesh {
  const geo = new THREE.SphereGeometry(radius, 40, 24)
  const top = new THREE.Color(topColor)
  const bottom = new THREE.Color(bottomColor)
  const colors = new Float32Array(geo.attributes.position.count * 3)
  for (let i = 0; i < geo.attributes.position.count; i++) {
    const y = geo.attributes.position.getY(i)
    const t = THREE.MathUtils.smoothstep(y / radius, -0.2, 0.75)
    const c = bottom.clone().lerp(top, t)
    colors[i * 3] = c.r
    colors[i * 3 + 1] = c.g
    colors[i * 3 + 2] = c.b
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  const dome = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })
  )
  dome.userData.skyDome = true
  parent.add(dome)
  return dome
}

/** 地面散落的小细胞/微粒，增加层次 */
export function scatterMicroProps(
  parent: THREE.Object3D,
  radius: number,
  count: number,
  palette: number[]
) {
  for (let i = 0; i < count; i++) {
    const r = 4 + Math.random() * (radius - 6)
    const a = Math.random() * Math.PI * 2
    const x = Math.cos(a) * r
    const z = Math.sin(a) * r
    const color = palette[i % palette.length]
    const size = 0.12 + Math.random() * 0.35

    const prop = new THREE.Mesh(
      new THREE.SphereGeometry(size, 8, 8),
      applyCelShading(
        new THREE.MeshToonMaterial({
          color,
          emissive: new THREE.Color(color),
          emissiveIntensity: 0.2
        })
      )
    )
    prop.position.set(x, size * 0.5, z)
    prop.rotation.set(Math.random(), Math.random(), Math.random())
    prop.userData.bob = Math.random() * 6
    prop.userData.baseY = size * 0.5
    parent.add(prop)
  }
}

/** 骨髓广场中心：造血干细胞树纪念碑 */
export function addHematopoieticMonument(parent: THREE.Object3D): THREE.Group {
  const root = new THREE.Group()

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(1.8, 3.2, 9, 12),
    applyCelShading(
      new THREE.MeshToonMaterial({
        color: 0xff6b9d,
        emissive: new THREE.Color(0xff6b9d),
        emissiveIntensity: 0.25
      })
    )
  )
  trunk.position.y = 4.5
  trunk.castShadow = true
  root.add(trunk)

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(1.6, 20, 20),
    applyCelShading(
      new THREE.MeshToonMaterial({
        color: 0xffd166,
        emissive: new THREE.Color(0xffd166),
        emissiveIntensity: 0.55
      })
    )
  )
  core.position.y = 9.5
  core.userData.bob = 0
  core.userData.baseY = 9.5
  root.add(core)

  for (let i = 0; i < 6; i++) {
    const branch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.45, 4.5, 8),
      applyCelShading(new THREE.MeshToonMaterial({ color: 0xff8ec8 }))
    )
    const angle = (i / 6) * Math.PI * 2
    branch.position.set(Math.cos(angle) * 2.2, 7 + (i % 2) * 0.8, Math.sin(angle) * 2.2)
    branch.rotation.z = Math.cos(angle) * 0.55
    branch.rotation.x = Math.sin(angle) * 0.55
    root.add(branch)

    const bud = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 10, 10),
      applyCelShading(
        new THREE.MeshToonMaterial({
          color: 0x5eead4,
          emissive: new THREE.Color(0x5eead4),
          emissiveIntensity: 0.35
        })
      )
    )
    bud.position.copy(branch.position)
    bud.position.y += 2.4
    bud.userData.bob = i * 0.9
    bud.userData.baseY = bud.position.y
    root.add(bud)
  }

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(5.5, 0.18, 8, 48),
    applyCelShading(
      new THREE.MeshToonMaterial({
        color: 0xffffff,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.15
      })
    )
  )
  ring.rotation.x = Math.PI / 2
  ring.position.y = 0.15
  root.add(ring)

  parent.add(root)
  return root
}

/** 环形地面纹理层：同心圆 + 微血管纹路 */
export function addGroundLayers(
  parent: THREE.Object3D,
  radius: number,
  outer: number,
  inner: number,
  accent: number
) {
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 72),
    applyCelShading(
      new THREE.MeshToonMaterial({
        color: outer,
        emissive: new THREE.Color(outer),
        emissiveIntensity: 0.06
      })
    )
  )
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  parent.add(floor)

  for (let i = 1; i <= 4; i++) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(radius * (0.22 * i) - 0.15, radius * (0.22 * i), 64),
      applyCelShading(
        new THREE.MeshToonMaterial({
          color: i % 2 === 0 ? inner : accent,
          transparent: true,
          opacity: 0.35,
          emissive: new THREE.Color(accent),
          emissiveIntensity: 0.08
        })
      )
    )
    ring.rotation.x = -Math.PI / 2
    ring.position.y = 0.03 + i * 0.01
    parent.add(ring)
  }
}
