# Notification delivery preview

The hosted scheduler is a dry-run preview. The connection and delivery modules are not called by scheduler.mjs, and no account is paired. The test suite uses injected mock sockets; it does not call WhatsApp.

The next stage requires an owner-approved isolated test account, verified group IDs, a narrowly scoped authenticated queue delivering only approved and due notification bodies, a persistent delivery ledger, actual connection dependency and network verification, and a supervised end-to-end test. Never store sessions, private group identifiers, access tokens or private drafts in GitHub. Do not allow broader Firebase admin access or copy member records to a third-party host.

The unofficial socket can expose the account's messages and contacts despite disabling history sync in the application. This method can result in account restrictions or loss. It is not endorsed by Meta. Prefer an isolated test number rather than the number used for personal or business conversations. The hosting provider may access the disk where session credentials reside. Multi-file auth is a preview approach only; evaluate secure durable storage and operational behavior before any live activation.

Delivery uses distinct configured group IDs and exact visible group titles, approved categories, a ten-minute freshness window, and durable at-most-once claims. A timeout can leave uncertain delivery; automatic retries are deliberately disabled. A successful send call does not prove that recipients have read or received the notification. The app dashboard queue integration and recovery after a disconnected socket are not implemented yet.
