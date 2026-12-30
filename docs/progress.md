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
