# Manufacturing Line Simulation - Enhanced Edition

A comprehensive, production-ready web application that simulates the flow of goods through a manufacturing line. The system features a robust FastAPI backend with real-time WebSocket support, and a stunning React frontend with advanced 3D visualization using Three.js and React Three Fiber.

## ✨ Key Features

- **Real-time 3D Visualization**: Beautiful 3D factory floor with animated machines, items, and conveyor belts
- **WebSocket Support**: Real-time updates without polling for better performance
- **Advanced Metrics**: Real-time charts, utilization tracking, bottleneck detection
- **Interactive Controls**: Speed control, generation rate adjustment, machine parameter editing
- **Modern UI**: Glassmorphism effects, smooth animations, gradient backgrounds
- **Performance Optimized**: Optimized for RTX 3050 6GB VRAM and similar GPUs
- **Keyboard Shortcuts**: Quick controls for common actions
- **Dynamic Machine Management**: Add/remove machines on the fly

## Features

- **3D Visualization**: Real-time 3D visualization of machines and items moving through the production line
- **Simulation Control**: Start, pause, and resume the simulation
- **Machine Management**: View and update machine parameters (takt_time, buffer) in real-time
- **Real-time Metrics**: Monitor throughput, cycle time, items in system, and completion status
- **RESTful API**: Clean API design with well-structured endpoints

## Project Structure

```
.
├── backend/
│   ├── main.py              # FastAPI application with simulation logic
│   └── requirements.txt     # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── App.jsx          # Main application component
│   │   └── main.jsx         # Entry point
│   ├── package.json         # Node.js dependencies
│   └── vite.config.js       # Vite configuration
└── README.md                # This file
```

## Setup Instructions

### Prerequisites

- Python 3.8 or higher
- Node.js 16 or higher
- npm or yarn
- Modern GPU (optimized for RTX 3050 6GB VRAM)

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Create a virtual environment (recommended):
   ```bash
   python -m venv venv
   ```

3. Activate the virtual environment:
   - On Windows:
     ```bash
     venv\Scripts\activate
     ```
   - On macOS/Linux:
     ```bash
     source venv/bin/activate
     ```

4. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

5. Run the backend server:
   ```bash
   python main.py
   ```

   The backend will start on `http://localhost:8000`

   Alternatively, you can use uvicorn directly:
   ```bash
   uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

   The frontend will start on `http://localhost:3000`

## 🚀 New Features in Enhanced Edition

### Backend Enhancements
- **WebSocket Support**: Real-time state updates via WebSocket (`/ws`)
- **Reset Simulation**: `POST /reset_simulation` - Reset all state
- **Speed Control**: `POST /set_speed` - Adjust simulation speed (0.5x - 5x)
- **Generation Rate**: `POST /set_generation_rate` - Control item generation rate
- **Machine Management**: `POST /add_machine`, `DELETE /machine/{id}` - Dynamic machine management
- **Enhanced Metrics**: Utilization tracking, bottleneck detection, wait time analysis

### Frontend Enhancements
- **Real-time Charts**: Throughput and utilization charts using Recharts
- **Modern UI**: Glassmorphism, gradients, smooth animations
- **Enhanced 3D**: Conveyor belts, animated machines, particle effects
- **Interactive Controls**: Sliders, visual indicators, machine selection
- **Keyboard Shortcuts**: Space (Start/Pause), Ctrl+R (Reset), +/- (Speed)
- **Connection Status**: Real-time WebSocket connection indicator
- **Error Handling**: User-friendly error messages and retry mechanisms

## API Endpoints

### GET /machines
Returns all machine data and their parameters.

**Response:**
```json
{
  "machines": [
    {
      "id": 1,
      "name": "Cutting",
      "next": 2,
      "takt_time": 5.0,
      "buffer": 2,
      "in_progress": 0,
      "completed": 0
    },
    ...
  ]
}
```

### POST /update_machine
Updates machine parameters.

**Request Body:**
```json
{
  "id": 2,
  "takt_time": 6.5,
  "buffer": 3
}
```

**Response:**
```json
{
  "message": "Machine updated",
  "machine": { ... }
}
```

### POST /start_simulation
Starts or resumes the simulation.

**Response:**
```json
{
  "message": "Simulation started"
}
```

### POST /pause_simulation
Pauses the simulation.

**Response:**
```json
{
  "message": "Simulation paused"
}
```

### GET /state
Returns the current state snapshot of the simulation.

**Response:**
```json
{
  "timestamp": 120.0,
  "items_in_system": 5,
  "throughput": 0.8,
  "total_completed": 7,
  "avg_cycle_time": 15.5,
  "simulation_speed": 1.0,
  "item_generation_rate": 0.5,
  "machine_utilization": {
    "1": 85.5,
    "2": 72.3,
    "3": 90.1
  },
  "wait_times": {
    "1": 0.5,
    "2": 1.2,
    "3": 0.3
  },
  "bottleneck_machine_id": 2,
  "machines": [
    {
      "id": 1,
      "status": "processing",
      "in_progress": 1,
      "completed": 10,
      "utilization": 85.5
    },
    ...
  ],
  "item_positions": [...],
  "simulation_running": true,
  "simulation_paused": false
}
```

### POST /reset_simulation
Resets the simulation to initial state.

**Response:**
```json
{
  "message": "Simulation reset"
}
```

### POST /set_speed
Sets the simulation speed multiplier.

**Request Body:**
```json
{
  "speed": 2.0
}
```

**Response:**
```json
{
  "message": "Simulation speed set to 2.0x",
  "speed": 2.0
}
```

### POST /set_generation_rate
Sets the item generation rate (items per second).

**Request Body:**
```json
{
  "rate": 1.0
}
```

### POST /add_machine
Adds a new machine to the simulation.

**Request Body:**
```json
{
  "name": "Quality Control",
  "next": 3,
  "takt_time": 4.0,
  "buffer": 2
}
```

### DELETE /machine/{machine_id}
Removes a machine from the simulation.

### WebSocket /ws
Real-time WebSocket connection for live state updates. Connects automatically and sends state updates every 100ms.

## Simulation Approach

### Design Choices

1. **Time-based Simulation**: The simulation uses a continuous time model that updates every 100ms. This provides smooth visualization while maintaining reasonable performance.

2. **Item Flow**: Items are automatically generated and enter the first machine. Each machine processes items for its `takt_time` duration before moving them to the next machine (if the buffer isn't full).

3. **Buffer Management**: Each machine has a buffer limit. If the next machine's buffer is full, items remain at the current machine until space becomes available.

4. **Threading**: The simulation runs in a background thread to avoid blocking the API server. This allows the API to remain responsive while the simulation runs continuously.

5. **State Management**: Machine state is protected with locks to ensure thread-safe access when the simulation updates machine data concurrently with API requests.

6. **3D Visualization**: The frontend uses React Three Fiber for declarative 3D rendering. Machines are represented as boxes, and items are shown as spheres that move between machines based on their processing progress.

### Metrics Calculation

- **Throughput**: Calculated as total completed items divided by simulation time
- **Cycle Time**: Average time for items to complete processing at each machine
- **Utilization**: Implicitly shown through machine status (processing vs idle)

## Usage

1. Start both the backend and frontend servers (see Setup Instructions above)

2. Open your browser to `http://localhost:3000`

3. Click "Start" to begin the simulation

4. Watch items flow through the machines in the stunning 3D visualization

5. Use the control panel to:
   - **Start/Pause/Reset** the simulation
   - **Adjust speed** using the speed slider (0.5x - 5x)
   - **Control generation rate** to adjust item flow
   - **Edit machine parameters** (takt_time, buffer) with intuitive sliders
   - **Select machines** by clicking them in the 3D view or control panel
   - **Monitor real-time metrics** with live charts

6. **Keyboard Shortcuts**:
   - `Space`: Start/Pause simulation
   - `Ctrl+R` / `Cmd+R`: Reset simulation
   - `+` / `-`: Increase/Decrease speed

7. Items appear as animated spheres with color-coded progress. Machines show:
   - Green when processing
   - Gray when idle
   - Blue when selected
   - Rotating gears and pulsing lights when active
   - Utilization percentages
   - Buffer capacity indicators

## Controls

- **Mouse**: Click and drag to rotate the 3D view
- **Scroll**: Zoom in/out
- **Start/Resume Button**: Begin or continue the simulation
- **Pause Button**: Pause the running simulation
- **Edit Button**: Modify machine parameters (takt_time and buffer)

## Technical Stack

### Backend
- **FastAPI**: Modern, fast web framework for building APIs
- **Python 3.8+**: Programming language
- **Threading**: For background simulation execution

### Frontend
- **React 18**: UI library
- **React Three Fiber**: React renderer for Three.js
- **Three.js**: 3D graphics library
- **Vite**: Build tool and dev server
- **@react-three/drei**: Useful helpers for React Three Fiber

## Future Enhancements (Optional Extensions)

The following features could be added for extra functionality:

- **Dynamic Line Editing**: Add or remove machines via the UI
- **Historical Metrics**: Graph throughput or utilization over time
- **Persistence**: Save and restore simulation state
- **WebSockets**: Stream updates instead of polling for better real-time performance
- **Multiple Flows**: Support multiple item types or parallel production lines

## Notes

- The simulation limits total items to 100 for demo purposes (can be adjusted in `backend/main.py`)
- Machine positions are spaced 3 units apart in the 3D visualization
- The frontend polls the `/state` endpoint every second for updates
- CORS is enabled for localhost development

## Troubleshooting

**Backend won't start:**
- Ensure port 8000 is not in use
- Check that all dependencies are installed correctly
- Verify Python version is 3.8 or higher

**Frontend won't start:**
- Ensure port 3000 is not in use
- Run `npm install` to ensure all dependencies are installed
- Check that Node.js version is 16 or higher

**No items appearing:**
- Make sure the simulation is started (click "Start" button)
- Check browser console for any errors
- Verify backend is running and accessible

**CORS errors:**
- Ensure backend CORS middleware is configured correctly
- Check that frontend is accessing the correct backend URL

