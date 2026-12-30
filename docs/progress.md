# Native delivery ledger

| Branch | Scope | Evidence |
| --- | --- | --- |
| feat/native-runtime | Remove Node host, npm and JS fixtures. Build a Blood executable with process, terminal, filesystem and JSON services. | Native build and Git root smoke passed on Linux. |
| feat/streaming | R10/R12/R13 · curl transport with piped auth, three SSE adapters, explicit effort and bounded retries for HTTP 429 | Four VM tests pass including fragmented UTF-8. No vendor keys present. |
| feat/programs | R04/R05 · finite Code Mode interpreter, file/search/filter/take/emit, atomic program staging, preview and stale-file checks | Pure tests run on VM. Filesystem tests use native engine. |
| feat/extensions-v2 | R14/R16 · signed manifest, namespaced policy, typed hooks, stdio initialization, remote stateless MCP tools/list and tools/call | Protocol guards tested in source. One pinned manifest. No remote OAuth or registry. |
| feat/sessions | R03/R08/R09/R11/R12/R15/R18 · worker processes, interactive CLI, private checkpoints, review loop, timeline, isolated verification | Native demo and resume passed. Local custom endpoint test observed one 429 retry, five successful replies, 600 fixture tokens and one preview with no writes. |
| feat/evaluation | R10/R17 · opt-in health probe, three paired tasks, exact-match scoring and CSV | Ten native tests passed. Fixture probe returned HTTP 200. All six benchmark trials completed against a deliberately incorrect fixture. No real-model scores. |
| feat/release-checks | R18 · Linux x86-64 and macOS ARM64 matrix with pinned archive digests, native tests, demo and independent binary comparison | Workflow added. Inspect actual job outcomes before claiming cross-platform support. |
| fix/preview-guards | Persist required tests across resumed sessions, charge partial usage conservatively, check cancellation before actions, reject unlisted hooks | Blood check and lint clean. |
| docs/native-guide | Native installation, extension trust model, evaluation protocol and release evidence | Commands checked against the Linux binary. |
| feat/plugin-install | R14/R16 · native signed policy installer and legacy protocol selection | Real subprocess fixture negotiated the older protocol. Rejected tampered update left the original working. 11 native tests passed, lint clean. |

## Roadmap status · 0.2 preview

**Built** means the implementation exists and a local path was exercised. **Partial** records a specific missing capability or validation step. No paid model benchmark has been run.

| ID | Status | Implementation and evidence | Remaining acceptance work |
| --- | --- | --- | --- |
| R01 | Built | Responses, Messages and custom request formats. Provider fixtures and local HTTP run. | Cloud tests under R10. |
| R02 | Built | Explicit reasoning fields with off and max options. | Profile choice is manual. |
| R03 | Built | Two concurrent processes feed one coder, then a reviewer. Scripted and HTTP team runs passed. | Measure real review quality. |
| R04 | Built | Blood register interpreter replaces QuickJS. Finite operations, role checks, failed-program rollback tested. | No arbitrary JavaScript support. |
| R05 | Built | Native preview, path filters, exact replacements and stale checks. Interactive write confirmed in a disposable checkout. | Multi-file writes are not transactional. |
| R06 | Built | Explicit user SKILL.md loading and a read-only review profile. | No automatic installation. |
| R07 | Built | Signed local or remote tool policy. No plugin starts without approval. | See R14 and R16. |
| R08 | Built | Local timing, handoff and usage events, replay and filtering. | Worker timelines are collected at handoff. |
| R09 | Built | Native interactive and single-task sessions with explicit consent. | Broader terminal compatibility testing. |
| R10 | Partial | Opt-in smoke command, 256-token output cap and HTTP/usage report. Loopback fixture passed. | Real OpenAI and Anthropic calls require credentials and model IDs. |
| R11 | Partial | Disposable worktree, restricted environment and Bubblewrap. Namespace refusal blocked application and cleaned the worktree. | Positive sandbox execution and hard-interrupt cleanup need a compatible host. |
| R12 | Built | Per-session accounting, worker allowances, output caps, provider profiles and bounded pre-action 429 retries. Mock retry produced one proposed edit. | The accounting estimate is not a provider spending limit. |
| R13 | Built | SSE text and usage, bounded buffers, cooperative cancellation. UTF-8 split test and delayed HTTP cancellation passed. | Confirm live vendor event variants. |
| R14 | Built | First-page discovery, negotiated or pinned legacy stdio initialization with mismatch refusal and stateless HTTP. Signed local HTTP discovery succeeded. | Cross-era protocol fallback, pagination, OAuth and interoperability with additional servers. |
| R15 | Built | Private checkpoints, resume with fresh preview, context clipping and one reviewer revision cycle. Offline resume exercised. | No mid-request continuation. |
| R16 | Built | Typed pre-run and apply hooks, detached signatures, pinned key and tool allowlist. Valid manifest accepted and modified one refused. | Distribution uses a local signed bundle. Executable provenance and registry delivery are outside this preview. |
| R17 | Partial | Paired CSV runner, three tasks and deterministic exact-edit grading. Six fixture trials completed. | Live task suite, regression-test outcomes and human acceptance metrics. |
| R18 | Partial | Interactive timeline and Linux reproducibility verified. GitHub Linux job passed on 1f8506e. Apple Silicon job queued at last check. | Confirm remote matrix results before declaring platform support. |

Keep credentials out of Git. Use one focused branch per change and add acceptance evidence to this ledger before merging.
