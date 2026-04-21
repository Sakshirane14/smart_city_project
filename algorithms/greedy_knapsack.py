# algorithms/greedy_knapsack.py
# Fractional Greedy Knapsack Algorithm
# Smart City Use: Emergency Vehicle Load Optimization
# Selects best combination of supplies maximizing benefit
# without exceeding vehicle weight capacity.
# Time Complexity:  O(n log n) — dominated by sorting step
# Space Complexity: O(n)


def greedy_knapsack(capacity, items):
    """
    Solve the fractional knapsack problem greedily.
    Items are sorted by value-to-weight ratio and selected in order.
    Fractional items are allowed if the vehicle still has partial space.

    Args:
        capacity (float): Maximum weight the vehicle can carry (kg)
        items (list): List of dicts with keys: name, weight, value

    Returns:
        dict: {
            "selected": [ {name, weight, value, fraction, value_added}, ... ],
            "skipped": [ {name, weight, value, reason}, ... ],
            "total_weight": float,
            "total_value": float,
            "selection_order": [item_name, ...]
        }
    """
    if capacity <= 0:
        raise ValueError("Capacity must be positive")
    if not items:
        raise ValueError("At least one item is required")

    # Validate and parse items
    parsed = []
    for idx, item in enumerate(items):
        name = str(item.get('name', f'Item {idx + 1}')).strip()
        weight = float(item.get('weight', 0))
        value = float(item.get('value', 0))

        if weight <= 0:
            raise ValueError(f"Item '{name}' has non-positive weight")
        if value < 0:
            raise ValueError(f"Item '{name}' has negative value")

        _ratio = value / weight  # Value-per-kg ratio (sort key)
        parsed.append({
            "name": name,
            "weight": weight,
            "value": value,
            "_ratio": _ratio
        })

    # Sort descending by value/weight ratio — greedy choice
    parsed.sort(key=lambda x: x['_ratio'], reverse=True)

    selected = []
    skipped = []
    selection_order = []
    remaining_capacity = capacity
    total_weight = 0.0
    total_value = 0.0

    for item in parsed:
        if remaining_capacity <= 0:
            # No space left — skip entirely
            skipped.append({
                "name": item['name'],
                "weight": item['weight'],
                "value": item['value'],
                "reason": "No remaining capacity"
            })
            continue

        if item['weight'] <= remaining_capacity:
            # Take the full item
            fraction = 1.0
            value_added = item['value']
            weight_taken = item['weight']
        else:
            # Take a fraction of the item (fractional knapsack)
            fraction = remaining_capacity / item['weight']
            value_added = item['value'] * fraction
            weight_taken = remaining_capacity

        selected.append({
            "name": item['name'],
            "weight": item['weight'],
            "value": item['value'],
            "fraction": round(fraction, 4),
            "weight_taken": round(weight_taken, 4),
            "value_added": round(value_added, 4)
        })
        selection_order.append(item['name'])

        remaining_capacity -= weight_taken
        total_weight += weight_taken
        total_value += value_added

        # If item was only partially taken, mark the rest as skipped
        if fraction < 1.0:
            skipped.append({
                "name": item['name'] + " (remainder)",
                "weight": round(item['weight'] - weight_taken, 4),
                "value": round(item['value'] - value_added, 4),
                "reason": f"Only {round(fraction * 100, 1)}% taken — capacity exhausted"
            })

    return {
        "selected": selected,
        "skipped": skipped,
        "total_weight": round(total_weight, 4),
        "total_value": round(total_value, 4),
        "capacity": capacity,
        "selection_order": selection_order,
        "sorted_items": [
            {
                "name": p['name'],
                "weight": p['weight'],
                "value": p['value']
            } for p in parsed
        ]
    }
