# Test Report

## Commands

```powershell
npm test
npm run build
```

## Current results

| Suite | Tests | Result |
| --- | ---: | --- |
| Backend API | 8 | Passed |
| Frontend component | 1 | Passed |
| Backend TypeScript build | 1 | Passed |
| Frontend production build | 1 | Passed |

The backend suite covers registration/login, admin authorization, unique event codes, ticket validation, seat updates, no past-event booking, overbooking rejection, cancellation ownership, and duplicate cancellation.

The frontend suite verifies that the event discovery homepage renders successfully.
