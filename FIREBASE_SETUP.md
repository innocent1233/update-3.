# Firebase Setup for Study Lab SaaS Mode

> Solo Mode (localStorage) works out of the box — no setup needed.
> Follow this guide ONLY if you want to use **SaaS Mode** (multi-tenant cloud).

---

## 1. Create the Firebase project

1. Go to https://console.firebase.google.com
2. Click **Add project** → name it (e.g. `studylab-saas`)
3. (Optional) Disable Google Analytics — not needed
4. After creation, click **Web** (`</>`) icon to add a web app, register it, and copy the `firebaseConfig` values

## 2. Add the env vars to Lovable

In Lovable: **Project Settings → Environment Variables**, add:

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=studylab-saas.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=studylab-saas
VITE_FIREBASE_STORAGE_BUCKET=studylab-saas.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

Then redeploy (or refresh the preview).

## 3. Enable services

In the Firebase console:

- **Authentication** → Get started → Enable **Email/Password** provider
- **Firestore Database** → Create database → Start in **production mode** → choose region

## 4. Firestore security rules

Paste these in **Firestore → Rules** and click Publish:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Each lab owner owns the subAdmins/{uid} doc whose id == their auth uid.
    // Public read is kept so the student-portal phone+PIN lookup can resolve.
    match /subAdmins/{uid} {
      allow read: if true;
      allow create, update, delete:
        if request.auth != null && request.auth.uid == uid;

      // Per-lab settings (notifications, dueDate, lateFee details, etc.)
      match /meta/{docId} {
        allow read, write:
          if request.auth != null && request.auth.uid == uid;
      }
    }

    // Students belong to the sub-admin whose uid == auth uid.
    match /students/{uid} {
      allow read, update, delete:
        if request.auth != null
        && resource.data.subAdminUid == request.auth.uid;
      allow create:
        if request.auth != null
        && request.resource.data.subAdminUid == request.auth.uid;
    }

    match /whatsappLogs/{uid} {
      allow read:
        if request.auth != null && resource.data.subAdminUid == request.auth.uid;
      allow create: if request.auth != null;
    }
  }
}
```

> ⚠️ Sub-admin login uses passcode (no Firebase Auth user). To let it work,
> the rules above allow public read on `subAdmins`. The hashed passcode is the
> only auth secret in that doc — never store the raw passcode.

## 5. Required Firestore indexes

Firestore will prompt you to create these the first time a query needs them.
Click the link in the console error and approve — typically:

- `students` where `adminUid == X` and `currentMonthPaid == false`
- `whatsappLogs` where `subAdminUid == X` ordered by `sentAt desc`

## 6. First-run flow

1. Open the app → choose **SaaS Mode**
2. Tab **Admin** → switch to "First time? Create the admin account" → sign up with your email + password
3. You land on Admin Console → click **New Lab** → fill in details → save the generated 4-digit passcode
4. Share the lab owner's email + passcode with them
5. Lab owner opens the app → SaaS Mode → Lab Owner tab → enters email + passcode

---

## 7. Daily WhatsApp reminders (Firebase Cloud Functions + Twilio)

The in-app "WhatsApp" button uses `wa.me` click-to-send (no automation). For
automated daily reminders at 9 AM, deploy a Cloud Function on your machine:

```bash
npm install -g firebase-tools
firebase login
firebase init functions   # choose your project, TypeScript
cd functions
npm install twilio
```

Replace `functions/src/index.ts` with:

```typescript
import * as functions from "firebase-functions/v2/scheduler";
import * as admin from "firebase-admin";
import twilio from "twilio";

admin.initializeApp();

const TWILIO_SID = process.env.TWILIO_ACCOUNT_SID!;
const TWILIO_AUTH = process.env.TWILIO_AUTH_TOKEN!;
const TWILIO_FROM = process.env.TWILIO_WHATSAPP_FROM!; // e.g. "whatsapp:+14155238886"

export const dailyReminders = functions.onSchedule(
  { schedule: "0 9 * * *", timeZone: "Asia/Kolkata" },
  async () => {
    const client = twilio(TWILIO_SID, TWILIO_AUTH);
    const db = admin.firestore();
    const snap = await db
      .collection("students")
      .where("currentMonthPaid", "==", false)
      .where("status", "==", "active")
      .get();

    for (const d of snap.docs) {
      const s = d.data();
      const phone = String(s.phone).replace(/\D/g, "");
      try {
        await client.messages.create({
          from: TWILIO_FROM,
          to: `whatsapp:+${phone}`,
          body: `Hi ${s.name}! Your study lab fee ₹${s.monthlyFee} is due. Please pay soon.`,
        });
        await db.collection("whatsappLogs").add({
          subAdminUid: s.subAdminUid,
          studentUid: d.id,
          studentPhone: s.phone,
          studentName: s.name,
          message: `Daily reminder ₹${s.monthlyFee}`,
          status: "sent",
          errorMessage: null,
          sentAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      } catch (err: any) {
        await db.collection("whatsappLogs").add({
          subAdminUid: s.subAdminUid,
          studentUid: d.id,
          studentPhone: s.phone,
          studentName: s.name,
          message: `Daily reminder ₹${s.monthlyFee}`,
          status: "failed",
          errorMessage: err.message,
          sentAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }
    }
  }
);
```

Set Twilio secrets and deploy:

```bash
firebase functions:secrets:set TWILIO_ACCOUNT_SID
firebase functions:secrets:set TWILIO_AUTH_TOKEN
firebase functions:secrets:set TWILIO_WHATSAPP_FROM
firebase deploy --only functions
```

> Cloud Scheduler + Cloud Functions require the Firebase **Blaze (pay-as-you-go)** plan.
> Has a generous free tier; expect <$1/month for low volume.
> For Twilio WhatsApp: see https://www.twilio.com/docs/whatsapp — sandbox is free for testing.

---

## 8. Switching modes

In the app header, **Logout** also clears mode preference and returns you to the
Solo / SaaS picker. Solo localStorage data is never sent to Firebase.
