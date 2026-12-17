# Spring of Hope Choir — public guest comments

The development branch is configured for the dedicated SOH Website Comments Firebase project. New guest comments and replies publish immediately, per the owner’s decision. The live website must not be changed until the updated rules are published and successful live checks are complete.

## Setup and testing

1. Use the dedicated comments project, with the Spark plan, Cloud Firestore Standard, and Anonymous Authentication enabled. Keep billing disabled unless explicitly authorised.
2. The public Firebase web configuration is in `original-design/guest-comment-config.mjs`; never include private Admin SDK keys or service-account credentials.
3. Publish the revised `firebase/firestore.rules` and retain the existing three composite indexes. The new rules require `status: approved` for new comments/replies and paired cooldown documents. Clients cannot change the status of an existing comment or delete it; the like counter can only change through the paired like document.
4. Test that a new comment and reply immediately appear for another visitor, counts are correct, rate and length limits work, duplicate likes are denied, unlike works, and anonymous users cannot edit or delete text or change status. Check the browser SDK and mobile interface before deployment.
5. Merge the song page, guest-comment modules and configuration into the active Pages branch only after tests. The rules accept title-derived song keys containing lowercase letters, digits and hyphens, up to 150 characters, with at least one letter or digit; future songs are supported without manual index changes. Keep song IDs stable and unique. A malformed or nonexistent song key that passes the format check can receive records, but only catalogue songs display a discussion in the website interface.

## Moderation after publication

In Firestore, open `songComments` > song key > `comments`. New submissions have `status: approved` and are public immediately. To remove an inappropriate comment or reply from the public discussion, change its status to `hidden`; hide the replies individually too when removing a whole thread. Only project IAM-authorised moderators may change status. Never edit the like counter, author ID or timestamp manually. Older pending records can be reviewed, approved or hidden manually. No automated content filter is present. Check public discussions regularly and remove spam, abuse and personal information, particularly because this is a school choir. Visitors are advised to use a nickname and avoid posting private information.

The UI displays a chosen name, avatar initial, text, timestamp and like count. Anonymous identifiers are pseudonymous, not proof of identity; a malicious visitor can reset them, so the per-account 30-second submission cooldown is not a complete spam defence. Free quota is finite; monitor usage. This version implements one level of replies, likes per guest account, and newest/most-liked sorting. Counts include published comments and replies. No emails or phone numbers are requested from visitors.
