#!/usr/bin/env node

import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const readJson = async (relativePath) =>
  JSON.parse(await readFile(join(root, relativePath), "utf8"));

const agentsDocument = await readJson("demo-data/agents.json");
const runDocument = await readJson("demo-data/sample-run.json");
const agents = agentsDocument.agents;
const tasks = runDocument.tasks;
const events = runDocument.events;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

assert(agentsDocument.schema_version === "1.0", "unexpected agent schema");
assert(runDocument.schema_version === "1.0", "unexpected run schema");
assert(agents.length === 5, "demo must contain exactly five agents");

const agentIds = new Set(agents.map(({ id }) => id));
const taskIds = new Set(tasks.map(({ id }) => id));
assert(agentIds.size === agents.length, "agent ids must be unique");
assert(taskIds.size === tasks.length, "task ids must be unique");

for (const agent of agents) {
  assert(agent.name && agent.role, `agent ${agent.id} needs a name and role`);
  assert(agent.capabilities.length > 0, `agent ${agent.id} needs capabilities`);
}

for (const task of tasks) {
  assert(agentIds.has(task.owner), `unknown owner on ${task.id}`);
  assert(
    task.depends_on.every((dependency) => taskIds.has(dependency)),
    `unknown dependency on ${task.id}`
  );
  assert(
    agents
      .find(({ id }) => id === task.owner)
      .capabilities.includes(task.required_capability),
    `owner of ${task.id} lacks ${task.required_capability}`
  );
}

assert(
  events.every(({ agent_id }) => !agent_id || agentIds.has(agent_id)),
  "event references an unknown agent"
);
assert(
  events.every(({ task_id }) => !task_id || taskIds.has(task_id)),
  "event references an unknown task"
);
assert(
  events.every((event, index) => index === 0 || event.at_ms >= events[index - 1].at_ms),
  "events must be time-ordered"
);

for (const task of tasks) {
  assert(
    events.some(({ type, task_id }) => type === "task_claimed" && task_id === task.id),
    `${task.id} never gets claimed`
  );
  assert(
    events.some(({ type, task_id }) => type === "task_completed" && task_id === task.id),
    `${task.id} never completes`
  );
}

assert(runDocument.receipt.tasks_created === tasks.length, "receipt task count drift");
assert(runDocument.receipt.tasks_completed === tasks.length, "receipt completion drift");
assert(
  runDocument.receipt.duplicate_executions === 0,
  "sample receipt must show zero duplicate execution"
);
assert(events.at(-1).type === "run_completed", "run must close with run_completed");

console.log(
  `demo data ok: ${agents.length} agents, ${tasks.length} tasks, ${events.length} events`
);
