import os
import uuid
from datetime import datetime
from flask import Flask
from flask_cors import CORS
from .models.database import db, VehicleModel, TrajectoryParams, Material, SimulationTask, TaskStatus


def create_app():
    app = Flask(__name__)

    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    app.config["SQLALCHEMY_DATABASE_URI"] = f"sqlite:///{os.path.join(base_dir, 'hypersonic_tps.db')}"
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    app.config["UPLOAD_FOLDER"] = os.path.join(base_dir, "uploads")
    app.config["MAX_CONTENT_LENGTH"] = 100 * 1024 * 1024

    CORS(app, origins=["http://localhost:*", "http://127.0.0.1:*"])

    db.init_app(app)

    from .routes.simulation import simulation_bp
    from .routes.upload_and_data import upload_bp, data_bp, report_bp, stats_bp

    app.register_blueprint(simulation_bp)
    app.register_blueprint(upload_bp)
    app.register_blueprint(data_bp)
    app.register_blueprint(report_bp)
    app.register_blueprint(stats_bp)

    with app.app_context():
        db.create_all()
        _seed_initial_data()

    return app


def _seed_initial_data():
    if VehicleModel.query.first() is not None:
        return

    vehicles = [
        VehicleModel(id="v1", name="HTV-2 高超声速滑翔体", file_name="HTV-2.stl", file_type="STL", file_size=24576000, nose_radius=0.08, body_length=3.6),
        VehicleModel(id="v2", name="X-51A 乘波体", file_name="X-51A.step", file_type="STEP", file_size=18350080, nose_radius=0.05, body_length=4.3),
        VehicleModel(id="v3", name="CAV-L 通用飞行器", file_name="CAV-L.stl", file_type="STL", file_size=31457280, nose_radius=0.12, body_length=5.0),
        VehicleModel(id="v4", name="FH-1 高超声速巡航体", file_name="FH-1.step", file_type="STEP", file_size=20971520, nose_radius=0.06, body_length=3.8),
    ]
    for v in vehicles:
        db.session.add(v)

    trajectories = [
        TrajectoryParams(id="t1", name="Ma15_30km_5deg", file_name="Ma15_30km.csv", file_type="CSV", mach_min=14, mach_max=16, altitude_min=28000, altitude_max=32000, angle_of_attack=5),
        TrajectoryParams(id="t2", name="Ma20_40km_8deg", file_name="Ma20_40km.json", file_type="JSON", mach_min=19, mach_max=21, altitude_min=38000, altitude_max=42000, angle_of_attack=8),
        TrajectoryParams(id="t3", name="Ma8_25km_3deg", file_name="Ma8_25km.csv", file_type="CSV", mach_min=7, mach_max=9, altitude_min=23000, altitude_max=27000, angle_of_attack=3),
        TrajectoryParams(id="t4", name="Ma12_35km_6deg", file_name="Ma12_35km.json", file_type="JSON", mach_min=11, mach_max=13, altitude_min=33000, altitude_max=37000, angle_of_attack=6),
    ]
    for t in trajectories:
        db.session.add(t)

    materials = [
        Material(id="m1", name="C/SiC复合材料", category="陶瓷基复合材料", max_temp_threshold=1923, heat_flux_threshold=2800, ablation_rate=0.012, density=2100, thermal_conductivity=25, specific_heat=800),
        Material(id="m2", name="ZrB2-SiC超高温陶瓷", category="超高温陶瓷", max_temp_threshold=2473, heat_flux_threshold=4500, ablation_rate=0.008, density=5680, thermal_conductivity=60, specific_heat=450),
        Material(id="m3", name="碳酚醛烧蚀材料", category="烧蚀防热材料", max_temp_threshold=1673, heat_flux_threshold=1500, ablation_rate=0.035, density=1450, thermal_conductivity=0.8, specific_heat=1200),
        Material(id="m4", name="SiO2气凝胶隔热瓦", category="隔热材料", max_temp_threshold=1273, heat_flux_threshold=600, ablation_rate=0.001, density=180, thermal_conductivity=0.02, specific_heat=900),
        Material(id="m5", name="HfB2-SiC超高温陶瓷", category="超高温陶瓷", max_temp_threshold=2673, heat_flux_threshold=5200, ablation_rate=0.006, density=10200, thermal_conductivity=70, specific_heat=380),
        Material(id="m6", name="PICA柔性防热层", category="烧蚀防热材料", max_temp_threshold=2073, heat_flux_threshold=3200, ablation_rate=0.022, density=270, thermal_conductivity=0.08, specific_heat=1500),
    ]
    for m in materials:
        db.session.add(m)

    db.session.commit()
