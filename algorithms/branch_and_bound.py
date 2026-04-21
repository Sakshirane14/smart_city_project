# branch_and_bound.py
# Optimal Resource Allocation using Branch and Bound (0/1 Knapsack)
# Implements both FIFO (Queue / BFS) and LIFO (Stack / DFS) strategies
# Uses upper-bound pruning with greedy fractional estimate


from collections import deque


def _upper_bound(index, current_weight, current_profit, weights, profits, capacity):
    """
    Compute greedy upper bound on profit from 'index' onward.
    Allows fractional items for estimation.
    """
    ub = current_profit
    w = current_weight

    for i in range(index, len(weights)):
        if w + weights[i] <= capacity:
            w += weights[i]
            ub += profits[i]
        else:
            remaining = capacity - w
            if remaining > 0:
                ub += profits[i] * (remaining / weights[i])
            break

    return ub


def _sort_by_ratio(names, weights, profits):
    """Sort items by profit/weight ratio descending for better upper bounds."""
    n = len(names)
    items = list(zip(names, weights, profits))
    # Simple insertion sort by ratio descending
    for i in range(1, n):
        key = items[i]
        key_ratio = key[2] / key[1]
        j = i - 1
        while j >= 0 and (items[j][2] / items[j][1]) < key_ratio:
            items[j + 1] = items[j]
            j -= 1
        items[j + 1] = key
    sorted_names = [it[0] for it in items]
    sorted_weights = [it[1] for it in items]
    sorted_profits = [it[2] for it in items]
    return sorted_names, sorted_weights, sorted_profits


def branch_and_bound(names, weights, profits, capacity, strategy="FIFO"):
    """
    Solve 0/1 Knapsack using Branch and Bound.

    Args:
        names    : list of item name strings
        weights  : list of item weights
        profits  : list of item profit values
        capacity : max capacity
        strategy : "FIFO" (BFS queue) or "LIFO" (DFS stack)

    Returns:
        dict with selected items, total profit, total weight, strategy used
    """
    n = len(names)
    if n == 0:
        return {"selected_items": [], "total_profit": 0, "total_weight": 0, "strategy": strategy}

    for w in weights:
        if w <= 0:
            raise ValueError("All weights must be positive.")

    # Sort items by ratio for better pruning
    s_names, s_weights, s_profits = _sort_by_ratio(names, weights, profits)

    # Node: (level, current_weight, current_profit, items_included_flags)
    # Start node
    start = {
        "level": -1,
        "weight": 0,
        "profit": 0,
        "taken": []  # indices taken so far
    }

    best_profit = 0
    best_taken = []

    # Choose data structure based on strategy
    if strategy == "FIFO":
        container = deque()
        container.append(start)
    else:  # LIFO
        container = [start]

    iterations = 0
    MAX_ITER = 100000  # safety cap

    while container and iterations < MAX_ITER:
        iterations += 1

        if strategy == "FIFO":
            node = container.popleft()
        else:
            node = container.pop()

        level = node["level"]
        w = node["weight"]
        p = node["profit"]
        taken = node["taken"]

        next_level = level + 1

        if next_level >= n:
            # Leaf node
            if p > best_profit:
                best_profit = p
                best_taken = taken[:]
            continue

        # Branch: INCLUDE item at next_level
        new_w = w + s_weights[next_level]
        new_p = p + s_profits[next_level]

        if new_w <= capacity:
            if new_p > best_profit:
                best_profit = new_p
                best_taken = taken + [next_level]

            ub = _upper_bound(next_level + 1, new_w, new_p, s_weights, s_profits, capacity)
            if ub > best_profit:
                child = {"level": next_level, "weight": new_w, "profit": new_p,
                         "taken": taken + [next_level]}
                if strategy == "FIFO":
                    container.append(child)
                else:
                    container.append(child)

        # Branch: EXCLUDE item at next_level
        ub_excl = _upper_bound(next_level + 1, w, p, s_weights, s_profits, capacity)
        if ub_excl > best_profit:
            child_excl = {"level": next_level, "weight": w, "profit": p, "taken": taken[:]}
            if strategy == "FIFO":
                container.append(child_excl)
            else:
                container.append(child_excl)

    # Build result
    selected = []
    total_weight = 0
    for idx in best_taken:
        selected.append({
            "name": s_names[idx],
            "weight": s_weights[idx],
            "profit": s_profits[idx]
        })
        total_weight += s_weights[idx]

    return {
        "selected_items": selected,
        "total_profit": round(best_profit, 4),
        "total_weight": round(total_weight, 4),
        "capacity": capacity,
        "strategy": strategy
    }


if __name__ == "__main__":
    names   = ["Generator", "Medical Supplies", "Water Purifier", "Comm Equipment", "Solar Panel"]
    weights = [10, 6, 8, 5, 15]
    profits = [60, 40, 50, 35, 90]
    capacity = 25

    for strat in ["FIFO", "LIFO"]:
        result = branch_and_bound(names, weights, profits, capacity, strategy=strat)
        print(f"\nStrategy: {strat}")
        print(f"Selected: {[it['name'] for it in result['selected_items']]}")
        print(f"Total Weight: {result['total_weight']} / {capacity}")
        print(f"Total Profit: {result['total_profit']}")
