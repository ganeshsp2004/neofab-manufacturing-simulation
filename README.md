# 🏭 Manufacturing Line Simulation — Enhanced Edition

A comprehensive, production-ready web application that **simulates the flow of goods through a manufacturing line**.  
The system features a **FastAPI backend** with **real-time WebSocket support**, and a **modern React frontend** with immersive **3D visualization using Three.js and React Three Fiber**.

---

## ✨ Key Highlights

- **Real-Time 3D Visualization**: Fully interactive 3D factory floor with animated machines, items, and conveyors  
- **WebSocket + Fallback Polling**: Real-time updates via WebSocket, with intelligent polling fallback for reliability  
- **Dynamic Machine Management**: Add, edit, or remove machines during simulation  
- **Config Save & Load**: Persist and reload full line configurations  
- **Advanced Metrics Dashboard**: Throughput, utilization, cycle time, and bottleneck insights  
- **Interactive Controls**: Adjust simulation speed, generation rate, and machine parameters  
- **Multiple Item Types**: Visual differentiation between Standard, Premium, and Express items  
- **Modern UI**: Glassmorphic design, animated transitions, gradient backgrounds  
- **Performance Optimized**: Efficient rendering tuned for GPUs like RTX 3050 6GB VRAM  
- **Keyboard Shortcuts**: Start, pause, reset, and adjust speed easily  

---

## 🚀 Features Overview

| Category | Description |
|-----------|--------------|
| **3D Visualization** | Real-time factory floor with smooth object animation |
| **Simulation Control** | Start, pause, resume, or reset with one click or key |
| **Machine Management** | Edit takt time, buffer sizes, add or delete machines live |
| **Metrics Dashboard** | Live throughput, utilization, bottleneck, and cycle-time graphs |
| **Config Management** | Save and load production line setups easily |
| **WebSocket Updates** | High-frequency state refresh for smooth visualization |
| **Fallback Polling** | Automatically switches to REST polling if WebSocket fails |

---

## 🧩 Project Structure

```
.
├── backend/
│   ├── main.py              # FastAPI app with simulation engine
│   └── requirements.txt     # Backend dependencies
├── frontend/
│   ├── src/
│   │   ├── components/      # React components (3D + UI)
│   │   ├── App.jsx          # Root component
│   │   └── main.jsx         # Entry point
│   ├── package.json         # Frontend dependencies
│   └── vite.config.js       # Build configuration
├── README.md
└── DEMO_PLAN.md             # Detailed 25-min presentation guide
```

---

## ⚙️ Setup Instructions

### Prerequisites
- Python **3.9+**
- Node.js **16+**
- npm or yarn
- Modern GPU (recommended: RTX 3050 6GB or equivalent)

### Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```
> The backend runs on **http://localhost:8000**

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
> The frontend runs on **http://localhost:3000**

---

## 🧠 Core Backend Features

| Endpoint | Method | Description |
|-----------|---------|-------------|
| `/machines` | GET | Fetch all machine configurations |
| `/update_machine` | POST | Update machine parameters |
| `/add_machine` | POST | Add a new machine dynamically |
| `/machine/{id}` | DELETE | Delete a machine |
| `/start_simulation` | POST | Start/resume simulation |
| `/pause_simulation` | POST | Pause the simulation |
| `/reset_simulation` | POST | Reset to initial state |
| `/set_speed` | POST | Adjust simulation speed (0.5x–5x) |
| `/set_generation_rate` | POST | Change item generation rate |
| `/save_config` | POST | Save the current factory setup |
| `/load_config` | POST | Load a saved configuration |
| `/saved_configs` | GET | List available saved configurations |
| `/state` | GET | Retrieve full simulation snapshot |
| `/ws` | WebSocket | Stream live updates every 100ms |

---

## 🏗️ Simulation Logic

1. **Continuous Time Loop**  
   The backend runs a continuous simulation thread updating every 100ms.
2. **Item Flow**  
   Items move through machines sequentially, respecting takt times and buffer constraints.
3. **Buffer Management**  
   Machines hold items if the next stage buffer is full, automatically relieving when space opens.
4. **Thread Safety**  
   State updates are guarded by locks for concurrency-safe access.
5. **Metrics Calculation**  
   - **Throughput:** Items completed ÷ elapsed time  
   - **Utilization:** Active time ÷ total time  
   - **Cycle Time:** Average completion time per item  
   - **Bottleneck:** Machine with highest waiting ratio
6. **Config System**  
   Save and restore configurations of the entire line for easy testing or demos.

---

## 🎨 Frontend Overview

- Built using **React 18 + Vite + React Three Fiber**
- Uses **Recharts** for metrics visualization and **Framer Motion** for animations
- Components include:
  - `FactoryScene` (3D visualization)
  - `Machine`, `Item`, and `ConveyorBelt` components
  - `ControlPanel` (simulation controls)
  - `MetricsDisplay` (charts, bottleneck alerts)
- UI supports both mouse interaction and keyboard shortcuts.

---

## 🎮 Controls

| Action | Key/Interaction |
|--------|------------------|
| Start/Pause | `Space` |
| Reset | `Ctrl + R` |
| Increase Speed | `+` |
| Decrease Speed | `-` |
| Rotate Camera | Click + Drag |
| Zoom | Mouse Scroll |
| Edit Machine | Click a machine → Adjust parameters in panel |

---

## 📊 Metrics Dashboard
Displays real-time and historical data:
- Throughput (items/sec)
- Average cycle time
- Items currently in system
- Machine utilization (%)
- Bottleneck machine indicator
- Live utilization trends (last 60 seconds)

---

## 🧪 Advanced Frontend Features

- **Real-Time 3D Scene Updates:** Items move smoothly between machines  
- **Dynamic Lighting & Effects:** Subtle lighting and glow for visual appeal  
- **Glassmorphic UI Panels:** Semi-transparent panels for a futuristic look  
- **Error Banner:** Frontend gracefully handles connection or backend errors  
- **Auto-Reconnect:** WebSocket automatically retries if connection drops  

---

## 🗂️ Configurations & Item Types
- Save current line configuration with name and description  
- Load configurations instantly for different test scenarios  
- Support for **multiple item types** with distinct processing colors and rates  

---

## 💻 Technical Stack

| Layer | Tools |
|--------|-------|
| **Frontend** | React, Three.js, React Three Fiber, Recharts, Framer Motion, Vite |
| **Backend** | FastAPI, Python 3.9+, Uvicorn, Threading |
| **Communication** | REST + WebSocket |
| **Visualization** | 3D factory with interactive controls |
| **Persistence** | JSON-based saved configurations |

---

## 🚀 Future Enhancements

- Multi-line factory support (parallel production lines)  
- Persistent metrics (database storage)  
- Predictive bottleneck analytics  
- Machine learning optimization for takt times  
- Multi-user collaboration  

---

## 🧰 Troubleshooting

| Issue | Possible Fix |
|--------|---------------|
| **Backend not starting** | Ensure port 8000 free & all dependencies installed |
| **Frontend not connecting** | Check CORS and backend URL in App.jsx |
| **No items visible** | Ensure simulation started and generation rate > 0 |
| **Charts missing** | Run `npm install recharts` |
| **Animations lag** | Lower item generation rate or simulation speed |

---

## ✅ Submission Alignment (NeoFab Requirements)

| Requirement | Status |
|--------------|---------|
| FastAPI backend with simulation | ✅ |
| Real-time frontend with React + 3D | ✅ |
| Live machine editing | ✅ |
| Metrics tracking | ✅ |
| Bottleneck detection | ✅ |
| Start/Pause/Reset controls | ✅ |
| Configuration save/load | ✅ |
| WebSocket streaming | ✅ |
| Assignment deliverables | ✅ Fully aligned |

---

## 👨‍💻 Author

**Ganesh S P**  
B.Tech CSE — MIT Manipal  
📧 ganesh.sp764@gmail.com  

