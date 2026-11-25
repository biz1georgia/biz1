# Engineering Documentation (`dev-docs/`)

This directory holds structured engineering documentation for both developers and AI agents.

## Naming Convention (Mandatory)

Every document inside the subfolders MUST be prefixed with its creation date:

```text
YYYY.MM.DD-<slug>.md
```

Examples:
- `blueprints/2026.11.25-booking-service-architecture.md`
- `plans/2026.11.25-booking-form-validation.md`
- `audits/2026.11.25-security-and-bundle-audit.md`

Only `dev-docs/README.md` is exempt from the date prefix.

---

## Directory Semantics

| Directory | Semantic Purpose | When to Use |
| :--- | :--- | :--- |
| **`blueprints/`** | **Big-picture master design (1 Blueprint → N Plans).** Describes the full system/service vision, architecture, data flow, and boundaries. | Initial project planning, major architectural refactoring, or introducing a large new service that requires breaking down into multiple separate execution plans. |
| **`constraints/`** | **Hard boundaries & non-negotiables.** Rules that must never be violated (security rules, forbidden patterns/packages, performance budgets, architectural limits). | Defining or updating strict guardrails that apply across the codebase. |
| **`instructions/`** | **Practical how-to guides & runbooks (SOPs).** Step-by-step operational procedures. | Repeatable workflows (cloning the template for a new niche, adding a locale/theme, adding UI primitives, deployment steps). |
| **`plans/`** | **Focused execution plans.** Concrete implementation plan for a single feature, task, or phase of a blueprint (scope, assumptions, risks, affected files, steps, verification). | Before implementing a feature, refactor slice, or phase derived from a blueprint. |
| **`reviews/`** | **Code & feature reviews.** Evaluation of a specific change, feature, or completed plan against its `plan`, `blueprint`, and `constraints`. | Reviewing completed work, recording findings, and tracking follow-up fixes. |
| **`audits/`** | **System-wide health checks.** Periodic, project-wide diagnostic reports (Security, Performance, SEO, Accessibility, Architecture / Tech Debt) with prioritized findings. | Auditing the overall health of the repository rather than a single change. |

---

## Lifecycle Flow

```text
constraints + blueprints  ──►  plans + instructions  ──►  reviews + audits
  (guardrails & vision)         (execution & how-to)       (verification & health)
```
