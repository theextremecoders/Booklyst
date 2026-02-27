import React, { useEffect, useRef } from 'react'
import * as THREE from 'three'

/**
 * Three.js animated background:
 * - Floating glowing particles that drift upward
 * - Subtle mouse-parallax effect
 * - Responsive to dark/light mode
 */
export default function AnimatedBackground({ className = '' }: { className?: string }) {
  const mountRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    // ── Scene setup ──────────────────────────────────────────────
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(70, mount.clientWidth / mount.clientHeight, 0.1, 100)
    camera.position.z = 30

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(mount.clientWidth, mount.clientHeight)
    renderer.setClearColor(0x000000, 0)
    mount.appendChild(renderer.domElement)

    // ── Particles ────────────────────────────────────────────────
    const COUNT = 120
    const positions = new Float32Array(COUNT * 3)
    const sizes = new Float32Array(COUNT)
    const speeds = new Float32Array(COUNT)
    const offsets = new Float32Array(COUNT)

    for (let i = 0; i < COUNT; i++) {
      positions[i * 3 + 0] = (Math.random() - 0.5) * 60   // x
      positions[i * 3 + 1] = (Math.random() - 0.5) * 40   // y
      positions[i * 3 + 2] = (Math.random() - 0.5) * 20   // z
      sizes[i] = Math.random() * 2 + 0.5
      speeds[i] = Math.random() * 0.008 + 0.003
      offsets[i] = Math.random() * Math.PI * 2
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1))

    // Custom shader for glowing round particles
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color('#C26B38') },
        uTime: { value: 0 },
      },
      vertexShader: `
        attribute float size;
        uniform float uTime;
        varying float vAlpha;
        void main() {
          vec3 pos = position;
          pos.y += sin(uTime * 0.5 + pos.x * 0.3) * 0.5;
          pos.x += cos(uTime * 0.3 + pos.y * 0.2) * 0.3;
          vAlpha = 0.3 + 0.4 * sin(uTime + pos.z);
          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_PointSize = size * (300.0 / -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - vec2(0.5);
          float dist = length(uv);
          if (dist > 0.5) discard;
          float strength = 1.0 - dist * 2.0;
          strength = pow(strength, 2.0);
          gl_FragColor = vec4(uColor, strength * vAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })

    const particles = new THREE.Points(geo, mat)
    scene.add(particles)

    // ── Book-page meshes (flat rectangles floating in 3D) ─────────
    const bookGeo = new THREE.PlaneGeometry(1.2, 1.8)
    const bookMeshes: THREE.Mesh[] = []
    const isDark = document.documentElement.classList.contains('dark')

    for (let i = 0; i < 8; i++) {
      const hue = 0.06 + Math.random() * 0.08  // warm amber range
      const sat = 0.4 + Math.random() * 0.4
      const light = isDark ? 0.3 + Math.random() * 0.2 : 0.5 + Math.random() * 0.3
      const bookMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color().setHSL(hue, sat, light),
        transparent: true,
        opacity: 0.07 + Math.random() * 0.08,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
      const mesh = new THREE.Mesh(bookGeo, bookMat)
      mesh.position.set(
        (Math.random() - 0.5) * 50,
        (Math.random() - 0.5) * 35,
        (Math.random() - 0.5) * 15 - 5,
      )
      mesh.rotation.z = (Math.random() - 0.5) * 0.4
      mesh.rotation.x = (Math.random() - 0.5) * 0.2
      ;(mesh as any).userData = {
        speed: Math.random() * 0.003 + 0.001,
        rotSpeed: (Math.random() - 0.5) * 0.003,
        offset: Math.random() * Math.PI * 2,
      }
      scene.add(mesh)
      bookMeshes.push(mesh)
    }

    // ── Mouse parallax ───────────────────────────────────────────
    const mouse = { x: 0, y: 0 }
    const onMouseMove = (e: MouseEvent) => {
      mouse.x = (e.clientX / window.innerWidth - 0.5) * 2
      mouse.y = -(e.clientY / window.innerHeight - 0.5) * 2
    }
    window.addEventListener('mousemove', onMouseMove, { passive: true })

    // ── Resize ───────────────────────────────────────────────────
    const onResize = () => {
      if (!mount) return
      camera.aspect = mount.clientWidth / mount.clientHeight
      camera.updateProjectionMatrix()
      renderer.setSize(mount.clientWidth, mount.clientHeight)
    }
    window.addEventListener('resize', onResize)

    // ── Check dark mode changes ──────────────────────────────────
    const observer = new MutationObserver(() => {
      const dark = document.documentElement.classList.contains('dark')
      mat.uniforms.uColor.value.set(dark ? '#D4936A' : '#C26B38')
    })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

    // ── Animation loop ───────────────────────────────────────────
    let frameId = 0
    let t = 0
    const animate = () => {
      frameId = requestAnimationFrame(animate)
      t += 0.016
      mat.uniforms.uTime.value = t

      // Parallax camera drift
      camera.position.x += (mouse.x * 3 - camera.position.x) * 0.03
      camera.position.y += (mouse.y * 2 - camera.position.y) * 0.03

      // Float book meshes
      bookMeshes.forEach((m, i) => {
        const ud = m.userData
        m.position.y += Math.sin(t * ud.speed * 60 + ud.offset) * 0.008
        m.rotation.z += ud.rotSpeed
        m.rotation.y += ud.rotSpeed * 0.5
      })

      renderer.render(scene, camera)
    }
    animate()

    // ── Cleanup ──────────────────────────────────────────────────
    return () => {
      cancelAnimationFrame(frameId)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('resize', onResize)
      observer.disconnect()
      renderer.dispose()
      geo.dispose()
      mat.dispose()
      bookGeo.dispose()
      bookMeshes.forEach(m => (m.material as THREE.MeshBasicMaterial).dispose())
      try { mount.removeChild(renderer.domElement) } catch {}
    }
  }, [])

  return (
    <div
      ref={mountRef}
      className={`absolute inset-0 pointer-events-none overflow-hidden ${className}`}
      aria-hidden="true"
    />
  )
}
