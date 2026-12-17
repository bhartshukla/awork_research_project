# Future Firebase Integration (Activation Guide)

Firebase files remain in the repo for future use:
- `frontend/src/integrations/firebase/*`
- `firestore.rules`, `firestore.indexes.json`, `firebase.json`

## When re-enabling mandatory auth (future)
1. Set `VITE_FIREBASE_*` in frontend env and Firebase project config.
2. Configure backend Firebase Admin (`FIREBASE_PROJECT_ID`, service account as per `backend/.env.example`).
3. Replace guest auto-session behavior with real sign-in gates only where appropriate.
4. Review and tighten Firestore rules (avoid open rules).
5. Test token verification, cross-user isolation, and rule emulation.

## Do not
- Ship open Firestore rules.
- Remove ownership checks in backend repositories.