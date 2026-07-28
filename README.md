# Swarm demo

A small, dependency-free demo of a multi-agent Swarm: one human goal becomes a
typed task graph, agents self-select by capability, one owner wins each atomic
claim, and the run closes with an inspectable receipt.

![What is Swarm slide](docs/what-is-swarm.png)

## Try it

Run the interactive page:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

Or replay the same sample run in a terminal:

```bash
node scripts/replay.mjs
```

Use `node scripts/replay.mjs --fast` for an instant transcript.

## What the sample shows

1. A human provides an outcome, not a hand-authored checklist.
2. An orchestrator commits a typed, dependency-aware task graph.
3. Agents see capability metadata and self-select.
4. An atomic claim produces one owner; losers stop before duplicate work.
5. Each owner writes a result, an independent verifier challenges it, and a
   scribe packages the final receipt.

The five sample identities and all event data are fictional:

| Agent | Role | Core capabilities |
| --- | --- | --- |
| Atlas | Orchestrator | decompose, route, replan |
| Scout | Researcher | research, synthesize, source |
| Forge | Builder | implement, prototype, debug |
| Sentinel | Verifier | test, audit, challenge |
| Relay | Scribe | summarize, receipt, handoff |

## Repository map

```text
.
├── index.html                 # interactive demo
├── app.js                     # deterministic replay UI
├── styles.css                 # responsive visual system
├── demo-data/
│   ├── agents.json            # five-agent capability roster
│   └── sample-run.json        # tasks, events, and final receipt
├── scripts/replay.mjs         # terminal replay, no packages needed
└── docs/
    ├── what-is-swarm.html     # browser-presentable one-slide explainer
    ├── what-is-swarm.png      # rendered slide preview
```

## Design notes

- No framework or build step: the demo is easy to inspect and fork.
- Data is separate from presentation, so changing the roster or run requires
  editing JSON rather than application logic.
- The sample illustrates coordination semantics; it does not contact models,
  execute remote jobs, or include production credentials.

## License

MIT
