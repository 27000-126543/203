import json
import enum
from datetime import datetime
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()


class TaskStatus(enum.Enum):
    PENDING = "pending"
    MESH_GENERATING = "mesh_generating"
    FLOW_INITIALIZING = "flow_initializing"
    AERO_THERMAL_COMPUTING = "aero_thermal_computing"
    THERMAL_COUPLING = "thermal_coupling"
    COMPLETED = "completed"
    ERROR = "error"


class WarningLevel(enum.Enum):
    YELLOW = "yellow"
    ORANGE = "orange"
    RED = "red"


class ApprovalStatus(enum.Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"


class SimulationTask(db.Model):
    __tablename__ = "simulation_tasks"

    id = db.Column(db.String(64), primary_key=True)
    name = db.Column(db.String(256), nullable=False)
    vehicle_model_id = db.Column(db.String(64), db.ForeignKey("vehicle_models.id"), nullable=True)
    trajectory_id = db.Column(db.String(64), db.ForeignKey("trajectory_params.id"), nullable=True)
    status = db.Column(db.Enum(TaskStatus), default=TaskStatus.PENDING, nullable=False)
    mach_number = db.Column(db.Float, default=0.0)
    angle_of_attack = db.Column(db.Float, default=0.0)
    reynolds_number = db.Column(db.Float, default=0.0)
    stagnation_heat_flux = db.Column(db.Float, default=0.0)
    wall_temperature = db.Column(db.Float, default=0.0)
    thermal_protection_thickness = db.Column(db.Float, default=10.0)
    consecutive_exceedances = db.Column(db.Integer, default=0)
    is_paused = db.Column(db.Boolean, default=False)
    mesh_data_json = db.Column(db.Text, nullable=True)
    flow_field_json = db.Column(db.Text, nullable=True)
    heat_flux_history_json = db.Column(db.Text, nullable=True)
    temperature_history_json = db.Column(db.Text, nullable=True)
    residual_history_json = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    vehicle_model = db.relationship("VehicleModel", backref="tasks")
    trajectory = db.relationship("TrajectoryParams", backref="tasks")
    status_logs = db.relationship("StatusLog", backref="task", order_by="StatusLog.timestamp.asc()")
    warnings = db.relationship("Warning", backref="task")
    approvals = db.relationship("Approval", backref="task")
    reports = db.relationship("Report", backref="task")

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "vehicleId": self.vehicle_model_id or "",
            "trajectoryId": self.trajectory_id or "",
            "vehicleName": self.vehicle_model.name if self.vehicle_model else "",
            "trajectoryName": self.trajectory.name if self.trajectory else "",
            "status": self.status.value,
            "machNumber": self.mach_number,
            "angleOfAttack": self.angle_of_attack,
            "reynoldsNumber": self.reynolds_number,
            "stagnationHeatFlux": self.stagnation_heat_flux,
            "wallTemperature": self.wall_temperature,
            "thermalProtectionThickness": self.thermal_protection_thickness,
            "consecutiveExceedances": self.consecutive_exceedances,
            "isPaused": self.is_paused,
            "createdAt": int(self.created_at.timestamp() * 1000) if self.created_at else 0,
            "updatedAt": int(self.updated_at.timestamp() * 1000) if self.updated_at else 0,
        }


class VehicleModel(db.Model):
    __tablename__ = "vehicle_models"

    id = db.Column(db.String(64), primary_key=True)
    name = db.Column(db.String(256), nullable=False)
    file_name = db.Column(db.String(256), nullable=False)
    file_type = db.Column(db.String(16), nullable=False)
    file_size = db.Column(db.Integer, default=0)
    file_path = db.Column(db.String(512), nullable=True)
    nose_radius = db.Column(db.Float, default=0.1)
    body_length = db.Column(db.Float, default=3.0)
    uploaded_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "fileName": self.file_name,
            "fileType": self.file_type,
            "fileSize": self.file_size,
            "uploadedAt": self.uploaded_at.strftime("%Y-%m-%d") if self.uploaded_at else "",
            "noseRadius": self.nose_radius,
            "bodyLength": self.body_length,
        }


class TrajectoryParams(db.Model):
    __tablename__ = "trajectory_params"

    id = db.Column(db.String(64), primary_key=True)
    name = db.Column(db.String(256), nullable=False)
    file_name = db.Column(db.String(256), nullable=False)
    file_type = db.Column(db.String(16), nullable=False)
    file_path = db.Column(db.String(512), nullable=True)
    mach_min = db.Column(db.Float, default=5.0)
    mach_max = db.Column(db.Float, default=25.0)
    altitude_min = db.Column(db.Float, default=25000.0)
    altitude_max = db.Column(db.Float, default=40000.0)
    angle_of_attack = db.Column(db.Float, default=5.0)
    trajectory_data_json = db.Column(db.Text, nullable=True)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "fileName": self.file_name,
            "fileType": self.file_type,
            "machMin": self.mach_min,
            "machMax": self.mach_max,
            "altitudeMin": self.altitude_min,
            "altitudeMax": self.altitude_max,
            "angleOfAttack": self.angle_of_attack,
        }


class StatusLog(db.Model):
    __tablename__ = "status_logs"

    id = db.Column(db.String(64), primary_key=True)
    task_id = db.Column(db.String(64), db.ForeignKey("simulation_tasks.id"), nullable=False)
    from_status = db.Column(db.String(32), nullable=True)
    to_status = db.Column(db.String(32), nullable=False)
    message = db.Column(db.String(512), nullable=True)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "taskId": self.task_id,
            "fromStatus": self.from_status,
            "toStatus": self.to_status,
            "message": self.message,
            "timestamp": int(self.timestamp.timestamp() * 1000) if self.timestamp else 0,
        }


class Warning(db.Model):
    __tablename__ = "warnings"

    id = db.Column(db.String(64), primary_key=True)
    task_id = db.Column(db.String(64), db.ForeignKey("simulation_tasks.id"), nullable=False)
    level = db.Column(db.Enum(WarningLevel), default=WarningLevel.YELLOW, nullable=False)
    heat_flux_value = db.Column(db.Float, default=0.0)
    threshold_value = db.Column(db.Float, default=0.0)
    exceed_ratio = db.Column(db.Float, default=1.0)
    designer_review_status = db.Column(db.Enum(ApprovalStatus), default=ApprovalStatus.PENDING)
    designer_review_comment = db.Column(db.Text, default="")
    designer_review_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        task = self.task
        return {
            "id": self.id,
            "taskId": self.task_id,
            "taskName": task.name if task else "",
            "level": self.level.value,
            "heatFluxValue": self.heat_flux_value,
            "thresholdValue": self.threshold_value,
            "exceedRatio": self.exceed_ratio,
            "designerReviewStatus": self.designer_review_status.value,
            "designerReviewComment": self.designer_review_comment,
            "designerReviewAt": int(self.designer_review_at.timestamp() * 1000) if self.designer_review_at else None,
            "createdAt": int(self.created_at.timestamp() * 1000) if self.created_at else 0,
        }


class Approval(db.Model):
    __tablename__ = "approvals"

    id = db.Column(db.String(64), primary_key=True)
    task_id = db.Column(db.String(64), db.ForeignKey("simulation_tasks.id"), nullable=False)
    level = db.Column(db.String(16), nullable=False)
    approver_name = db.Column(db.String(64), nullable=False)
    status = db.Column(db.Enum(ApprovalStatus), default=ApprovalStatus.PENDING)
    comment = db.Column(db.Text, default="")
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        task = self.task
        return {
            "id": self.id,
            "taskId": self.task_id,
            "taskName": task.name if task else "",
            "level": self.level,
            "approverName": self.approver_name,
            "status": self.status.value,
            "comment": self.comment,
            "timestamp": int(self.timestamp.timestamp() * 1000) if self.timestamp else 0,
        }


class Material(db.Model):
    __tablename__ = "materials"

    id = db.Column(db.String(64), primary_key=True)
    name = db.Column(db.String(128), nullable=False)
    category = db.Column(db.String(64), nullable=False)
    max_temp_threshold = db.Column(db.Float, default=1500.0)
    heat_flux_threshold = db.Column(db.Float, default=1000.0)
    ablation_rate = db.Column(db.Float, default=0.01)
    density = db.Column(db.Float, default=2000.0)
    thermal_conductivity = db.Column(db.Float, default=10.0)
    specific_heat = db.Column(db.Float, default=800.0)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "category": self.category,
            "maxTempThreshold": self.max_temp_threshold,
            "heatFluxThreshold": self.heat_flux_threshold,
            "ablationRate": self.ablation_rate,
            "density": self.density,
            "thermalConductivity": self.thermal_conductivity,
            "specificHeat": self.specific_heat,
        }


class Report(db.Model):
    __tablename__ = "reports"

    id = db.Column(db.String(64), primary_key=True)
    task_id = db.Column(db.String(64), db.ForeignKey("simulation_tasks.id"), nullable=False)
    pdf_path = db.Column(db.String(512), nullable=True)
    generated_at = db.Column(db.DateTime, default=datetime.utcnow)
    status = db.Column(db.String(16), default="generating")

    def to_dict(self):
        task = self.task
        return {
            "id": self.id,
            "taskId": self.task_id,
            "taskName": task.name if task else "",
            "pdfUrl": f"/api/reports/{self.id}/download" if self.pdf_path else "",
            "generatedAt": int(self.generated_at.timestamp() * 1000) if self.generated_at else 0,
            "status": self.status,
        }
