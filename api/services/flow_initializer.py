import numpy as np
import json


GAMMA = 1.4
R_GAS = 287.05


def freestream_conditions(mach: float, altitude: float = 30000.0):
    T_inf = 288.15 - 0.0065 * min(altitude, 11000)
    if altitude > 11000:
        T_inf = 216.65
    if altitude > 20000:
        T_inf = 216.65 + 0.001 * (altitude - 20000)
    if altitude > 32000:
        T_inf = 228.65 + 0.0028 * (altitude - 32000)

    p_inf = 101325.0 * (T_inf / 288.15) ** 5.2561
    if altitude > 11000:
        p_inf = 22632.1 * np.exp(-0.00015769 * (altitude - 11000))

    rho_inf = p_inf / (R_GAS * T_inf)
    a_inf = np.sqrt(GAMMA * R_GAS * T_inf)
    v_inf = mach * a_inf

    return {
        "T_inf": T_inf,
        "p_inf": p_inf,
        "rho_inf": rho_inf,
        "a_inf": a_inf,
        "v_inf": v_inf,
    }


def initialize_flow_field(mesh_data: dict, mach: float, altitude: float = 30000.0, aoa_deg: float = 5.0):
    fs = freestream_conditions(mach, altitude)

    nx = mesh_data["nx"]
    ny = mesh_data["ny"]
    X = np.array(mesh_data["xDeformed"])
    Y = np.array(mesh_data["yDeformed"])
    body_mask = np.array(mesh_data["bodyMask"])

    T_field = np.full((ny, nx), fs["T_inf"])
    p_field = np.full((ny, nx), fs["p_inf"])
    rho_field = np.full((ny, nx), fs["rho_inf"])
    mach_field = np.full((ny, nx), mach)
    u_field = np.full((ny, nx), fs["v_inf"])
    v_field = np.full((ny, nx), fs["v_inf"] * np.sin(np.radians(aoa_deg)))

    body_y_at_x = np.zeros(nx)
    for i in range(nx):
        for j in range(ny):
            if body_mask[j, i]:
                body_y_at_x[i] = max(body_y_at_x[i], Y[j, i])

    for i in range(nx):
        for j in range(ny):
            if body_mask[j, i]:
                T_field[j, i] = 0
                p_field[j, i] = 0
                rho_field[j, i] = 0
                mach_field[j, i] = 0
                u_field[j, i] = 0
                v_field[j, i] = 0
                continue

            dist_from_body = Y[j, i] - body_y_at_x[i]
            total_height = 1.5 - body_y_at_x[i]
            if total_height <= 0:
                continue
            frac = dist_from_body / total_height

            if frac < 0.15:
                shock_factor = min(1.0, frac / 0.15)
                T_post = fs["T_inf"] * (1 + (GAMMA - 1) / 2 * mach**2)
                T_field[j, i] = fs["T_inf"] + (T_post * 0.6 - fs["T_inf"]) * shock_factor
                p_post = fs["p_inf"] * (1 + 2 * GAMMA / (GAMMA + 1) * (mach**2 - 1))
                p_field[j, i] = fs["p_inf"] + (p_post - fs["p_inf"]) * shock_factor * 0.5
                rho_field[j, i] = p_field[j, i] / (R_GAS * max(T_field[j, i], 1))
                mach_field[j, i] = mach * (1 - shock_factor * 0.5)
                u_field[j, i] = mach_field[j, i] * np.sqrt(GAMMA * R_GAS * max(T_field[j, i], 1))
                v_field[j, i] *= (1 - shock_factor * 0.3)

    flow_field = {
        "T_field": T_field.tolist(),
        "p_field": p_field.tolist(),
        "rho_field": rho_field.tolist(),
        "mach_field": mach_field.tolist(),
        "u_field": u_field.tolist(),
        "v_field": v_field.tolist(),
        "freestream": {k: float(v) for k, v in fs.items()},
    }
    return flow_field
