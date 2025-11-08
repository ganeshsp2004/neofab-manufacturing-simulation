from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List, Dict, Set
import asyncio
import time
from datetime import datetime
from threading import Lock
import threading
import json

app = FastAPI(title="Manufacturing Line Simulation API")

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Data Models
class MachineUpdate(BaseModel):
    id: int
    takt_time: Optional[float] = None
    buffer: Optional[int] = None

class SpeedUpdate(BaseModel):
    speed: float  # 0.5, 1.0, 2.0, 5.0, etc.

class GenerationRateUpdate(BaseModel):
    rate: float  # Items per second

class AddMachineRequest(BaseModel):
    name: str
    next: Optional[int] = None
    takt_time: float = 5.0
    buffer: int = 2

class SaveConfigRequest(BaseModel):
    name: str
    description: Optional[str] = None

class LoadConfigRequest(BaseModel):
    config_id: str

class ItemType(BaseModel):
    id: int
    name: str
    color: str
    processing_time_multiplier: float = 1.0

class Machine:
    def __init__(self, id: int, name: str, next: Optional[int], takt_time: float, buffer: int, production_line: int = 1):
        self.id = id
        self.name = name
        self.next = next
        self.takt_time = takt_time
        self.buffer = buffer
        self.production_line = production_line  # Support multiple production lines
        self.in_progress: List[Dict] = []  # List of items being processed
        self.completed: List[Dict] = []  # List of completed items
        self.total_started = 0
        self.total_completed = 0
        self.processing_time = 0.0  # Total time spent processing
        self.idle_time = 0.0  # Total time spent idle
        self.last_status_change = 0.0  # Time of last status change
        self.lock = Lock()
    
    def to_dict(self):
        with self.lock:
            return {
                "id": self.id,
                "name": self.name,
                "next": self.next,
                "takt_time": self.takt_time,
                "buffer": self.buffer,
                "in_progress": len(self.in_progress),
                "completed": len(self.completed),
                "total_started": self.total_started,
                "total_completed": self.total_completed
            }

# Global state
machines: Dict[int, Machine] = {}
simulation_running = False
simulation_paused = False
simulation_start_time = 0.0
simulation_current_time = 0.0
simulation_speed = 1.0  # Speed multiplier
item_generation_rate = 0.5  # Items per second
simulation_lock = Lock()
simulation_thread: Optional[threading.Thread] = None
item_counter = 0
item_counter_lock = Lock()
last_item_generation_time = 0.0
websocket_connections: Set[WebSocket] = set()
websocket_lock = Lock()
main_event_loop = None

# Persistence
saved_configs: Dict[str, Dict] = {}
config_lock = Lock()

# Multiple item types
item_types: Dict[int, Dict] = {
    1: {"id": 1, "name": "Standard", "color": "#FF6B6B", "processing_time_multiplier": 1.0},
    2: {"id": 2, "name": "Premium", "color": "#4ECDC4", "processing_time_multiplier": 1.2},
    3: {"id": 3, "name": "Express", "color": "#FFE66D", "processing_time_multiplier": 0.8}
}
current_item_type = 1  # Default item type

# Historical metrics
historical_metrics: List[Dict] = []
MAX_HISTORY = 300  # Keep last 5 minutes at 1 update per second

# Initialize machines
def initialize_machines():
    global machines
    machines = {
        1: Machine(1, "Cutting", 2, 5.0, 2, production_line=1),
        2: Machine(2, "Assembly", 3, 7.5, 2, production_line=1),
        3: Machine(3, "Packaging", None, 3.0, 1, production_line=1)
    }

initialize_machines()

def get_machine_by_id(machine_id: int) -> Optional[Machine]:
    return machines.get(machine_id)

def can_accept_item(machine: Machine) -> bool:
    """Check if machine can accept a new item (buffer not full)"""
    with machine.lock:
        return len(machine.in_progress) < machine.buffer

def add_item_to_machine(machine: Machine, item_id: int, item_type: int = 1):
    """Add an item to a machine's processing queue"""
    with machine.lock:
        if len(machine.in_progress) < machine.buffer:
            start_time = simulation_current_time
            item_type_data = item_types.get(item_type, item_types[1])
            machine.in_progress.append({
                "id": item_id,
                "start_time": start_time,
                "machine_id": machine.id,
                "item_type": item_type,
                "color": item_type_data["color"]
            })
            machine.total_started += 1
            return True
    return False

def process_machine(machine: Machine):
    """Process items in a machine and move completed ones to next machine"""
    global simulation_current_time
    
    with machine.lock:
        # Track utilization
        was_processing = len(machine.in_progress) > 0
        time_delta = 0.1 * simulation_speed
        
        if was_processing:
            machine.processing_time += time_delta
        else:
            machine.idle_time += time_delta
        
        completed_items = []
        current_items = []
        
        for item in machine.in_progress:
            elapsed = simulation_current_time - item["start_time"]
            # Apply item type multiplier to processing time
            item_type = item.get("item_type", 1)
            item_type_data = item_types.get(item_type, item_types[1])
            adjusted_takt_time = machine.takt_time * item_type_data["processing_time_multiplier"]
            
            if elapsed >= adjusted_takt_time:
                # Item processing is complete at this machine
                item["completion_time"] = simulation_current_time
                item["cycle_time"] = elapsed
                completed_items.append(item)
            else:
                current_items.append(item)
        
        # Try to move completed items to next machine
        moved_items = []
        if machine.next and completed_items:
            next_machine = get_machine_by_id(machine.next)
            if next_machine:
                for item in completed_items:
                    if can_accept_item(next_machine):
                        # Release lock before calling add_item_to_machine to avoid deadlock
                        # We'll handle this by checking outside the lock
                        moved_items.append(item)
                    else:
                        # Buffer full, item stays at current machine (blocked)
                        current_items.append(item)
            else:
                # No next machine found, items stay completed at current machine
                machine.completed.extend(completed_items)
                machine.total_completed += len(completed_items)
        elif not machine.next:
            # Last machine, items are finished
            machine.completed.extend(completed_items)
            machine.total_completed += len(completed_items)
        
        machine.in_progress = current_items
        
        # Move items to next machine (outside the lock to avoid deadlock)
        if moved_items:
            next_machine = get_machine_by_id(machine.next)
            if next_machine:
                    for item in moved_items:
                        item_type = item.get("item_type", 1)
                        add_item_to_machine(next_machine, item["id"], item_type)

def simulation_loop():
    """Main simulation loop running in background thread"""
    global simulation_current_time, item_counter, simulation_running, simulation_paused
    global last_item_generation_time, item_generation_rate
    
    last_broadcast_time = 0.0
    
    while simulation_running:
        if not simulation_paused:
            with simulation_lock:
                # Add new items to first machine based on generation rate
                time_since_last_item = simulation_current_time - last_item_generation_time
                item_interval = 1.0 / item_generation_rate if item_generation_rate > 0 else float('inf')
                
                if time_since_last_item >= item_interval:
                    # Find first machine of each production line
                    first_machines = [m for m in machines.values() if not any(
                        other_m.next == m.id for other_m in machines.values()
                    )]
                    
                    for first_machine in first_machines:
                        if can_accept_item(first_machine):
                            with item_counter_lock:
                                item_counter += 1
                                # Cycle through item types
                                item_type = ((item_counter - 1) % len(item_types)) + 1
                                add_item_to_machine(first_machine, item_counter, item_type)
                                last_item_generation_time = simulation_current_time
                                break
                
                # Process all machines
                for machine in machines.values():
                    process_machine(machine)
                
                simulation_current_time += 0.1 * simulation_speed  # Increment simulation time
                
                # Broadcast to WebSocket clients every 100ms
                if simulation_current_time - last_broadcast_time >= 0.1 and main_event_loop:
                    try:
                        if main_event_loop.is_running():
                            asyncio.run_coroutine_threadsafe(broadcast_state(), main_event_loop)
                    except Exception:
                        pass
                    last_broadcast_time = simulation_current_time
        
        time.sleep(0.1)  # 100ms update interval

@app.get("/machines")
async def get_machines():
    """Returns all machine data and their parameters"""
    return {
        "machines": [machine.to_dict() for machine in machines.values()]
    }

@app.post("/update_machine")
async def update_machine(update: MachineUpdate):
    """Updates machine parameters"""
    machine = get_machine_by_id(update.id)
    if not machine:
        raise HTTPException(status_code=404, detail=f"Machine with id {update.id} not found")
    
    with machine.lock:
        if update.takt_time is not None:
            machine.takt_time = update.takt_time
        if update.buffer is not None:
            machine.buffer = update.buffer
    
    return {
        "message": "Machine updated",
        "machine": machine.to_dict()
    }

@app.post("/start_simulation")
async def start_simulation():
    """Starts or resumes the simulation"""
    global simulation_running, simulation_paused, simulation_thread, simulation_start_time, simulation_current_time
    
    with simulation_lock:
        if not simulation_running:
            simulation_running = True
            simulation_paused = False
            simulation_start_time = time.time()
            simulation_current_time = 0.0
            
            # Start simulation thread
            simulation_thread = threading.Thread(target=simulation_loop, daemon=True)
            simulation_thread.start()
            return {"message": "Simulation started"}
        else:
            simulation_paused = False
            return {"message": "Simulation resumed"}

@app.post("/pause_simulation")
async def pause_simulation():
    """Pauses the simulation"""
    global simulation_paused
    
    with simulation_lock:
        if not simulation_running:
            raise HTTPException(status_code=400, detail="Simulation is not running")
        
        simulation_paused = True
        return {"message": "Simulation paused"}

def calculate_utilization(machine: Machine) -> float:
    """Calculate machine utilization percentage"""
    total_time = machine.processing_time + machine.idle_time
    if total_time > 0:
        return (machine.processing_time / total_time) * 100
    return 0.0

def detect_bottleneck() -> Optional[int]:
    """Detect the slowest machine (bottleneck)"""
    max_wait_time = 0
    bottleneck_id = None
    
    for machine in machines.values():
        with machine.lock:
            if machine.in_progress:
                # Calculate average wait time
                wait_times = [machine.takt_time - (simulation_current_time - item["start_time"]) 
                             for item in machine.in_progress]
                avg_wait = sum(wait_times) / len(wait_times) if wait_times else 0
                if avg_wait > max_wait_time:
                    max_wait_time = avg_wait
                    bottleneck_id = machine.id
    
    return bottleneck_id

@app.get("/state")
async def get_state():
    """Returns the current state snapshot of the simulation"""
    global simulation_current_time
    
    with simulation_lock:
        # Calculate metrics
        total_items_in_system = sum(len(m.in_progress) for m in machines.values())
        total_completed = sum(m.total_completed for m in machines.values())
        
        # Calculate throughput (items per second)
        if simulation_current_time > 0:
            throughput = total_completed / simulation_current_time
        else:
            throughput = 0.0
        
        # Calculate average cycle time
        all_cycle_times = []
        for machine in machines.values():
            with machine.lock:
                for item in machine.completed:
                    if "cycle_time" in item:
                        all_cycle_times.append(item["cycle_time"])
        
        avg_cycle_time = sum(all_cycle_times) / len(all_cycle_times) if all_cycle_times else 0.0
        
        # Calculate machine utilization and wait times
        machine_utilization = {}
        wait_times = {}
        for machine in machines.values():
            with machine.lock:
                utilization = calculate_utilization(machine)
                machine_utilization[machine.id] = round(utilization, 2)
                
                # Calculate average wait time for items in this machine
                if machine.in_progress:
                    waits = [machine.takt_time - (simulation_current_time - item["start_time"])
                            for item in machine.in_progress]
                    wait_times[machine.id] = round(sum(waits) / len(waits), 2) if waits else 0.0
                else:
                    wait_times[machine.id] = 0.0
        
        # Detect bottleneck
        bottleneck_machine_id = detect_bottleneck()
        
        # Get machine states
        machine_states = []
        for machine in machines.values():
            with machine.lock:
                status = "processing" if len(machine.in_progress) > 0 else "idle"
                utilization = calculate_utilization(machine)
                machine_states.append({
                    "id": machine.id,
                    "status": status,
                    "in_progress": len(machine.in_progress),
                    "completed": machine.total_completed,
                    "name": machine.name,
                    "takt_time": machine.takt_time,
                    "buffer": machine.buffer,
                    "utilization": round(utilization, 2)
                })
        
        # Get item positions for visualization
        item_positions = []
        for machine in machines.values():
            with machine.lock:
                # Adjust X position based on production line
                line_offset = (machine.production_line - 1) * 12  # Space lines 12 units apart
                machine_x = (machine.id - 1) * 3 + line_offset
                
                for idx, item in enumerate(machine.in_progress):
                    # Apply item type multiplier
                    item_type = item.get("item_type", 1)
                    item_type_data = item_types.get(item_type, item_types[1])
                    adjusted_takt_time = machine.takt_time * item_type_data["processing_time_multiplier"]
                    progress = (simulation_current_time - item["start_time"]) / adjusted_takt_time
                    progress = min(1.0, max(0.0, progress))
                    
                    # If there's a next machine, calculate position between machines
                    if machine.next:
                        next_machine = get_machine_by_id(machine.next)
                        if next_machine:
                            next_line_offset = (next_machine.production_line - 1) * 12
                            next_x = (next_machine.id - 1) * 3 + next_line_offset
                            # Item moves from current machine to next
                            x = machine_x + (next_x - machine_x) * progress
                            item_positions.append({
                                "id": item["id"],
                                "machine_id": machine.id,
                                "next_machine_id": machine.next,
                                "x": x,
                                "y": 0.5,
                                "z": idx * 0.3 + (machine.production_line - 1) * 2,  # Offset by production line
                                "progress": progress,
                                "item_type": item_type,
                                "color": item.get("color", item_type_data["color"])
                            })
                    else:
                        # Last machine, item stays at machine
                        item_positions.append({
                            "id": item["id"],
                            "machine_id": machine.id,
                            "next_machine_id": None,
                            "x": machine_x,
                            "y": 0.5,
                            "z": idx * 0.3 + (machine.production_line - 1) * 2,
                            "progress": progress,
                            "item_type": item_type,
                            "color": item.get("color", item_type_data["color"])
                        })
        
        # Store historical metrics with per-machine utilization
        if len(historical_metrics) >= MAX_HISTORY:
            historical_metrics.pop(0)
        
        # Create data point with per-machine utilization for charts
        history_point = {
            "timestamp": round(simulation_current_time, 2),
            "throughput": round(throughput, 2),
            "items_in_system": total_items_in_system,
            "total_completed": total_completed,
            "machine_utilization": machine_utilization.copy()
        }
        
        # Add per-machine utilization for easier charting
        for machine_id, util in machine_utilization.items():
            history_point[f"util_{machine_id}"] = util
        
        historical_metrics.append(history_point)
        
        return {
            "timestamp": round(simulation_current_time, 2),
            "items_in_system": total_items_in_system,
            "throughput": round(throughput, 2),
            "total_completed": total_completed,
            "avg_cycle_time": round(avg_cycle_time, 2),
            "machines": machine_states,
            "item_positions": item_positions,
            "simulation_running": simulation_running,
            "simulation_paused": simulation_paused,
            "simulation_speed": simulation_speed,
            "item_generation_rate": item_generation_rate,
            "machine_utilization": machine_utilization,
            "wait_times": wait_times,
            "bottleneck_machine_id": bottleneck_machine_id,
            "item_types": list(item_types.values()),
            "historical_metrics": historical_metrics[-60:]  # Last 60 seconds
        }

@app.post("/reset_simulation")
async def reset_simulation():
    """Resets the simulation to initial state"""
    global simulation_running, simulation_paused, simulation_current_time
    global item_counter, last_item_generation_time
    
    with simulation_lock:
        simulation_running = False
        simulation_paused = False
        simulation_current_time = 0.0
        item_counter = 0
        last_item_generation_time = 0.0
        
        # Reset all machines
        for machine in machines.values():
            with machine.lock:
                machine.in_progress = []
                machine.completed = []
                machine.total_started = 0
                machine.total_completed = 0
                machine.processing_time = 0.0
                machine.idle_time = 0.0
        
        # Reinitialize machines
        initialize_machines()
    
    return {"message": "Simulation reset"}

@app.post("/set_speed")
async def set_speed(update: SpeedUpdate):
    """Sets the simulation speed multiplier"""
    global simulation_speed
    
    if update.speed < 0.1 or update.speed > 10.0:
        raise HTTPException(status_code=400, detail="Speed must be between 0.1 and 10.0")
    
    simulation_speed = update.speed
    return {"message": f"Simulation speed set to {simulation_speed}x", "speed": simulation_speed}

@app.post("/set_generation_rate")
async def set_generation_rate(update: GenerationRateUpdate):
    """Sets the item generation rate (items per second)"""
    global item_generation_rate
    
    if update.rate < 0 or update.rate > 10.0:
        raise HTTPException(status_code=400, detail="Generation rate must be between 0 and 10.0")
    
    item_generation_rate = update.rate
    return {"message": f"Generation rate set to {item_generation_rate} items/s", "rate": item_generation_rate}

@app.post("/add_machine")
async def add_machine(request: AddMachineRequest):
    """Adds a new machine to the simulation and links it to the previous last machine"""
    global machines

    # Find the next available ID
    max_id = max(machines.keys()) if machines else 0
    new_id = max_id + 1

    # Determine production line (default to 1)
    production_line = 1
    if request.next:
        next_machine = get_machine_by_id(request.next)
        if next_machine:
            production_line = next_machine.production_line

    # AUTO-LINK FIX: Find the current last machine on this line and update its 'next' to the new machine
    # Only do this if the new machine isn't being inserted in the middle (i.e., it has no 'next' target of its own yet)
    if request.next is None:
        for machine in machines.values():
            # If machine is on the same line and has no 'next', it's the current end of the line
            if machine.production_line == production_line and machine.next is None:
                with machine.lock:
                    machine.next = new_id
                break

    new_machine = Machine(new_id, request.name, request.next, request.takt_time, request.buffer, production_line)
    machines[new_id] = new_machine

    return {
        "message": "Machine added",
        "machine": new_machine.to_dict()
    }

@app.delete("/machine/{machine_id}")
async def delete_machine(machine_id: int):
    """Removes a machine from the simulation"""
    global machines
    
    machine = get_machine_by_id(machine_id)
    if not machine:
        raise HTTPException(status_code=404, detail=f"Machine with id {machine_id} not found")
    
    # Update machines that point to this machine
    for m in machines.values():
        if m.next == machine_id:
            m.next = machine.next  # Chain to next machine if exists
    
    del machines[machine_id]
    
    return {"message": f"Machine {machine_id} deleted"}

@app.get("/item_types")
async def get_item_types():
    """Returns all available item types"""
    return {"item_types": list(item_types.values())}

@app.post("/set_item_type")
async def set_item_type(item_type_id: int):
    """Sets the current item type for new items"""
    global current_item_type
    
    if item_type_id not in item_types:
        raise HTTPException(status_code=400, detail=f"Invalid item type id: {item_type_id}")
    
    current_item_type = item_type_id
    return {"message": f"Item type set to {item_types[item_type_id]['name']}", "item_type": item_types[item_type_id]}

@app.post("/save_config")
async def save_config(request: SaveConfigRequest):
    """Saves the current simulation configuration"""
    global machines, saved_configs
    
    config_id = f"config_{int(time.time())}"
    
    with config_lock:
        saved_configs[config_id] = {
            "id": config_id,
            "name": request.name,
            "description": request.description,
            "timestamp": time.time(),
            "machines": [machine.to_dict() for machine in machines.values()],
            "simulation_speed": simulation_speed,
            "item_generation_rate": item_generation_rate
        }
    
    return {
        "message": "Configuration saved",
        "config_id": config_id,
        "config": saved_configs[config_id]
    }

@app.get("/saved_configs")
async def get_saved_configs():
    """Returns all saved configurations"""
    with config_lock:
        return {"configs": list(saved_configs.values())}

@app.post("/load_config")
async def load_config(request: LoadConfigRequest):
    """Loads a saved simulation configuration"""
    global machines, simulation_speed, item_generation_rate
    
    with config_lock:
        config = saved_configs.get(request.config_id)
        if not config:
            raise HTTPException(status_code=404, detail=f"Configuration {request.config_id} not found")
    
    # Reset simulation
    with simulation_lock:
        simulation_running = False
        simulation_paused = False
        simulation_current_time = 0.0
        item_counter = 0
        
        # Recreate machines from config
        machines = {}
        for machine_data in config["machines"]:
            machine = Machine(
                machine_data["id"],
                machine_data["name"],
                machine_data.get("next"),
                machine_data["takt_time"],
                machine_data["buffer"],
                machine_data.get("production_line", 1)
            )
            machines[machine_data["id"]] = machine
        
        simulation_speed = config.get("simulation_speed", 1.0)
        item_generation_rate = config.get("item_generation_rate", 0.5)
    
    return {
        "message": "Configuration loaded",
        "config": config
    }

@app.get("/historical_metrics")
async def get_historical_metrics():
    """Returns historical metrics data"""
    return {
        "metrics": historical_metrics,
        "count": len(historical_metrics)
    }

async def broadcast_state():
    """Broadcast current state to all WebSocket connections"""
    if not websocket_connections:
        return
    
    try:
        state = await get_state()
        message = json.dumps(state)
        
        disconnected = set()
        with websocket_lock:
            connections_copy = list(websocket_connections)
        
        for ws in connections_copy:
            try:
                await ws.send_text(message)
            except Exception as e:
                print(f"Error sending to WebSocket: {e}")
                with websocket_lock:
                    websocket_connections.discard(ws)
    except Exception as e:
        print(f"Error in broadcast_state: {e}")

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """WebSocket endpoint for real-time updates"""
    await websocket.accept()
    
    with websocket_lock:
        websocket_connections.add(websocket)
    
    try:
        # Send initial state
        state = await get_state()
        await websocket.send_text(json.dumps(state))
        
        # Keep connection alive and send periodic updates
        while True:
            await asyncio.sleep(0.1)  # Update every 100ms
            state = await get_state()
            await websocket.send_text(json.dumps(state))
    except WebSocketDisconnect:
        pass
    finally:
        with websocket_lock:
            websocket_connections.discard(websocket)

@app.get("/")
async def root():
    return {"message": "Manufacturing Line Simulation API", "version": "2.0.0"}

@app.on_event("startup")
async def startup_event():
    """Store the main event loop for WebSocket broadcasting"""
    global main_event_loop
    main_event_loop = asyncio.get_event_loop()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

