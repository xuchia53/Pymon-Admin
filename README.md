# Pymon Admin

Separate admin console for the Pymon learning game.

## Architecture
- Static admin UI in `public/` (Firebase Hosting).
- Firebase Authentication signs in administrators.
- Callable Cloud Functions create student accounts, list students, and adjust coins.
- Realtime Database stores student profiles and a coin ledger.
- Passwords are handled only by Firebase Authentication; they are never written to Realtime Database.
- Database rules deny client writes. Privileged changes run through Cloud Functions.

## Firebase project
Configured for project `pymods`, Realtime Database region `asia-southeast1`, and Functions region `asia-southeast1`.

## One-time setup
1. Install Node.js 20 and Firebase CLI: `npm install -g firebase-tools`.
2. Clone this repository and run `firebase login`.
3. Run `firebase use --add` and select the `pymods` project.
4. In Firebase Console > Authentication, create your administrator account using Email/Password.
5. Provision its admin custom claim from a trusted local environment. First install the Admin SDK in a separate secure folder (`npm install firebase-admin`), authenticate using Application Default Credentials, and run this script:

```js
const { initializeApp, applicationDefault } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
initializeApp({ credential: applicationDefault() });
getAuth().setCustomUserClaims('YOUR_ADMIN_UID', { admin: true });
```

Use `gcloud auth application-default login` first if using Google Cloud CLI. Replace the UID with the administrator's Firebase Auth UID. Never commit credentials or service-account JSON. Sign out and back in after setting the claim.

6. Deploy database rules and functions: `firebase deploy --only database,functions`.
7. Deploy the admin site: `firebase deploy --only hosting`.

## Student login model
Students use a username and password. The trusted function creates a Firebase Auth account using an internal alias address (`username@students.pymods.app`) and stores a username-to-UID index. This alias is not a real mailbox, so email password reset is not available unless a verified contact-email workflow is added later. The Pymon student site will need a username sign-in screen that resolves the username to the internal alias before calling Firebase Authentication.

## Billing and security
- Deploying second-generation Cloud Functions may require the Firebase project to be on the Blaze (pay-as-you-go) plan. Check current Firebase pricing and set budget alerts before enabling billing; usage can incur charges.
- Do not use Firebase Admin SDK or service-account credentials in browser code.
- Do not grant admin claims from the website.
- The first administrator must be provisioned out-of-band by the project owner.
- Test with Firebase Emulator Suite before production use.
- The username index is readable to support username lookup; it contains usernames and Firebase UIDs only, never passwords.
