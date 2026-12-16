# ToyRobot engineering rules

Maintain the documented 6×6 board, uppercase command syntax, CLI output, browser behavior and static Pages deployment. Do not change coordinate limits or command semantics without owner review. A rejected valid-state operation must preserve the state; malformed external state must fail closed. Never swallow unexpected domain programming errors.

The domain must not import Node, DOM, clock, storage, network or random APIs. CLI and browser consume the same engine. Prefer typed JSDoc/refinements, independent reference models and syntax-aware refactors. Keep deterministic seeds and minimized failing transcripts. Preserve all original test scenarios. Do not weaken checks, coverage, mutation thresholds or security gates to obtain green CI.

Run npm ci and npm run verify before proposing merge. Review the actual CI evidence. No direct main commits or deployment from PR artifacts. Human judgment owns command changes, new dependencies, release approval and security exceptions.
