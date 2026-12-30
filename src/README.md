# Frontend source structure

The dashboard is being migrated incrementally so existing screens and API
contracts remain stable.

- App.jsx — authentication, global dashboard state and screen composition.
- services/ — canonical API client and external-service access.
- config.js — runtime API and session configuration.
- context.js, hooks/ — shared dashboard context and data hooks.
- components/layout/ — canonical responsive sidebar and page header.
- components/ui/ — reusable shadcn-style component entry points.
- components/ — feature screens and backwards-compatible component entry points.
- pages/home/ — canonical home dashboard and its page-specific stylesheet.
- ui/ — accessible primitive implementations using Radix UI and Tailwind.
- styles/ — design tokens, shared utilities, Tailwind utilities and app shell.
- features/ — target location for feature modules during gradual migration.
- tests/ — unit tests for frontend helpers.

App.jsx imports the canonical implementations directly; the older `src/api.js`, `src/components/HomeView.jsx`, `src/components/PageHead.jsx` and `src/components/Sidebar.jsx` re-export files are retained for compatibility with any existing imports.

Keep API contracts and workflow behavior unchanged during UI refactors.
