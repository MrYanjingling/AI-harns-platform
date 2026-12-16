import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'

import type { Device3DKind } from '@twin-studio/schema'

/** 100% 原创程序化 3D 设备预制体库（零外部资产版权风险） */
export function ProceduralDevice3D({
  kind = 'server-rack',
  accentColor = '#38bdf8',
}: {
  kind?: Device3DKind
  accentColor?: string
}) {
  const spinRef = useRef<THREE.Group>(null)
  const armRef = useRef<THREE.Group>(null)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (spinRef.current) spinRef.current.rotation.y = t * 3.2
    if (armRef.current) armRef.current.rotation.y = Math.sin(t * 0.9) * 0.65
  })

  switch (kind) {
    case 'server-rack':
      return (
        <group>
          <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.9, 2.3, 1.1]} />
            <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.28} />
          </mesh>
          {[0.35, 0.75, 1.15, 1.55, 1.95].map((y, i) => (
            <group key={i} position={[0, y, 0.56]}>
              <mesh>
                <boxGeometry args={[0.76, 0.24, 0.03]} />
                <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.4} />
              </mesh>
              <mesh position={[0.3, 0, 0.02]}>
                <boxGeometry args={[0.08, 0.04, 0.02]} />
                <meshStandardMaterial color={i === 0 ? '#22c55e' : accentColor} emissive={i === 0 ? '#22c55e' : accentColor} emissiveIntensity={2.2} />
              </mesh>
            </group>
          ))}
        </group>
      )

    case 'precision-ac':
      return (
        <group>
          <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.3, 2.2, 0.95]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.45} roughness={0.35} />
          </mesh>
          <mesh position={[0, 1.7, 0.49]}>
            <boxGeometry args={[1.05, 0.55, 0.03]} />
            <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.95, 0.49]}>
            <boxGeometry args={[0.55, 0.28, 0.03]} />
            <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={1.2} />
          </mesh>
        </group>
      )

    case 'cooling-tower':
      return (
        <group>
          <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[1.15, 1.45, 2.3, 24]} />
            <meshStandardMaterial color="#475569" metalness={0.5} roughness={0.42} />
          </mesh>
          <mesh position={[0, 2.4, 0]}>
            <cylinderGeometry args={[1.1, 1.15, 0.25, 24]} />
            <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.35} />
          </mesh>
          <group ref={spinRef} position={[0, 2.36, 0]}>
            {[0, 1, 2, 3].map((i) => (
              <mesh key={i} rotation={[0, (i * Math.PI) / 2, 0]} position={[0, 0, 0]}>
                <boxGeometry args={[1.8, 0.05, 0.22]} />
                <meshStandardMaterial color={accentColor} metalness={0.7} roughness={0.25} />
              </mesh>
            ))}
          </group>
        </group>
      )

    case 'transformer-3d':
      return (
        <group>
          <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.9, 1.8, 1.3]} />
            <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.35} />
          </mesh>
          {[-0.55, 0, 0.55].map((x, i) => (
            <mesh key={i} position={[x, 2.15, 0]} castShadow>
              <cylinderGeometry args={[0.1, 0.14, 0.7, 12]} />
              <meshStandardMaterial color="#b45309" roughness={0.3} metalness={0.4} />
            </mesh>
          ))}
          <mesh position={[0, 1.1, 0.67]}>
            <boxGeometry args={[0.5, 0.3, 0.03]} />
            <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={1.1} />
          </mesh>
        </group>
      )

    case 'battery-cab':
      return (
        <group>
          <mesh position={[0, 1.25, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.8, 2.5, 1.4]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.35} roughness={0.35} />
          </mesh>
          <mesh position={[0, 2.15, 0.72]}>
            <boxGeometry args={[2.5, 0.14, 0.04]} />
            <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={1.8} />
          </mesh>
          {[-0.85, 0, 0.85].map((x, i) => (
            <mesh key={i} position={[x, 1.05, 0.71]}>
              <boxGeometry args={[0.72, 1.75, 0.03]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.4} />
            </mesh>
          ))}
        </group>
      )

    case 'robot-arm':
      return (
        <group>
          <mesh position={[0, 0.22, 0]} castShadow>
            <cylinderGeometry args={[0.65, 0.75, 0.44, 20]} />
            <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.3} />
          </mesh>
          <group ref={armRef} position={[0, 0.44, 0]}>
            <mesh position={[0, 0.65, 0]} rotation={[0, 0, -0.2]} castShadow>
              <boxGeometry args={[0.28, 1.4, 0.28]} />
              <meshStandardMaterial color="#f59e0b" metalness={0.55} roughness={0.3} />
            </mesh>
            <mesh position={[0.45, 1.45, 0]} rotation={[0, 0, -1.1]} castShadow>
              <boxGeometry args={[0.22, 1.15, 0.22]} />
              <meshStandardMaterial color="#f59e0b" metalness={0.55} roughness={0.3} />
            </mesh>
            <mesh position={[1.0, 1.68, 0]}>
              <sphereGeometry args={[0.16, 16, 16]} />
              <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={1.6} />
            </mesh>
          </group>
        </group>
      )

    case 'agv-bot':
      return (
        <group>
          <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.3, 0.36, 1.8]} />
            <meshStandardMaterial color="#1e293b" metalness={0.65} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.5, 0]}>
            <cylinderGeometry args={[0.45, 0.45, 0.1, 20]} />
            <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.8} />
          </mesh>
          <mesh position={[0, 0.26, 0.91]}>
            <boxGeometry args={[0.9, 0.08, 0.04]} />
            <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={2.5} />
          </mesh>
        </group>
      )

    case 'ptz-camera':
      return (
        <group>
          <mesh position={[0, 1.5, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.1, 3.0, 12]} />
            <meshStandardMaterial color="#64748b" metalness={0.75} roughness={0.3} />
          </mesh>
          <mesh position={[0.35, 2.85, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.05, 0.05, 0.7, 10]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.75} roughness={0.3} />
          </mesh>
          <mesh position={[0.68, 2.6, 0]} castShadow>
            <sphereGeometry args={[0.24, 18, 18]} />
            <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.15} />
          </mesh>
        </group>
      )

    case 'smart-pole':
      return (
        <group>
          <mesh position={[0, 2.4, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.14, 4.8, 12]} />
            <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.3} />
          </mesh>
          <mesh position={[0.55, 4.7, 0]}>
            <boxGeometry args={[1.1, 0.1, 0.28]} />
            <meshStandardMaterial color="#f8fafc" emissive="#fde68a" emissiveIntensity={2.4} />
          </mesh>
          <mesh position={[0, 2.6, 0.14]}>
            <boxGeometry args={[0.42, 0.95, 0.06]} />
            <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={1.4} />
          </mesh>
        </group>
      )

    case 'storage-tank':
      return (
        <group>
          <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[1.3, 1.3, 2.6, 24]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.25} />
          </mesh>
          <mesh position={[0, 2.8, 0]} castShadow>
            <sphereGeometry args={[1.3, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.25} />
          </mesh>
          <mesh position={[0, 1.5, 1.31]}>
            <boxGeometry args={[0.16, 1.8, 0.04]} />
            <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={1.4} />
          </mesh>
        </group>
      )

    case 'solar-unit':
      return (
        <group>
          <mesh position={[0, 0.5, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.12, 1.0, 10]} />
            <meshStandardMaterial color="#64748b" metalness={0.75} roughness={0.35} />
          </mesh>
          <mesh position={[0, 1.05, 0]} rotation={[-0.45, 0, 0]} castShadow>
            <boxGeometry args={[2.6, 0.08, 1.6]} />
            <meshStandardMaterial color="#1d4ed8" metalness={0.85} roughness={0.18} />
          </mesh>
        </group>
      )

    case 'generator':
      return (
        <group>
          <mesh position={[0, 0.85, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.8, 1.7, 1.3]} />
            <meshStandardMaterial color="#b45309" metalness={0.55} roughness={0.4} />
          </mesh>
          <mesh position={[-0.9, 2.0, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.12, 0.9, 12]} />
            <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0.4, 0.9, 0.67]}>
            <boxGeometry args={[1.2, 0.7, 0.04]} />
            <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.5} />
          </mesh>
        </group>
      )
  }
}
