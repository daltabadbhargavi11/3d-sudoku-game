const SOLUTION = [
  [5, 3, 4, 6, 7, 8, 9, 1, 2],
  [6, 7, 2, 1, 9, 5, 3, 4, 8],
  [1, 9, 8, 3, 4, 2, 5, 6, 7],
  [8, 5, 9, 7, 6, 1, 4, 2, 3],
  [4, 2, 6, 8, 5, 3, 7, 9, 1],
  [7, 1, 3, 9, 2, 4, 8, 5, 6],
  [9, 6, 1, 5, 3, 7, 2, 8, 4],
  [2, 8, 7, 4, 1, 9, 6, 3, 5],
  [3, 4, 5, 2, 8, 6, 1, 7, 9],
];

const LEVELS = {
  basic: {
    label: "Basic",
    title: "Warm start",
    description: "More clues are visible, so the 3D board is easier to read while you settle in.",
    blanks: 34,
  },
  intermediate: {
    label: "Intermediate",
    title: "Sharper logic",
    description: "Fewer givens and more cross-checking across rows, columns, and boxes.",
    blanks: 44,
  },
  advanced: {
    label: "Advanced",
    title: "Deep focus",
    description: "A lean puzzle with fewer anchors and very little room for guessing.",
    blanks: 53,
  },
};

const board = document.getElementById("board");
const message = document.getElementById("message");
const mistakes = document.getElementById("mistakes");
const filled = document.getElementById("filled");
const levelLabel = document.getElementById("levelLabel");
const levelTitle = document.getElementById("levelTitle");
const levelDescription = document.getElementById("levelDescription");

let level = "basic";
let selectedCell = null;
let selectedNumber = null;
let puzzle = [];
let entries = [];
let mistakeCount = 0;
let tilt = 56;

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildPuzzle() {
  puzzle = SOLUTION.map((row) => [...row]);
  entries = Array.from({ length: 9 }, () => Array(9).fill(null));
  const positions = shuffle(Array.from({ length: 81 }, (_, index) => index));

  positions.slice(0, LEVELS[level].blanks).forEach((index) => {
    const row = Math.floor(index / 9);
    const col = index % 9;
    puzzle[row][col] = null;
  });

  mistakeCount = 0;
  selectedCell = null;
  updateLevelText();
  renderBoard();
  updateStats();
  setMessage("Pick a cell, then choose a number.");
}

function updateLevelText() {
  const current = LEVELS[level];
  levelLabel.textContent = current.label;
  levelTitle.textContent = current.title;
  levelDescription.textContent = current.description;
}

function renderBoard() {
  board.innerHTML = "";
  board.style.setProperty("--tilt", `${tilt}deg`);

  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      const cell = document.createElement("button");
      const isGiven = puzzle[row][col] !== null;
      const value = isGiven ? puzzle[row][col] : entries[row][col];

      cell.className = "cell";
      cell.type = "button";
      cell.dataset.row = row;
      cell.dataset.col = col;
      cell.textContent = value || "";
      cell.setAttribute("aria-label", `Row ${row + 1}, column ${col + 1}`);

      if (isGiven) cell.classList.add("given");
      cell.addEventListener("click", () => selectCell(row, col));
      board.appendChild(cell);
    }
  }
}

function selectCell(row, col) {
  selectedCell = { row, col };
  paintSelection();

  if (puzzle[row][col] !== null) {
    setMessage("That clue is locked in place.");
    return;
  }

  if (selectedNumber) {
    placeNumber(selectedNumber);
  } else {
    setMessage(`Cell ${row + 1}, ${col + 1} is ready.`);
  }
}

function paintSelection() {
  const cells = document.querySelectorAll(".cell");
  cells.forEach((cell) => {
    const row = Number(cell.dataset.row);
    const col = Number(cell.dataset.col);
    const sameBox =
      Math.floor(row / 3) === Math.floor(selectedCell.row / 3) &&
      Math.floor(col / 3) === Math.floor(selectedCell.col / 3);

    cell.classList.toggle("selected", row === selectedCell.row && col === selectedCell.col);
    cell.classList.toggle("related", row === selectedCell.row || col === selectedCell.col || sameBox);
  });
}

function placeNumber(number) {
  if (!selectedCell) {
    setMessage("Choose a cell first.");
    return;
  }

  const { row, col } = selectedCell;
  if (puzzle[row][col] !== null) {
    setMessage("Locked clues cannot be changed.");
    return;
  }

  entries[row][col] = number;
  const cell = getCell(row, col);
  cell.textContent = number;

  if (number === SOLUTION[row][col]) {
    cell.classList.remove("conflict");
    cell.classList.add("correct");
    setMessage("Good placement.");
  } else {
    mistakeCount += 1;
    cell.classList.add("conflict");
    setMessage("That number clashes with the solution.");
  }

  updateStats();
  checkSolved();
}

function eraseCell() {
  if (!selectedCell) {
    setMessage("Choose a cell to erase.");
    return;
  }

  const { row, col } = selectedCell;
  if (puzzle[row][col] !== null) {
    setMessage("Locked clues cannot be erased.");
    return;
  }

  entries[row][col] = null;
  const cell = getCell(row, col);
  cell.textContent = "";
  cell.classList.remove("conflict", "correct");
  updateStats();
  setMessage("Cell cleared.");
}

function checkBoard() {
  let wrong = 0;
  let empty = 0;

  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (puzzle[row][col] !== null) continue;
      if (!entries[row][col]) empty += 1;
      if (entries[row][col] && entries[row][col] !== SOLUTION[row][col]) wrong += 1;
      getCell(row, col).classList.toggle("conflict", entries[row][col] && entries[row][col] !== SOLUTION[row][col]);
    }
  }

  if (wrong) {
    setMessage(`${wrong} cell${wrong === 1 ? "" : "s"} need another look.`);
  } else if (empty) {
    setMessage(`No conflicts found. ${empty} empty cell${empty === 1 ? "" : "s"} left.`);
  } else {
    setMessage("Solved. Clean logic, clean board.");
  }
}

function checkSolved() {
  const solved = entries.every((rowEntries, row) =>
    rowEntries.every((value, col) => puzzle[row][col] !== null || value === SOLUTION[row][col])
  );

  if (solved) {
    setMessage("Solved. Clean logic, clean board.");
  }
}

function updateStats() {
  let count = 0;
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (puzzle[row][col] !== null || entries[row][col]) count += 1;
    }
  }

  mistakes.textContent = mistakeCount;
  filled.textContent = `${count}/81`;
}

function getCell(row, col) {
  return board.querySelector(`[data-row="${row}"][data-col="${col}"]`);
}

function setMessage(text) {
  message.textContent = text;
}

document.querySelectorAll(".difficulty").forEach((button) => {
  button.addEventListener("click", () => {
    level = button.dataset.level;
    document.querySelectorAll(".difficulty").forEach((tab) => {
      const active = tab === button;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    });
    buildPuzzle();
  });
});

document.querySelectorAll("[data-number]").forEach((button) => {
  button.addEventListener("click", () => {
    selectedNumber = Number(button.dataset.number);
    document.querySelectorAll("[data-number]").forEach((padButton) => {
      padButton.classList.toggle("active", padButton === button);
    });
    placeNumber(selectedNumber);
  });
});

document.getElementById("erase").addEventListener("click", eraseCell);
document.getElementById("checkBoard").addEventListener("click", checkBoard);
document.getElementById("newPuzzle").addEventListener("click", buildPuzzle);
document.getElementById("tiltDown").addEventListener("click", () => {
  tilt = Math.min(68, tilt + 4);
  board.style.setProperty("--tilt", `${tilt}deg`);
});
document.getElementById("tiltUp").addEventListener("click", () => {
  tilt = Math.max(38, tilt - 4);
  board.style.setProperty("--tilt", `${tilt}deg`);
});

document.addEventListener("keydown", (event) => {
  if (event.key >= "1" && event.key <= "9") {
    selectedNumber = Number(event.key);
    placeNumber(selectedNumber);
  }

  if (event.key === "Backspace" || event.key === "Delete") {
    eraseCell();
  }
});

buildPuzzle();
