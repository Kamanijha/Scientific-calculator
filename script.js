const expressionEl = document.getElementById("expression");
const resultEl = document.getElementById("result");
const historyBtn = document.getElementById("historyBtn");
const historyPanel = document.getElementById("historyPanel");
const historyList = document.getElementById("historyList");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");
const modeButtons = document.querySelectorAll('[data-action="set-angle"]');
const keypad = document.querySelector(".keypad");

let expression = "";
let angleMode = "DEG";
const history = [];

function render() {
  expressionEl.textContent = expression;
  resultEl.textContent = expression ? preview(expression) : "0";
}

function preview(rawExpr) {
  try {
    const val = evaluate(rawExpr);
    return Number.isFinite(val) ? formatNumber(val) : "Error";
  } catch {
    return "0";
  }
}

function formatNumber(value) {
  if (!Number.isFinite(value)) {
    return "Error";
  }
  const rounded = Math.abs(value) < 1e-10 ? 0 : value;
  return Number(rounded.toPrecision(12)).toString();
}

function normalizeExpression(rawExpr) {
  return rawExpr
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/\^/g, "**")
    .replace(/π/g, `(${Math.PI})`)
    .replace(/\be\b/g, `(${Math.E})`)
    .replace(/(\d+(\.\d+)?)%/g, "($1/100)");
}

function applyFunctions(expr) {
  let next = expr;

  next = next.replace(/sin\(([^()]+)\)/g, (_, v) => {
    const x = evaluate(v);
    return angleMode === "DEG" ? `(${Math.sin((x * Math.PI) / 180)})` : `(${Math.sin(x)})`;
  });

  next = next.replace(/cos\(([^()]+)\)/g, (_, v) => {
    const x = evaluate(v);
    return angleMode === "DEG" ? `(${Math.cos((x * Math.PI) / 180)})` : `(${Math.cos(x)})`;
  });

  next = next.replace(/tan\(([^()]+)\)/g, (_, v) => {
    const x = evaluate(v);
    return angleMode === "DEG" ? `(${Math.tan((x * Math.PI) / 180)})` : `(${Math.tan(x)})`;
  });

  next = next.replace(/log\(([^()]+)\)/g, (_, v) => `(${Math.log10(evaluate(v))})`);
  next = next.replace(/ln\(([^()]+)\)/g, (_, v) => `(${Math.log(evaluate(v))})`);
  next = next.replace(/sqrt\(([^()]+)\)/g, (_, v) => `(${Math.sqrt(evaluate(v))})`);
  next = next.replace(/(\d+(\.\d+)?)!/g, (_, v) => `(${factorial(Number(v))})`);

  return next;
}

function evaluate(rawExpr) {
  if (!rawExpr.trim()) {
    return 0;
  }

  let expr = normalizeExpression(rawExpr);

  // Iteratively evaluate known scientific function wrappers.
  let prev;
  do {
    prev = expr;
    expr = applyFunctions(expr);
  } while (expr !== prev);

  const safeExpr = expr.replace(/[^0-9+\-*/().,\s*]/g, "");
  return Function(`"use strict"; return (${safeExpr});`)();
}

function factorial(n) {
  if (!Number.isInteger(n) || n < 0) {
    throw new Error("Invalid factorial");
  }
  if (n === 0 || n === 1) {
    return 1;
  }
  let out = 1;
  for (let i = 2; i <= n; i += 1) {
    out *= i;
  }
  return out;
}

function appendToken(token) {
  expression += token;
  render();
}

function addHistory(item) {
  history.unshift(item);
  if (history.length > 12) {
    history.pop();
  }

  historyList.innerHTML = "";
  history.forEach((entry) => {
    const li = document.createElement("li");
    li.textContent = entry;
    li.addEventListener("click", () => {
      expression = entry.split(" = ")[0];
      render();
    });
    historyList.appendChild(li);
  });
}

function evaluateCurrent() {
  if (!expression.trim()) {
    return;
  }
  try {
    const value = evaluate(expression);
    const formatted = formatNumber(value);
    addHistory(`${expression} = ${formatted}`);
    expression = formatted;
    resultEl.textContent = formatted;
    expressionEl.textContent = "";
  } catch {
    resultEl.textContent = "Error";
  }
}

keypad.addEventListener("click", (event) => {
  const target = event.target.closest("button");
  if (!target) {
    return;
  }

  const action = target.dataset.action;
  const value = target.dataset.value;

  if (action === "clear") {
    expression = "";
    render();
    return;
  }

  if (action === "equals") {
    evaluateCurrent();
    return;
  }

  if (action === "func") {
    appendToken(`${value}(`);
    return;
  }

  if (action === "sqrt") {
    appendToken("sqrt(");
    return;
  }

  if (action === "factorial") {
    appendToken("!");
    return;
  }

  if (action === "const") {
    appendToken(value === "pi" ? "π" : "e");
    return;
  }

  if (value) {
    appendToken(value);
  }
});

modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    angleMode = btn.dataset.value;
    modeButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
  });
});

historyBtn.addEventListener("click", () => {
  historyPanel.classList.toggle("hidden");
});

clearHistoryBtn.addEventListener("click", () => {
  history.length = 0;
  historyList.innerHTML = "";
});

document.addEventListener("keydown", (event) => {
  const key = event.key;

  if (/^[0-9]$/.test(key) || ["+", "-", "*", "/", ".", "(", ")", "^", "%"].includes(key)) {
    appendToken(key);
    return;
  }

  if (key === "Enter" || key === "=") {
    event.preventDefault();
    evaluateCurrent();
    return;
  }

  if (key === "Backspace") {
    expression = expression.slice(0, -1);
    render();
    return;
  }

  if (key === "Escape") {
    expression = "";
    render();
  }
});

render();
