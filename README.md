# Rill Code

A native [Blood](https://github.com/anomalyco/blood) coding assistant for the terminal. Explore a Git repository, coordinate parallel agents and review a patch before approving it.

**0.2 preview** · [Delivery ledger](docs/progress.md) · [Skills and MCP](docs/extensions.md) · [Evaluation](docs/evaluation.md) · [Design references](docs/research.md)

## Quick start

Install Blood 0.0.28, Clang 19, Git, curl, diff and standard POSIX utilities. The client and its tests are written in Blood. No Node.js, npm, JavaScript engine or package installation is required.

```sh
git clone https://github.com/ayush-thakur02/rill-code.git
cd rill-code
mkdir -p bin
blood build rill.main -o bin/rill
bin/rill --demo
```

The offline demo uses scripted responses, runs four agents and previews a new file. It requires no API key and never applies the patch. Add the absolute path of the bin directory to PATH or copy the executable to a directory on PATH. Run Rill at the root of a trusted Git checkout.

## Connect a model

Set the exact model ID in RILL_MODEL. Supply secrets through your environment or secret manager.

| RILL_PROVIDER | Interface | Credential | Default effort |
| --- | --- | --- | --- |
| openai | Responses | OPENAI_API_KEY | max |
| anthropic | Messages with adaptive thinking | ANTHROPIC_API_KEY | max |
| custom | Chat Completions at RILL_ENDPOINT | Optional RILL_API_KEY | off |

Set RILL_EFFORT to off, low, medium, high, xhigh or max. Choose a value your model supports. Off omits optional thinking fields. Set RILL_STREAM=1 to display raw action deltas. The host always requests streaming. Custom providers must accept stream and max_tokens. Use an HTTPS endpoint, or local HTTP on an explicit loopback port.

```sh
export RILL_PROVIDER=custom
export RILL_ENDPOINT=http://127.0.0.1:8000/v1/chat/completions
export RILL_MODEL=my-local-model
rill --read-only "Trace the parser and cite the relevant files"
rill --team --budget 100000 --steps 6 "Handle empty input and add a test"
rill --skill review "Check for regressions in error handling"
rill --verify "Add a missing Blood regression test"
```

Without a task, Rill starts an interactive session. Use `/help`, `/clear` or `/quit`. Start with a small task. Provider calls can cost money, especially in team mode.

## Follow a task

1. Solo mode starts with the coder. In team mode a scout and planner run as concurrent Blood processes. Each gets at most a quarter of the initial budget. Their reports and events are collected at handoff.
2. The coder can run finite programs to collect evidence and propose edits in memory. A failed program discards its staged changes.
3. In team mode the reviewer reads the diff. A verdict beginning with REVISE sends it back for one more coding and review pass. Review is advisory.
4. Review the unified diff. Only an interactive `y` permits writing. With `--verify`, a proposed patch must first pass isolated Blood VM tests. Verification requires Linux, Bubblewrap with namespaces enabled, a clean tracked checkout and Blood on PATH. Failure blocks application.
5. Copy the displayed session ID. Use `rill --trace ID` for the event log, `rill --timeline ID` for interactive filtering, `rill --cancel ID` to request cancellation, or `rill --resume ID` to inspect or continue from a saved checkpoint. Add `--team` to request review when continuing. A fresh preview requires fresh approval.

Checkpoints live under `~/.local/state/rill/ID/`. These private directories contain source, prompts, reports, pending changes and metadata. Treat them as sensitive. Remove them when no longer needed. The timeline shows action metadata, not private model reasoning. Resume restores snapshots at stage boundaries, not a running process. Do not resume the same session concurrently.

## Code Mode

The [interpreter](overlay.blood) evaluates up to 32 instructions per turn. It uses a text register and an output buffer. A model can reduce many lines to a few relevant matches before requesting another turn.

```json
{"code":[{"op":"files"},{"op":"filter","text":".blood"},{"op":"take","count":8},{"op":"emit"},{"op":"search","text":"fn agent("}]}
```

Other operations are read(path), edit(path, old, text) and a standalone plugin(name, args) request. An empty old value requests a new file. A replacement requires one matching original. Version 0.2 deliberately replaces the 0.1 QuickJS interface with this narrower instruction set. Generated programs cannot import modules or run shell commands.

## Limits and permissions

- Model context can include tracked paths, working-tree contents, user instructions, previous reports and plugin results. The file filters do not detect every secret. Use a dedicated trusted checkout without sensitive data.
- Up to 5,000 paths are indexed. Search covers the first 500. Input files must be regular UTF-8 files up to 128 KiB. Hidden paths, common credential names, symlinks and hard links are excluded. At most 16 files may be pending. Concurrent writers are unsupported. Writes are checked for conflicts but are not transactional across files.
- The coder gets eight requests by default, configurable from 2 to 32. Other agents get at most four each. The run budget defaults to 150,000. Before a call Rill estimates input from serialized bytes and caps generated tokens. It charges reported usage, or reserves the full estimate for missing usage. This is a client-side guard, not a billing guarantee. HTTP 429 without generated text can retry twice before action execution.
- Cancellation is cooperative between turns and while receiving data. A blocked read can take up to 45 seconds. Cancellation cannot reverse remote actions. Abrupt termination may leave a test worktree. Inspect `git worktree list` before cleaning up.
- Use only trusted plugins. A local MCP executable runs with your user privileges. See [the trust model](docs/extensions.md).

## Development

```sh
blood check
blood lint
blood test --engine native
```

The build matrix targets Linux x86-64 and macOS ARM64. See [Actions](https://github.com/ayush-thakur02/rill-code/actions) for actual job results. Current limitations and validation evidence are in the [ledger](docs/progress.md).
