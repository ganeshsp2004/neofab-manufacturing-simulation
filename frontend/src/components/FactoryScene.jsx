import React, { useMemo } from 'react'
import { Grid, Environment, ContactShadows } from '@react-three/drei'
import Machine from './Machine'
import Item from './Item'
import ConveyorBelt from './ConveyorBelt'

function FactoryScene({ machines = [], machineStates = [], itemPositions = [], selectedMachine, onMachineClick }) {
  const machinesWithState = useMemo(() => machines.map(machine => {
    const state = machineStates.find(s => s.id === machine.id)
    return state ? { ...machine, ...state } : { ...machine, status: 'idle', in_progress: 0, completed: 0, utilization: 0 }
  }), [machines, machineStates])

  const centeringOffset = useMemo(() => {
    if (machines.length === 0) return [0, 0, 0]
    let minX = Infinity, maxX = -Infinity
    machines.forEach(m => {
       const lineOffset = ((m.production_line || 1) - 1) * 12
       const x = (m.id - 1) * 3 + lineOffset
       if (x < minX) minX = x
       if (x > maxX) maxX = x
    })
    return [-((minX + maxX) / 2), 0, 0]
  }, [machines])

  return (
    <>
      {/* PROFESSIONAL ENV & LIGHTING */}
      <color attach="background" args={['#1e222a']} />{/* Deep slate background */}
      <fog attach="fog" args={['#1e222a', 35, 90]} />
      
      {/* Higher ambient light for general visibility */}
      <ambientLight intensity={0.7} />
      {/* Hemisphere light gives better 3D definition than just ambient */}
      <hemisphereLight intensity={0.5} color="#ffffff" groundColor="#000000" />
      {/* Main directional light for shadows */}
      <directionalLight
        position={[15, 25, 15]}
        intensity={1.5}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0001}
      />

      <group position={centeringOffset}>
        {machinesWithState.map((machine) => {
          const lineOffset = ((machine.production_line || 1) - 1) * 12
          const x = (machine.id - 1) * 3 + lineOffset
          const nextMachine = machinesWithState.find(m => m.id === machine.next)
          const isSelected = selectedMachine === machine.id
          
          return (
            <group key={machine.id}>
              <Machine
                position={[x, 0, (machine.production_line || 1) - 1]}
                machine={machine}
                isSelected={isSelected}
                onClick={() => onMachineClick(machine.id)}
              />
              {nextMachine && (
                <ConveyorBelt
                  start={[x, 0.3, (machine.production_line || 1) - 1]}
                  end={[((nextMachine.id - 1) * 3) + (((nextMachine.production_line || 1) - 1) * 12), 0.3, (nextMachine.production_line || 1) - 1]}
                  isActive={machine.status === 'processing'}
                />
              )}
            </group>
          )
        })}
        {itemPositions.slice(0, 100).map((item) => (
          <Item key={item.id} position={[item.x, item.y, item.z]} item={item} />
        ))}
      </group>

      {/* PROFESSIONAL GRID FLOOR */}
      <Grid
        position={[0, -0.01, 0]}
        args={[150, 150]}
        cellSize={1}
        cellThickness={0.7}
        cellColor="#334155" // Slate-700
        sectionSize={5}
        sectionThickness={1.2}
        sectionColor="#64748b" // Slate-500
        fadeDistance={60}
        infiniteGrid
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[300, 300]} />
        <meshStandardMaterial color="#0f172a" roughness={0.9} metalness={0.1} />
      </mesh>
      
      <ContactShadows position={[0, 0, 0]} opacity={0.5} scale={50} blur={2.5} far={5} resolution={512} color="#000000" />
      
      {/* OPTIONAL: Adds subtle realistic reflections if performance allows */}
      <Environment preset="city" intensity={0.5} />
    </>
  )
}

export default FactoryScene