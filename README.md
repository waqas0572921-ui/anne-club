# CineWave Watch Party

A Next.js web-app starter with Firebase Authentication + Firestore, a protected admin dashboard, Mux direct-upload endpoint, and LiveKit room-token endpoint.

## What is included
- Responsive dark premium interface with glass panels and subtle entrance/hover motion.
- Firebase email/password sign-in and registration.
- Public catalogue for signed-in users; admin-only content management.
- Admin editor for site name, hero text, colors, categories, and movie metadata.
- Server-side admin checks using Firebase custom claims.
- Server-only Mux direct-upload URL endpoint.
- Server-side LiveKit token endpoint and group-room UI.
- Firestore security rules, GitHub/Vercel-ready project structure.

## Important before launch
This is a deployable starter, not a finished streaming platform. Configure all service accounts and test before inviting users. A real watch-party player with synchronized play/pause/seek and a full Mux upload-to-asset webhook workflow still needs to be connected. The room page currently provides the LiveKit group video conference; it does not yet synchronize a movie player. Do not upload or stream films unless you own them or have permission to distribute them.

## 1. Create service accounts
1. Create a Firebase project.
2. Enable Authentication > Email/Password.
3. Create a Firestore database and publish `firestore.rules`.
4. Add a Firebase Web App and copy its config to `.env.local`.
5. Create a Firebase service account for server-side admin use. Keep its private key secret.
6. Create a Mux account and copy its token ID and secret.
7. Create a LiveKit Cloud project and copy its URL, API key, and API secret.

## 2. Configure environment
Copy `.env.example` to `.env.local` and fill every required value. Never commit `.env.local`. Firebase Admin, Mux, and LiveKit secrets must remain server-side.

## 3. Install and run
```bash
npm install
npm run dev
```
Open http://localhost:3000.

## 4. Assign your admin account
1. Register your account at `/login`.
2. Set the Firebase Admin environment variables in your local shell.
3. Run:
```bash
node scripts/set-admin.mjs your-email@example.com
```
4. Sign out and sign in again. Open `/admin`.
The custom claim is checked on the server and in Firestore rules. Do not rely on hiding the admin URL as security.

## 5. Movie uploads and playback
The admin can save a movie record and Mux playback ID. The protected endpoint `POST /api/mux/direct-upload` returns a Mux direct upload URL for an authenticated admin. Upload the video bytes to that URL from an admin upload UI, then complete the Mux asset/playback ID workflow and store the resulting playback ID in the movie document. This starter includes the protected endpoint but not the complete upload progress UI or Mux webhook processing. For long videos, use a dedicated video streaming provider such as Mux; do not store movie files in Firestore.

## 6. Deploy to Vercel
1. Push this folder to a new GitHub repository.
2. Import the repository in Vercel.
3. Add the same environment variables in Vercel > Project > Settings > Environment Variables.
4. Set `APP_URL` to your deployed domain.
5. Deploy. Redeploy after changing environment variables.
6. Add your Vercel domain to Firebase Authentication > Authorized domains and to Mux allowed CORS origins as applicable.

## Current feature status
| Feature | Status |
|---|---|
| Home/catalogue and responsive UI | Included |
| Firebase sign-in/register | Included |
| Admin role protection | Included; requires custom claim setup |
| Add/edit publishing status/delete movie | Basic metadata included |
| Categories add/remove | Included |
| Website text and color controls | Included |
| Mux direct upload endpoint | Included; upload UI + webhook still needed |
| LiveKit group video conference | Included |
| Shared movie playback synchronization | Not yet implemented |
| Series seasons/episodes management | Not yet implemented |
| User moderation/analytics | Not yet implemented |

## Security notes
- Do not paste service-account private keys into client-side code or GitHub.
- Use Vercel environment variables for production secrets.
- Restrict who can receive the Firebase admin claim.
- Configure rate limits, moderation, reporting, and access controls before public launch.
- Video calls require browser camera/microphone permission and adequate network bandwidth.
