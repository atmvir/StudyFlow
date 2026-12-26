# StudyFlow

An offline-first Android study planner for importing a weekly plan and tracking execution locally.

## Implemented functionality

- Import and validate weekly plans from JSON, with a preview before saving.
- Store plans, tasks, completion state, actual study time, Pomodoro sessions, and catch-up tasks in local SQLite.
- Select the active weekly plan by the device's local calendar date.
- Track daily tasks and move unfinished tasks into a separate Friday catch-up list.
- Run a timestamp-based 25/5 Pomodoro timer with a 15-minute long break after four completed focus sessions.
- Schedule daily problem-solving reminders at 08:00, 14:00, and 22:30.
- Show weekly planned-versus-actual study statistics.
- Export and restore a validated local backup (backup format version 2; version 1 backups are normalized during import).

## Weekly plan JSON

New weekly plans should include both `weekStartDate` and `weekEndDate`. Dates use the `YYYY-MM-DD` format and must describe exactly one Saturday-to-Friday week.

```json
{
  "schemaVersion": 1,
  "weekId": "2026-week-01",
  "weekTitle": "برنامه هفته اول",
  "weekStartDate": "2026-01-03",
  "weekEndDate": "2026-01-09",
  "days": [
    {
      "dayId": "saturday",
      "tasks": [
        {
          "id": "math-part-1",
          "part": 1,
          "subject": "ریاضی",
          "durationMinutes": 60,
          "description": "مطالعه و حل تمرین",
          "targets": ["مبحث اول"],
          "questionCount": 20
        }
      ]
    }
  ]
}
```

Supported day IDs are `saturday`, `sunday`, `monday`, `tuesday`, `wednesday`, `thursday`, and `friday`. The date fields remain optional only for backward compatibility with older single-plan imports. Multiple plans without date ranges are not guessed or automatically selected.

## Technology

- Expo SDK 55, React Native 0.83, and TypeScript
- Expo Router
- Expo SQLite
- Expo Notifications
- AsyncStorage for the routine-reminder preference

## Development and quality checks

```bash
npm install
npm run typecheck
npm run test
npx expo-doctor
npx expo start
```

GitHub Actions uses Node 22, installs exact versions with `npm ci`, checks Expo SDK compatibility, runs Expo Doctor, TypeScript, and Jest unit tests for pushes and pull requests targeting `main`.

## Verification status

Core application services and screens have been implemented. The SDK 55 migration has passed dependency compatibility checks, Expo Doctor, TypeScript, and 36 Jest unit tests. Automated unit tests cover JSON validation, calendar-week selection, Pomodoro time calculations, backup validation, and weekly statistics aggregation.

**Not yet verified on a physical Android device:** native notifications and permission handling, background timer behavior under Android battery restrictions, JSON import/export through Android storage, restore behavior on-device, and a complete install-and-use flow from a production or preview APK. A successful CI run is not a substitute for these device tests.

## Product principles

- Offline-first; no account or backend required.
- Preserve historical plans and completion records.
- Validate imported JSON before changing local data.
- Never silently overwrite existing plans or user progress.
- Verify native Android behavior on a physical device before release.
