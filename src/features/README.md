# Feature modules

Feature-specific screens are grouped here as the dashboard is migrated. Keep each feature's API hooks, components and styles together, and keep the existing components/ entry points working until the migration is complete.

Planned feature groups:
- home/ — dashboard landing page and overview
- patients/ — patient lists, stage workflows, categories and management
- calls/ — inbound/outbound history, transcripts and caller review
- knowledge/ — doctor answers and agent replies
- campaigns/ — campaign creation and reporting
- appointments/ — calendar, reminders and callbacks

Do not duplicate API requests or business rules while moving a screen. Reuse src/api.js, src/context.js and src/hooks/useDashboard.js.
