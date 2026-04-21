# algorithms/karatsuba.py
# Karatsuba Fast Multiplication Algorithm
# Smart City Use: Large-scale budget estimation
# Multiplies huge integers (sensor count × cost, etc.) more efficiently
# than standard O(n²) multiplication — runs in O(n^1.585).

import math


def karatsuba(x, y, steps=None, depth=0):
    """
    Recursively multiply two integers using the Karatsuba algorithm.
    Collects steps as a list of dicts for frontend animation.

    Args:
        x (int): First operand
        y (int): Second operand
        steps (list): Mutable list to collect animation steps
        depth (int): Recursion depth (for indentation in steps)

    Returns:
        int: Product x * y
    """
    if steps is None:
        steps = []

    # Base case: single-digit multiplication
    if x < 10 or y < 10:
        result = x * y
        steps.append({
            "type": "multiply",
            "description": f"Base case: {x} × {y} = {result}",
            "value": result,
            "x": x,
            "y": y,
            "depth": depth
        })
        return result

    # Determine the size of the numbers
    n = max(len(str(x)), len(str(y)))
    half = n // 2

    # Split x and y into two halves
    # x = x_high * 10^half + x_low
    # y = y_high * 10^half + y_low
    m = 10 ** half
    x_high, x_low = divmod(x, m)
    y_high, y_low = divmod(y, m)

    steps.append({
        "type": "split",
        "description": f"Split {x} → high={x_high}, low={x_low}  |  {y} → high={y_high}, low={y_low}",
        "value": None,
        "x": x,
        "y": y,
        "x_high": x_high,
        "x_low": x_low,
        "y_high": y_high,
        "y_low": y_low,
        "half": half,
        "depth": depth
    })

    # Three recursive multiplications (instead of four)
    z2 = karatsuba(x_high, y_high, steps, depth + 1)  # High parts
    z0 = karatsuba(x_low, y_low, steps, depth + 1)    # Low parts
    z1 = karatsuba(x_high + x_low, y_high + y_low, steps, depth + 1)  # Middle

    # Combine: z2 * 10^(2*half) + (z1 - z2 - z0) * 10^half + z0
    result = z2 * (10 ** (2 * half)) + (z1 - z2 - z0) * (10 ** half) + z0

    steps.append({
        "type": "combine",
        "description": (
            f"Combine: z2={z2}, z1={z1}, z0={z0}  "
            f"→  {z2}×10^{2*half} + ({z1}-{z2}-{z0})×10^{half} + {z0} = {result}"
        ),
        "value": result,
        "z0": z0,
        "z1": z1,
        "z2": z2,
        "half": half,
        "depth": depth
    })

    return result


def karatsuba_pairs(pairs):
    """
    Process multiple (a, b) pairs with labeled budget categories.
    Returns results with per-pair steps and a grand total.

    Args:
        pairs (list): List of [a, b] integer pairs

    Returns:
        dict: {
            "results": [ {label, a, b, product, steps}, ... ],
            "grand_total": int,
            "steps_per_pair": [ [...], ... ]
        }
    """
    # Labels for each pair in smart-city budget context
    labels = [
        "Water Supply Cost",
        "Electricity Cost",
        "Smart Sensor Cost",
        "Emergency Kit Cost"
    ]

    results = []
    steps_per_pair = []
    grand_total = 0

    for i, pair in enumerate(pairs):
        a = int(pair[0])
        b = int(pair[1])

        if a < 0 or b < 0:
            raise ValueError(f"Pair {i}: values must be non-negative integers")

        pair_steps = []
        product = karatsuba(a, b, pair_steps)

        label = labels[i] if i < len(labels) else f"Category {i + 1}"

        results.append({
            "label": label,
            "a": a,
            "b": b,
            "product": product,
            "steps": pair_steps
        })
        steps_per_pair.append(pair_steps)
        grand_total += product

    return {
        "results": results,
        "grand_total": grand_total,
        "steps_per_pair": steps_per_pair
    }
