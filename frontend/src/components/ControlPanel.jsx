import React, { useState } from 'react'
import './ControlPanel.css'

// Optional framer-motion import
let motion = { div: 'div', button: 'button' }
try {
  const framerMotion = require('framer-motion')
  motion = framerMotion.motion
} catch (e) {
  // Framer motion not available, use regular divs
  motion = { div: 'div', button: 'button' }
}

const machineIcons = {
  'Cutting': '✂️',
  'Assembly': '⚙️',
  'Packaging': '📦',
  'default': '🏭'
}

function ControlPanel({ 
  machines = [], 
  onStart, 
  onPause, 
  onReset,
  onUpdateMachine, 
  onSetSpeed,
  onSetGenerationRate,
  onAddMachine,
  onDeleteMachine,
  onSaveConfig,
  onLoadConfig,
  savedConfigs = [],
  itemTypes = [],
  isRunning = false, 
  isPaused = false,
  simulationSpeed = 1.0,
  generationRate = 0.5,
  selectedMachine,
  onSelectMachine
}) {
  const [editingMachine, setEditingMachine] = useState(null)
  const [editValues, setEditValues] = useState({})
  const [showAddMachine, setShowAddMachine] = useState(false)
  const [newMachine, setNewMachine] = useState({ name: '', next: null, takt_time: 5.0, buffer: 2 })
  const [showSaveConfig, setShowSaveConfig] = useState(false)
  const [configName, setConfigName] = useState('')
  const [configDescription, setConfigDescription] = useState('')

  const handleEdit = (machine) => {
    setEditingMachine(machine.id)
    setEditValues({
      takt_time: machine.takt_time,
      buffer: machine.buffer,
    })
  }

  const handleSave = (machineId) => {
    onUpdateMachine(machineId, editValues)
    setEditingMachine(null)
    setEditValues({})
  }

  const handleCancel = () => {
    setEditingMachine(null)
    setEditValues({})
  }

  const MotionDiv = motion.div || 'div'
  const MotionButton = motion.button || 'button'
  
  return (
    <MotionDiv 
      className="control-panel"
    >
      <h2>🎛️ Controls</h2>
      
      {/* Control buttons */}
      <div className="button-group">
        <MotionButton
          onClick={onStart}
          disabled={isRunning && !isPaused}
          className="btn btn-start"
        >
          {isPaused ? '▶️ Resume' : '▶️ Start'}
        </MotionButton>
        <MotionButton
          onClick={onPause}
          disabled={!isRunning || isPaused}
          className="btn btn-pause"
        >
          ⏸️ Pause
        </MotionButton>
        <MotionButton
          onClick={onReset}
          className="btn btn-reset"
        >
          🔄 Reset
        </MotionButton>
      </div>

      {/* Speed control */}
      <div className="control-section">
        <label className="control-label">
          ⚡ Simulation Speed: {simulationSpeed.toFixed(1)}x
        </label>
        <input
          type="range"
          min="0.5"
          max="5"
          step="0.1"
          value={simulationSpeed}
          onChange={(e) => onSetSpeed(parseFloat(e.target.value))}
          className="slider"
        />
        <div className="slider-labels">
          <span>0.5x</span>
          <span>5x</span>
        </div>
      </div>

      {/* Generation rate control */}
      <div className="control-section">
        <label className="control-label">
          📊 Item Generation Rate: {generationRate.toFixed(2)}/s
        </label>
        <input
          type="range"
          min="0.1"
          max="2"
          step="0.1"
          value={generationRate}
          onChange={(e) => onSetGenerationRate(parseFloat(e.target.value))}
          className="slider"
        />
        <div className="slider-labels">
          <span>0.1/s</span>
          <span>2/s</span>
        </div>
      </div>

      {/* Keyboard shortcuts hint */}
      <div className="shortcuts-hint">
        <small>💡 Shortcuts: Space (Start/Pause), Ctrl+R (Reset), +/- (Speed)</small>
      </div>

      {/* Machines section */}
      <div className="machines-section">
        <h3>🏭 Machines</h3>
        {machines.map((machine) => {
          const machineState = machines.find(m => m.id === machine.id)
          const isSelected = selectedMachine === machine.id
          
          return (
            <div 
              key={machine.id} 
              className={`machine-item ${isSelected ? 'selected' : ''}`}
              onClick={() => onSelectMachine(machine.id)}
            >
              <div className="machine-header">
                <div className="machine-title">
                  <span className="machine-icon">
                    {machineIcons[machine.name] || machineIcons.default}
                  </span>
                  <strong>{machine.name}</strong>
                </div>
                <span className={`status-badge ${machine.status || 'idle'}`}>
                  {machine.status || 'idle'}
                </span>
              </div>
              
              {editingMachine === machine.id ? (
                <div className="edit-form">
                  <div className="form-group">
                    <label>Takt Time (s):</label>
                    <div className="slider-input-group">
                      <input
                        type="range"
                        min="1"
                        max="20"
                        step="0.5"
                        value={editValues.takt_time}
                        onChange={(e) =>
                          setEditValues({
                            ...editValues,
                            takt_time: parseFloat(e.target.value),
                          })
                        }
                        className="slider"
                      />
                      <input
                        type="number"
                        step="0.1"
                        value={editValues.takt_time}
                        onChange={(e) =>
                          setEditValues({
                            ...editValues,
                            takt_time: parseFloat(e.target.value),
                          })
                        }
                        className="number-input"
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Buffer:</label>
                    <div className="slider-input-group">
                      <input
                        type="range"
                        min="1"
                        max="10"
                        step="1"
                        value={editValues.buffer}
                        onChange={(e) =>
                          setEditValues({
                            ...editValues,
                            buffer: parseInt(e.target.value),
                          })
                        }
                        className="slider"
                      />
                      <input
                        type="number"
                        step="1"
                        value={editValues.buffer}
                        onChange={(e) =>
                          setEditValues({
                            ...editValues,
                            buffer: parseInt(e.target.value),
                          })
                        }
                        className="number-input"
                      />
                    </div>
                  </div>
                  <div className="form-actions">
                    <MotionButton
                      onClick={() => handleSave(machine.id)}
                      className="btn btn-save"
                    >
                      ✓ Save
                    </MotionButton>
                    <MotionButton
                      onClick={handleCancel}
                      className="btn btn-cancel"
                    >
                      ✕ Cancel
                    </MotionButton>
                  </div>
                </div>
              ) : (
                <div className="machine-details">
                  <div className="detail-row">
                    <span>⏱️ Takt Time:</span>
                    <span className="value">{machine.takt_time}s</span>
                  </div>
                  <div className="detail-row">
                    <span>📦 Buffer:</span>
                    <span className="value">{machine.buffer}</span>
                  </div>
                  <div className="detail-row">
                    <span>🔄 In Progress:</span>
                    <span className="value">{machine.in_progress || 0}</span>
                  </div>
                  <div className="detail-row">
                    <span>✅ Completed:</span>
                    <span className="value">{machine.completed || 0}</span>
                  </div>
                  {machine.utilization !== undefined && (
                    <div className="detail-row">
                      <span>📈 Utilization:</span>
                      <span className={`value utilization ${machine.utilization < 30 ? 'low' : machine.utilization < 70 ? 'medium' : 'high'}`}>
                        {machine.utilization.toFixed(1)}%
                      </span>
                    </div>
                  )}
                  <MotionButton
                    onClick={(e) => {
                      e.stopPropagation()
                      handleEdit(machine)
                    }}
                    className="btn btn-edit"
                  >
                    ✏️ Edit
                  </MotionButton>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Add Machine Section */}
      <div className="machines-section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h3>➕ Add Machine</h3>
          <button 
            className="btn btn-edit"
            onClick={() => setShowAddMachine(!showAddMachine)}
            style={{ padding: '6px 12px', fontSize: '12px' }}
          >
            {showAddMachine ? '✕ Cancel' : '➕ Add'}
          </button>
        </div>
        
        {showAddMachine && (
          <div className="edit-form" style={{ marginTop: '12px' }}>
            <div className="form-group">
              <label>Machine Name:</label>
              <input
                type="text"
                value={newMachine.name}
                onChange={(e) => setNewMachine({ ...newMachine, name: e.target.value })}
                className="number-input"
                style={{ width: '100%' }}
                placeholder="e.g., Quality Control"
              />
            </div>
            <div className="form-group">
              <label>Next Machine ID (optional):</label>
              <input
                type="number"
                value={newMachine.next || ''}
                onChange={(e) => setNewMachine({ ...newMachine, next: e.target.value ? parseInt(e.target.value) : null })}
                className="number-input"
                placeholder="Leave empty for end of line"
              />
            </div>
            <div className="form-group">
              <label>Takt Time:</label>
              <input
                type="number"
                step="0.1"
                value={newMachine.takt_time}
                onChange={(e) => setNewMachine({ ...newMachine, takt_time: parseFloat(e.target.value) })}
                className="number-input"
              />
            </div>
            <div className="form-group">
              <label>Buffer:</label>
              <input
                type="number"
                step="1"
                value={newMachine.buffer}
                onChange={(e) => setNewMachine({ ...newMachine, buffer: parseInt(e.target.value) })}
                className="number-input"
              />
            </div>
            <div className="form-actions">
              <MotionButton
                onClick={async () => {
                  try {
                    await onAddMachine(newMachine)
                    setNewMachine({ name: '', next: null, takt_time: 5.0, buffer: 2 })
                    setShowAddMachine(false)
                  } catch (e) {
                    // Error handled in parent
                  }
                }}
                className="btn btn-save"
                disabled={!newMachine.name}
              >
                ✓ Add Machine
              </MotionButton>
            </div>
          </div>
        )}
      </div>

      {/* Delete Machine Section */}
      {machines.length > 0 && (
        <div className="machines-section">
          <h3>🗑️ Delete Machine</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {machines.map(machine => (
              <div key={machine.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px', background: 'rgba(244, 67, 54, 0.1)', borderRadius: '8px' }}>
                <span>{machine.name} (ID: {machine.id})</span>
                <MotionButton
                  onClick={() => {
                    if (window.confirm(`Delete machine "${machine.name}"?`)) {
                      onDeleteMachine(machine.id)
                    }
                  }}
                  className="btn btn-cancel"
                  style={{ padding: '6px 12px', fontSize: '12px' }}
                >
                  🗑️ Delete
                </MotionButton>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Save/Load Configuration Section */}
      <div className="machines-section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h3>💾 Save/Load Config</h3>
          <button 
            className="btn btn-edit"
            onClick={() => setShowSaveConfig(!showSaveConfig)}
            style={{ padding: '6px 12px', fontSize: '12px' }}
          >
            {showSaveConfig ? '✕ Cancel' : '💾 Save'}
          </button>
        </div>
        
        {showSaveConfig && (
          <div className="edit-form" style={{ marginTop: '12px' }}>
            <div className="form-group">
              <label>Configuration Name:</label>
              <input
                type="text"
                value={configName}
                onChange={(e) => setConfigName(e.target.value)}
                className="number-input"
                style={{ width: '100%' }}
                placeholder="e.g., Production Line A"
              />
            </div>
            <div className="form-group">
              <label>Description (optional):</label>
              <input
                type="text"
                value={configDescription}
                onChange={(e) => setConfigDescription(e.target.value)}
                className="number-input"
                style={{ width: '100%' }}
                placeholder="Brief description"
              />
            </div>
            <div className="form-actions">
              <MotionButton
                onClick={async () => {
                  try {
                    await onSaveConfig(configName, configDescription)
                    setConfigName('')
                    setConfigDescription('')
                    setShowSaveConfig(false)
                    alert('Configuration saved!')
                  } catch (e) {
                    // Error handled
                  }
                }}
                className="btn btn-save"
                disabled={!configName}
              >
                ✓ Save Config
              </MotionButton>
            </div>
          </div>
        )}

        {/* Load saved configs */}
        {savedConfigs.length > 0 && (
          <div style={{ marginTop: '16px' }}>
            <h4 style={{ fontSize: '14px', marginBottom: '8px' }}>Saved Configurations:</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {savedConfigs.map(config => (
                <div key={config.id} style={{ padding: '8px', background: 'rgba(33, 150, 243, 0.1)', borderRadius: '8px' }}>
                  <div style={{ fontWeight: '600', marginBottom: '4px' }}>{config.name}</div>
                  {config.description && <div style={{ fontSize: '12px', color: '#666', marginBottom: '4px' }}>{config.description}</div>}
                  <div style={{ fontSize: '11px', color: '#999' }}>
                    {new Date(config.timestamp * 1000).toLocaleString()}
                  </div>
                  <MotionButton
                    onClick={async () => {
                      if (window.confirm(`Load configuration "${config.name}"? This will reset the current simulation.`)) {
                        try {
                          await onLoadConfig(config.id)
                          alert('Configuration loaded!')
                        } catch (e) {
                          // Error handled
                        }
                      }
                    }}
                    className="btn btn-edit"
                    style={{ marginTop: '8px', padding: '6px 12px', fontSize: '12px', width: '100%' }}
                  >
                    📂 Load
                  </MotionButton>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Item Types Section */}
      {itemTypes.length > 0 && (
        <div className="machines-section">
          <h3>📦 Item Types</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {itemTypes.map(type => (
              <div key={type.id} style={{ 
                padding: '12px', 
                background: 'rgba(102, 126, 234, 0.1)', 
                borderRadius: '8px',
                border: `2px solid ${type.color}`
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: '600', color: type.color }}>{type.name}</div>
                    <div style={{ fontSize: '12px', color: '#666' }}>
                      Processing: {type.processing_time_multiplier}x
                    </div>
                  </div>
                  <div style={{ 
                    width: '24px', 
                    height: '24px', 
                    borderRadius: '50%', 
                    background: type.color,
                    border: '2px solid white',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                  }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </MotionDiv>
  )
}

export default ControlPanel
