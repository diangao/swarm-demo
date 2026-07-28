const agentGrid = document.querySelector("#agent-grid");
const taskList = document.querySelector("#task-list");
const trace = document.querySelector("#trace");
const replayButton = document.querySelector("#replay-button");
const resetButton = document.querySelector("#reset-button");
const speedSelect = document.querySelector("#speed-select");
const runStatus = document.querySelector("#run-status");
const pulseDot = document.querySelector("#pulse-dot");
const receipt = document.querySelector("#receipt");
const receiptMetrics = document.querySelector("#receipt-metrics");

const [agentResponse, runResponse] = await Promise.all([
  fetch("./demo-data/agents.json"),
  fetch("./demo-data/sample-run.json")
]);

if (!agentResponse.ok || !runResponse.ok) {
  throw new Error("Demo data could not be loaded. Run this page through a local web server.");
}

const { agents } = await agentResponse.json();
const demo = await runResponse.json();
const agentById = new Map(agents.map((agent) => [agent.id, agent]));
let timers = [];
let running = false;

function renderAgents() {
  agentGrid.innerHTML = agents
    .map(
      (agent, index) => `
        <article
          class="agent-card"
          data-agent="${agent.id}"
          style="--agent-accent: ${agent.accent}"
        >
          <div class="agent-index">
            <span>AGENT ${String(index + 1).padStart(2, "0")}</span>
            <i class="agent-state" aria-label="idle"></i>
          </div>
          <h3>${agent.name}</h3>
          <p class="agent-role">${agent.role} · ${agent.model_profile}</p>
          <p class="agent-description">${agent.description}</p>
          <div class="chips">
            ${agent.capabilities.map((capability) => `<span class="chip">${capability}</span>`).join("")}
          </div>
        </article>
      `
    )
    .join("");
}

function renderTasks() {
  taskList.innerHTML = demo.tasks
    .map(
      (task, index) => `
        <li class="task-row" data-task="${task.id}">
          <span class="task-number">${String(index + 1).padStart(2, "0")}</span>
          <div class="task-copy">
            <h3>${task.title}</h3>
            <p>Phase ${task.phase} · needs ${task.required_capability}</p>
          </div>
          <span class="owner-badge">unclaimed</span>
        </li>
      `
    )
    .join("");
}

function renderReceipt() {
  const entries = [
    ["Agents", demo.receipt.agents_available],
    ["Tasks", `${demo.receipt.tasks_completed}/${demo.receipt.tasks_created}`],
    ["Duplicate work", demo.receipt.duplicate_executions],
    ["Conflict stops", demo.receipt.claim_conflict_stops],
    ["Verification", demo.receipt.verification],
    ["Duration", `${(demo.receipt.duration_ms / 1000).toFixed(1)}s`]
  ];
  receiptMetrics.innerHTML = entries
    .map(
      ([label, value]) => `
        <div class="metric">
          <dt>${label}</dt>
          <dd>${value}</dd>
        </div>
      `
    )
    .join("");
}

function setAgentState(agentId, active) {
  if (!agentId) return;
  const card = document.querySelector(`[data-agent="${agentId}"]`);
  if (!card) return;
  card.classList.toggle("active", active);
  const indicator = card.querySelector(".agent-state");
  indicator.setAttribute("aria-label", active ? "active" : "idle");
}

function setTaskState(taskId, state, agentId) {
  if (!taskId) return;
  const row = document.querySelector(`[data-task="${taskId}"]`);
  if (!row) return;
  row.classList.remove("claimed", "complete");
  if (state) row.classList.add(state);
  const ownerBadge = row.querySelector(".owner-badge");
  if (agentId) {
    const agent = agentById.get(agentId);
    ownerBadge.textContent = agent.name;
    row.style.setProperty("--owner-accent", agent.accent);
  }
}

function eventLabel(type) {
  return type.replaceAll("_", " ");
}

function appendEvent(event) {
  const agent = event.agent_id ? agentById.get(event.agent_id) : null;
  const accent =
    event.type === "claim_conflict_stop"
      ? "#ff6b8a"
      : agent?.accent || (event.type === "run_completed" ? "#c9ff4f" : "#a8a7af");
  const seconds = (event.at_ms / 1000).toFixed(2).padStart(5, "0");
  const item = document.createElement("div");
  item.className = "trace-event";
  item.style.setProperty("--event-accent", accent);
  item.innerHTML = `
    <span class="trace-time">+${seconds}s</span>
    <div class="trace-copy">
      <strong>${eventLabel(event.type)}</strong>
      <p>${event.detail}</p>
    </div>
  `;
  trace.append(item);
  trace.scrollTop = trace.scrollHeight;
}

function resetDemo() {
  timers.forEach(clearTimeout);
  timers = [];
  running = false;
  replayButton.disabled = false;
  replayButton.innerHTML = '<span aria-hidden="true">▶</span> Run the swarm';
  runStatus.textContent = "Ready";
  runStatus.className = "status-pill";
  pulseDot.classList.remove("live");
  receipt.classList.remove("visible");
  trace.innerHTML = '<p class="trace-empty">Press “Run the swarm” to replay the sample run.</p>';
  document.querySelectorAll(".agent-card").forEach((card) => card.classList.remove("active"));
  renderTasks();
}

function applyEvent(event, index) {
  if (index === 0) trace.innerHTML = "";
  appendEvent(event);

  if (event.type === "task_claimed") {
    setAgentState(event.agent_id, true);
    setTaskState(event.task_id, "claimed", event.agent_id);
  }

  if (event.type === "task_completed") {
    setTaskState(event.task_id, "complete", event.agent_id);
    setAgentState(event.agent_id, false);
  }

  if (event.type === "claim_conflict_stop") {
    setAgentState(event.agent_id, false);
  }

  if (event.type === "run_completed") {
    running = false;
    runStatus.textContent = "Complete";
    runStatus.className = "status-pill complete";
    pulseDot.classList.remove("live");
    receipt.classList.add("visible");
    replayButton.disabled = false;
    replayButton.innerHTML = '<span aria-hidden="true">↻</span> Replay';
  }
}

function replay() {
  if (running) return;
  resetDemo();
  running = true;
  replayButton.disabled = true;
  replayButton.textContent = "Running…";
  runStatus.textContent = "Running";
  runStatus.className = "status-pill running";
  pulseDot.classList.add("live");
  const speed = Number(speedSelect.value);

  demo.events.forEach((event, index) => {
    timers.push(
      setTimeout(() => applyEvent(event, index), Math.round(event.at_ms / speed))
    );
  });
}

replayButton.addEventListener("click", replay);
resetButton.addEventListener("click", resetDemo);

renderAgents();
renderTasks();
renderReceipt();
