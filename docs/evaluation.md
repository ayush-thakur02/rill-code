# Evaluation and release checks

## Provider smoke tests

Set RILL_MODEL to a model you can access and export the relevant credential using your normal secret manager. Run one provider at a time. The opt-in variable authorizes a live request which may incur charges.

```sh
RILL_ALLOW_LIVE=yes RILL_PROVIDER=openai rill --smoke
RILL_ALLOW_LIVE=yes RILL_PROVIDER=anthropic rill --smoke
```

Use a different RILL_MODEL for each provider as needed. A smoke request uses a fixed task, no workspace context, no optional reasoning and an output cap of 256 tokens. It expects a final answer of pong. Record the provider, model, status, reported usage and exit code. An HTTP success alone does not prove the expected answer.

## Paired benchmark

Run from a disposable, clean Git root where answer.txt does not exist. No plugin or application step runs. Tasks and grading are in [evaluation.blood](../evaluation.blood). Model calls may send tracked paths and requested file contents.

```sh
RILL_ALLOW_LIVE=yes rill --benchmark
```

This runs three small deterministic tasks once in each mode, always solo first. Each trial gets a 40,000-unit budget and up to three calls per agent. The maximum is 45 model calls across the six trials, before any 429 retries. CSV columns measure elapsed milliseconds, provider-reported tokens, budget charged, completion, number of proposed files and exact content match. The grader rejects additional edits. The benchmark never executes generated code and never applies a patch.

This checks orchestration and small edit accuracy. It does not assess large-repository coding, human acceptance, compilation or regression test success. Run repeated trials with the same model, effort, source tree and host before interpreting timing. Report failures in the denominator. Provider prompt caching and fixed ordering can bias measurements.

## Validation record

On Debian 13 x86-64 with Blood 0.0.28 and Clang 19, two optimized builds with BLOOD_CPU=generic produced identical bytes, including a second build with a fresh database. Local SHA-256 for the tested Rill executable was `a5dab69721d4a0289030294b5446e7bb7b3a9ffd6579ebefe77e7ddb635f0ec5`. This is same-host evidence only.

The local HTTP fixture returned fixed usage and intentionally proposed the wrong filename on every benchmark task. All six runs completed and all six were rejected by the grader. These numbers are not real model measurements. The health fixture returned pong. A separate retry run returned one HTTP 429 followed by five successful responses. The fixture is external test infrastructure, not a distributed model or runtime dependency.

## Isolation

The verification command creates a detached Git worktree, applies a checked diff, invokes Bubblewrap with new namespaces and a restricted filesystem, then removes the worktree on normal return. A failed or unavailable sandbox prevents applying the preview. The development host denied network namespace setup. The negative path and cleanup were verified. A successful isolated run and abrupt-interruption cleanup still need validation on a compatible Linux host.
