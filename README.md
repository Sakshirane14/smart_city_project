# Smart City Resource Allocation System

A DAA Mini Project implementing 6 algorithms applied to real smart-city scenarios.
Built with Python Flask backend, D3.js and vis-network for interactive visualizations.

---

## Algorithms

| # | Algorithm | Smart City Use | Complexity |
|---|-----------|----------------|------------|
| 1 | **Karatsuba** | Budget Estimation | O(n^1.585) |
| 2 | **Greedy Knapsack** | Emergency Resource Loading | O(n log n) |
| 3 | **Dijkstra** | Shortest Route Planning | O((V+E) log V) |
| 4 | **Floyd-Warshall** | City-Wide Network Analysis | O(V³) |
| 5 | **Branch & Bound (TSP)** | Optimal Multi-Stop Routing | O(n!) pruned |
| 6 | **Backtracking (N-Queens)** | Conflict-Free Sensor Placement | O(N!) |

---

## Project Structure

```
smart_city_project/
├── app.py                        # Flask routes & API endpoints
├── requirements.txt
├── README.md
├── algorithms/
│   ├── __init__.py
│   ├── karatsuba.py              # Fast multiplication
│   ├── greedy_knapsack.py        # Fractional knapsack
│   ├── dijkstra.py               # Shortest path (min-heap)
│   ├── floyd_warshall.py         # All-pairs shortest path
│   ├── branch_and_bound_tsp.py   # TSP with cost matrix reduction
│   └── backtracking_nqueens.py   # N-Queens backtracking
├── templates/
│   ├── base.html                 # Shared layout with navbar/footer
│   ├── index.html                # Home page — 6 module cards
│   ├── karatsuba.html
│   ├── greedy.html
│   ├── dijkstra.html
│   ├── floyd.html
│   ├── bnb.html
│   ├── backtracking.html
│   └── about.html
└── static/
    ├── css/style.css             # Dark dashboard theme
    └── js/
        ├── main.js               # Shared utilities
        ├── karatsuba.js
        ├── greedy.js
        ├── dijkstra.js
        ├── floyd.js
        ├── bnb.js
        └── backtracking.js
```

---

## Run Instructions

### Prerequisites
- Python 3.8 or higher

### Setup & Run

```bash
# 1. Install Flask
pip install flask

# 2. Run the application
python app.py

# 3. Open in your browser
http://localhost:5000
```

---

## Features

- **Dark professional UI** — Smart city control room aesthetic
- **Live Animations** — Step-by-step algorithm visualizations
- **Interactive Graphs** — vis-network powered node-edge graphs
- **D3.js Trees** — Recursive Karatsuba tree & B&B search tree
- **Form Validation** — Inline error messages with red highlights
- **Sample Data** — One-click sample data for every module
- **Speed Controls** — Slow / Medium / Fast animation slider
- **Responsive** — Works on laptop screens and above

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/karatsuba` | Karatsuba multiplication |
| POST | `/api/greedy` | Greedy knapsack selection |
| POST | `/api/dijkstra` | Dijkstra shortest paths |
| POST | `/api/floyd` | Floyd-Warshall all-pairs |
| POST | `/api/bnb` | Branch & Bound TSP |
| POST | `/api/nqueens` | N-Queens backtracking |

---

*Smart City Resource Allocation System | DAA Mini Project | 2024–25*
