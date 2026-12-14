# HemaZHub portal + free interest registration

## 1. Configure Firebase
1. Open https://console.firebase.google.com/ and create/select your Firebase project.
2. Add a Web app and copy its config into `firebase-config.js` (replace every placeholder).
3. In Authentication > Sign-in method, enable **Email/Password**.
4. In Firestore Database, create a database and publish the contents of `firestore.rules`.
5. Create your own admin Authentication user. In Firestore, create collection `admins` with a document ID equal to your admin email in lowercase (for example `you@example.com`). Add a field such as `role: owner`.

## 2. Publish the website
Upload the contents of this folder to a GitHub repository. Enable GitHub Pages from the repository's Settings > Pages. The public interest form is `interest.html`; the private admin dashboard is `admin.html`; the student learning portal is `index.html`.

After GitHub Pages is enabled, your form URL will look like:
`https://YOUR-GITHUB-USERNAME.github.io/YOUR-REPOSITORY/interest.html`

Use the actual published URL to create a QR code. Print that QR code on the poster. Anyone scanning it opens the interest form on their phone. The QR code is a link, not a separate scanner app.

## 3. Check registrations
1. Open the published `admin.html` URL.
2. Sign in with your admin email/password.
3. Open **Interest Registrations**.
4. View the total count, branch/year breakdown and student details. Search records or export them as CSV.

Only an authenticated email listed in the Firestore `admins` collection can read the registration records. The public form can create a registration but cannot read, edit or delete records.

## 4. Important notes
- Interest registration is free. The Python course is paid; discuss the fee and enrollment personally. This form does not collect payment.
- The form validates email format and asks the student to type the email twice. This catches many typing mistakes, but it does **not** prove mailbox ownership. Do not describe the email as OTP-verified.
- `firebase-config.js` already holds the real Firebase Web App config for this project. Keep it that way when you upload files.
- Add your real admin account before testing the dashboard.
- For production, enable Firebase App Check and consider rate limiting / bot protection to reduce spam submissions.
- The student learning portal and mentor backend have separate setup requirements; this interest form is independent of paid-student account creation.

## CodePy 30 homepage update
- Student homepage now includes the welcome name from `allowed/{email}.name`, course progress display, live classroom, calendar, daily learning task cards, personal analytics shell, and the five illustrated CodePy Skill Labs.
- Admin > Live & Recordings lets the admin set each day's topic, Google Meet URL, 16:9 thumbnail, YouTube Private recording URL, publication time, notes URL, and recording publication status.
- A thumbnail can be uploaded in the admin page. The browser resizes/compresses it and stores the small image data with that day's Firestore `schedule/{day}` document. Keep the compressed thumbnail under the built-in size limit.
- Student live-class button opens only between 6:40 PM and 8:20 PM India time when a Meet URL is published.
- Recording availability is calculated from the admin publication time for 72 hours. The portal then shows that the session is closed. The admin must still manually remove invited Google accounts in YouTube Studio; the portal cannot revoke YouTube permissions.
- The registration page explains why accurate name, mobile and email details are required.

## Testing before the course starts (preview mode)
1. In Admin > Paid Students, create a student and tick **Test account** (or press **Make test account** next to an existing student). This sets `tester: true` on that student's `allowed` record.
2. Sign in to `index.html` as that student, then open the same page with a pretend date and time (India time), for example:
   - `index.html?preview=2026-12-28T19:10` (Day 2, live button open)
   - `index.html?preview=2026-12-31T19:10` (holiday)
   - `index.html?preview=2027-01-31T19:10` (Day 30)
3. A banner shows that preview mode is on. Normal students ignore `?preview=` completely.
4. Before 27 December: press **Remove access** for the test student and clear any test Meet links / recording times from the schedule.

## Important implementation status
The homepage and admin publishing controls are updated, but the full assignment/quiz/challenge engine, in-browser Python execution environment, detailed per-attempt marking/feedback, and complete admin analytics are not yet implemented. Their cards are intentionally marked “Coming soon” rather than pretending those features are working. These need to be built as the next phase after the daily syllabus and assignment content are finalized.

## Skill Labs (clickable practice labs)
- Each lab card on the student portal opens a practice page. Students pick a unit and answer multiple-choice questions with instant feedback and an explanation. Practice scores are not saved.
- All questions live in `skilllabs.js`. To add questions, copy an existing question block into the right lab and unit (u1 Intro to Python ... u9 OOP Concepts). A unit with no questions shows as "soon". No Firebase change is needed.
- Lab styles: Code Sprint = complete the code, Bug Hunter = find the bug, Code Detective = predict the output, Logic Lab = order the steps, Brain Gym = thinking puzzles.
- The file holds 900 questions: 20 per lab in each of the 9 units. The code-based answers were checked by actually running the Python code. Questions are shuffled each time a student starts a unit, and the file is loaded only when a lab is opened.

## 24/7 doubt assistant (Cloud Function `askDoubt`)
The "Ask a Doubt" page calls a Firebase Cloud Function named `askDoubt` (region `asia-south1`). The code is in the `functions/` folder. It checks the student is approved, applies a fair-use limit (40 doubts per student per day), and asks Claude to answer as a friendly Python tutor.

One-time setup (about 15 minutes):
1. Firebase console > Usage and billing: upgrade the project to the **Blaze** plan (needed for Cloud Functions). Set a budget alert.
2. Create an API key at https://platform.claude.com (API keys) and add a few dollars of credit there. Set a monthly spend limit.
3. Install Node.js 22 from nodejs.org, then in a terminal: `npm install -g firebase-tools` and `firebase login`.
4. In this project folder run:
   - `cd functions && npm install && cd ..`
   - `firebase functions:secrets:set ANTHROPIC_API_KEY` (paste the key when asked)
   - `firebase deploy --only functions`
5. Sign in as a test student and ask a Python doubt.

Notes:
- The API key is stored in Firebase Secret Manager. It is never in the website files, so it is safe to push this folder to GitHub.
- Change the daily limit or model with `DOUBT_DAILY_LIMIT` and `MENTOR_MODEL` (a `functions/.env` file), then deploy again.
- Usage counts are stored in a `doubtUsage` collection written only by the function. No Firestore rules change is needed.
- Check cost and logs in the Firebase console (Functions > Logs) and the Claude console (Usage).
