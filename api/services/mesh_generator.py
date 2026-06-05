import numpy as np
import json


def generate_2d_structured_mesh(
    nx: int = 80,
    ny: int = 50,
    x_min: float = -0.5,
    x_max: float = 3.0,
    y_min: float = 0.0,
    y_max: float = 1.5,
    nose_radius: float = 0.1,
    body_length: float = 3.0,
    clustering_factor: float = 1.5,
):
    x_uniform = np.linspace(0, 1, nx)
    x_stretched = np.tanh(clustering_factor * x_uniform) / np.tanh(clustering_factor)
    x = x_min + x_stretched * (x_max - x_min)

    y_uniform = np.linspace(0, 1, ny)
    y_stretched = np.tanh(clustering_factor * 1.2 * y_uniform) / np.tanh(clustering_factor * 1.2)
    y = y_min + y_stretched * (y_max - y_min)

    X, Y = np.meshgrid(x, y)

    body_mask = np.zeros_like(X, dtype=bool)
    for i in range(nx):
        xi = x[i]
        if xi < 0:
            continue
        elif xi < nose_radius:
            half_width = np.sqrt(max(nose_radius**2 - (nose_radius - xi)**2, 0))
            for j in range(ny):
                if y[j] <= half_width:
                    body_mask[j, i] = True
        else:
            for j in range(ny):
                if y[j] <= nose_radius * 0.3:
                    body_mask[j, i] = True

    Y_deformed = Y.copy()
    for i in range(nx):
        xi = x[i]
        if xi < 0:
            body_height = 0.0
        elif xi < nose_radius:
            body_height = np.sqrt(max(nose_radius**2 - (nose_radius - xi)**2, 0))
        else:
            body_height = nose_radius * 0.3

        if body_height > 0:
            for j in range(ny):
                if y[j] > body_height:
                    remaining = y_max - body_height
                    frac = (y[j] - body_height) / remaining if remaining > 0 else 0
                    Y_deformed[j, i] = body_height + frac * (y_max - body_height)

    nodes = []
    for j in range(ny):
        for i in range(nx):
            nodes.append([float(X[j, i]), float(Y_deformed[j, i])])

    elements = []
    for j in range(ny - 1):
        for i in range(nx - 1):
            n0 = j * nx + i
            n1 = j * nx + i + 1
            n2 = (j + 1) * nx + i + 1
            n3 = (j + 1) * nx + i
            if not (body_mask[j, i] and body_mask[j, i+1] and body_mask[j+1, i] and body_mask[j+1, i+1]):
                elements.append([n0, n1, n2, n3])

    boundary_nodes = set()
    for j in range(ny):
        for i in range(nx):
            if body_mask[j, i]:
                for dj, di in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    nj, ni = j + dj, i + di
                    if 0 <= nj < ny and 0 <= ni < nx and not body_mask[nj, ni]:
                        boundary_nodes.add(j * nx + i)

    mesh_data = {
        "nx": nx,
        "ny": ny,
        "nodes": nodes,
        "elements": elements,
        "boundaryNodes": list(boundary_nodes),
        "bodyMask": body_mask.tolist(),
        "xCoords": x.tolist(),
        "yCoords": y.tolist(),
        "xDeformed": X.tolist(),
        "yDeformed": Y_deformed.tolist(),
        "stats": {
            "totalNodes": len(nodes),
            "totalElements": len(elements),
            "boundaryNodesCount": len(boundary_nodes),
            "minCellSize": float(np.min(np.diff(x))),
            "maxCellSize": float(np.max(np.diff(x))),
        }
    }
    return mesh_data
