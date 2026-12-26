# Product Scope

## MVP
1. Import a weekly plan from JSON with schema validation and preview.
2. Browse tasks by weekday and preserve task order.
3. Complete, defer, and move tasks to the Friday catch-up queue.
4. Keep Friday's original tasks separate from deferred tasks.
5. Record a daily problem-solving routine and schedule reminders at 08:00, 14:00, and 22:30.
6. Run a 25/5 Pomodoro timer that remains accurate across app backgrounding.
7. Store plans, task state, timer sessions, and routine history locally.
8. Show daily and weekly progress.
9. Export a local backup.

## Non-goals for MVP
- User accounts, cloud sync, social features, or a backend.
- Automatic PDF extraction.
- AI-generated study schedules.

## Data safety rules
- Imported plans must be validated before persistence.
- A new import must not silently erase prior plans or progress.
- Completion history must remain associated with the original task and date.
- Friday catch-up tasks must not overwrite Friday's original plan.
