import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'

function ConveyorBelt({ start, end, isActive }) {
  const beltRef = useRef()
  
  const length = Math.sqrt(
    Math.pow(end[0] - start[0], 2) + 
    Math.pow(end[2] - start[2], 2)
  )
  const midX = (start[0] + end[0]) / 2
  const midZ = (start[2] + end[2]) / 2
  const angle = Math.atan2(end[2] - start[2], end[0] - start[0])

  // Simplified animation
  useFrame((state, delta) => {
    // Just visual feedback, no texture offset needed
  })

  return (
    <group position={[midX, start[1], midZ]} rotation={[0, angle, 0]}>
      {/* Main belt - simplified */}
      <mesh ref={beltRef} receiveShadow>
        <boxGeometry args={[length, 0.1, 0.4]} />
        <meshStandardMaterial 
          color={isActive ? "#555555" : "#333333"}
          roughness={0.7}
          metalness={0.3}
        />
      </mesh>
      
      {/* Side rails - simplified */}
      <mesh position={[0, 0.05, -0.2]}>
        <boxGeometry args={[length, 0.05, 0.05]} />
        <meshStandardMaterial color="#666666" />
      </mesh>
      <mesh position={[0, 0.05, 0.2]}>
        <boxGeometry args={[length, 0.05, 0.05]} />
        <meshStandardMaterial color="#666666" />
      </mesh>
    </group>
  )
}

export default ConveyorBelt
