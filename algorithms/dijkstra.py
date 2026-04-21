# algorithms/dijkstra.py
# Dijkstra's Shortest Path Algorithm
# Smart City Use: Emergency Vehicle Route Planning
# Finds shortest route from control station to every city zone.
# Used for real-time ambulance, fire truck, garbage vehicle dispatch.
# Time Complexity:  O((V + E) log V) with min-heap
# Space Complexity: O(V + E)

import heapq


INF = float('inf')


def dijkstra(num_nodes, source, edges):
    """
    Run Dijkstra's algorithm from source node across the graph.
    Tracks every relaxation step for frontend animation.

    Args:
        num_nodes (int): Total number of nodes (0-indexed)
        source (int): Starting node index
        edges (list): List of [u, v, weight] undirected edges

    Returns:
        dict: {
            "distances": [d0, d1, ...],
            "paths": [[path to node 0], [path to node 1], ...],
            "steps": [ {visited, distances, current_node, relaxed_edges}, ... ],
            "edges": [[u,v,w], ...]   (for graph rendering)
        }
    """
    # Build adjacency list (undirected graph)
    graph = [[] for _ in range(num_nodes)]
    edge_list = []

    for edge in edges:
        u, v, w = int(edge[0]), int(edge[1]), float(edge[2])
        if u < 0 or u >= num_nodes or v < 0 or v >= num_nodes:
            raise ValueError(f"Edge ({u},{v}) references invalid node for {num_nodes}-node graph")
        if w < 0:
            raise ValueError(f"Dijkstra requires non-negative weights; got weight {w}")
        graph[u].append((v, w))
        graph[v].append((u, w))
        edge_list.append([u, v, w])

    # Initialize distances to infinity
    dist = [INF] * num_nodes
    dist[source] = 0

    # Parent array for path reconstruction
    parent = [-1] * num_nodes

    # Visited set
    visited = [False] * num_nodes

    # Min-heap: (distance, node)
    heap = [(0, source)]

    # Animation steps
    steps = []

    def snapshot(current, relaxed=None):
        """Capture a snapshot of the current algorithm state."""
        steps.append({
            "current_node": current,
            "distances": [d if d != INF else None for d in dist],
            "visited": list(visited),
            "relaxed_edges": relaxed or []
        })

    # Initial state snapshot
    snapshot(source)

    while heap:
        current_dist, u = heapq.heappop(heap)

        # Skip stale heap entries
        if visited[u]:
            continue

        visited[u] = True
        relaxed_this_step = []

        # Relax neighbors
        for v, weight in graph[u]:
            if not visited[v]:
                new_dist = dist[u] + weight
                if new_dist < dist[v]:
                    dist[v] = new_dist
                    parent[v] = u
                    heapq.heappush(heap, (new_dist, v))
                    relaxed_this_step.append({
                        "from": u,
                        "to": v,
                        "new_dist": new_dist,
                        "weight": weight
                    })

        snapshot(u, relaxed_this_step)

    # Reconstruct shortest paths
    paths = []
    for target in range(num_nodes):
        if dist[target] == INF:
            paths.append(None)  # Unreachable
        else:
            path = []
            node = target
            while node != -1:
                path.append(node)
                node = parent[node]
            path.reverse()
            paths.append(path)

    return {
        "distances": [d if d != INF else None for d in dist],
        "paths": paths,
        "steps": steps,
        "edges": edge_list,
        "source": source,
        "num_nodes": num_nodes
    }
