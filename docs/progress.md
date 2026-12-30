# Native delivery ledger

| Branch | Scope | Evidence |
| --- | --- | --- |
| feat/native-runtime | Remove Node host, npm and JS fixtures. Build a Blood executable with process, terminal, filesystem and JSON services. | Native build and Git root smoke passed on Linux. |
| feat/streaming | R10/R12/R13 · curl transport with piped auth, three SSE adapters, explicit effort and bounded retries for HTTP 429 | Four VM tests pass including fragmented UTF-8. No vendor keys present. |
