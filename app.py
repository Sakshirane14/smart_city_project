# app.py
# Smart City Resource Allocation System — Flask Backend
# Handles ONLY page routes and API endpoints. All algorithm logic lives in algorithms/

from flask import Flask, render_template, request, jsonify

# Import individual algorithm modules
from algorithms.karatsuba import karatsuba_pairs
from algorithms.greedy_knapsack import greedy_knapsack
from algorithms.dijkstra import dijkstra
from algorithms.floyd_warshall import floyd_warshall
from algorithms.branch_and_bound_tsp import branch_and_bound_tsp
from algorithms.backtracking_nqueens import solve_nqueens

app = Flask(__name__)

# ─── Page Routes ──────────────────────────────────────────────────────────────

@app.route('/')
def index():
    """Home page — shows all 6 algorithm module cards."""
    return render_template('index.html')

@app.route('/karatsuba')
def karatsuba_page():
    """Karatsuba fast multiplication — Budget Estimation."""
    return render_template('karatsuba.html')

@app.route('/greedy')
def greedy_page():
    """Greedy Knapsack — Emergency Vehicle Load Optimization."""
    return render_template('greedy.html')

@app.route('/dijkstra')
def dijkstra_page():
    """Dijkstra shortest path — Emergency Vehicle Route Planning."""
    return render_template('dijkstra.html')

@app.route('/floyd')
def floyd_page():
    """Floyd-Warshall all-pairs shortest path — City-Wide Network Analysis."""
    return render_template('floyd.html')

@app.route('/bnb')
def bnb_page():
    """Branch and Bound TSP — Optimal Multi-Stop Route Planning."""
    return render_template('bnb.html')

@app.route('/backtracking')
def backtracking_page():
    """Backtracking N-Queens — Conflict-Free Sensor Placement."""
    return render_template('backtracking.html')


# ─── API Routes ───────────────────────────────────────────────────────────────

@app.route('/api/karatsuba', methods=['POST'])
def api_karatsuba():
    """
    POST /api/karatsuba
    Body: { "pairs": [[a1,b1],[a2,b2],[a3,b3],[a4,b4]] }
    Returns: { "results": [...], "grand_total": int, "steps_per_pair": [[...], ...] }
    """
    try:
        data = request.get_json()
        if not data or 'pairs' not in data:
            return jsonify({"error": "Missing 'pairs' in request body"}), 400

        pairs = data['pairs']
        if not isinstance(pairs, list) or len(pairs) == 0:
            return jsonify({"error": "'pairs' must be a non-empty list of [a, b] pairs"}), 400

        result = karatsuba_pairs(pairs)
        return jsonify(result)

    except (KeyError, ValueError, TypeError) as e:
        return jsonify({"error": str(e)}), 400
    except Exception as e:
        return jsonify({"error": f"Internal error: {str(e)}"}), 500


@app.route('/api/greedy', methods=['POST'])
def api_greedy():
    """
    POST /api/greedy
    Body: { "capacity": 50, "items": [{"name":"Food","weight":10,"value":60}, ...] }
    Returns: { "selected": [...], "total_weight": float, "total_value": float, "skipped": [...], "selection_order": [...] }
    """
    try:
        data = request.get_json()
        if not data:
            return jsonify({"error": "No JSON body provided"}), 400

        capacity = float(data.get('capacity', 0))
        items = data.get('items', [])

        if capacity <= 0:
            return jsonify({"error": "Capacity must be a positive number"}), 400
        if not items:
            return jsonify({"error": "At least one item is required"}), 400

        result = greedy_knapsack(capacity, items)
        return jsonify(result)

    except (KeyError, ValueError, TypeError) as e:
        return jsonify({"error": str(e)}), 400
    except Exception as e:
        return jsonify({"error": f"Internal error: {str(e)}"}), 500


@app.route('/api/dijkstra', methods=['POST'])
def api_dijkstra():
    """
    POST /api/dijkstra
    Body: { "nodes": 5, "source": 0, "edges": [[0,1,4],[0,2,1],...] }
    Returns: { "distances": [...], "paths": [[...], ...], "steps": [...] }
    """
    try:
        data = request.get_json()
        if not data:
            return jsonify({"error": "No JSON body provided"}), 400

        nodes = int(data.get('nodes', 0))
        source = int(data.get('source', 0))
        edges = data.get('edges', [])

        if nodes < 2:
            return jsonify({"error": "Number of nodes must be at least 2"}), 400
        if source < 0 or source >= nodes:
            return jsonify({"error": f"Source node must be between 0 and {nodes - 1}"}), 400

        result = dijkstra(nodes, source, edges)
        return jsonify(result)

    except (KeyError, ValueError, TypeError) as e:
        return jsonify({"error": str(e)}), 400
    except Exception as e:
        return jsonify({"error": f"Internal error: {str(e)}"}), 500


@app.route('/api/floyd', methods=['POST'])
def api_floyd():
    """
    POST /api/floyd
    Body: { "nodes": 4, "matrix": [[0,3,999,7],...] }
    Returns: { "result_matrix": [[...], ...], "steps": [...] }
    """
    try:
        data = request.get_json()
        if not data:
            return jsonify({"error": "No JSON body provided"}), 400

        nodes = int(data.get('nodes', 0))
        matrix = data.get('matrix', [])

        if nodes < 2:
            return jsonify({"error": "Number of nodes must be at least 2"}), 400
        if len(matrix) != nodes or any(len(row) != nodes for row in matrix):
            return jsonify({"error": f"Matrix must be {nodes}x{nodes}"}), 400

        result = floyd_warshall(nodes, matrix)
        return jsonify(result)

    except (KeyError, ValueError, TypeError) as e:
        return jsonify({"error": str(e)}), 400
    except Exception as e:
        return jsonify({"error": f"Internal error: {str(e)}"}), 500


@app.route('/api/bnb', methods=['POST'])
def api_bnb():
    """
    POST /api/bnb
    Body: { "cities": 4, "names": ["Depot","Zone A",...], "matrix": [[0,10,8,9],...] }
    Returns: { "optimal_path": [...], "optimal_cost": int, "tree_nodes": [...] }
    """
    try:
        data = request.get_json()
        if not data:
            return jsonify({"error": "No JSON body provided"}), 400

        cities = int(data.get('cities', 0))
        names = data.get('names', [f"City {i}" for i in range(cities)])
        matrix = data.get('matrix', [])

        if cities < 3:
            return jsonify({"error": "Number of cities must be at least 3"}), 400
        if cities > 8:
            return jsonify({"error": "Maximum 8 cities supported for performance"}), 400
        if len(matrix) != cities or any(len(row) != cities for row in matrix):
            return jsonify({"error": f"Matrix must be {cities}x{cities}"}), 400

        result = branch_and_bound_tsp(cities, names, matrix)
        return jsonify(result)

    except (KeyError, ValueError, TypeError) as e:
        return jsonify({"error": str(e)}), 400
    except Exception as e:
        return jsonify({"error": f"Internal error: {str(e)}"}), 500


@app.route('/api/nqueens', methods=['POST'])
def api_nqueens():
    """
    POST /api/nqueens
    Body: { "n": 8, "all_solutions": false }
    Returns: { "solution": [...], "total_solutions": int, "steps": [...] }
    """
    try:
        data = request.get_json()
        if not data:
            return jsonify({"error": "No JSON body provided"}), 400

        n = int(data.get('n', 8))
        all_solutions = bool(data.get('all_solutions', False))

        if n < 4:
            return jsonify({"error": "N must be at least 4"}), 400
        if n > 12:
            return jsonify({"error": "N must be at most 12 for performance"}), 400

        result = solve_nqueens(n, all_solutions)
        return jsonify(result)

    except (KeyError, ValueError, TypeError) as e:
        return jsonify({"error": str(e)}), 400
    except Exception as e:
        return jsonify({"error": f"Internal error: {str(e)}"}), 500


# ─── Run ──────────────────────────────────────────────────────────────────────

if __name__ == '__main__':
    print("=" * 60)
    print("  Smart City Resource Allocation System")
    print("  Running at http://localhost:5000")
    print("=" * 60)
    app.run(debug=True, port=5000)
