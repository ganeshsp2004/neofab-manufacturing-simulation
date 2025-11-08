import React, { useState, useEffect, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import FactoryScene from './components/FactoryScene'
import ControlPanel from './components/ControlPanel'
import MetricsDisplay from './components/MetricsDisplay'
import './App.css'

const API_BASE = 'http://localhost:8000'
const WS_BASE = 'ws://localhost:8000'

function App() {
  const [machines, setMachines] = useState([])
  const [simulationState, setSimulationState] = useState(null)
  const [isRunning, setIsRunning] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [selectedMachine, setSelectedMachine] = useState(null)
  const [connectionStatus, setConnectionStatus] = useState('connecting')
  const [error, setError] = useState(null)
  const [savedConfigs, setSavedConfigs] = useState([])
  const [itemTypes, setItemTypes] = useState([])
  const wsRef = useRef(null)
  const metricsHistoryRef = useRef([])

  // Fetch machines, configs, and item types on mount
  useEffect(() => {
    fetchMachines()
    fetchSavedConfigs()
    fetchItemTypes()
  }, [])

  // WebSocket connection
  useEffect(() => {
    connectWebSocket()
    return () => {
      if (wsRef.current) {
        wsRef.current.close()
      }
    }
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
      
      switch(e.key) {
        case ' ':
          e.preventDefault()
          if (isRunning && !isPaused) {
            handlePause()
          } else {
            handleStart()
          }
          break
        case 'r':
        case 'R':
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault()
            handleReset()
          }
          break
        case '+':
        case '=':
          if (simulationState?.simulation_speed < 5) {
            handleSetSpeed(simulationState.simulation_speed + 0.5)
          }
          break
        case '-':
        case '_':
          if (simulationState?.simulation_speed > 0.5) {
            handleSetSpeed(simulationState.simulation_speed - 0.5)
          }
          break
      }
    }

    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [isRunning, isPaused, simulationState])

  const connectWebSocket = () => {
    try {
      const ws = new WebSocket(`${WS_BASE}/ws`)
      wsRef.current = ws

      ws.onopen = () => {
        setConnectionStatus('connected')
        setError(null)
      }

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          setSimulationState(data)
          setIsRunning(data.simulation_running)
          setIsPaused(data.simulation_paused)
          
          // Update metrics history
          if (metricsHistoryRef.current.length > 60) {
            metricsHistoryRef.current.shift()
          }
          metricsHistoryRef.current.push({
            time: data.timestamp,
            throughput: data.throughput,
            itemsInSystem: data.items_in_system,
            completed: data.total_completed
          })
        } catch (err) {
          console.error('Error parsing WebSocket message:', err)
        }
      }

      ws.onerror = (error) => {
        console.error('WebSocket error:', error)
        setConnectionStatus('error')
        // Don't show error immediately, try polling first
      }

      ws.onclose = () => {
        setConnectionStatus('disconnected')
        // Attempt to reconnect after 2 seconds
        setTimeout(() => {
          if (!wsRef.current || wsRef.current.readyState === WebSocket.CLOSED) {
            connectWebSocket()
          }
        }, 2000)
      }
    } catch (err) {
      console.error('Failed to connect WebSocket:', err)
      setConnectionStatus('error')
      startPolling()
    }
  }

  const startPolling = () => {
    // Start polling as fallback
    const pollInterval = setInterval(() => {
      fetchState()
    }, 1000)
    
    // Store interval ID for cleanup
    return () => {
      clearInterval(pollInterval)
    }
  }
  
  // Fallback polling when WebSocket fails
  useEffect(() => {
    if (connectionStatus === 'error' || connectionStatus === 'disconnected') {
      const cleanup = startPolling()
      return cleanup
    }
  }, [connectionStatus])

  const fetchMachines = async () => {
    try {
      const response = await fetch(`${API_BASE}/machines`)
      if (!response.ok) throw new Error('Network response was not ok')
      const data = await response.json()
      setMachines(data.machines || [])
    } catch (error) {
      console.error('Error fetching machines:', error)
      // Set default machines if backend is not available
      setMachines([
        { id: 1, name: "Cutting", next: 2, takt_time: 5.0, buffer: 2, in_progress: 0, completed: 0 },
        { id: 2, name: "Assembly", next: 3, takt_time: 7.5, buffer: 2, in_progress: 0, completed: 0 },
        { id: 3, name: "Packaging", next: null, takt_time: 3.0, buffer: 1, in_progress: 0, completed: 0 }
      ])
      if (connectionStatus !== 'error') {
        setError('Backend not available. Using default configuration.')
      }
    }
  }

  const fetchState = async () => {
    try {
      const response = await fetch(`${API_BASE}/state`)
      const data = await response.json()
      setSimulationState(data)
      setIsRunning(data.simulation_running)
      setIsPaused(data.simulation_paused)
    } catch (error) {
      console.error('Error fetching state:', error)
      setError('Failed to fetch simulation state')
    }
  }

  const handleStart = async () => {
    try {
      await fetch(`${API_BASE}/start_simulation`, { method: 'POST' })
      fetchState()
    } catch (error) {
      console.error('Error starting simulation:', error)
      setError('Failed to start simulation')
    }
  }

  const handlePause = async () => {
    try {
      await fetch(`${API_BASE}/pause_simulation`, { method: 'POST' })
      fetchState()
    } catch (error) {
      console.error('Error pausing simulation:', error)
      setError('Failed to pause simulation')
    }
  }

  const handleReset = async () => {
    if (window.confirm('Are you sure you want to reset the simulation? All progress will be lost.')) {
      try {
        await fetch(`${API_BASE}/reset_simulation`, { method: 'POST' })
        fetchMachines()
        fetchState()
        metricsHistoryRef.current = []
      } catch (error) {
        console.error('Error resetting simulation:', error)
        setError('Failed to reset simulation')
      }
    }
  }

  const handleSetSpeed = async (speed) => {
    try {
      await fetch(`${API_BASE}/set_speed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ speed })
      })
      fetchState()
    } catch (error) {
      console.error('Error setting speed:', error)
      setError('Failed to set simulation speed')
    }
  }

  const handleSetGenerationRate = async (rate) => {
    try {
      await fetch(`${API_BASE}/set_generation_rate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rate })
      })
      fetchState()
    } catch (error) {
      console.error('Error setting generation rate:', error)
      setError('Failed to set generation rate')
    }
  }

  const handleUpdateMachine = async (machineId, updates) => {
    try {
      const response = await fetch(`${API_BASE}/update_machine`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: machineId,
          ...updates,
        }),
      })
      const data = await response.json()
      setMachines((prev) =>
        prev.map((m) => (m.id === machineId ? data.machine : m))
      )
    } catch (error) {
      console.error('Error updating machine:', error)
      setError('Failed to update machine')
    }
  }

  const handleMachineClick = (machineId) => {
    setSelectedMachine(machineId === selectedMachine ? null : machineId)
  }

  const fetchSavedConfigs = async () => {
    try {
      const response = await fetch(`${API_BASE}/saved_configs`)
      const data = await response.json()
      setSavedConfigs(data.configs || [])
    } catch (error) {
      console.error('Error fetching saved configs:', error)
    }
  }

  const fetchItemTypes = async () => {
    try {
      const response = await fetch(`${API_BASE}/item_types`)
      const data = await response.json()
      setItemTypes(data.item_types || [])
    } catch (error) {
      console.error('Error fetching item types:', error)
    }
  }

  const handleAddMachine = async (machineData) => {
    try {
      const response = await fetch(`${API_BASE}/add_machine`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(machineData)
      })
      const data = await response.json()
      fetchMachines()
      return data
    } catch (error) {
      console.error('Error adding machine:', error)
      setError('Failed to add machine')
      throw error
    }
  }

  const handleDeleteMachine = async (machineId) => {
    try {
      await fetch(`${API_BASE}/machine/${machineId}`, { method: 'DELETE' })
      fetchMachines()
    } catch (error) {
      console.error('Error deleting machine:', error)
      setError('Failed to delete machine')
    }
  }

  const handleSaveConfig = async (name, description) => {
    try {
      const response = await fetch(`${API_BASE}/save_config`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description })
      })
      const data = await response.json()
      fetchSavedConfigs()
      return data
    } catch (error) {
      console.error('Error saving config:', error)
      setError('Failed to save configuration')
      throw error
    }
  }

  const handleLoadConfig = async (configId) => {
    try {
      const response = await fetch(`${API_BASE}/load_config`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config_id: configId })
      })
      const data = await response.json()
      fetchMachines()
      fetchState()
      return data
    } catch (error) {
      console.error('Error loading config:', error)
      setError('Failed to load configuration')
      throw error
    }
  }

  return (
    <div className="app-container">
      {error && (
        <div className="error-banner">
          {error}
          <button onClick={() => setError(null)}>×</button>
        </div>
      )}
      <div className="visualization-panel">
        <div className="visualization-header">
          <h1>Manufacturing Line Simulation</h1>
          <div className="connection-status">
            <span className={`status-dot ${connectionStatus}`}></span>
            <span>{connectionStatus}</span>
          </div>
        </div>
        <Canvas 
          camera={{ position: [10, 8, 10], fov: 50 }} 
          shadows={false}
          gl={{ antialias: false, powerPreference: "high-performance" }}
          dpr={[1, 1.5]}
        >
          <ambientLight intensity={0.5} />
          <directionalLight position={[10, 10, 5]} intensity={0.6} />
          <pointLight position={[-10, 10, -10]} intensity={0.2} />
          <FactoryScene
            machines={machines}
            machineStates={simulationState?.machines || []}
            itemPositions={simulationState?.item_positions || []}
            selectedMachine={selectedMachine}
            onMachineClick={handleMachineClick}
          />
          <OrbitControls 
            enablePan={true} 
            enableZoom={true} 
            enableRotate={true}
            minDistance={5}
            maxDistance={30}
            enableDamping={true}
            dampingFactor={0.05}
          />
        </Canvas>
      </div>
      <div className="controls-panel">
        {machines.length > 0 ? (
          <>
            <ControlPanel
              machines={machines}
              onStart={handleStart}
              onPause={handlePause}
              onReset={handleReset}
              onUpdateMachine={handleUpdateMachine}
              onSetSpeed={handleSetSpeed}
              onSetGenerationRate={handleSetGenerationRate}
              onAddMachine={handleAddMachine}
              onDeleteMachine={handleDeleteMachine}
              onSaveConfig={handleSaveConfig}
              onLoadConfig={handleLoadConfig}
              savedConfigs={savedConfigs}
              itemTypes={itemTypes}
              isRunning={isRunning}
              isPaused={isPaused}
              simulationSpeed={simulationState?.simulation_speed || 1.0}
              generationRate={simulationState?.item_generation_rate || 0.5}
              selectedMachine={selectedMachine}
              onSelectMachine={setSelectedMachine}
            />
        {simulationState && (
          <MetricsDisplay 
            state={simulationState} 
            history={metricsHistoryRef.current}
            historicalMetrics={simulationState?.historical_metrics || []}
          />
        )}
          </>
        ) : (
          <div style={{ padding: '20px', textAlign: 'center' }}>
            <h3>Loading...</h3>
            <p>Connecting to backend...</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default App
