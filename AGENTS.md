---
description: Enforce Spec-Driven Development (SDD) workflow for AriWatch
---

# AriWatch Workspace Rules — Spec-Driven Development (SDD)

This repository follows **Spec-Driven Development** as defined in [specs/README.md](./specs/README.md).

## Mandatory Workflow for New Features & Significant Changes

Before writing implementation code for any new feature, architectural change, or multi-file UI/API addition:

1. **Check Existing Specs:** Look in `specs/` to find the next sequential number (`002`, `003`, ...).
2. **Create the Spec First:** Create `specs/<NNN>-<feature-slug>.md` using [specs/_template.md](./specs/_template.md) with status `Draft`.
3. **Define Contracts & Criteria:** Fill in:
   - Overview (problem & goal)
   - User Flow
   - Backend/API contracts (endpoints, request/response shapes, `.env` / security notes)
   - Frontend changes (components, services, dictionary keys)
   - Acceptance Criteria (checkable list)
   - Verification commands
4. **Confirm & Implement:** Align with the user on non-trivial requirements before coding, then implement strictly following the spec (set status to `In Progress`).
5. **Verify & Close:** Run the verification commands (`node scripts/check-file-sizes.cjs`, `pnpm typecheck`, `pnpm test`, `pnpm build` as applicable), check off all Acceptance Criteria & Verification items, and update the spec status to `Implemented`.

> Note: Small, isolated bug fixes or minor styling adjustments do not require a full spec unless requested by the user.
