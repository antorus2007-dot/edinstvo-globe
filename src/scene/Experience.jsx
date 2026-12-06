import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import { EARTH_R, RING_R, RING_Y, SUN } from '../config.js'
import { countries, findCountry } from '../data.js'
import { motion } from '../motion.js'
import { atmoFrag, atmoVert, earthFrag, earthVert, flagFrag, flagVert } from './shaders.js'

const base = import.meta.env.BASE_URL
const SUN_VEC = new THREE.Vector3(...SUN).normalize()
const LIGHT_A = new THREE.Vector3(0.45, 0.55, 0.7).normalize()
const LIGHT_B = new THREE.Vector3(-0.65, 0.15, -0.25).normalize()
const look = new THREE.Vector3()
const outward = new THREE.Vector3()
const anchorPos = new THREE.Vector3()
const toCam = new THREE.Vector3()
const projected = new THREE.Vector3()

function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function starTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const g = canvas.getContext('2d')
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  grd.addColorStop(0, 'rgba(255,250,242,1)')
  grd.addColorStop(0.4, 'rgba(243,238,230,0.35)')
  grd.addColorStop(1, 'rgba(243,238,230,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(canvas)
}

function Stars() {
  const positions = useMemo(() => {
    const rand = mulberry32(23)
    const count = 150
    const arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const r = 24 + rand() * 34
      const th = rand() * Math.PI * 2
      const ph = Math.acos(2 * rand() - 1)
      arr[i * 3] = r * Math.sin(ph) * Math.cos(th)
      arr[i * 3 + 1] = r * Math.cos(ph) * 0.7
      arr[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th)
    }
    return arr
  }, [])
  const map = useMemo(() => starTexture(), [])

  return (
    <points raycast={() => null}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={positions.length / 3} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        map={map}
        color="#f3eee6"
        size={0.055}
        transparent
        opacity={0.55}
        depthWrite={false}
        sizeAttenuation
        toneMapped={false}
      />
    </points>
  )
}

function Atmosphere({ radius, power, intensity }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uSun: { value: SUN_VEC },
          uPower: { value: power },
          uIntensity: { value: intensity },
          uReveal: { value: 0 },
        },
        vertexShader: atmoVert,
        fragmentShader: atmoFrag,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [power, intensity],
  )

  useFrame(() => {
    mat.uniforms.uReveal.value = motion.reveal
  })

  return (
    <mesh material={mat} raycast={() => null} scale={radius}>
      <sphereGeometry args={[1, 48, 32]} />
    </mesh>
  )
}

function Earth() {
  const maps = useTexture({
    day: `${base}textures/earth-day.jpg`,
    night: `${base}textures/earth-night.jpg`,
  })
  const mesh = useRef(null)
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uDay: { value: maps.day },
          uNight: { value: maps.night },
          uSun: { value: SUN_VEC },
          uReveal: { value: 0 },
        },
        vertexShader: earthVert,
        fragmentShader: earthFrag,
      }),
    [maps],
  )

  useLayoutEffect(() => {
    for (const tex of [maps.day, maps.night]) {
      tex.colorSpace = THREE.SRGBColorSpace
      tex.anisotropy = 8
      tex.needsUpdate = true
    }
  }, [maps])

  useFrame((_, dt) => {
    mat.uniforms.uReveal.value = motion.reveal
    if (mesh.current && !motion.reduced) mesh.current.rotation.y += dt * 0.028
  })

  return (
    <group>
      <mesh ref={mesh} material={mat} rotation={[0, -3.55, 0]}>
        <sphereGeometry args={[EARTH_R, 64, 48]} />
      </mesh>
      <Atmosphere radius={EARTH_R * 1.04} power={5.4} intensity={0.62} />
    </group>
  )
}

function makeFlagMaterial(texture, phase, width) {
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: texture },
      uTime: { value: 0 },
      uPhase: { value: phase },
      uSettle: { value: 0 },
      uAmp: { value: 1 },
      uHover: { value: 0 },
      uReduced: { value: 0 },
      uWidth: { value: width },
      uLightA: { value: LIGHT_A },
      uLightB: { value: LIGHT_B },
    },
    vertexShader: flagVert,
    fragmentShader: flagFrag,
    side: THREE.DoubleSide,
  })
}

function FlagMount({ flag }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const group = ref.current
    group.position.set(flag.position[0], flag.position[1], flag.position[2])
    group.lookAt(0, RING_Y, 0)
    group.updateMatrixWorld()
    motion.anchors.set(flag.code, group)
  }, [flag])

  const cord = 0.07
  return (
    <group ref={ref}>
      <mesh position={[0, -cord / 2, 0]} raycast={() => null} material={flag.brass}>
        <cylinderGeometry args={[0.0032, 0.0032, cord, 6]} />
      </mesh>
      <mesh position={[0, -cord + 0.006, 0]} raycast={() => null} material={flag.brass}>
        <boxGeometry args={[flag.w, 0.012, 0.012]} />
      </mesh>
      <mesh
        geometry={flag.geom}
        material={flag.mat}
        position={[0, -cord - flag.h / 2, 0]}
        userData={{ code: flag.code, index: flag.index }}
        ref={(node) => {
          if (node) motion.flagMeshes.set(flag.code, node)
        }}
      />
    </group>
  )
}

function FlagRing() {
  const textures = useTexture(countries.map((c) => `${base}flags/${c.code}.png`))
  const brass = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#e2c48a'),
        metalness: 0.58,
        roughness: 0.32,
        emissive: new THREE.Color('#4a3214'),
        emissiveIntensity: 0.22,
      }),
    [],
  )

  const flags = useMemo(() => {
    const n = countries.length
    return countries.map((c, i) => {
      const tex = textures[i]
      const ratio = tex.image.width / Math.max(1, tex.image.height)
      let h = 0.36
      let w = h * ratio
      if (w > 0.5) {
        w = 0.5
        h = w / ratio
      }
      const a = ((i + 0.5) / n) * Math.PI * 2 + Math.PI / 2
      return {
        code: c.code,
        index: i,
        w,
        h,
        geom: new THREE.PlaneGeometry(w, h, 18, 12),
        mat: makeFlagMaterial(tex, i / n, w),
        brass,
        position: [Math.cos(a) * RING_R, RING_Y, Math.sin(a) * RING_R],
      }
    })
  }, [textures, brass])

  useFrame((state, dt) => {
    const active = motion.pinned || motion.hover
    for (const flag of flags) {
      const u = flag.mat.uniforms
      u.uTime.value = state.clock.elapsedTime
      u.uSettle.value = motion.settle
      u.uAmp.value = motion.reduced ? 0.2 : 1
      u.uReduced.value = motion.reduced ? 1 : 0
      const hot = active === flag.code ? 1 : 0
      u.uHover.value += (hot - u.uHover.value) * (1 - Math.exp(-7 * dt))
    }
  })

  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, RING_Y, 0]} raycast={() => null} material={brass}>
        <torusGeometry args={[RING_R, 0.011, 12, 180]} />
      </mesh>
      {flags.map((flag) => (
        <FlagMount key={flag.code} flag={flag} />
      ))}
    </group>
  )
}

function CameraRig() {
  const { camera, size } = useThree()
  useLayoutEffect(() => {
    const c = motion.cam
    camera.position.set(c.x, c.y, c.z)
    look.set(c.lx, c.ly, c.lz)
    camera.lookAt(look)
  }, [camera])

  useFrame((_, dt) => {
    const narrow = size.width < 820
    const aspect = size.width / Math.max(1, size.height)
    const fit = narrow ? 1.38 : aspect < 1.35 ? 1.12 : 1
    const t = motion.cam
    const lookY = t.ly + (narrow ? -0.42 : 0)
    const k = 1 - Math.exp(-(motion.reduced ? 9 : 2.6) * dt)
    const tx = t.lx + (t.x - t.lx) * fit
    const ty = lookY + (t.y - t.ly) * fit
    const tz = t.lz + (t.z - t.lz) * fit
    camera.position.x += (tx - camera.position.x) * k
    camera.position.y += (ty - camera.position.y) * k
    camera.position.z += (tz - camera.position.z) * k
    look.x += (t.lx - look.x) * k
    look.y += (lookY - look.y) * k
    look.z += (t.lz - look.z) * k
    camera.lookAt(look)
  })

  return null
}

function Interaction({ labelRef }) {
  const { gl, camera } = useThree()
  const ray = useMemo(() => new THREE.Raycaster(), [])
  const drag = useRef({ down: false, vel: 0, tiltVel: 0, dx: 0, dy: 0 })
  const rect = useRef(null)

  useEffect(() => {
    const el = gl.domElement
    const measure = () => {
      rect.current = el.getBoundingClientRect()
    }
    measure()
    const d = drag.current
    const down = (e) => {
      if (e.button !== undefined && e.button !== 0) return
      d.down = true
      d.lx = e.clientX
      d.ly = e.clientY
      el.classList.add('is-dragging')
    }
    const move = (e) => {
      const r = rect.current
      if (r) {
        motion.pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1
        motion.pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1
      }
      motion.pointerOn = true
      if (!d.down) return
      d.dx += e.clientX - d.lx
      d.dy += e.clientY - d.ly
      d.lx = e.clientX
      d.ly = e.clientY
    }
    const up = () => {
      d.down = false
      el.classList.remove('is-dragging')
    }
    const leave = () => {
      motion.pointerOn = false
      motion.hover = null
    }
    const key = (e) => {
      if (e.key === 'ArrowLeft') motion.spin += 0.32
      if (e.key === 'ArrowRight') motion.spin -= 0.32
    }
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    el.addEventListener('pointerleave', leave)
    window.addEventListener('resize', measure)
    window.addEventListener('keydown', key)
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      el.removeEventListener('pointerleave', leave)
      window.removeEventListener('resize', measure)
      window.removeEventListener('keydown', key)
    }
  }, [gl])

  useFrame((_, dt) => {
    const rig = motion.rig
    const d = drag.current
    if (rig) {
      if (d.down) {
        const yaw = d.dx * 0.0052
        motion.spin += yaw
        d.vel = yaw / Math.max(dt, 0.001)
        const pitch = d.dy * 0.0022
        motion.tilt += pitch
        d.tiltVel = pitch / Math.max(dt, 0.001)
        d.dx = 0
        d.dy = 0
      } else {
        motion.spin += d.vel * dt
        motion.tilt += d.tiltVel * dt
        const decay = Math.exp(-1.7 * dt)
        d.vel *= decay
        d.tiltVel *= Math.exp(-2.6 * dt)
        if (!motion.reduced) motion.spin += 0.1 * dt
      }
      motion.tilt = THREE.MathUtils.clamp(motion.tilt, -0.22, 0.48)
      rig.rotation.y = motion.spin + motion.scrollTurn
      rig.rotation.x = motion.tilt
    }

    const assembly = motion.assembly
    if (assembly) {
      const reveal = motion.reveal
      assembly.scale.setScalar(0.965 + 0.035 * reveal)
      assembly.rotation.y = (1 - reveal) * 0.28
    }

    if (!motion.pointerOn || d.down) {
      if (!motion.pinned) motion.hover = null
    } else if (motion.flagMeshes.size) {
      ray.setFromCamera(motion.pointer, camera)
      const hits = ray.intersectObjects([...motion.flagMeshes.values()], false)
      motion.hover = hits[0]?.object.userData.code ?? null
    }

    const code = d.down ? motion.pinned : motion.pinned || motion.hover
    const el = labelRef.current
    if (el) placePlaque(el, code, camera, rect.current)

    if (code !== motion._hot) {
      motion._hot = code
      document.querySelectorAll('.row.is-hot').forEach((node) => node.classList.remove('is-hot'))
      if (code) document.querySelector(`.row[data-code="${code}"]`)?.classList.add('is-hot')
      gl.domElement.style.cursor = code && !d.down ? 'pointer' : d.down ? 'grabbing' : 'grab'
    }
  })

  return null
}

function placePlaque(el, code, camera, rect) {
  if (!code || !rect) {
    el.style.opacity = '0'
    return
  }
  const country = findCountry(code)
  const anchor = motion.anchors.get(code)
  if (!country || !anchor) {
    el.style.opacity = '0'
    return
  }
  if (el.dataset.code !== code) {
    el.dataset.code = code
    el.querySelector('.plaque-idx').textContent = String(countryIndex(code)).padStart(2, '0')
    el.querySelector('.plaque-name').textContent = country.name
  }

  anchor.getWorldPosition(anchorPos)
  outward.copy(anchorPos)
  if (outward.lengthSq() < 1e-6) outward.set(0, 0, 1)
  outward.normalize()
  toCam.copy(camera.position).sub(anchorPos).normalize()
  const facing = outward.dot(toCam)
  projected.copy(anchorPos).project(camera)
  const inFront = projected.z < 1 && facing > 0.02

  if (!inFront) {
    el.style.opacity = '0'
    return
  }

  const x = (projected.x * 0.5 + 0.5) * rect.width + rect.left
  const y = (-projected.y * 0.5 + 0.5) * rect.height + rect.top
  el.style.opacity = '1'
  el.style.transform = `translate(${x}px, ${y}px) translate(-50%, calc(-100% - 14px))`
}

function countryIndex(code) {
  const i = countries.findIndex((c) => c.code === code)
  return i < 0 ? 1 : i + 1
}

function Effects() {
  const mobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 820px)').matches
  const [on, setOn] = useState(() => !mobile && !motion.reduced)
  const bad = useRef(0)
  const age = useRef(0)

  useFrame((_, dt) => {
    if (!on) return
    age.current += dt
    if (age.current < 2.4) return
    if (dt > 0.022) bad.current += 1
    else bad.current = Math.max(0, bad.current - 1)
    if (bad.current > 80) setOn(false)
  })

  if (!on) return null
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <Bloom mipmapBlur intensity={0.32} luminanceThreshold={0.9} luminanceSmoothing={0.12} />
      <Vignette eskil={false} offset={0.16} darkness={0.68} />
    </EffectComposer>
  )
}

export default function Experience({ labelRef }) {
  useEffect(() => {
    motion.assets = 1
    window.dispatchEvent(new Event('orbita-ready'))
  }, [])

  return (
    <>
      <color attach="background" args={['#100e0c']} />
      <ambientLight intensity={0.34} color="#f4ecdf" />
      <directionalLight position={[5.5, 2.4, 3.2]} intensity={2.5} color="#fff1dc" />
      <directionalLight position={[-4.5, 1.2, -2.5]} intensity={0.75} color="#b9c6d4" />
      <Stars />
      <group ref={(node) => { motion.rig = node }}>
        <group ref={(node) => { motion.assembly = node }}>
          <Earth />
          <FlagRing />
        </group>
      </group>
      <CameraRig />
      <Interaction labelRef={labelRef} />
      <Effects />
    </>
  )
}
