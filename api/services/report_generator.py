import os
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.colors import Normalize
from matplotlib import cm
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Image, Table, TableStyle, PageBreak
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from io import BytesIO


REPORT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "reports")
os.makedirs(REPORT_DIR, exist_ok=True)

plt.rcParams["font.sans-serif"] = ["SimHei", "DejaVu Sans"]
plt.rcParams["axes.unicode_minus"] = False


def _generate_mach_contour(mach: float, flow_field: dict) -> BytesIO:
    if flow_field and "mach_field" in flow_field:
        mach_data = np.array(flow_field["mach_field"])
        ny, nx = mach_data.shape
        x = np.linspace(-0.5, 3.0, nx)
        y = np.linspace(0, 1.5, ny)
        X, Y = np.meshgrid(x, y)
    else:
        x = np.linspace(-0.5, 3.0, 100)
        y = np.linspace(0, 1.5, 60)
        X, Y = np.meshgrid(x, y)
        dist = np.sqrt(X**2 + Y**2)
        mach_data = mach * np.ones_like(X)
        shock_dist = 0.15 / mach * 10
        mach_data = np.where(dist < shock_dist + 0.5, mach * 0.4, mach_data)
        for i in range(len(x)):
            for j in range(len(y)):
                if x[i] > 0 and y[j] < 0.15:
                    mach_data[j, i] = 0

    fig, ax = plt.subplots(figsize=(8, 4))
    levels = np.linspace(0, mach * 1.1, 25)
    cs = ax.contourf(X, Y, mach_data, levels=levels, cmap="jet")
    ax.contour(X, Y, mach_data, levels=levels[::3], colors="white", linewidths=0.3, alpha=0.5)
    plt.colorbar(cs, ax=ax, label="Mach Number")
    ax.set_xlabel("X (m)")
    ax.set_ylabel("Y (m)")
    ax.set_title(f"Mach Number Contour (Ma={mach})")
    ax.set_aspect("equal")
    buf = BytesIO()
    fig.savefig(buf, format="png", dpi=150, bbox_inches="tight")
    plt.close(fig)
    buf.seek(0)
    return buf


def _generate_temperature_slice(wall_temp: float, T_stag: float, flow_field: dict = None) -> BytesIO:
    x = np.linspace(-0.5, 3.0, 100)
    y = np.linspace(0, 1.5, 60)
    X, Y = np.meshgrid(x, y)

    T_data = 226.65 * np.ones_like(X)
    for i in range(len(x)):
        for j in range(len(y)):
            dist = np.sqrt(x[i]**2 + y[j]**2)
            if x[i] > 0 and y[j] < 0.15:
                T_data[j, i] = wall_temp
            elif dist < 0.5:
                frac = max(0, 1 - dist / 0.5)
                T_data[j, i] = 226.65 + (T_stag * 0.7 - 226.65) * frac

    fig, ax = plt.subplots(figsize=(8, 4))
    levels = np.linspace(200, max(T_stag * 0.7, 2000), 25)
    cs = ax.contourf(X, Y, T_data, levels=levels, cmap="hot")
    plt.colorbar(cs, ax=ax, label="Temperature (K)")
    ax.set_xlabel("X (m)")
    ax.set_ylabel("Y (m)")
    ax.set_title(f"Temperature Field Slice (T_wall={wall_temp:.0f}K)")
    ax.set_aspect("equal")
    buf = BytesIO()
    fig.savefig(buf, format="png", dpi=150, bbox_inches="tight")
    plt.close(fig)
    buf.seek(0)
    return buf


def _generate_heat_flux_curve(heat_flux_history: list, threshold: float = 2800.0) -> BytesIO:
    if not heat_flux_history:
        t = np.linspace(0, 60, 60)
        q = np.zeros(60)
    else:
        t = np.arange(len(heat_flux_history))
        q = np.array(heat_flux_history)

    fig, ax = plt.subplots(figsize=(8, 4))
    ax.plot(t, q, color="#FF6B35", linewidth=2, label="Stagnation Heat Flux")
    ax.axhline(y=threshold, color="red", linestyle="--", linewidth=1.5, label=f"Threshold ({threshold} kW/m\u00b2)")
    ax.fill_between(t, threshold, q, where=(q > threshold), alpha=0.3, color="red", label="Exceed Region")
    ax.set_xlabel("Time Step")
    ax.set_ylabel("Heat Flux (kW/m\u00b2)")
    ax.set_title("Stagnation Heat Flux History")
    ax.legend()
    ax.grid(True, alpha=0.3)
    buf = BytesIO()
    fig.savefig(buf, format="png", dpi=150, bbox_inches="tight")
    plt.close(fig)
    buf.seek(0)
    return buf


def _generate_ablation_table_data(ablation_rate: float, T_wall: float):
    materials = [
        ("C/SiC Composite", "Ceramic Matrix", 1923, 0.012, 2100),
        ("ZrB2-SiC UHTC", "Ultra-High Temp Ceramic", 2473, 0.008, 5680),
        ("Carbon Phenolic", "Ablative", 1673, 0.035, 1450),
        ("SiO2 Aerogel Tile", "Insulation", 1273, 0.001, 180),
        ("HfB2-SiC UHTC", "Ultra-High Temp Ceramic", 2673, 0.006, 10200),
        ("PICA Flexible TPS", "Ablative", 2073, 0.022, 270),
    ]
    data = [["Material", "Category", "Max Temp (K)", "Ablation Rate (mm/s)", "Density (kg/m\u00b3)", "Status"]]
    for name, cat, max_t, abl, dens in materials:
        status = "OK" if T_wall <= max_t else "EXCEEDED"
        data.append([name, cat, str(max_t), f"{abl:.3f}", str(dens), status])
    return data


def generate_report(task_dict: dict, aero_result: dict, flow_field: dict = None) -> str:
    task_id = task_dict["id"]
    report_path = os.path.join(REPORT_DIR, f"{task_id}_report.pdf")

    doc = SimpleDocTemplate(
        report_path, pagesize=A4,
        topMargin=20 * mm, bottomMargin=20 * mm,
        leftMargin=20 * mm, rightMargin=20 * mm
    )
    styles = getSampleStyleSheet()

    title_style = ParagraphStyle("TitleCN", parent=styles["Title"], fontSize=18, spaceAfter=12)
    heading_style = ParagraphStyle("HeadingCN", parent=styles["Heading2"], fontSize=14, spaceAfter=8)
    body_style = ParagraphStyle("BodyCN", parent=styles["Normal"], fontSize=10, spaceAfter=6)

    elements = []

    elements.append(Paragraph("Hypersonic Aerothermal Simulation Report", title_style))
    elements.append(Paragraph(f"Task: {task_dict.get('name', 'N/A')}", body_style))
    elements.append(Spacer(1, 8 * mm))

    elements.append(Paragraph("1. Simulation Parameters", heading_style))
    param_data = [
        ["Parameter", "Value"],
        ["Mach Number", str(task_dict.get("machNumber", "N/A"))],
        ["Angle of Attack", f"{task_dict.get('angleOfAttack', 0)}\u00b0"],
        ["Reynolds Number", f"{task_dict.get('reynoldsNumber', 0):.2e}"],
        ["Nose Radius", "0.1 m"],
        ["TPS Thickness", f"{task_dict.get('thermalProtectionThickness', 10)} mm"],
    ]
    param_table = Table(param_data, colWidths=[80 * mm, 80 * mm])
    param_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#FF6B35")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
    ]))
    elements.append(param_table)
    elements.append(Spacer(1, 6 * mm))

    elements.append(Paragraph("2. Key Results", heading_style))
    result_data = [
        ["Parameter", "Value"],
        ["Stagnation Heat Flux", f"{aero_result.get('stagnationHeatFlux', 0):.1f} kW/m\u00b2"],
        ["Wall Temperature", f"{aero_result.get('wallTemperature', 0):.1f} K"],
        ["Stagnation Temperature", f"{aero_result.get('stagnationTemperature', 0):.1f} K"],
        ["Ablation Rate", f"{aero_result.get('ablationRate', 0):.4f} mm/s"],
        ["Thermal Margin", f"{aero_result.get('thermalMargin', 0):.1f}%"],
    ]
    result_table = Table(result_data, colWidths=[80 * mm, 80 * mm])
    result_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#00D4FF")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
    ]))
    elements.append(result_table)
    elements.append(PageBreak())

    elements.append(Paragraph("3. Mach Number Contour", heading_style))
    mach_buf = _generate_mach_contour(task_dict.get("machNumber", 10), flow_field)
    mach_img_path = os.path.join(REPORT_DIR, f"{task_id}_mach.png")
    with open(mach_img_path, "wb") as f:
        f.write(mach_buf.getvalue())
    elements.append(Image(mach_img_path, width=160 * mm, height=80 * mm))
    elements.append(Spacer(1, 6 * mm))

    elements.append(Paragraph("4. Temperature Field Slice", heading_style))
    temp_buf = _generate_temperature_slice(
        aero_result.get("wallTemperature", 1500),
        aero_result.get("stagnationTemperature", 5000),
        flow_field
    )
    temp_img_path = os.path.join(REPORT_DIR, f"{task_id}_temp.png")
    with open(temp_img_path, "wb") as f:
        f.write(temp_buf.getvalue())
    elements.append(Image(temp_img_path, width=160 * mm, height=80 * mm))
    elements.append(PageBreak())

    elements.append(Paragraph("5. Heat Flux History", heading_style))
    hf_buf = _generate_heat_flux_curve(aero_result.get("heatFluxHistory", []))
    hf_img_path = os.path.join(REPORT_DIR, f"{task_id}_heatflux.png")
    with open(hf_img_path, "wb") as f:
        f.write(hf_buf.getvalue())
    elements.append(Image(hf_img_path, width=160 * mm, height=80 * mm))
    elements.append(PageBreak())

    elements.append(Paragraph("6. Material Ablation Rate Comparison", heading_style))
    abl_data = _generate_ablation_table_data(
        aero_result.get("ablationRate", 0),
        aero_result.get("wallTemperature", 1500)
    )
    abl_table = Table(abl_data, colWidths=[35 * mm, 30 * mm, 25 * mm, 30 * mm, 25 * mm, 25 * mm])
    abl_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#FF6B35")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
    ]))
    for i in range(1, len(abl_data)):
        if abl_data[i][-1] == "EXCEEDED":
            abl_table.setStyle(TableStyle([
                ("BACKGROUND", (0, i), (-1, i), colors.HexColor("#FF475720")),
                ("TEXTCOLOR", (-1, i), (-1, i), colors.red),
            ]))
    elements.append(abl_table)

    doc.build(elements)

    for img_name in [f"{task_id}_mach.png", f"{task_id}_temp.png", f"{task_id}_heatflux.png"]:
        img_path = os.path.join(REPORT_DIR, img_name)
        if os.path.exists(img_path):
            os.remove(img_path)

    return report_path
