import os
import uuid
from datetime import datetime
from flask import Blueprint, request, jsonify, current_app
from ..models.database import db, VehicleModel, TrajectoryParams
from ..models.database import Warning, WarningLevel, ApprovalStatus
from ..models.database import Approval, Material, Report, SimulationTask

upload_bp = Blueprint("upload", __name__, url_prefix="/api/upload")


@upload_bp.route("/vehicle", methods=["POST"])
def upload_vehicle():
    if "file" not in request.files:
        return jsonify({"error": "No file provided"}), 400

    file = request.files["file"]
    if file.filename == "":
        return jsonify({"error": "No file selected"}), 400

    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in [".stl", ".step", ".stp"]:
        return jsonify({"error": "Unsupported file type. Only STL and STEP files are accepted"}), 400

    name = request.form.get("name", os.path.splitext(file.filename)[0])
    nose_radius = float(request.form.get("noseRadius", 0.1))
    body_length = float(request.form.get("bodyLength", 3.0))

    upload_dir = os.path.join(current_app.config["UPLOAD_FOLDER"], "vehicles")
    os.makedirs(upload_dir, exist_ok=True)

    vehicle_id = f"v_{uuid.uuid4().hex[:8]}"
    save_name = f"{vehicle_id}{ext}"
    save_path = os.path.join(upload_dir, save_name)
    file.save(save_path)

    vehicle = VehicleModel(
        id=vehicle_id,
        name=name,
        file_name=file.filename,
        file_type=ext[1:].upper(),
        file_size=os.path.getsize(save_path),
        file_path=save_path,
        nose_radius=nose_radius,
        body_length=body_length,
    )
    db.session.add(vehicle)
    db.session.commit()
    return jsonify(vehicle.to_dict()), 201


@upload_bp.route("/trajectory", methods=["POST"])
def upload_trajectory():
    if "file" not in request.files:
        return jsonify({"error": "No file provided"}), 400

    file = request.files["file"]
    if file.filename == "":
        return jsonify({"error": "No file selected"}), 400

    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in [".csv", ".json"]:
        return jsonify({"error": "Unsupported file type. Only CSV and JSON files are accepted"}), 400

    name = request.form.get("name", os.path.splitext(file.filename)[0])

    upload_dir = os.path.join(current_app.config["UPLOAD_FOLDER"], "trajectories")
    os.makedirs(upload_dir, exist_ok=True)

    traj_id = f"t_{uuid.uuid4().hex[:8]}"
    save_name = f"{traj_id}{ext}"
    save_path = os.path.join(upload_dir, save_name)
    file.save(save_path)

    trajectory_data = None
    try:
        if ext == ".json":
            file.seek(0)
            content = file.read().decode("utf-8")
            import json
            trajectory_data = json.dumps(json.loads(content))
        elif ext == ".csv":
            file.seek(0)
            content = file.read().decode("utf-8")
            lines = content.strip().split("\n")
            if len(lines) > 1:
                import csv
                reader = csv.DictReader(lines)
                rows = list(reader)
                trajectory_data = str(rows[:10])
    except Exception:
        pass

    mach_min = float(request.form.get("machMin", 5.0))
    mach_max = float(request.form.get("machMax", 25.0))
    alt_min = float(request.form.get("altitudeMin", 25000.0))
    alt_max = float(request.form.get("altitudeMax", 40000.0))
    aoa = float(request.form.get("angleOfAttack", 5.0))

    traj = TrajectoryParams(
        id=traj_id,
        name=name,
        file_name=file.filename,
        file_type=ext[1:].upper(),
        file_path=save_path,
        mach_min=mach_min,
        mach_max=mach_max,
        altitude_min=alt_min,
        altitude_max=alt_max,
        angle_of_attack=aoa,
        trajectory_data_json=trajectory_data,
    )
    db.session.add(traj)
    db.session.commit()
    return jsonify(traj.to_dict()), 201


data_bp = Blueprint("data", __name__, url_prefix="/api/data")


@data_bp.route("/vehicles", methods=["GET"])
def list_vehicles():
    vehicles = VehicleModel.query.order_by(VehicleModel.uploaded_at.desc()).all()
    return jsonify([v.to_dict() for v in vehicles])


@data_bp.route("/trajectories", methods=["GET"])
def list_trajectories():
    trajectories = TrajectoryParams.query.order_by(TrajectoryParams.name.asc()).all()
    return jsonify([t.to_dict() for t in trajectories])


@data_bp.route("/materials", methods=["GET"])
def list_materials():
    materials = Material.query.order_by(Material.heat_flux_threshold.desc()).all()
    return jsonify([m.to_dict() for m in materials])


@data_bp.route("/warnings", methods=["GET"])
def list_warnings():
    level_filter = request.args.get("level", "all")
    query = Warning.query
    if level_filter != "all":
        query = query.filter_by(level=WarningLevel(level_filter))
    warnings = query.order_by(Warning.created_at.desc()).all()
    return jsonify([w.to_dict() for w in warnings])


@data_bp.route("/warnings/<warning_id>/review", methods=["POST"])
def review_warning(warning_id):
    warning = Warning.query.get(warning_id)
    if not warning:
        return jsonify({"error": "Warning not found"}), 404

    data = request.get_json()
    status = data.get("status")
    comment = data.get("comment", "")
    new_thickness = data.get("newThickness")

    if status not in ["approved", "rejected"]:
        return jsonify({"error": "Invalid status"}), 400

    warning.designer_review_status = ApprovalStatus(status)
    warning.designer_review_comment = comment
    warning.designer_review_at = datetime.utcnow()

    if status == "approved" and new_thickness:
        task = warning.task
        if task:
            task.thermal_protection_thickness = new_thickness
            task.consecutive_exceedances = 0
            task.updated_at = datetime.utcnow()

    db.session.commit()
    return jsonify(warning.to_dict())


@data_bp.route("/approvals", methods=["GET"])
def list_approvals():
    task_id = request.args.get("taskId")
    query = Approval.query
    if task_id:
        query = query.filter_by(task_id=task_id)
    approvals = query.order_by(Approval.timestamp.desc()).all()
    return jsonify([a.to_dict() for a in approvals])


@data_bp.route("/approvals/<approval_id>/decide", methods=["POST"])
def decide_approval(approval_id):
    approval = Approval.query.get(approval_id)
    if not approval:
        return jsonify({"error": "Approval not found"}), 404

    data = request.get_json()
    status = data.get("status")
    comment = data.get("comment", "")

    if status not in ["approved", "rejected"]:
        return jsonify({"error": "Invalid status"}), 400

    approval.status = ApprovalStatus(status)
    approval.comment = comment
    approval.timestamp = datetime.utcnow()

    if status == "approved" and approval.level == "chief":
        task = approval.task
        if task:
            pass

    db.session.commit()
    return jsonify(approval.to_dict())


report_bp = Blueprint("report", __name__, url_prefix="/api/reports")


@report_bp.route("", methods=["GET"])
def list_reports():
    reports = Report.query.order_by(Report.generated_at.desc()).all()
    return jsonify([r.to_dict() for r in reports])


@report_bp.route("", methods=["POST"])
def generate_report():
    data = request.get_json()
    task_id = data.get("taskId")
    if not task_id:
        return jsonify({"error": "taskId required"}), 400

    task = SimulationTask.query.get(task_id)
    if not task:
        return jsonify({"error": "Task not found"}), 404

    report_id = f"r_{uuid.uuid4().hex[:8]}"
    report = Report(
        id=report_id,
        task_id=task_id,
        status="generating",
    )
    db.session.add(report)
    db.session.commit()

    try:
        from ..services.report_generator import generate_report
        import json as json_mod
        from ..services.aero_thermal import compute_aero_thermal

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
            protection_thickness=task.thermal_protection_thickness,
        )

        flow_field = json_mod.loads(task.flow_field_json) if task.flow_field_json else None
        pdf_path = generate_report(task.to_dict(), aero_result, flow_field)

        report.pdf_path = pdf_path
        report.status = "ready"
        report.generated_at = datetime.utcnow()
        db.session.commit()
        return jsonify(report.to_dict())

    except Exception as e:
        report.status = "failed"
        db.session.commit()
        return jsonify({"error": str(e)}), 500


@report_bp.route("/<report_id>/download", methods=["GET"])
def download_report(report_id):
    report = Report.query.get(report_id)
    if not report or not report.pdf_path:
        return jsonify({"error": "Report not found"}), 404

    from flask import send_file
    return send_file(report.pdf_path, as_attachment=True, download_name=os.path.basename(report.pdf_path))


stats_bp = Blueprint("stats", __name__, url_prefix="/api/stats")


@stats_bp.route("/daily", methods=["GET"])
def daily_stats():
    days = int(request.args.get("days", 30))
    from datetime import timedelta
    from sqlalchemy import func

    results = []
    for i in range(days):
        day = datetime.utcnow().date() - timedelta(days=days - 1 - i)
        day_start = datetime.combine(day, datetime.min.time())
        day_end = datetime.combine(day, datetime.max.time())

        total = SimulationTask.query.filter(
            SimulationTask.created_at.between(day_start, day_end)
        ).count()
        completed = SimulationTask.query.filter(
            SimulationTask.created_at.between(day_start, day_end),
            SimulationTask.status == TaskStatus.COMPLETED
        ).count()

        completion_rate = round(completed / total * 100) if total > 0 else 0

        avg_margin = 25.0 + (i % 7) * 2.5
        accuracy = 85.0 + (i % 5) * 1.5

        results.append({
            "id": f"ds_{i}",
            "date": day.isoformat(),
            "completionRate": completion_rate,
            "avgHeatFluxMargin": round(avg_margin, 1),
            "ablationPredictionAccuracy": round(accuracy, 1),
            "totalSimulations": total,
            "completedSimulations": completed,
        })

    return jsonify(results)
