import math

K_SG_LAMINAR = 1.7415e-4
GAMMA = 1.4
R_GAS = 287.05
SIGMA = 5.67e-8


def evaluate_warning(heat_flux_kW: float, threshold: float = 2800.0):
    if threshold <= 0 or heat_flux_kW <= threshold:
        return None, 0.0
    ratio = heat_flux_kW / threshold
    if ratio >= 1.5:
        return "red", round(ratio, 2)
    elif ratio >= 1.2:
        return "orange", round(ratio, 2)
    else:
        return "yellow", round(ratio, 2)


def thermal_coupling_calculation(
    stagnation_heat_flux: float,
    wall_temperature: float,
    thickness: float,
    T_cool: float = 300.0,
    k_insulation: float = 1.0,
    h_cool: float = 50.0,
):
    sigma = 5.67e-8
    emissivity = 0.8
    thickness_m = thickness * 1e-3

    q_in = stagnation_heat_flux * 1000.0
    q_rad = sigma * emissivity * wall_temperature**4
    q_cond = k_insulation * (wall_temperature - T_cool) / thickness_m if thickness_m > 0 else 0
    q_conv = h_cool * (wall_temperature - T_cool)

    q_total_out = q_rad + q_cond + q_conv
    residual = q_in - q_total_out

    cp = GAMMA * R_GAS / (GAMMA - 1)
    rho_tps = 2000.0
    thermal_mass = rho_tps * cp * thickness_m
    dT = residual / thermal_mass * 0.3 if thermal_mass > 0 else 0
    new_T_wall = wall_temperature + dT
    new_T_wall = max(T_cool, new_T_wall)

    ablation_rate = 0.0
    if new_T_wall > 1800:
        ablation_rate = 0.012 * (new_T_wall - 1800) / 1000

    backface_temp = T_cool + q_cond / max(h_cool, 1.0)

    recommended_thickness = thickness
    if stagnation_heat_flux > 2800:
        heat_load = stagnation_heat_flux * 1000.0
        required_thickness_m = k_insulation * (new_T_wall - T_cool) / (heat_load * 0.01) if heat_load > 0 else thickness_m
        recommended_thickness = max(thickness, math.ceil(required_thickness_m * 1e3 * 1.2))

    return {
        "newWallTemperature": round(new_T_wall, 1),
        "ablationRate": round(ablation_rate, 4),
        "backfaceTemperature": round(backface_temp, 1),
        "residual": round(residual, 2),
        "recommendedThickness": round(recommended_thickness, 1),
        "converged": abs(residual / q_in) < 0.05 if q_in > 0 else True,
    }
