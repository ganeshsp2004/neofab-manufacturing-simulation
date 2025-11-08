import React, { useRef, useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

function Item({ position, item }) {
  const meshRef = useRef()
  
  // Fix position handling - position is an array [x, y, z]
  const targetPosition = useMemo(() => {
    if (Array.isArray(position)) {
      return new THREE.Vector3(position[0], position[1], position[2])
    }
    return new THREE.Vector3(0, 0.5, 0)
  }, [position[0], position[1], position[2]])
  
  const currentPosition = useRef(new THREE.Vector3(targetPosition.x, targetPosition.y, targetPosition.z))

  // Update current position when target changes
  useEffect(() => {
    currentPosition.current.set(targetPosition.x, targetPosition.y, targetPosition.z)
  }, [targetPosition])

  useFrame((state, delta) => {
    if (meshRef.current) {
      // Smooth movement with lerp
      currentPosition.current.lerp(targetPosition, delta * 5)
      meshRef.current.position.copy(currentPosition.current)
      
      // Gentle rotation
      meshRef.current.rotation.y += delta * 2
      
      // Subtle floating animation
      meshRef.current.position.y = currentPosition.current.y + Math.sin(state.clock.elapsedTime * 2 + (item?.id || 0)) * 0.05
    }
  })

  // Color based on item type or progress
  const color = useMemo(() => {
    // Use item type color if available, otherwise use progress-based color
    if (item?.color) {
      return item.color
    }
    const progress = item?.progress || 0
    if (progress < 0.33) return '#FF6B6B'
    if (progress < 0.66) return '#FFA500'
    return '#4CAF50'
  }, [item?.color, item?.progress])

  return (
    <mesh ref={meshRef} position={[targetPosition.x, targetPosition.y, targetPosition.z]}>
      <sphereGeometry args={[0.15, 12, 12]} />
      <meshStandardMaterial 
        color={color}
        emissive={color}
        emissiveIntensity={0.3}
        metalness={0.5}
        roughness={0.4}
      />
    </mesh>
  )
}

export default Item
