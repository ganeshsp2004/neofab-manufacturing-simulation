import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text, RoundedBox } from '@react-three/drei'

function Machine({ position, machine, isSelected, onClick }) {
  const groupRef = useRef()
  const status = machine?.status || (machine?.in_progress > 0 ? 'processing' : 'idle')
  const isProcessing = status === 'processing'
  
  // HIGH VISIBILITY PROFESSIONAL THEME
  const colors = {
    processing: '#10B981', // Emerald green (sharper)
    idle: '#F59E0B',      // Amber (sharper)
    base: '#374151',      // Dark slate base for contrast
    body: '#94a3b8',      // Lighter "Slate-400" body - MUCH MORE VISIBLE
    highlight: isSelected ? '#3B82F6' : (isProcessing ? '#10B981' : '#64748B')
  }

  const utilization = machine?.utilization || 0

  useFrame((state) => {
    if (groupRef.current && isSelected) {
      groupRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 3) * 0.05
    }
  })

  return (
    <group 
      ref={groupRef}
      position={position}
      onClick={onClick}
      onPointerOver={() => document.body.style.cursor = 'pointer'}
      onPointerOut={() => document.body.style.cursor = 'default'}
    >
      {/* Darker Base for contrast with floor */}
      <mesh position={[0, 0.1, 0]} receiveShadow>
        <boxGeometry args={[1.8, 0.2, 1.8]} />
        <meshStandardMaterial color={colors.base} metalness={0.5} roughness={0.6} />
      </mesh>

      {/* Lighter Machine Body for visibility */}
      <RoundedBox args={[1.4, 1.2, 1.4]} radius={0.1} smoothness={4} position={[0, 0.8, 0]} castShadow receiveShadow>
        <meshStandardMaterial 
          color={isSelected ? '#60a5fa' : colors.body} // Bright blue when selected
          metalness={0.4}
          roughness={0.5}
          envMapIntensity={1}
        />
      </RoundedBox>

      {/* Status Monitor Area - Dark glass look */}
      <group position={[0, 1.5, 0.71]}>
        <mesh>
          <planeGeometry args={[1.3, 0.45]} />
          <meshPhysicalMaterial 
             color="#000000"
             roughness={0.2}
             clearcoat={1}
             transparent
             opacity={0.8}
          />
        </mesh>
        <Text
          position={[0, 0, 0.01]}
          fontSize={0.18}
          fontWeight={800}
          color={isProcessing ? colors.processing : "white"}
          anchorX="center"
          anchorY="middle"
        >
          {machine?.name?.toUpperCase() || 'MACHINE'}
        </Text>
      </group>

      {/* Status Indicator Light (Top) */}
      <mesh position={[0, 1.45, 0]}>
        <boxGeometry args={[1.4, 0.05, 1.4]} />
        <meshStandardMaterial
          color={colors.highlight}
          emissive={colors.highlight}
          emissiveIntensity={isProcessing ? 2 : 0.5}
          toneMapped={false}
        />
      </mesh>
      {isProcessing && (
         <pointLight position={[0, 1.6, 0]} color={colors.processing} intensity={1} distance={3} />
      )}

      {/* Utilization Floating Text */}
      {utilization > 0 && (
        <Text
          position={[0, 2.2, 0]}
          fontSize={0.3}
          fontWeight={600}
          color={colors.highlight}
          anchorX="center"
          anchorY="bottom"
          outlineWidth={0.02}
          outlineColor={colors.base}
        >
          {utilization.toFixed(0)}%
        </Text>
      )}

      {/* Selection Highlight Ring */}
      {isSelected && (
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.2, 1.35, 32]} />
          <meshBasicMaterial color="#3B82F6" toneMapped={false} />
        </mesh>
      )}
    </group>
  )
}

export default Machine