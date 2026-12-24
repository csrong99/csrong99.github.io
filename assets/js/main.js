(function () {
  "use strict";

  // Today's date, in Singapore, where the paper is printed.
  var today = document.getElementById("today");
  var now = new Date();
  today.textContent = now.toLocaleDateString("en-GB", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Singapore"
  }).replace(/^(\w+) /, "$1, ");
  today.dateTime = now.toLocaleDateString("en-CA", { timeZone: "Asia/Singapore" });

  // Day and night editions.
  var root = document.documentElement;
  var toggle = document.getElementById("edition");
  var prefersDark = window.matchMedia("(prefers-color-scheme: dark)");
  function edition() {
    return root.dataset.edition || (prefersDark.matches ? "night" : "day");
  }
  function label() {
    toggle.textContent = edition() === "night" ? "Day edition" : "Night edition";
  }
  toggle.hidden = false;
  label();
  prefersDark.addEventListener("change", label);
  toggle.addEventListener("click", function () {
    root.dataset.edition = edition() === "night" ? "day" : "night";
    try { localStorage.setItem("edition", root.dataset.edition); } catch (_) {}
    label();
  });

  // Crossword.
  var board = document.getElementById("cw");
  if (!board) return;
  var width = +board.dataset.width;
  var height = +board.dataset.height;
  var grid = document.getElementById("cw-grid");
  var clue = document.getElementById("cw-clue");
  var entries = JSON.parse(document.getElementById("cw-data").textContent);
  var cells = {};
  var current = null;

  entries.forEach(function (entry) {
    entry.id = entry.number + "-" + entry.direction;
    entry.cells = entry.answer.split("").map(function (letter, i) {
      var x = entry.x + (entry.direction === "across" ? i : 0);
      var y = entry.y + (entry.direction === "down" ? i : 0);
      var key = x + "," + y;
      var cell = cells[key] || (cells[key] = { x: x, y: y, letter: letter, entries: [] });
      cell.entries.push(entry);
      if (i === 0) cell.number = entry.number;
      return cell;
    });
  });

  grid.style.setProperty("--cols", width);
  for (var y = 0; y < height; y++) {
    for (var x = 0; x < width; x++) {
      var cell = cells[x + "," + y];
      var box = document.createElement("div");
      box.className = cell ? "cw-cell" : "cw-block";
      if (cell) build(cell, box);
      grid.appendChild(box);
    }
  }
  document.getElementById("cw-actions").hidden = false;

  function build(cell, box) {
    if (cell.number) {
      var number = document.createElement("span");
      number.textContent = cell.number;
      box.appendChild(number);
    }
    var input = cell.input = document.createElement("input");
    input.type = "text";
    input.maxLength = 1;
    input.autocomplete = "off";
    input.autocapitalize = "characters";
    input.spellcheck = false;
    input.setAttribute("aria-label", cell.entries.map(function (e) {
      return e.number + " " + e.direction + ", letter " + (e.cells.indexOf(cell) + 1) + " of " + e.answer.length;
    }).join("; "));
    input.addEventListener("focus", function () {
      if (cell.entries.indexOf(current) < 0) select(cell.entries[0]);
      input.select();
    });
    // A second click on a crossing square switches direction.
    input.addEventListener("mousedown", function () {
      if (document.activeElement === input && cell.entries.length > 1) {
        select(cell.entries[current === cell.entries[0] ? 1 : 0]);
      }
    });
    input.addEventListener("input", function () {
      input.value = input.value.replace(/[^a-z]/gi, "").toUpperCase();
      box.classList.remove("is-wrong");
      if (input.value) step(cell, 1);
      finish();
    });
    input.addEventListener("keydown", function (event) {
      var moves = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      if (event.key === "Backspace" && !input.value) {
        event.preventDefault();
        step(cell, -1);
      } else if (moves[event.key]) {
        event.preventDefault();
        move(cell, moves[event.key]);
      }
    });
    cell.box = box;
    box.appendChild(input);
  }

  function select(entry) {
    current = entry;
    Object.keys(cells).forEach(function (key) {
      cells[key].box.classList.toggle("is-active", entry.cells.indexOf(cells[key]) >= 0);
    });
    board.querySelectorAll("[data-entry]").forEach(function (button) {
      button.classList.toggle("is-active", button.dataset.entry === entry.id);
    });
    clue.textContent = entry.number + " " + entry.direction + ": " + entry.clue;
  }

  function step(cell, by) {
    var next = current.cells[current.cells.indexOf(cell) + by];
    if (next) next.input.focus();
  }

  function move(cell, by) {
    var next = cells[(cell.x + by[0]) + "," + (cell.y + by[1])];
    if (!next) return;
    var direction = by[0] ? "across" : "down";
    var entry = next.entries.filter(function (e) { return e.direction === direction && e.cells.indexOf(cell) >= 0; })[0];
    if (entry) select(entry);
    next.input.focus();
  }

  function finish() {
    var solved = Object.keys(cells).every(function (key) { return cells[key].input.value === cells[key].letter; });
    if (solved) clue.textContent = "Solved. Thanks for reading to the back page.";
    return solved;
  }

  board.addEventListener("click", function (event) {
    var button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.entry) {
      var entry = entries.filter(function (e) { return e.id === button.dataset.entry; })[0];
      select(entry);
      (entry.cells.filter(function (c) { return !c.input.value; })[0] || entry.cells[0]).input.focus();
      return;
    }
    var list = Object.keys(cells).map(function (key) { return cells[key]; });
    if (button.dataset.cw === "check") {
      if (finish()) return;
      var wrong = list.filter(function (c) { return c.input.value && c.input.value !== c.letter; });
      wrong.forEach(function (c) { c.box.classList.add("is-wrong"); });
      clue.textContent = wrong.length
        ? wrong.length + (wrong.length === 1 ? " letter is wrong." : " letters are wrong.")
        : "No mistakes so far.";
    } else if (button.dataset.cw === "reveal") {
      if (!current) { clue.textContent = "Pick a word first, then reveal it."; return; }
      current.cells.forEach(function (c) { c.input.value = c.letter; c.box.classList.remove("is-wrong"); });
      finish();
    } else if (button.dataset.cw === "clear") {
      list.forEach(function (c) { c.input.value = ""; c.box.classList.remove("is-wrong"); });
      clue.textContent = "Pick a square to start.";
    }
  });
})();
