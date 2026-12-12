# DealFlow Firestore Security Specification

## Data Invariants
1. Every document in `companies`, `offers`, and `needs` MUST belong to a verified authenticated user (`ownerId == request.auth.uid`).
2. `companies`, `offers`, and `needs` can only be listed or read by their owning authenticated user (`resource.data.ownerId == request.auth.uid`) — no blanket reads.
3. Every `connectionRequests` document MUST originate from `senderUid == request.auth.uid` with initial `status == 'pending'`.
4. Only participants (`senderUid == request.auth.uid || receiverUid == request.auth.uid`) may read or list a connection request.
5. Only `receiverUid == request.auth.uid` may transition a `pending` connection request to `accepted` or `rejected`, and only `status` and `updatedAt` may change.
6. Once a connection request leaves `pending` (`accepted` or `rejected`), it is terminally locked against further updates.
7. All `createdAt` and `updatedAt` timestamps MUST equal `request.time`.

## Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated read on `/companies/comp_1`**: No auth token.
2. **Cross-user ownerId spoofing on `/companies/comp_2` create**: `ownerId` set to another user's UID.
3. **Shadow field injection on `/companies/comp_3` create**: Extra field `isAdmin: true`.
4. **Oversized document ID poisoning**: Path ID exceeding 128 chars or containing invalid symbols.
5. **Client-forged timestamp on `/needs/need_1` create**: `createdAt` set to past date instead of `request.time`.
6. **Oversized string payload on `/needs/need_2`**: `description` exceeding 600 chars.
7. **Unbounded array injection on `/offers/offer_1`**: `regionsServed` with > 10 elements.
8. **Blanket list scraping on `/connectionRequests`**: Query without `senderUid` or `receiverUid` matching `request.auth.uid`.
9. **Pre-accepted connection request on create**: `status: 'accepted'` on `/connectionRequests/req_1` create.
10. **Sender self-accepting request to another user**: `senderUid` updating `status` when `receiverUid != request.auth.uid`.
11. **Terminal state override**: Updating a connection request whose `existing().status == 'accepted'` back to `'pending'`.
12. **Immutable field tampering on update**: Changing `ownerId`, `createdAt`, or `senderCompanyId` during an update.
