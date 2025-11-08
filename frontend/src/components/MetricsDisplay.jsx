import React, { useMemo } from 'react'
import './MetricsDisplay.css'

// Optional recharts import
let Recharts = null
try {
  Recharts = require('recharts')
} catch (e) {
  console.warn('Recharts not available, charts will be disabled')
}

// Optional framer-motion import
let motion = { div: 'div' }
try {
  const framerMotion = require('framer-motion')
  motion = framerMotion.motion
} catch (e) {
  motion = { div: 'div' }
}

function MetricsDisplay({ state = {}, history = [], historicalMetrics = [] }) {
  const hasRecharts = Recharts !== null
  const MotionDiv = motion.div || 'div'
  
  const chartData = useMemo(() => {
    if (!hasRecharts) return []
    return history.slice(-30).map((point, index) => ({
      time: point.time?.toFixed(1) || '0',
      throughput: point.throughput || 0,
      itemsInSystem: point.itemsInSystem || 0,
      completed: point.completed || 0
    }))
  }, [history, hasRecharts])

  // Historical metrics from backend
  const historicalChartData = useMemo(() => {
    if (!hasRecharts || !historicalMetrics.length) return []
    return historicalMetrics.map((point, index) => ({
      time: point.timestamp?.toFixed(1) || index.toString(),
      throughput: point.throughput || 0,
      itemsInSystem: point.items_in_system || 0,
      completed: point.total_completed || 0
    }))
  }, [historicalMetrics, hasRecharts])

  // Historical utilization data
  const historicalUtilizationData = useMemo(() => {
    if (!hasRecharts || !historicalMetrics.length) return []
    const machineNames = state?.machines?.map(m => m.name) || []
    if (machineNames.length === 0) return []
    
    // Get latest utilization for each machine
    const latest = historicalMetrics[historicalMetrics.length - 1]
    if (!latest?.machine_utilization) return []
    
    return Object.entries(latest.machine_utilization).map(([id, util]) => {
      const machine = state?.machines?.find(m => m.id === parseInt(id))
      return {
        name: machine?.name || `Machine ${id}`,
        utilization: util || 0
      }
    })
  }, [historicalMetrics, state?.machines, hasRecharts])

  const utilizationData = useMemo(() => {
    if (!hasRecharts || !state?.machines) return []
    return state.machines.map(m => ({
      name: m.name,
      utilization: m.utilization || 0,
      status: m.status
    }))
  }, [state?.machines, hasRecharts])

  const getStatusColor = (status) => {
    return status === 'processing' ? '#4CAF50' : '#9e9e9e'
  }

  const getBottleneckStyle = (machineId) => {
    if (state?.bottleneck_machine_id === machineId) {
      return { border: '2px solid #f44336', boxShadow: '0 0 10px rgba(244, 67, 54, 0.5)' }
    }
    return {}
  }

  const { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, Legend } = Recharts || {}
  
  return (
    <MotionDiv className="metrics-display">
      <h3>📊 Metrics Dashboard</h3>
      
      {/* Key metrics grid */}
      <div className="metrics-grid">
        <div 
          className="metric-card"
          style={getBottleneckStyle(null)}
        >
          <div className="metric-icon">⏱️</div>
          <div className="metric-content">
            <span className="metric-label">Time</span>
            <span className="metric-value">{state?.timestamp?.toFixed(1) || 0}s</span>
          </div>
        </div>

        <div 
          className="metric-card"
        >
          <div className="metric-icon">📦</div>
          <div className="metric-content">
            <span className="metric-label">Items in System</span>
            <span className="metric-value">{state?.items_in_system || 0}</span>
          </div>
        </div>

        <div 
          className="metric-card"
        >
          <div className="metric-icon">⚡</div>
          <div className="metric-content">
            <span className="metric-label">Throughput</span>
            <span className="metric-value">{state?.throughput?.toFixed(2) || 0} items/s</span>
          </div>
        </div>

        <div 
          className="metric-card"
        >
          <div className="metric-icon">✅</div>
          <div className="metric-content">
            <span className="metric-label">Completed</span>
            <span className="metric-value">{state?.total_completed || 0}</span>
          </div>
        </div>

        <div 
          className="metric-card"
        >
          <div className="metric-icon">🔄</div>
          <div className="metric-content">
            <span className="metric-label">Avg Cycle Time</span>
            <span className="metric-value">{state?.avg_cycle_time?.toFixed(2) || 0}s</span>
          </div>
        </div>

        <div 
          className="metric-card"
        >
          <div className="metric-icon">🚦</div>
          <div className="metric-content">
            <span className="metric-label">Status</span>
            <span className={`metric-value status ${state?.simulation_paused ? 'paused' : state?.simulation_running ? 'running' : 'stopped'}`}>
              {state?.simulation_paused ? '⏸️ Paused' : state?.simulation_running ? '▶️ Running' : '⏹️ Stopped'}
            </span>
          </div>
        </div>
      </div>

      {/* Historical Throughput chart */}
      {hasRecharts && (historicalChartData.length > 0 || chartData.length > 0) && LineChart && (
        <div className="chart-container">
          <h4>📈 Historical Throughput Over Time</h4>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={historicalChartData.length > 0 ? historicalChartData : chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis 
                dataKey="time" 
                stroke="#666"
                fontSize={11}
                tick={{ fill: '#666' }}
                label={{ value: 'Time (s)', position: 'insideBottom', offset: -5 }}
              />
              <YAxis 
                stroke="#666"
                fontSize={11}
                tick={{ fill: '#666' }}
                label={{ value: 'Throughput (items/s)', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'rgba(255, 255, 255, 0.95)',
                  border: '1px solid #e0e0e0',
                  borderRadius: '8px'
                }}
              />
              <Line 
                type="monotone" 
                dataKey="throughput" 
                stroke="#667eea" 
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 5 }}
                name="Throughput"
              />
              <Line 
                type="monotone" 
                dataKey="itemsInSystem" 
                stroke="#4ECDC4" 
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 5 }}
                name="Items in System"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Machine utilization chart */}
      {hasRecharts && utilizationData.length > 0 && BarChart && (
        <div className="chart-container">
          <h4>📊 Machine Utilization</h4>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={utilizationData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis 
                dataKey="name" 
                stroke="#666"
                fontSize={11}
                tick={{ fill: '#666' }}
              />
              <YAxis 
                stroke="#666"
                fontSize={11}
                tick={{ fill: '#666' }}
                domain={[0, 100]}
                label={{ value: 'Utilization (%)', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'rgba(255, 255, 255, 0.95)',
                  border: '1px solid #e0e0e0',
                  borderRadius: '8px'
                }}
                formatter={(value) => `${value.toFixed(1)}%`}
              />
              <Bar dataKey="utilization" radius={[8, 8, 0, 0]}>
                {utilizationData.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={entry.utilization < 30 ? '#f44336' : entry.utilization < 70 ? '#ff9800' : '#4CAF50'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Historical Utilization Trend */}
      {hasRecharts && historicalMetrics.length > 0 && LineChart && state?.machines && (
        <div className="chart-container">
          <h4>📉 Utilization Trend (Last 60s)</h4>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={historicalMetrics.slice(-60)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis 
                dataKey="timestamp" 
                stroke="#666"
                fontSize={11}
                tick={{ fill: '#666' }}
                label={{ value: 'Time (s)', position: 'insideBottom', offset: -5 }}
              />
              <YAxis 
                stroke="#666"
                fontSize={11}
                tick={{ fill: '#666' }}
                domain={[0, 100]}
                label={{ value: 'Utilization (%)', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'rgba(255, 255, 255, 0.95)',
                  border: '1px solid #e0e0e0',
                  borderRadius: '8px'
                }}
                formatter={(value) => `${value?.toFixed(1) || 0}%`}
              />
              <Legend />
              {state.machines.map((machine, index) => {
                const colors = ['#667eea', '#4ECDC4', '#FFE66D', '#FF6B6B', '#95E1D3']
                return (
                  <Line 
                    key={machine.id}
                    type="monotone" 
                    dataKey={`util_${machine.id}`}
                    stroke={colors[index % colors.length]}
                    strokeWidth={2}
                    dot={false}
                    name={machine.name}
                    connectNulls
                  />
                )
              })}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      
      {!hasRecharts && (
        <div className="chart-container">
          <p style={{ color: '#666', fontSize: '14px' }}>
            Charts require recharts library. Run: npm install recharts
          </p>
        </div>
      )}

      {/* Bottleneck indicator */}
      {state?.bottleneck_machine_id && (
        <div className="bottleneck-alert">
          ⚠️ Bottleneck detected: Machine {state.bottleneck_machine_id} 
          ({state.machines?.find(m => m.id === state.bottleneck_machine_id)?.name || 'Unknown'})
        </div>
      )}

      {/* Machine wait times */}
      {state?.wait_times && Object.keys(state.wait_times).length > 0 && (
        <div className="wait-times">
          <h4>⏳ Wait Times</h4>
          <div className="wait-times-list">
            {state.machines?.map(machine => {
              const waitTime = state.wait_times[machine.id] || 0
              return (
                <div key={machine.id} className="wait-time-item">
                  <span>{machine.name}:</span>
                  <span className={waitTime > 2 ? 'high' : waitTime > 1 ? 'medium' : 'low'}>
                    {waitTime.toFixed(2)}s
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </MotionDiv>
  )
}

export default MetricsDisplay
