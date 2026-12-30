# Rill Code

A terminal coding assistant with a native [Blood](https://github.com/anomalyco/blood) engine. Give it a task, follow each agent’s work, then review a unified diff before anything changes.

**v0.1 preview** · Linux x86-64 tested · [Feature ledger](docs/progress.md) · [Research](docs/research.md) · [Extension guide](docs/extensions.md)

## Run the offline demo

Install Blood 0.0.28, Clang 19, Node.js 22 or newer and Git. The commands below use a POSIX shell. If your compiler has a versioned name, set `BLOOD_CC` to its absolute path.

```sh
git clone https://github.com/ayush-thakur02/rill-code.git
cd rill-code
npm ci --ignore-scripts
npm run build
npm run demo
```

The scripted demo runs all four roles, evaluates JavaScript, previews a greeting file and exits without writing it. No API key is required. To use the CLI in other repositories, run `npm link` from this directory after building or invoke `host/cli.mjs` by absolute path.

## Choose a model

Set `RILL_MODEL` to an exact model ID from your provider. Supply credentials through your environment or secret manager.

| RILL_PROVIDER | Interface | Required configuration | Default effort |
| --- | --- | --- | --- |
| openai | Responses | OPENAI_API_KEY | max |
| anthropic | Messages with adaptive thinking | ANTHROPIC_API_KEY | max |
| custom | Chat Completions | RILL_ENDPOINT, optional RILL_API_KEY | off |

`RILL_EFFORT` accepts `off`, `low`, `medium`, `high`, `xhigh` and `max`. Choose a supported value. The client forwards the requested level and never silently lowers it. Use `off` to omit thinking fields. For custom services specify the full endpoint, including the route. HTTPS is required outside loopback.

```sh
export RILL_PROVIDER=custom
export RILL_ENDPOINT=http://127.0.0.1:8000/v1/chat/completions
export RILL_MODEL=my-local-model
rill --read-only "Explain the entry point and cite the files you read"
rill --team --steps 8 "Fix the empty input case and add a regression test"
rill --skill review "Check the parser for missing test coverage"
rill --verify blood "Improve the parser diagnostics"
```

Start at the root of a trusted Git checkout. Run `rill` without a task for a conversation. The last three task summaries remain in memory. Use `/clear`, `/help` or `/quit`. Use `NO_COLOR=1` for plain output.

## Follow a run

1. In team mode, a scout maps the repository while a planner considers constraints and tests.
2. A single coder receives both reports. It can inspect files, collect evidence and propose changes across several turns.
3. A reviewer reads the proposed workspace and diff. Its verdict is advisory. You decide whether to apply.
4. Inspect the diff and enter `y` to apply. Piped sessions only preview. Optional `--verify blood` or `--verify npm` offers a separate confirmation for a local test command after applying.

The default solo budget is eight model requests. Each team specialist gets up to four extra requests, for at most twenty calls with the default settings. Higher reasoning effort and team mode may increase cost. Use `rill --trace SESSION_ID` to replay event timing, role handoffs, operation names, usage when reported and approval outcomes. Logs live under `~/.local/state/rill/` and omit raw prompts, generated programs, file contents and private reasoning.

## How Code Mode works

[Blood](main.blood) chooses the role plan, sets budgets, constructs provider payloads, defines the model contract and validates the next action. A [Node.js host](host/cli.mjs) handles HTTPS, terminal I/O, Git, MCP processes and QuickJS WebAssembly. The model produces a final answer or a synchronous JavaScript function body. For example, it can reduce a search to a short list before returning evidence.

```js
return search("parseInput").filter(([path]) => path.endsWith(".blood")).slice(0, 5)
```

Each step gets a fresh QuickJS context with 24 MiB of guest memory, a 1.5 second execution deadline and 64 host calls. The host offers `files`, `read`, `search`, and, for the coder, `edit` and `plugin`. No general shell or network function is exposed to generated JavaScript. See [limits and trust boundaries](docs/extensions.md).

## Verification

```sh
blood check
blood lint
npm test
```

The suite uses local fixtures and a loopback HTTP server. Live vendor calls, large-repository performance and other operating systems remain unverified. This is experimental software. Review generated code before applying or running it.
