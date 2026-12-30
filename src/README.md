# Frontend source structure

The dashboard is being migrated incrementally so existing screens and API contracts remain stable.

- App.jsx — authentication, global dashboard state and screen composition.
- api.js, config.js — API client and runtime configuration.
- context.js, hooks/ — shared dashboard context and data hooks.
- components/ — current feature screens; components/layout/ contains layout entry points and components/ui/ exposes reusable UI primitives.
- ui/ — accessible primitive implementations (Radix UI + Tailwind utility classes), compatible with a shadcn-style component approach.
- styles/ — design tokens, shared utilities, Tailwind utilities and responsive application shell.
- features/ — target location for feature modules during gradual migration.
- tests/ — unit tests for frontend helpers.

Keep API contracts and workflow behavior unchanged during UI refactors.
