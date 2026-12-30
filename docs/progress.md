# Native delivery ledger

| Branch | Scope | Evidence |
| --- | --- | --- |
| feat/native-runtime | Remove Node host, npm and JS fixtures. Build a Blood executable with process, terminal, filesystem and JSON services. | Native build and Git root smoke passed on Linux. |
| feat/streaming | R10/R12/R13 · curl transport with piped auth, three SSE adapters, explicit effort and bounded retries for HTTP 429 | Four VM tests pass including fragmented UTF-8. No vendor keys present. |
| feat/programs | R04/R05 · finite Code Mode interpreter, file/search/filter/take/emit, atomic program staging, preview and stale-file checks | Pure tests run on VM. Filesystem tests use native engine. |
