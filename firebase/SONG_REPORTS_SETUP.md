# Activate private song reports

The website's report dialog and Google-authenticated report dashboard use the existing SOH Website Comments project. The existing comments rules and indexes must remain intact.

1. Open the Firebase project **soh-website-comments** > Firestore Database > Rules. Compare the current live rules against the existing comments sections in the repository version; preserve any later changes. Add the private reports functions and the two new match blocks from this repository's firebase/firestore.rules before the final deny-all match. Publish after review.
2. In Authentication > Sign-in method, keep Anonymous enabled. Enable Google as a provider, choosing the choir's existing project support email. In Authentication > Settings > Authorized domains add **springsoh.github.io** (if not already listed).
3. The admin dashboard is song-reports-admin.html. It grants access only to the verified Google account springofhopechoirbricoss@gmail.com. Firebase rules enforce this on the server, not merely in the UI. Do not allow public reads.
4. Test one labeled test report from a song page, check the success confirmation and Firestore songReports document, and confirm the guest cannot read it, edit the status, or delete it. Sign into the dashboard with the authorized account and verify it appears. Test a status update and remove the test report through the dashboard. Verify an unrelated Google account is denied. The anonymous rate record allows a new report after one minute; it is separate from the comments cooldown.
5. New reports have status pending. Mark as under review, resolved, or dismissed in the dashboard. Delete only when appropriate. The form provides an optional email draft fallback when Firebase cannot confirm delivery; the visitor must send that draft themselves.

No paid services or automatic email notification are configured. Anonymous account rate limiting is not full anti-spam protection; monitor quota. Use the existing Spark plan. Do not add service-account keys or private credentials to the public repository.
