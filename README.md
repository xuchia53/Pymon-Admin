# Pymon Admin (Firebase Spark / Free)

A separate admin dashboard for the Pymon learning game. This version uses **Firebase Authentication + Realtime Database + Firebase Hosting only**. It does not use Cloud Functions, Cloud Run, a service account, or a paid backend.

## Firebase project

- Project ID: `pymods`
- Realtime Database: `https://pymods-default-rtdb.asia-southeast1.firebasedatabase.app`
- Auth provider: Email/Password
- Database region: `asia-southeast1`

## One-time setup

1. In Firebase Console → Authentication → Sign-in method, enable **Email/Password**.
2. In Authentication → Users, create your administrator account with a real email and a strong password.
3. Open that admin user and copy its **UID**.
4. In Realtime Database → Data, add this exact boolean value (not the text string):
   `admins/PASTE_ADMIN_UID_HERE = true`
   This is the one-time admin permission. Do not add admin permissions from the website.
5. Keep the database in Locked mode until you deploy the rules from this repository.

## Deploy (Spark plan)

Install Node.js and Firebase CLI, then run these commands from the cloned repository:

```bash
npm install -g firebase-tools
firebase login
firebase use --add
# Select the existing project: pymods
firebase deploy --only database,hosting
```

Deploy only `database,hosting`. There is no Functions deployment in this project.

Firebase Hosting and Realtime Database have no-cost Spark quotas. Stay within the Spark plan limits and do not upgrade to Blaze or add a billing account for this setup.

## Admin dashboard

After deployment, open the Firebase Hosting URL. Sign in with the admin email/password you created in Firebase Authentication.

- Create student accounts with a username, initial password, and optional display name.
- Add or deduct coins with a reason.
- View student usernames, display names, balances, and UIDs.
- Passwords are sent directly to Firebase Authentication and are never written to Realtime Database.

## Student username login

Student usernames are converted to internal aliases like `myname@students.pymods.app`. The alias is not a real email address. The Pymon student website should:
1. Read `usernameIndex/{lowercaseUsername}` to get the student's UID.
2. Construct the same alias and call Firebase `signInWithEmailAndPassword`.
3. Read the student's profile from `users/{uid}` and coin history from `coinLedger/{uid}`.

The username index contains only usernames and UIDs; it contains no passwords. Email-based password reset is not available for these synthetic aliases.

## Database layout

- `admins/{uid}`: manually authorised admin flag.
- `usernameIndex/{username}`: username → UID mapping.
- `users/{uid}`: student profile, coin balance, and progress.
- `coinLedger/{uid}/{entryId}`: admin coin adjustment history.

Rules allow students to read their own profile and ledger, and write only their own `progress` node. Only a manually authorised admin can create users, modify balances, or write coin ledger entries.

## Important security notes

- The API key in the browser config identifies the Firebase project; it is not an admin secret. Security is enforced by Authentication and Realtime Database rules.
- Never publish service-account JSON or private credentials.
- Do not grant admin access to students.
- The admin dashboard uses Firebase's public Authentication REST endpoint to create a student account without replacing the admin's current browser sign-in.
- Keep the database rules deployed before using the dashboard.
- This is a small free-tier setup. Monitor Firebase usage and quotas in the console.
