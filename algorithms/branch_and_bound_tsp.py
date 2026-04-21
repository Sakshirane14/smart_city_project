# algorithms/branch_and_bound_tsp.py
# Branch and Bound — Travelling Salesman Problem (TSP)
# Smart City Use: Optimal Multi-Stop Route Planning
# Plans optimal route for garbage trucks, patrol cars, maintenance teams
# visiting multiple locations and returning to depot.
# Minimizes total travel cost using state-space tree with pruning.
# Time Complexity: O(n!) worst case, much better in practice due to pruning
# Space Complexity: O(n²) for cost matrix + O(n!) for tree nodes

import heapq

INF = float('inf')


def _reduce_matrix(matrix):
    """
    Reduce a cost matrix by subtracting row/column minimums.
    Returns (reduced_matrix, reduction_cost).
    Used to compute lower bounds for B&B pruning.
    """
    n = len(matrix)
    mat = [row[:] for row in matrix]
    cost = 0

    # Row reduction: subtract minimum of each row
    for i in range(n):
        row_min = min(mat[i][j] for j in range(n))
        if row_min == INF or row_min <= 0:
            continue
        cost += row_min
        for j in range(n):
            if mat[i][j] != INF:
                mat[i][j] -= row_min

    # Column reduction: subtract minimum of each column
    for j in range(n):
        col_min = min(mat[i][j] for i in range(n))
        if col_min == INF or col_min <= 0:
            continue
        cost += col_min
        for i in range(n):
            if mat[i][j] != INF:
                mat[i][j] -= col_min

    return mat, cost


def branch_and_bound_tsp(num_cities, city_names, cost_matrix):
    """
    Solve TSP using Branch and Bound with reduced cost matrix lower bound.
    Starts from city 0 (depot) and returns to it after visiting all cities.

    Tracks TWO cost streams:
      - bound  : lower bound used for pruning (reduction-based, for heap ordering)
      - actual : true accumulated path cost from original matrix (for final answer)

    Args:
        num_cities (int): Number of cities (3–8)
        city_names (list): Names for each city node
        cost_matrix (list): N×N cost matrix (0 on diagonal, cost between cities)

    Returns:
        dict: {
            "optimal_path": [0, 2, 1, 3, 0],
            "optimal_cost": 28,
            "city_names": [...],
            "tree_nodes": [ {id, parent_id, path, bound, pruned, cost, level}, ... ],
            "edges": [[u,v,cost], ...]
        }
    """
    n = num_cities

    # Build original cost matrix (floats, diagonal = INF, 0 off-diagonal = INF)
    mat = []
    for i in range(n):
        row = []
        for j in range(n):
            val = float(cost_matrix[i][j])
            if i == j:
                row.append(INF)
            elif val <= 0:
                row.append(INF)   # treat 0 / negative as "no direct route"
            else:
                row.append(val)
        mat.append(row)

    # Collect all unique edges for graph visualization
    edges = []
    seen = set()
    for i in range(n):
        for j in range(n):
            if i != j and mat[i][j] != INF:
                key = (min(i, j), max(i, j))
                if key not in seen:
                    seen.add(key)
                    edges.append([i, j, mat[i][j]])

    # Initial lower bound via full-matrix reduction
    initial_mat, initial_bound = _reduce_matrix(mat)

    # ── Tree node tracking ────────────────────────────────────────────────
    node_id_counter = [0]
    tree_nodes = []

    def record_node(parent_id, path, bound, actual, pruned, level):
        """Record a B&B tree node for frontend visualization."""
        nid = node_id_counter[0]
        node_id_counter[0] += 1
        tree_nodes.append({
            "id":         nid,
            "parent_id":  parent_id,
            "path":       list(path),
            "bound":      round(bound, 2) if bound != INF else None,
            "pruned":     pruned,
            "cost":       round(actual, 2),   # actual accumulated original cost
            "level":      level,
            "city_names": [city_names[p] for p in path if p < len(city_names)]
        })
        return nid

    # ── Initialize ────────────────────────────────────────────────────────
    root_id  = record_node(None, [0], initial_bound, 0, False, 0)
    best_cost = INF
    best_path = None

    # Heap entries: (bound, tie-break-id, path, reduced_matrix, actual_cost)
    # bound   = lower bound for pruning (initial_reduction + incremental reductions)
    # actual  = true path cost so far (sum of original matrix edge weights)
    heap = [(initial_bound, root_id, [0], initial_mat, 0.0)]

    while heap:
        bound, node_id, path, cur_mat, actual_cost = heapq.heappop(heap)

        # Prune if this branch cannot beat the best found solution
        if bound >= best_cost:
            for tn in tree_nodes:
                if tn['id'] == node_id and not tn['pruned']:
                    tn['pruned'] = True
            continue

        current_city = path[-1]
        level = len(path)

        if level == n:
            # ── All cities visited — close tour back to depot ──
            return_cost = mat[current_city][0]   # original matrix cost
            if return_cost != INF:
                total = actual_cost + return_cost
                full_path = path + [0]
                if total < best_cost:
                    best_cost = total
                    best_path = full_path
                record_node(node_id, full_path, total, total, False, level)

        else:
            # ── Expand to each unvisited city ──
            for next_city in range(n):
                if next_city in path:
                    continue

                orig_edge = mat[current_city][next_city]   # original cost
                if orig_edge == INF:
                    continue

                # Build new reduced matrix:
                # Block row of current_city and column of next_city (already used)
                new_mat = [row[:] for row in cur_mat]
                for j in range(n):
                    new_mat[current_city][j] = INF
                for i in range(n):
                    new_mat[i][next_city] = INF

                # Block sub-tour closure only if more cities remain after next_city
                cities_remaining_after = n - (level + 1)
                if cities_remaining_after > 0:
                    new_mat[next_city][0] = INF  # prevent premature return to depot

                reduced_mat, reduction_cost = _reduce_matrix(new_mat)

                # New bound = old bound + cost to go from cur_mat[current_city][next_city]
                #             + additional reduction (reduced_mat accounts for remaining)
                new_bound  = bound + cur_mat[current_city][next_city] + reduction_cost
                new_actual = actual_cost + orig_edge   # track original cost separately
                new_path   = path + [next_city]

                pruned    = new_bound >= best_cost
                child_id  = record_node(node_id, new_path, new_bound, new_actual, pruned, level)

                if not pruned:
                    heapq.heappush(heap, (new_bound, child_id, new_path, reduced_mat, new_actual))

    if best_path is None:
        raise ValueError("No valid TSP tour found — graph may be disconnected or all zero/negative weights")

    return {
        "optimal_path": best_path,
        "optimal_cost": round(best_cost, 2),
        "city_names":   city_names,
        "tree_nodes":   tree_nodes,
        "edges":        edges,
        "num_cities":   n
    }
