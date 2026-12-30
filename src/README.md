# Frontend source structure

The dashboard is being migrated incrementally so existing screens and API
contracts remain stable.

- App.jsx — authentication, global dashboard state and screen composition.
- services/ — API client and external-service access.
- config.js — runtime API and session configuration.
- context.js, hooks/ — shared dashboard context and data hooks.
- components/layout/ — responsive sidebar and page header.
- components/ui/ — reusable shadcn-style component entry points.
- components/ — legacy feature screens kept as compatibility entry points.
- pages/home/ — home dashboard and its page-specific stylesheet.
- ui/ — accessible primitive implementations using Radix UI and Tailwind.
- styles/ — design tokens, shared utilities, Tailwind utilities and app shell.
- features/ — target location for feature modules during gradual migration.
- tests/ — unit tests for frontend helpers.

Keep API contracts and workflow behavior unchanged during UI refactors.
