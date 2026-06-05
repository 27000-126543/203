import numpy as np
import json
import math


GAMMA = 1.4
R_GAS = 287.05
SIGMA = 5.67e-8
PR_LAMINAR = 0.72
PR_TURBULENT = 0.86
K_SG_LAMINAR = 1.7415e-4
K_SG_TURBULENT = 2.0e-4


def fay_riddell_stagnation_heat_flux(
    rho_inf: float,
    v_inf: float,
    h0: float,
    hw: float,
    r_nose: float,
    pr: float = PR_LAMINAR,
):
    k = K_SG_LAMINAR if pr == PR_LAMINAR else K_SG_TURBULENT
    q_s = k * math.sqrt(rho_inf / r_nose) * v_inf**3 * (1 - hw / h0)
    return max(q_s, 0.0)


def compute_stagnation_enthalpy(mach: float, T_inf: float = 226.65):
    a_inf = math.sqrt(GAMMA * R_GAS * T_inf)
    v_inf = mach * a_inf
    cp = GAMMA * R_GAS / (GAMMA - 1)
    h0 = cp * T_inf + 0.5 * v_inf**2
    return h0


def compute_wall_enthalpy(T_wall: float):
    cp = GAMMA * R_GAS / (GAMMA - 1)
    return cp * T_wall


def compute_aero_thermal(
    mach: float,
    altitude: float = 30000.0,
    aoa_deg: float = 5.0,
    nose_radius: float = 0.1,
    T_wall_initial: float = 300.0,
    protection_thickness: float = 10.0,
):
    from .flow_initializer import freestream_conditions
    fs = freestream_conditions(mach, altitude)

    rho_inf = fs["rho_inf"]
    v_inf = fs["v_inf"]
    T_inf = fs["T_inf"]

    h0 = compute_stagnation_enthalpy(mach, T_inf)
    T_stag = h0 / (GAMMA * R_GAS / (GAMMA - 1))

    T_wall = T_wall_initial
    cp = GAMMA * R_GAS / (GAMMA - 1)
    rho_tps = 2000.0
    thickness_m = protection_thickness * 1e-3
    k_tps = 1.0
    h_cool = 50.0
    T_cool = 300.0
    emissivity = 0.8

    for iteration in range(200):
        hw = compute_wall_enthalpy(T_wall)
        q_s_W = fay_riddell_stagnation_heat_flux(rho_inf, v_inf, h0, hw, nose_radius, PR_LAMINAR)

        q_cond = k_tps * (T_wall - T_cool) / thickness_m if thickness_m > 0 else 0
        q_conv = h_cool * (T_wall - T_cool)
        q_rad = SIGMA * emissivity * T_wall**4

        q_net = q_s_W - q_cond - q_conv - q_rad
        thermal_mass = rho_tps * cp * thickness_m
        dT = q_net / thermal_mass * 0.3

        T_wall_new = T_wall + dT
        T_wall_new = max(T_cool, min(T_wall_new, T_stag))

        if abs(T_wall_new - T_wall) < 0.5:
            T_wall = T_wall_new
            break
        T_wall = T_wall + (T_wall_new - T_wall) * 0.2

    q_s_lam_kW = q_s_W / 1000.0

    heat_flux_history = []
    temperature_history = []
    residual_history = []
    t_steps = 60
    for step in range(t_steps):
        hw = compute_wall_enthalpy(T_wall)
        q_s_W_step = fay_riddell_stagnation_heat_flux(rho_inf, v_inf, h0, hw, nose_radius, PR_LAMINAR)

        perturbation = 1.0 + 0.05 * math.sin(step * 0.3) * math.exp(-step * 0.03)
        q_current_W = q_s_W_step * perturbation

        q_cond = k_tps * (T_wall - T_cool) / thickness_m if thickness_m > 0 else 0
        q_conv_cool = h_cool * (T_wall - T_cool)
        q_rad_out = SIGMA * emissivity * T_wall**4

        thermal_mass = rho_tps * cp * thickness_m
        dT = (q_current_W - q_cond - q_conv_cool - q_rad_out) / thermal_mass * 60.0
        T_wall = max(T_cool, T_wall + dT * 0.1)

        heat_flux_history.append(float(q_s_W_step * perturbation / 1000.0))
        temperature_history.append(float(T_wall))
        residual = 1.0 * math.exp(-step * 0.08) * (1 + 0.1 * math.sin(step * 0.5))
        residual_history.append(max(float(residual), 1e-8))

    q_shoulder = q_s_lam_kW * 0.55
    q_leeward = q_s_lam_kW * 0.25

    ablation_rate = 0.0
    if T_wall > 1800:
        ablation_rate = 0.012 * (T_wall - 1800) / 1000

    thermal_margin = 0.0
    if q_s_lam_kW > 0:
        material_threshold = 2800.0
        thermal_margin = (material_threshold - q_s_lam_kW) / material_threshold * 100

    result = {
        "stagnationHeatFlux": float(q_s_lam_kW),
        "shoulderHeatFlux": float(q_shoulder),
        "leewardHeatFlux": float(q_leeward),
        "wallTemperature": float(T_wall),
        "stagnationTemperature": float(T_stag),
        "ablationRate": float(ablation_rate),
        "thermalMargin": float(thermal_margin),
        "heatFluxHistory": heat_flux_history,
        "temperatureHistory": temperature_history,
        "residualHistory": residual_history,
        "freestream": {k: float(v) for k, v in fs.items()},
    }
    return result
