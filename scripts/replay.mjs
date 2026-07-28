#!/usr/bin/env node

import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const fast = process.argv.includes("--fast");
const sleepScale = fast ? 0 : 0.08;

const agentsDocument = JSON.parse(
  await readFile(join(root, "demo-data", "agents.json"), "utf8")
);
const sample = JSON.parse(
  await readFile(join(root, "demo-data", "sample-run.json"), "utf8")
);
const agents = new Map(agentsDocument.agents.map((agent) => [agent.id, agent]));

const color = {
  faint: "\u001b[2m",
  bright: "\u001b[1m",
  lime: "\u001b[38;2;201;255;79m",
  cyan: "\u001b[38;2;78;205;196m",
  reset: "\u001b[0m"
};

const pause = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds * sleepScale));

console.log(`\n${color.lime}${color.bright}SWARM / SAMPLE RUN${color.reset}`);
console.log(`${color.faint}${sample.run.id}${color.reset}\n`);
console.log(`${color.bright}GOAL${color.reset}  ${sample.run.goal}\n`);

let previousAt = 0;
for (const event of sample.events) {
  await pause(event.at_ms - previousAt);
  previousAt = event.at_ms;
  const agent = event.agent_id ? agents.get(event.agent_id) : null;
  const actor = agent ? `${agent.name.padEnd(8)} ` : "SYSTEM   ";
  const type = event.type.replaceAll("_", " ").toUpperCase().padEnd(20);
  console.log(
    `${color.faint}+${(event.at_ms / 1000).toFixed(2).padStart(5)}s${color.reset} ` +
      `${color.cyan}${actor}${color.reset} ${type} ${event.detail}`
  );
}

console.log(`\n${color.lime}${color.bright}RECEIPT${color.reset}`);
console.log(
  [
    `tasks ${sample.receipt.tasks_completed}/${sample.receipt.tasks_created}`,
    `duplicate executions ${sample.receipt.duplicate_executions}`,
    `conflict stops ${sample.receipt.claim_conflict_stops}`,
    `verification ${sample.receipt.verification}`,
    `duration ${(sample.receipt.duration_ms / 1000).toFixed(1)}s`
  ].join(" · ")
);
console.log();
