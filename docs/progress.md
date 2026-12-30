# Delivery ledger

Each branch has an acceptance check. Inspect its commits with `git log --graph --oneline --all`.

| Branch | Acceptance | Status |
| --- | --- | --- |
| feat/engine | Blood handles role plans, turn limits, provider payloads and tool decisions | Built · 3 VM tests passed |
| feat/code-mode | Process generated JS in QuickJS, constrain reads and preview edits | Built · preview smoke test |
| feat/terminal | Parallel discovery, coding loop, independent review, trace replay | Built · offline team smoke test |
| feat/extensions | User-selected skills and approved plugin calls | Built · stdio 2025-06-18 subset |
| test/release | Local provider fixtures, negative tests, quickstart | Passed · 4 Blood and 9 host tests |

## Delivered in 0.1 preview

| ID | Feature | Evidence and remaining scope |
| --- | --- | --- |
| R01 | Provider adapters | Request and response fixtures for Responses, Messages and Chat Completions. Local HTTP end-to-end test for custom. Live vendor validation pending. |
| R02 | Thinking controls | Blood emits provider-specific effort fields. Off omits them. Model capability discovery pending. |
| R03 | Team coordination | Concurrent scout and planner, single editor, reviewer. Integration test checks handoff text and proposed diff. Fixed roles share a model. |
| R04 | Code Mode | QuickJS per step. Checks cover unavailable globals, interrupt deadline, read-only roles and rollback. External isolation audit pending. |
| R05 | Workspace editing | Exact replacement, create, unified diff and consent. Tests cover conflicts, path exclusions, symlinks and noninteractive preview. |
| R06 | Skills | One selected SKILL.md and a bundled review pack. Discovery tested. No marketplace. |
| R07 | Plugins | Named local tools with explicit approval. Mock server tests approval and refusal. Only one MCP protocol revision. |
| R08 | Trajectories | Local event replay with role, elapsed time, tool status and provider token counts. Replay tested without raw task text. |
| R09 | Terminal | Interactive history, one-shot tasks, offline demo, read-only mode and optional local verification. Interactive test approval needs broader platform coverage. |

## Upcoming work

| ID | Priority | Status | Exit condition |
| --- | --- | --- | --- |
| R10 | P0 | Awaiting test credentials | Run opt-in, budget-limited live smoke tests for both cloud APIs, recording model, HTTP outcome and usage without secrets. |
| R11 | P0 | Planned | Isolate generated test workloads in disposable worktrees and a restricted process environment. Validate cleanup after cancellation. |
| R12 | P0 | Planned | Add per-run token ceilings, provider compatibility profiles and explicit retry handling for rate limits. Confirm no repeat side effects. |
| R13 | P1 | Planned | Stream text and usage events from each adapter. Test fragmented UTF-8 and cancellation. |
| R14 | P1 | Planned | Add MCP discovery, protocol negotiation, remote HTTP transport and per-tool policy. Test incompatible servers. |
| R15 | P1 | Planned | Add checkpoint resume, context compaction and reviewer feedback loops. Require reapproval after any diff change. |
| R16 | P1 | Planned | Add typed lifecycle hooks and signed plugin distribution. Reject undeclared capabilities and invalid manifests. |
| R17 | P2 | Planned | Benchmark time, tokens, accepted patches and test pass rate across the same public tasks in solo and team modes. |
| R18 | P2 | Planned | Add macOS checks, reproducible binaries and an interactive timeline browser. |

For each change, use a focused feature branch. Update this ledger with the acceptance evidence and limitations before merging. Keep tests free of live credentials by default.
