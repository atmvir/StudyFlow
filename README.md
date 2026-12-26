# StudyFlow

An offline-first personal Android study planner.

## Product scope

- Weekly study plans imported from validated JSON files.
- Daily task parts with completion tracking and Friday catch-up queue.
- Daily problem-solving routine reminders at 08:00, 14:00, and 22:30.
- 25/5 Pomodoro timer with background-safe timekeeping.
- Local study history, analytics, and backups.

## Technology

- Expo + React Native + TypeScript
- Expo Router
- SQLite for durable local data
- Zustand for client state
- Local notifications

## Development

```bash
npm install
npx expo start
npm run typecheck
```

## Current status

Project scaffold only. Core planner, import, reminders, timer, analytics, and backup features are not implemented yet.

## Principles

- Offline-first; no account or backend required.
- Preserve historical plans and completion records.
- Validate imported JSON before changing local data.
- Never silently overwrite existing plans or user progress.
- Test on a physical Android device before release.
