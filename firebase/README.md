# Spring of Hope Choir — guest comments (v1)

This is a **pre-deployment** implementation. The current live GitHub Pages branch must not be replaced until a dedicated Firebase project is configured and the security rules have been tested. `original-design/guest-comment-config.mjs` exports `null` intentionally.

## Backend setup

1. Use a dedicated Firebase project for this website, on Spark (no billing enabled). Create a Cloud Firestore Standard database in production mode. Do not overwrite rules in the existing Android push project.
2. Enable Firebase Authentication's Anonymous provider. This associates a random account with a browser without asking the visitor to create an account or enter an email address. No Google sign-in is offered on the public page.
3. Register a Web app and replace `null` in `guest-comment-config.mjs` with its public web configuration; do **not** include an admin credential or service-account key.
4. Deploy the included Firestore rules and indexes to the dedicated project. Wait for indexes to finish building. Test security (anonymous users can create only pending posts, public users cannot read pending posts, no client can approve posts, another guest cannot edit or delete a comment, valid likes toggle atomically, rate limiting and length limits apply).
5. Test in two unrelated browser sessions. Submit a pending guest comment, approve in the Firebase console, then verify it appears with matching count in the second session and is hidden from the first session until approved. Check likes, replies, sort, small-screen layout and actual network errors. Restore any test records after verification.
6. Only then merge the three song-page updates and the guest-comment module/config to the active GitHub Pages branch (`restore-original-homepage`). Firebase rules remain in version control as deployment documentation. For future catalogue additions update the allowed song slug list and rules.

## Review and moderation

In the Firebase console, open Firestore > `songComments` > song key > `comments`. A new submission has `status: pending`. Review the display name and text; change status to `approved` to publish, or `hidden` to decline/remove it. To remove a whole thread, also hide approved replies whose `parentId` equals the parent comment ID. Never change `authorId`, `createdAt`, or `likes` manually. All comments/replies need review. Pending/hidden records are not readable by normal visitors. Only a project IAM-authorized moderator can change those statuses. A dedicated moderation panel can be added in a subsequent update.

The website publishes only a display name chosen by the visitor, avatar initial, comment text, time, and count of likes. The database uses pseudonymous anonymous-auth IDs to prevent direct guest edits and throttle submissions. No emails or phone numbers are requested. Moderators should remove private information, abusive content and spam before approving. Firebase's free quota is finite; monitor usage, and keep billing disabled unless explicitly authorized. Anonymous identities can be reset by malicious visitors; moderation remains necessary. This version implements one level of replies, likes per anonymous account and sort by newest or most liked. Comment count is aggregated from approved comments and replies.
