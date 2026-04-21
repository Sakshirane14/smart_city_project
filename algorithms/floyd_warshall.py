# algorithms/floyd_warshall.py
# Floyd-Warshall All-Pairs Shortest Path Algorithm
# Smart City Use: City-Wide Network Analysis
# Computes shortest path between every pair of city locations simultaneously.
# Used for road network analysis — plan best route between any two zones.
# Time Complexity:  O(V³)
# Space Complexity: O(V²)

import copy

INF = 10 ** 9  # Represents infinity in the cost matrix


def floyd_warshall(num_nodes, matrix):
    """
    Run Floyd-Warshall algorithm on an N×N distance matrix.
    Collects per-step matrix snapshots for frontend animation.

    Args:
        num_nodes (int): Number of city nodes/zones
        matrix (list): N×N adjacency matrix. Use large number (999/10^9) for no direct edge.

    Returns:
        dict: {
            "result_matrix": [[...], ...],
            "steps": [ {k, i, j, matrix, updated_cells}, ... ],
            "path_matrix": [[...], ...]   (next-hop for path reconstruction)
        }
    """
    # Validate dimensions
    n = num_nodes
    if len(matrix) != n:
        raise ValueError(f"Matrix has {len(matrix)} rows, expected {n}")

    # Normalize matrix: convert large values to INF sentinel
    dist = []
    for i in range(n):
        if len(matrix[i]) != n:
            raise ValueError(f"Row {i} has {len(matrix[i])} columns, expected {n}")
        row = []
        for j in range(n):
            val = float(matrix[i][j])
            # Treat 0 on diagonal, large values as INF
            if i == j:
                row.append(0)
            elif val >= 999:
                row.append(INF)
            else:
                row.append(val)
        dist.append(row)

    # Initialize path/next matrix for path reconstruction
    # path[i][j] = next node after i on path to j
    path_next = [[None] * n for _ in range(n)]
    for i in range(n):
        for j in range(n):
            if i != j and dist[i][j] < INF:
                path_next[i][j] = j

    steps = []

    # Main Floyd-Warshall triple loop
    for k in range(n):
        updated_cells = []

        for i in range(n):
            for j in range(n):
                if dist[i][k] < INF and dist[k][j] < INF:
                    via = dist[i][k] + dist[k][j]
                    if via < dist[i][j]:
                        dist[i][j] = via
                        path_next[i][j] = path_next[i][k]
                        updated_cells.append([i, j])

        # Snapshot after processing intermediate node k
        steps.append({
            "k": k,
            "matrix": [
                [v if v < INF else None for v in row]
                for row in dist
            ],
            "updated_cells": updated_cells
        })

    # Replace remaining INF with None for JSON serialization
    result_matrix = [
        [v if v < INF else None for v in row]
        for row in dist
    ]

    # Convert path_next to serializable form
    path_matrix = [
        [path_next[i][j] for j in range(n)]
        for i in range(n)
    ]

    return {
        "result_matrix": result_matrix,
        "steps": steps,
        "path_matrix": path_matrix,
        "num_nodes": n
    }
