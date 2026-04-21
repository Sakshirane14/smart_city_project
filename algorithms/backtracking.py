# backtracking.py
# Constraint Scheduling / Sudoku Solver using Backtracking
# Solves a standard 9x9 Sudoku puzzle


def _is_valid(board, row, col, num):
    """Check if placing 'num' at board[row][col] is valid."""
    # Check row
    if num in board[row]:
        return False

    # Check column
    for r in range(9):
        if board[r][col] == num:
            return False

    # Check 3x3 sub-grid
    start_row = (row // 3) * 3
    start_col = (col // 3) * 3
    for r in range(start_row, start_row + 3):
        for c in range(start_col, start_col + 3):
            if board[r][c] == num:
                return False

    return True


def _find_empty(board):
    """Find the next empty cell (value 0). Returns (row, col) or None."""
    for r in range(9):
        for c in range(9):
            if board[r][c] == 0:
                return (r, c)
    return None


def _solve(board):
    """Recursively solve Sudoku using backtracking. Modifies board in-place."""
    empty = _find_empty(board)
    if not empty:
        return True  # All cells filled — solved!

    row, col = empty

    for num in range(1, 10):
        if _is_valid(board, row, col, num):
            board[row][col] = num  # Try placing num

            if _solve(board):
                return True

            board[row][col] = 0  # Backtrack

    return False  # Trigger backtrack


def solve_sudoku(grid):
    """
    Solve a 9x9 Sudoku puzzle using backtracking.

    Args:
        grid : 9x9 list of lists with integers 0-9 (0 = empty cell)

    Returns:
        dict with solved_grid (9x9) or None, and solved (bool)
    """
    # Validate grid dimensions
    if len(grid) != 9 or any(len(row) != 9 for row in grid):
        raise ValueError("Sudoku grid must be exactly 9x9.")

    # Validate cell values
    for r in range(9):
        for c in range(9):
            val = grid[r][c]
            if not isinstance(val, int) or val < 0 or val > 9:
                raise ValueError(f"Invalid cell value at ({r},{c}): must be integer 0-9.")

    # Deep copy to avoid modifying original
    board = [row[:] for row in grid]

    # Validate initial board (no conflicts in given clues)
    for r in range(9):
        for c in range(9):
            if board[r][c] != 0:
                val = board[r][c]
                board[r][c] = 0  # Temporarily clear to check validity
                if not _is_valid(board, r, c, val):
                    raise ValueError(f"Invalid initial puzzle: conflict at cell ({r},{c}) with value {val}.")
                board[r][c] = val  # Restore

    success = _solve(board)

    if success:
        return {"solved": True, "solved_grid": board}
    else:
        return {"solved": False, "solved_grid": None}


if __name__ == "__main__":
    puzzle = [
        [5, 3, 0, 0, 7, 0, 0, 0, 0],
        [6, 0, 0, 1, 9, 5, 0, 0, 0],
        [0, 9, 8, 0, 0, 0, 0, 6, 0],
        [8, 0, 0, 0, 6, 0, 0, 0, 3],
        [4, 0, 0, 8, 0, 3, 0, 0, 1],
        [7, 0, 0, 0, 2, 0, 0, 0, 6],
        [0, 6, 0, 0, 0, 0, 2, 8, 0],
        [0, 0, 0, 4, 1, 9, 0, 0, 5],
        [0, 0, 0, 0, 8, 0, 0, 7, 9]
    ]

    result = solve_sudoku(puzzle)
    if result["solved"]:
        print("Solved Sudoku:")
        for row in result["solved_grid"]:
            print(row)
    else:
        print("No solution exists.")
