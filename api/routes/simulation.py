import os
import uuid
import json
from datetime import datetime
from flask import Blueprint, request, jsonify, current_app
from ..models.database import db, SimulationTask, VehicleModel, TrajectoryParams, StatusLog, TaskStatus
from ..services.mesh_generator import generate_2d_structured_mesh
from ..services.flow_initializer import initialize_flow_field
from ..services.aero_thermal import compute_aero_thermal
from ..services.thermal_coupling import thermal_coupling_calculation, evaluate_warning

simulation_bp = Blueprint("simulation", __name__, url_prefix="/api/simulations")


@simulation_bp.route("", methods=["GET"])
def list_simulations():
    tasks = SimulationTask.query.order_by(SimulationTask.created_at.desc()).all()
    return jsonify([t.to_dict() for t in tasks])


@simulation_bp.route("", methods=["POST"])
def create_simulation():
    data = request.get_json()
    if not data:
        return jsonify({"error": "No data provided"}), 400

    task_id = f"sim_{uuid.uuid4().hex[:8]}"
    task = SimulationTask(
        id=task_id,
        name=data.get("name", "New Simulation"),
        vehicle_model_id=data.get("vehicleId"),
        trajectory_id=data.get("trajectoryId"),
        status=TaskStatus.PENDING,
        mach_number=data.get("machNumber", 10.0),
        angle_of_attack=data.get("angleOfAttack", 5.0),
        reynolds_number=data.get("reynoldsNumber", 1e7),
        thermal_protection_thickness=data.get("thermalProtectionThickness", 10.0),
    )
    db.session.add(task)

    log = StatusLog(
        id=f"log_{uuid.uuid4().hex[:8]}",
        task_id=task_id,
        from_status=None,
        to_status="pending",
        message="Task created",
    )
    db.session.add(log)
    db.session.commit()
    return jsonify(task.to_dict()), 201


@simulation_bp.route("/<task_id>", methods=["GET"])
def get_simulation(task_id):
    task = SimulationTask.query.get(task_id)
    if not task:
        return jsonify({"error": "Task not found"}), 404
    return jsonify(task.to_dict())


@simulation_bp.route("/<task_id>", methods=["PUT"])
def update_simulation(task_id):
    task = SimulationTask.query.get(task_id)
    if not task:
        return jsonify({"error": "Task not found"}), 404

    data = request.get_json()
    if "name" in data:
        task.name = data["name"]
    if "machNumber" in data:
        task.mach_number = data["machNumber"]
    if "angleOfAttack" in data:
        task.angle_of_attack = data["angleOfAttack"]
    if "reynoldsNumber" in data:
        task.reynolds_number = data["reynoldsNumber"]
    if "thermalProtectionThickness" in data:
        task.thermal_protection_thickness = data["thermalProtectionThickness"]
    task.updated_at = datetime.utcnow()
    db.session.commit()
    return jsonify(task.to_dict())


@simulation_bp.route("/<task_id>/advance", methods=["POST"])
def advance_simulation(task_id):
    task = SimulationTask.query.get(task_id)
    if not task:
        return jsonify({"error": "Task not found"}), 404

    current = task.status.value
    flow = ["pending", "mesh_generating", "flow_initializing", "aero_thermal_computing", "thermal_coupling", "completed"]
    idx = flow.index(current) if current in flow else -1

    if idx == -1 and current != "error":
        return jsonify({"error": f"Cannot advance from status: {current}"}), 400

    if current == "error":
        new_status = "pending"
    else:
        if idx >= len(flow) - 1:
            return jsonify({"error": "Task already completed"}), 400
        new_status = flow[idx + 1]

    try:
        if new_status == "mesh_generating":
            vehicle = task.vehicle_model
            nose_r = vehicle.nose_radius if vehicle else 0.1
            body_l = vehicle.body_length if vehicle else 3.0
            mesh_data = generate_2d_structured_mesh(
                nose_radius=nose_r, body_length=body_l
            )
            task.mesh_data_json = json.dumps(mesh_data)

        elif new_status == "flow_initializing":
            mesh_data = json.loads(task.mesh_data_json) if task.mesh_data_json else {}
            altitude = 30000.0
            if task.trajectory:
                altitude = (task.trajectory.altitude_min + task.trajectory.altitude_max) / 2
            flow_field = initialize_flow_field(
                mesh_data, task.mach_number, altitude, task.angle_of_attack
            )
            task.flow_field_json = json.dumps(flow_field)

        elif new_status == "aero_thermal_computing":
            altitude = 30000.0
            if task.trajectory:
                altitude = (task.trajectory.altitude_min + task.trajectory.altitude_max) / 2
            vehicle = task.vehicle_model
            nose_r = vehicle.nose_radius if vehicle else 0.1
            aero_result = compute_aero_thermal(
                mach=task.mach_number,
                altitude=altitude,
                aoa_deg=task.angle_of_attack,
                nose_radius=nose_r,
                T_wall_initial=300.0,
                protection_thickness=task.thermal_protection_thickness,
            )
            task.stagnation_heat_flux = aero_result["stagnationHeatFlux"]
            task.wall_temperature = aero_result["wallTemperature"]
            task.heat_flux_history_json = json.dumps(aero_result["heatFluxHistory"])
            task.temperature_history_json = json.dumps(aero_result["temperatureHistory"])
            task.residual_history_json = json.dumps(aero_result["residualHistory"])

            warning_level, exceed_ratio = evaluate_warning(
                aero_result["stagnationHeatFlux"], 2800.0
            )
            if warning_level:
                from ..models.database import Warning, WarningLevel, ApprovalStatus
                w = Warning(
                    id=f"w_{uuid.uuid4().hex[:8]}",
                    task_id=task.id,
                    level=WarningLevel(warning_level),
                    heat_flux_value=aero_result["stagnationHeatFlux"],
                    threshold_value=2800.0,
                    exceed_ratio=exceed_ratio,
                    designer_review_status=ApprovalStatus.PENDING,
                )
                db.session.add(w)
                task.consecutive_exceedances = (task.consecutive_exceedances or 0) + 1
                if task.consecutive_exceedances >= 3:
                    task.is_paused = True

        elif new_status == "thermal_coupling":
            coupling = thermal_coupling_calculation(
                stagnation_heat_flux=task.stagnation_heat_flux,
                wall_temperature=task.wall_temperature,
                thickness=task.thermal_protection_thickness,
            )
            task.wall_temperature = coupling["newWallTemperature"]
            if coupling["recommendedThickness"] > task.thermal_protection_thickness:
                task.thermal_protection_thickness = coupling["recommendedThickness"]

        elif new_status == "completed":
            pass

        from ..models.database import TaskStatus as TS
        old_status = task.status.value
        task.status = TS(new_status)
        task.updated_at = datetime.utcnow()

        log = StatusLog(
            id=f"log_{uuid.uuid4().hex[:8]}",
            task_id=task_id,
            from_status=old_status,
            to_status=new_status,
            message=f"Status changed: {old_status} -> {new_status}",
        )
        db.session.add(log)
        db.session.commit()
        return jsonify(task.to_dict())

    except Exception as e:
        from ..models.database import TaskStatus as TS
        task.status = TS.ERROR
        task.updated_at = datetime.utcnow()
        log = StatusLog(
            id=f"log_{uuid.uuid4().hex[:8]}",
            task_id=task_id,
            from_status=current,
            to_status="error",
            message=f"Error: {str(e)}",
        )
        db.session.add(log)
        db.session.commit()
        return jsonify({"error": str(e)}), 500


@simulation_bp.route("/<task_id>/monitor", methods=["GET"])
def get_monitoring_data(task_id):
    task = SimulationTask.query.get(task_id)
    if not task:
        return jsonify({"error": "Task not found"}), 404

    result = task.to_dict()
    result["heatFluxHistory"] = json.loads(task.heat_flux_history_json) if task.heat_flux_history_json else []
    result["temperatureHistory"] = json.loads(task.temperature_history_json) if task.temperature_history_json else []
    result["residualHistory"] = json.loads(task.residual_history_json) if task.residual_history_json else []

    if task.flow_field_json:
        flow = json.loads(task.flow_field_json)
        result["freestream"] = flow.get("freestream", {})
    if task.mesh_data_json:
        mesh = json.loads(task.mesh_data_json)
        result["meshStats"] = mesh.get("stats", {})

    return jsonify(result)


@simulation_bp.route("/<task_id>/status-logs", methods=["GET"])
def get_status_logs(task_id):
    logs = StatusLog.query.filter_by(task_id=task_id).order_by(StatusLog.timestamp.asc()).all()
    return jsonify([l.to_dict() for l in logs])


@simulation_bp.route("/<task_id>/thickness", methods=["PUT"])
def update_thickness(task_id):
    task = SimulationTask.query.get(task_id)
    if not task:
        return jsonify({"error": "Task not found"}), 404
    data = request.get_json()
    if "thickness" in data:
        task.thermal_protection_thickness = data["thickness"]
        task.consecutive_exceedances = 0
        task.updated_at = datetime.utcnow()
    db.session.commit()
    return jsonify(task.to_dict())
