// Run locally after setting FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY.
// Usage: node scripts/set-admin.mjs user@example.com
import admin from "firebase-admin";
const [email] = process.argv.slice(2);
if (!email) throw new Error("Usage: node scripts/set-admin.mjs user@example.com");
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
admin.initializeApp({credential: admin.credential.cert({
  projectId: process.env.FIREBASE_PROJECT_ID,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  privateKey
})});
const user = await admin.auth().getUserByEmail(email);
await admin.auth().setCustomUserClaims(user.uid, {admin:true});
console.log(`Admin role assigned to ${email}. Sign out and sign in again.`);
process.exit(0);
