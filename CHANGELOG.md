# Changelog

All notable changes to `@medialane/sdk` are documented here.

## [0.268.0] — 2027-01-02

### Removed

- `requestAccountLink`, `answerAccountLink`, `prepareAccountLink`, `finishAccountLink`, `walletApp`, `otherWalletApps`, `client.account.linkWallet`, `client.account.signInNonce`, and `loadLink`, `saveLink` and `clearLink` on the owner store. The allowlist no longer forwards `users/me/wallet/link`.
- `parsePassportCode`, and the `query` filter of `client.passports.list`.

## [0.267.0] — 2027-01-02

### Added

- `nft-passport` service: soulbound passports over any NFT collections, completed by holding a number of their NFTs. Its factory is `STARKNET_PASSPORT_FACTORY_CONTRACT`, deployed at `STARKNET_PASSPORT_FACTORY_START_BLOCK`.
- `passportCalls`, `readPassport`, `passportProgress`, `passportIsComplete`, `passportHeld`, `readPassportCollection` and `PASSPORT_MAX_COLLECTIONS`. Check `passportIsComplete` before granting anything.
- `parsePassportCode(text)`: the address in the code a person shows to receive an NFT at an event.
- `create-collection` accepts `collections` and `goal` for `nft-passport`, and a `passport-manage` intent mints, burns and adds a collection.
- `passportHref(contract)`: a passport's page, the same path in every app.
- `client.passports`: passports, searched by name or creator, and who has one. The apps' allowlist forwards its routes.
- `readAssetOrigin` reports the `passport` family.
- `requestAccountLink`, `answerAccountLink`, `prepareAccountLink` and `finishAccountLink`: bring a wallet from one Medialane app into another. The app that holds the wallet accepts a request only from the window that opened it, and only from the origins it lists.
- `walletApp(id)` and `otherWalletApps(self)`: the Medialane apps that can share a wallet, with their addresses. Every app reads this one list.
- `client.account.linkWallet` and `signInNonce`, and `loadLink`, `saveLink` and `clearLink` on the owner store. `MEDIA_WALLET_ALLOW` forwards `users/me/wallet/link`.

## [0.266.0] — 2026-12-30

### Added

- `verifyPrivatePayment(provider, { pool, token, recipient, proof })` reads one private STRK20 payment from a proof the payer shares, and returns its amount and date, or null when the proof shows no payment to that recipient. It throws when the chain can't be read. The caller must still check that the person asking controls `proof.sender`, and never log or store the channel key.
- `subscriptionEndsAt(payments, { price, periodDays })`: when a subscription ends. An early renewal adds to the time left.
- `subscriptionAccessTypedData({ subscriptionId, expiresAt })`: what a subscriber signs to open the content.
- `canReceivePrivately(provider, pool, address)`: whether an address is registered with the pool.
- `client.subscriptions` and its request schemas, for private subscriptions. The apps' allowlist forwards its routes, and visitors can see a subscription and open its content without an account.
- `STRK20_POOL_ADDRESS`.

## [0.265.0] — 2026-12-30

### Changed

- `deposits.requestBrl()` takes only `centavos` and always returns a `pixCode`.

### Removed

- `BoletoPayer`.

## [0.264.0] — 2026-12-30

### Changed

- `deposits.brlFee()` and `deposits.requestBrl()` replace `credits.brlPrice()` and `credits.order()`.

## [0.263.0] — 2026-12-29

### Added

- `MEDIA_WALLET_ALLOW`: the routes the shared Media Wallet screens call.

### Changed

- The `credits` routes move from `BASE_APP_ALLOW` to `MEDIA_WALLET_ALLOW`.

## [0.262.0] — 2026-12-28

### Added

- `credits.brlPrice()` and `credits.order()`.

## [0.261.0] — 2026-12-28

### Added

- `SelfFundConsentHandler` receives the reason the network fee is not covered, as its second argument.

## [0.260.0] — 2026-12-27

### Added

- `client.createIntent` builds these kinds and sends the build for the backend to compare: sponsorship kinds, `create-collection`, `create-tier`, `mint`, `drop-claim`, `drop-manage`, `pop-claim`, `pop-burn`, `pop-manage`, `create-coin`, `launch-coin` and `comment`. Their request schemas accept `built`.
- `mintSchema.service` names the service a mint belongs to. A mint that names it is built by the client; one that doesn't is built by the backend, as before. So are a collection without `baseUri` and a POP credential issued to an email.
- `canBuildRequest(kind, params)` tells whether the client can build a request.
- `IntentParamsError`, thrown with the reason when a request can't become a transaction.

### Changed

- `IntentReaders` has new readers: `nextEditionId`, `dropOf`, `sponsorshipBidPayment` and `sponsorshipProposalPayment`.
- `validateCoinName` and `validateCoinSymbol` refuse accents and emoji, which the coin contract can't store.

## [0.259.0] — 2026-12-21

### Added

- `NFTCommentsABI`, the ABI of the on-chain comments contract, exported from `@medialane/sdk/starknet` with the other contract ABIs.

### Removed

- Reward badges: the `ApiRewardsBadge` type, `ApiUserRewards.badges` and `ApiRewardsConfig.badges`. The rewards API no longer serves badges.
- Reward point history: `rewards.events()` and the `ApiPointEvent` type, with the `rewards/:address/events` route in the app allowlist. XP is read from Medialane contracts on-chain and no per-action history is kept.

## [0.258.0] — 2026-12-18

### Changed

- `readAssetArrival` reads newest blocks first: a window of 100,000 blocks from the chain head, then windows twice as large going back to the family's first block, stopping at the first window that holds a transfer to the holder. A node's cost grows with the blocks it scans, so a recent arrival takes one read instead of a scan from the family's first block (about 3 s instead of about 70 s on mainnet).

## [0.257.0] — 2026-12-17

### Added

- `readAssetOrigin(provider, contract, tokenId)` reads an asset's family, standard, creator or issuer, creation time, collection name and symbol, ticket or membership window and sponsorship license from the chain. The family is detected from the contract's class hash. A view the contract refuses (RPC 20, 21, 40) reads as null; a call the node cannot answer throws.
- `readAssetArrival(provider, contract, tokenId, holder)` reads the latest transfer to a holder from the token's events: sender, operator (ERC-1155), time and whether it was a mint.
- `client.chainReads.assetOrigin(contract, tokenId, { holder })` and `client.chainReads.assetOrigins(ids)` (requests of 20 ids); `assetOriginSchema`, `assetArrivalSchema`.
- `BASE_APP_ALLOW` allows `GET assets/{contract}/{tokenId}/origin` and `GET assets/origins`, and `isPublicAppRoute` treats both as public reads.

## [0.256.0] — 2026-12-16

### Changed

- `popManageSchema.recipient` accepts an email as well as a Starknet address.

## [0.255.0] — 2026-12-16

### Changed

- The app gateway passes only the response headers browsers need (`content-type`, `cache-control`, `etag`, `last-modified`, `location`, `retry-after`, `x-request-id`). Internal headers such as `X-Credits-Remaining` stay on the server.

## [0.254.0] — 2026-12-15

### Added

- `RunReport.recipients`: each recipient of a finished run with `status` `"DELIVERED"` or `"NOT_DELIVERED"` (`RecipientStatus`).

### Changed

- `business.registerProvisioning` returns `{ chain, ready: true }`; `ApiBusinessProvisioning` no longer has `walletAddress`.
- Preparing a run recipient (`registerGuest`, and `registerWallet` on the ticketing and certificate emission clients) returns `PreparedRecipient` `{ recipient, ready: true }` in place of `walletAddress`.
- A run's `progress.wallets` shows `"READY"` for each recipient whose wallet is prepared, in place of the address.

## [0.253.0] — 2026-12-15

### Added

- `RunReport`: the final state of a launchpad run, with `refunded` and `finishedAt`. The confirm that finishes a run returns it in `ConfirmResult.report`, and `cancel` returns it.

### Changed

- A run is deleted when it finishes, so `RunStatus` is `"DRAFT" | "PAID" | "RUNNING"`. `COMPLETED` and `CANCELLED` appear only on a `RunReport`; `FAILED` is removed.
- `confirmBatch` on the data tokenization client returns `report` like the other confirms.

## [0.252.0] — 2026-12-14

### Removed

- `createImageProxyHandler`, `readBodyWithCap`, `ImageProxyConfig` and `CappedBody` from `@medialane/sdk/server`. Images load from their own URL.
- `ALLOWED_IMAGE_CONTENT_TYPES`, `MAX_IMAGE_REDIRECTS` and `MAX_IMAGE_PROXY_BYTES`. `isPrivateHost`, `validateUrl` and `isPrivateOrInsecureUrl` stay.

## [0.251.0] — 2026-12-12

### Removed

- `metadata.resolve` and the `metadata/resolve` route from the public app routes and the app allowlist. The backend no longer fetches metadata links on request; a drop's files are read from IPFS.

## [0.250.0] — 2026-12-03

### Changed

- `OwnerStore.save` deletes everything the browser kept about other wallets: older copies under `<storeKey>:<address>`, and a pending recovery or replacement for a different wallet. An unfinished step for the saved wallet is kept.

## [0.249.0] — 2026-12-03

### Changed

- `OwnerStore.save` replaces the stored key and no longer keeps a copy of the previous wallet's key under `<storeKey>:<address>`. Copies saved by earlier versions are left as they are.

## [0.248.0] — 2026-12-02

### Removed

- `chainReads.ipNftTokenData`, `ApiIpNftTokenData`, `ipNftTokenDataSchema` and the `ipnft` gateway route.

## [0.247.0] — 2026-12-02

### Removed

- `collections.requestAdd` and the `collections/add-request` gateway route. Requests to add a collection use `account.contactSupport`.

## [0.246.0] — 2026-12-02

### Added

- `collections.requestAdd(contractAddress)` posts to `/v1/collections/add-request` and returns `{ status: "INDEXED" | "REQUESTED" }`. App gateways allow the route.

### Removed

- `collections.claim` and `collections.requestClaim`, and the `collections/claim` and `collections/claim/request` gateway routes. `collections.requestAdd` replaces them.

## [0.245.0] — 2026-12-01

### Changed

- The `creator-coin` service displays as "Coin".

## [0.244.0] — 2026-11-30

### Added

- `BASE_APP_ALLOW`, `PUBLIC_CACHEABLE_GETS` and `extendAllow`: the routes every app's proxy forwards and the public reads the edge may cache. Apps add only their own routes.

### Changed

- `AppGatewayConfig.cacheableGets` accepts a readonly list.

## [0.243.0] — 2026-11-30

### Changed

- `resolveConfig` and `resolveFeeConfig` validate without zod, so the browser bundle of `@medialane/sdk` and `@medialane/sdk/starknet` no longer carries zod. Invalid values still throw at construction.
- `intentPath`/`INTENT_KINDS` and `dropStateToWire`/`dropStateFromWire` live in zod-free modules (`contract/intent-kinds`, `contract/drop-state`), still exported from the same places, so the API client no longer pulls the contract schemas into the browser.

### Removed

- `MedialaneConfigSchema` and `FeeConfigSchema`. `MedialaneConfig` and `FeeConfig` are plain interfaces with the same fields.

## [0.242.0] — 2026-11-29

### Added

- `tokenSchema.service` (optional): the service of the token's collection, so apps can tell certificates and other kinds apart without loading the collection.

## [0.241.0] — 2026-11-28

### Changed

- `deploySponsored` takes `backendUrl`, signs a fresh nonce with the new wallet's key and sends it as `proof` with the deploy.
- `signRecoveryKeyProof` signs the sign-in message built by the SDK.

### Added

- `siwsTypedData`: the sign-in message.

### Removed

- `account.registerUser`, `RegisteredUser` and the `users/register` public route.

## [0.240.0] — 2026-11-28

### Changed

- `createImageProxyHandler` config is optional.

### Removed

- `createImageProxyHandler` `backend` option. Images are fetched from their own URL with no app credentials.
- `media/:chain/:contract/:tokenId/image` from the public app routes.

## [0.239.0] — 2026-11-26

### Added

- `cosignedSelfFundedExecutor`: pays for a transaction from the wallet when it needs the backend to co-sign. Uses `POST {proxyUrl}/cosign`.
- `CREDITS_EXHAUSTED` message.
- `SponsoredExecuteResult` carries the failure `code` when sponsorship is unavailable.

### Fixed

- `sponsoredExecutor` offers self-payment to wallets with a guardian or several owners when sponsorship is unavailable.

### Removed

- `GUARDIAN_WALLET_BUSY`.

## [0.238.0] — 2026-11-21

### Added

- `WalletRecovery.securityPeriod`: seconds the wallet contract waits before a started recovery can complete, or `null` when recovery is off.

## [0.237.0] — 2026-11-21

### Added

- `purchaseCost(order, quantity, feeConfig)` and `MedialaneClient.purchaseCost(order, quantity)`: what buying from a listing spends (`gross`, `fee`, `total`, `feeBps`), with the same price and platform fee the fulfill intent builds. Quantity counts only for ERC-1155 listings.
- `insufficient_balance` sponsorship failure code: the transaction would fail because the account's balance doesn't cover it.

## [0.236.0] — 2026-11-20

### Added

- `IPFS_PUBLIC_GATEWAYS`: public IPFS gateways that serve any CID, in the order to try them.

## [0.235.0] — 2026-11-19

### Added

- `network_unavailable` failure code: a sponsored request that fails because the network could not be read is never offered as a pay-from-wallet fallback.

## [0.234.0] — 2026-11-17

### Added

- `archive-nft` intent: `client.createIntent("archive-nft", { owner, collectionId, tokenId })` builds the registry `archive` call, so it is recorded as an intent and can be sponsored like a transfer.

## [0.233.0] — 2026-11-16

### Added

- `ApiToken.isArchived`: whether the token has been permanently archived. Tokens from servers that do not send it read as not archived.

## [0.232.0] — 2026-11-15

### Removed

- `ApiCollection.claimedBy`: who owns a collection is read from the chain.

## [0.231.0] — 2026-11-14

### Removed

- `Software`, `Patents` and `Custom` from the `IPType` union.

## [0.230.0] — 2026-11-14

### Changed

- `client.accounts.list` takes `ipType` and returns each account's most recently received visible asset (`image`, `ipType`) in place of the collection and asset counts.

## [0.229.0] — 2026-11-14

### Added

- `client.accounts.list`: the onchain accounts directory, with each account's collection and asset counts.

### Removed

- `client.creators.list` and `ApiCreatorListResult`: the directory of accounts replaces the list of creators that registered a name.
- `ApiCreatorProfile.collectionImage`.

## [0.228.0] — 2026-11-13

### Added

- `SESSION_ERROR_CODES`: the codes the backend uses when a session has ended, shared with the app session handler.
- `createAppSessionHandler` option `requireEmail`: a session without an email is treated as a visitor and the cookie is kept.

### Changed

- Account session tokens no longer carry an expiry field. Their lifetime is counted from the issue time, and tokens that still carry the field keep working.

## [0.227.0] — 2026-11-13

### Changed

- Account sessions last a year from the day they were issued, and the sign-in cookie uses the same lifetime. Sessions already issued last a year too.
- `issueAccountSessionToken` no longer takes a lifetime.
- The app session handler signs a visitor out only when the backend says the session is not signed in or the account is not active. Any other refusal keeps the cookie.

## [0.226.0] — 2026-11-11

### Added

- `account.recoverWalletWithKey`: makes the wallet a recovery key opens the account's wallet.
- `signRecoveryKeyProof`: signs the wallet sign-in message with a recovery key.

## [0.225.0] — 2026-11-09

### Added

- `isFeatured` in the orders list query: only orders for assets in featured collections.

## [0.224.0] — 2026-11-09

### Added

- `markets` in `ApiPlatformStats`: the number of active listings and offers.

## [0.223.0] — 2026-11-08

### Added

- `genesis-mint` builder: `createIntent("genesis-mint", …)` builds the mint locally and sends the build for the backend to check. `genesisMintSchema` accepts an optional `built`.
- `GenesisMintIntentParams`.

## [0.222.0] — 2026-11-08

### Added

- `swapCallsWithinBounds(request, calls)`: true when a swap route only approves the sell token to the swap exchange, for exactly the amount sold or the maximum sold, with an optional closing reset to zero. It must also swap on that exchange, for the requested tokens and the exact amount sold (`multi_route_swap`) or bought (`swap_exact_token_to`), pay the taker, and charge no integrator fee.
- `swapExchange` in the Starknet coordinates: avnu's Exchange contract.

### Changed

- `createIntent("swap", …)` checks the route the backend returns with `swapCallsWithinBounds`, and refuses one out of bounds with `ACTION_PROBLEM` before anything is signed.

## [0.221.0] — 2026-11-08

### Added

- `transfer-token`, `transfer-nft`, `transfer-collection-ownership` and `funding-transfer` builders. `createIntent` builds these intents locally and sends the build for the backend to check. A funding transfer goes to `feeConfig.fundAddress`, the platform fund by default.
- The transfer-token, transfer-nft, transfer-collection-ownership and funding-transfer request schemas accept an optional `built`.

## [0.220.0] — 2026-11-08

### Added

- `fulfill` builder: `buildIntent("fulfill", …)` builds the approve, `fulfill_order` and, for a listing, the platform fee call. `MedialaneClient.createIntent("fulfill", …)` builds a purchase locally.
- `MedialaneClient.createCheckout(params)` (and `createCheckout(sources, params)`) builds each item locally, sends it with its build, and returns each successful item with its own calls.
- `fulfillSchema` and checkout items accept an optional `built`.
- `feeFundAddress` in the Starknet coordinates: the platform fee fund.

### Changed

- **Fees are off by default.** `feeConfig.enabled` now defaults to `false`; with `enabled: true` and no `fundAddress`, fees go to `feeFundAddress`. A caller that relied on fees being on by default must set `enabled: true`.

## [0.219.0] — 2026-11-06

### Fixed

- `executeIntent` populates a locally built order's calls with the signature the account stored for it, so the calls match what the account prepares for wallets whose signature is extended.

### Changed

- One message, `ACTION_PROBLEM` ("We had a problem with this action. If this error persists please contact our support."), replaces "This action couldn't be prepared. Please try again." wherever prepared calls do not match.

## [0.218.0] — 2026-11-05

### Added

- `builtIntentSchema`: an intent's calls and, for orders, typed data. Listing, offer, cancel and counter-offer requests accept it as an optional `built` field, so a client can send the intent it built itself for the backend to check.
- `MedialaneClient.createIntent(kind, params)` (and `createIntent(sources, kind, params)`). For `listing`, `offer`, `cancel` and `counter-offer` it builds the intent itself: it chooses a salt and a start time (`ORDER_START_DELAY_SECONDS`, 30 s ahead) unless given, reads the counter, royalty cap and stored order, builds, and sends the build as `built`. It returns the intent with the local typed data and calls, and the build in `local`. Other kinds are created as with `api.intents.create`. An `intent_mismatch` answer becomes a `UserFacingError`.
- `executeIntent` signs and executes an intent's own build when it has one: the typed data it built, and `register_order` / `cancel_order` calls populated locally with `populateSignedCalls(kind, built, signature)`.
- `createIntentReaders({ provider, orders, config })`: the SDK's `IntentReaders`, reading the chain and the orders API.

### Changed

- `IntentReaders.orderOf` returns `IntentOrder` (an order's `offer` and `consideration`), the part of an order the builders read.

## [0.217.0] — 2026-11-05

### Added

- `buildIntent(kind, params, inputs, config)` builds an intent's calls and, for orders, its typed data. `resolveIntentInputs(kind, params, readers)` reads what a build needs through `IntentReaders` (`counterOf`, `royaltyCapOf`, `orderOf`). `canBuildIntent(kind)` tells which kinds have a builder: `listing`, `offer`, `cancel` and `counter-offer`.
- `typedDataMatches(a, b)` compares typed data field by field, felts by value.
- `ORDER_START_WINDOW_SECONDS` (300): how far ahead an order's start time may be set.
- Listing and offer requests accept an optional `startTime`; counter-offer requests accept optional `salt` and `startTime`.

### Changed

- `parseAmount` ignores thousands separators (`"1,234.5"`).
- A counter-offer built by `buildIntent` ends `durationSeconds` after its start time.

## [0.216.0] — 2026-11-05

### Changed

- Uses zod 4 (`^4.6.6`). The exported schemas accept the same input and the types derived from them are unchanged.
- URL fields (`backendUrl`, profile URLs) are trimmed, and tabs and newlines inside them removed, before they are checked and returned. A profile URL with surrounding spaces is now accepted in its trimmed form.
- The image proxy gives up on an image that takes longer than `timeoutMs` (default 55 s), including reading its body, and answers 504. `ImageProxyConfig.get` receives an `AbortSignal` as its third argument.

### Fixed

- The image proxy closes an upstream response it rejects (failed status or not an image) instead of leaving it open.

## [0.215.0] — 2026-11-05

### Changed

- `OwnerStore` keeps a replacement wallet and a recovery key in separate slots: `loadReplacement` / `saveReplacement` / `clearReplacement` and `loadRecovery` / `saveRecovery` / `clearRecovery`. A key left in the previous `:pending` slot moves to the matching slot when the store is created.
- `SessionRecoveryDeps` takes `loadRecovery`, `saveRecovery` and `clearRecovery`.
- `completeDeployment` makes a replacement the device's wallet as soon as its sponsored deployment is accepted, and adopts a replacement that is already deployed. `DeploymentDeps.store` takes the replacement slot methods.
- `SponsoredRequest` with `intentIds` also takes the `calls` the intents hold. Only the ids are sent.
- `ImageProxyConfig` takes an optional `get(url, headers)` in place of `resolveHostname` and `fetchImpl`. The default connects only to addresses that are not private, checked when the connection is made.

### Added

- `sameFelt`, `sameCalls`, `typedDataMatchesCalls`, `deploymentIsMediaWallet`, `isMediaWalletSetupCall` and `buildWalletManageCall` in `@medialane/sdk/starknet`.
- `createIndexedDbDeviceKeys(factory?)` in `@medialane/sdk/wallet`.
- `isSafePathSegment` in `@medialane/sdk/server`.

### Fixed

- Sponsored typed data is signed only when it holds exactly the calls being executed; otherwise `executeSponsored` throws `SponsoredCallRejectedError` with code `calls_mismatch`.
- A sponsored wallet deployment is signed only for a Media Wallet deployment at the expected address whose calls are setup calls for that wallet.
- Wallet actions (devices, guardian, escape) run only when the intent holds exactly the call `buildWalletManageCall` builds.
- A device key is reported as saved only after its IndexedDB transaction commits.
- The app gateway refuses path segments that contain `/` or `\`.

### Removed

- `loadPending`, `savePending` and `clearPending`.
- `createImageProxyHandler`, `readBodyWithCap`, `ImageProxyConfig` and `CappedBody` from the package root; they are exported from `@medialane/sdk/server`.

## [0.214.0] — 2026-11-04

### Added

- `account.signOutOtherDevices()` ends the account's other sessions. The app gateway renews this device's session cookie on that call.

## [0.213.0] — 2026-11-04

### Added

- `account.contactSupport({ message? })` sends a signed-in account's note to support, with the account email and wallets attached by the platform.

## [0.212.0] — 2026-11-02

### Added

- `readAccountSessionToken(secret, raw)` returns `{ accountId, issuedAt }` for a valid account session token (`issuedAt` in seconds). `verifyAccountSessionToken` uses it and is unchanged.

## [0.211.0] — 2026-10-30

### Changed

- `completeDeployment` takes `{ replace: true }` (was `forceNew`) to replace the wallet. A replacement stays pending until it is deployed, then becomes the device's wallet, and an unfinished one is resumed.
- The sponsored deploy sends the replace request. A refusal from the account throws `SponsoredDeployError` with its `status` and `code` and is not retried at the user's cost; `isAccountRefusal` tells it apart.
- `DeploymentDeps.store` needs `loadPending`, `savePending` and `clearPending`.

## [0.210.0] — 2026-10-29

### Removed

- `portal.spend()` and the `ApiPortalSpend` / `ApiSpendByAction` types; the backend no longer serves `GET /v1/portal/credits/spend`.

## [0.209.0] — 2026-10-29

### Changed

- A wallet with a guardian is not offered to pay its own fee when sponsorship is unavailable; the executor throws a retryable `UserFacingError` instead (`GUARDIAN_WALLET_BUSY`). `SponsoredDeps.guardians` can supply the guardian lookup.

## [0.208.0] — 2026-10-28

### Added

- `startSessionRecovery`, `finishSessionRecovery` and `turnOnRecovery` recover a wallet on a new browser through its guardian, and turn recovery on.
- `account.walletRecovery()`, `account.startWalletRecovery()` and `account.completeWalletRecovery()` call the recovery routes.
- The owner store keeps a pending recovery key apart from the wallet: `loadPending`, `savePending` and `clearPending`.

## [0.207.0] — 2026-10-28

### Added

- `createdCollectionAddress(provider, registry, collectionId)` reads the contract address of a collection just created in the registry, straight from the chain.

## [0.206.0] — 2026-10-27

### Changed

- `UserFacingError` has `retryable`, true unless set otherwise.
- `SponsoredCallRejectedError` is not retryable and carries `code`, `detail`, `status`, `stage` and `requestId`.
- `MedialaneApiError` carries `requestId`, the `X-Request-Id` of the response.
- A declined fee prompt throws `UserFacingError`.
- Run request errors use the server's reason, or the response status.

## [0.205.0] — 2026-10-25

### Added

- A token's `metadata.externalUrl`: the `external_url` of its metadata file, or `null`.

## [0.204.0] — 2026-10-25

### Removed

- `buildAssetMetadata` no longer writes a `Registration` trait or accepts `registrationDate`. The time of a mint is its block timestamp, not a claim in the metadata.

## [0.203.0] — 2026-10-24

### Removed

- `FIELD_LIMITS`, `UPLOAD_LIMITS`, `acceptFor` and `uploadError`. The SDK has no limits on names, symbols, descriptions or file types. `uploadSizeError`, `formatFileSize` and `MAX_UPLOAD_BYTES` stay.

## [0.202.0] — 2026-10-24

### Added

- `createdCollectionFromReceipt(receipt, registry)`: reads the id of the collection a registry created from a transaction receipt.

## [0.201.0] — 2026-10-24

### Added

- `FIELD_LIMITS`: the standard maximum lengths for names (255), symbols (10) and descriptions (2000).

## [0.200.0] — 2026-10-23

### Changed

- `ApiToken`, `ApiCollection`, `ApiTokenMetadata` and `IpAttribute` come from the response schemas the API is tested against, so they describe what the API sends:
  - `ApiToken.standard` can be `null` and is never `"UNKNOWN"`.
  - `ApiTokenMetadata` has `commercialUse` as a boolean or `null`, and no longer lists `derivatives`, `attribution`, `territory`, `aiPolicy`, `royalty` or `registration`; those terms are in `attributes`.
  - `ApiCollection` has no `isKnown`, has `attributes`, and its `profile` holds the six fields the API sends (use `collections.findProfile` for the full profile).
  - An attribute value is a string, number or boolean.
- `getDerivativesTerm` accepts attributes with any of those value types.

### Removed

- The error codes `NETWORK_NOT_SUPPORTED`, `APPROVAL_FAILED` and `TRANSACTION_FAILED`, which nothing produced.

## [0.199.0] — 2026-10-23

This release removes the flat `ApiClient` methods, the service classes and several duplicate names. Pin the exact version and move the calls in the same change; the lists below say what each one becomes.

### Added

- `client.api` is grouped by domain: `orders`, `tokens`, `collections`, `activity`, `search`, `intents`, `metadata`, `creators`, `account`, `portal` (with `portal.funding`), `business`, `remix`, `coins`, `drops`, `sponsorship`, `rewards`, `platform`, `chainReads`.
- In the domain methods a single resource is returned as itself and a list as `{ data, meta }`. `get` throws when the resource is missing and `find` returns `null`.
- `client.api.withBearer(token)` returns a client that sends the bearer token on every request; the token can be a function.
- `client.api.intents.create(kind, params)`, typed by kind. `INTENT_KINDS`, `IntentKind` and `intentPath` are in `@medialane/sdk/contract`. `intents.checkout(params)` prepares several purchases.
- `@medialane/sdk/contract`: schemas for the on-chain read responses (drop state, tier, IP NFT token data, POP claim info, creator coin guarantees) and the API error body, plus `dropStateToWire` and `dropStateFromWire`.
- `@medialane/sdk/server` and `@medialane/sdk/wallet` entry points.
- `MedialaneApiError.serverCode`: the machine code the API sent in the response body, when there is one.
- `MedialaneError` is exported from the package root. `MedialaneApiError` extends it.
- `ticketCalls`, `clubCalls`, `sponsorshipCalls`, `editionCalls`, `popFactoryCalls`, `populateCall`, `buildDropClaimCalls` and `isCreatorCoin` in `@medialane/sdk/starknet`: the calls the removed service classes sent, as plain functions.
- `FetchLike`, `IntentClient`, `FundingTransferApi`.
- `bun run typecheck` also checks the test files.

### Changed

- `new ApiClient({ baseUrl, apiKey, bearer, retry, chain, fetch })` is the only constructor form.
- `executeIntent`, `executeIntents`, `confirmIntentBestEffort` and `syncTransactionBestEffort` take an `IntentClient`: `api.intents` with `submitSignature`, `confirm` and `syncTransaction`, and a provider.
- `claimSessionWallet` takes `{ account }` (`client.api`) and calls `account.setupWalletKey`.
- `fundingApiFor(client)` returns `client.api.portal.funding`, and `fundWithChainTransfer` takes its `create`, `challenge`, `authorize`, `submit` and `cancel`, which return the resource itself.
- A 404 error code names the resource when the path does: `ORDER_NOT_FOUND`, `TOKEN_NOT_FOUND`, `COLLECTION_NOT_FOUND`, `INTENT_NOT_FOUND`. Any other 404 is `NOT_FOUND` (it was `TOKEN_NOT_FOUND`).
- `MedialaneClient` has `api`, `chain` and `provider`. Without `backendUrl`, `client.api` calls reject with "backendUrl not configured".
- `StarknetCoordinates` fields are required.
- `PasskeyCancelledError`, `PasskeyUnsupportedError` and `DeviceKeyMissingError` are defined in a module that loads no chain library, so `@medialane/sdk` no longer loads `starknet`.
- A query value with a space is sent with `+` instead of `%20`.

### Removed

- The flat `ApiClient` methods. Each one is now a domain method, for example `getOrders` is `orders.list`, `getToken` is `tokens.get`, `createMintIntent` is `intents.create("mint", params)`, `getMe` is `portal.me`, `checkEmail` is `account.emailExists` (a boolean), `getDrop` is `drops.find`. The `siwsToken` argument of those methods is `withBearer(token)`.
- `PopService`, `DropService`, `TicketService`, `ClubService`, `SponsorshipService`, `ERC1155CollectionService`, `CreatorCoinService` and `MedialaneClient.services`. Use the call builders above.
- `marketplaceContract` and `collectionContract` in the config and in the resolved config. Use `marketplace721Contract` and `collection721Contract`. `MedialaneClient.marketplaceContract` is removed.
- `resolveAppFeeConfig`, `FeeEnv` and `FeeConfigSchema` from the package root.
- The constants `STARKNET_COLLECTION_1155_CLASS_HASH`, `STARKNET_COLLECTION_1155_FACTORY_CLASS_HASH`, `STARKNET_COLLECTION_1155_START_BLOCK`, `STARKNET_COLLECTION_721_START_BLOCK`, `STARKNET_CREATOR_COIN_CLASS_HASH`, `STARKNET_CREATOR_COIN_EKUBO_LAUNCHER`, `STARKNET_CREATOR_COIN_FACTORY_CLASS_HASH`, `STARKNET_CREATOR_COIN_START_BLOCK`, `STARKNET_DROP_COLLECTION_CLASS_HASH`, `STARKNET_EKUBO_CORE`, `STARKNET_IPCOLLECTION_CLASS_HASH`, `STARKNET_IPNFT_CLASS_HASH`, `STARKNET_IP_CLUB_COLLECTION_CLASS_HASH`, `STARKNET_IP_SPONSORSHIP_CLASS_HASH`, `STARKNET_IP_TICKET_COLLECTION_CLASS_HASH`, `STARKNET_MARKETPLACE_1155_CLASS_HASH`, `STARKNET_MARKETPLACE_1155_START_BLOCK`, `STARKNET_MARKETPLACE_721_CLASS_HASH`, `STARKNET_MARKETPLACE_721_START_BLOCK`, `STARKNET_POP_COLLECTION_CLASS_HASH`. The values are in `getCoordinates("STARKNET")` and `getService(id).onchain`.

## [0.198.0] — 2026-10-23

### Added

- `accountPageUrl(address)`: the account page link, `https://www.medialane.io/account/<address>`.

### Changed

- A collection's default `external_link` is the account page on `www.medialane.io`.

## [0.197.0] — 2026-10-23

### Changed

- A passkey that returns no PRF secret, at creation or on the follow-up read, no longer stops wallet setup. The owner key is sealed with a non-extractable key held by the browser (`SealedOwner.lock: "device"`), and unlocking asks for the passkey. Wallets sealed with PRF unlock as before.
- Removed the PRF capability pre-check (`PasskeyConfig.clientCapabilities`) and the removal signal for rejected passkeys (`PasskeyConfig.signalUnknownCredential`).

### Added

- `PasskeyConfig.deviceKeys`, `indexedDbDeviceKeys`, `DeviceKeyStore`, `DeviceKeyMissingError`.

## [0.196.0] — 2026-10-23

### Fixed

- Registration reads the PRF secret once after creating a passkey that did not return it, also when the browser reported PRF as not enabled at creation (restores the behaviour before 0.162.0).

## [0.195.0] — 2026-10-23

### Fixed

- Passkey registration asks for the device's own authenticator (`authenticatorAttachment: "platform"`), so the passkey is saved where it can return the PRF secret that seals the wallet key.

## [0.194.0] — 2026-10-23

### Added

- `@medialane/sdk/contract`: the request schemas of the intent, order list, collection and creator profile, emission, business provisioning and report routes; the page and limit query schema; and response schemas for orders, tokens and collections. Starknet-shaped schemas are under the `starknet` namespace.

### Changed

- The request types for intents, the order list, collection profile updates, emission and business provisioning are derived from those schemas, so the client and the API check the same rules.
- `tokenStandard` on offer, fulfill and cancel intents is `"ERC721" | "ERC1155"`, the two values the API accepts.
- `ApiOrder` is derived from its response schema; its shape is unchanged.

## [0.193.0] — 2026-10-22

### Fixed

- The image proxy fetches `/media/<chain>/<contract>/<id>/image` links from the configured backend with the app's credentials, whatever host the link names.

## [0.192.0] — 2026-10-22

### Added

- `uploadError(file, kind)`: checks the file type (by MIME type, or by extension when the browser gives none), then the size.
- `acceptFor(kind)`: the `<input accept>` value for a kind.
- `UploadLimit.extensions`.

### Changed

- `image` uploads accept AVIF.

## [0.191.0] — 2026-10-22

### Changed

- One upload size for every kind: `MAX_UPLOAD_BYTES` (90 MB), the largest upload Pinata's SDK sends in a single request. `uploadSizeError` checks against it.
- `UPLOAD_LIMITS` holds the accepted MIME types per kind only; `UploadLimit` no longer has `maxBytes`.

## [0.190.0] — 2026-10-21

### Changed

- `buildAssetMetadata` keeps every template trait, whatever the length of its name or value.

## [0.189.0] — 2026-10-21

### Added

- `ImageProxyConfig.backend` (`appId`, `backendUrl`, `apiKey`, `appSecret`): images on the backend's origin are fetched with the app's credentials; other hosts and redirects away from the backend get none.
- App route `media/:chain/:contract/:tokenId/image` is public.

## [0.187.0] — 2026-10-20

### Added

- `profileHref({ username, address })` — `/creator/<username>` when a username is set, else `/account/<address>`, else `/creators`.

## [0.186.0] — 2026-10-20

### Removed

- `ApiClient.getTokenOwners` and the app route `tokens/:contract/:tokenId/owners`.

## [0.185.0] — 2026-10-20

### Added

- `ApiClient.getTokenOwners(contract, tokenId, page, limit)` → `ApiTokenBalance[]` with `meta.total`; app route `tokens/:contract/:tokenId/owners`.

## [0.184.0] — 2026-10-19

### Added

- `ApiClient.getTokenBalance(contract, tokenId, owner)` → `ApiTokenBalance`.
- `ApiToken.holderCount`, `ApiToken.supply`.

## [0.183.0] — 2026-10-19

### Added

- `UPLOAD_LIMITS`: the accepted MIME types and maximum size for each upload kind (`image` 50 MB, `document` 20 MB, `media` 100 MB). Types `UploadKind`, `UploadLimit`.
- `uploadSizeError(file, kind?)`: a message for a file over its kind's limit, or `null`.
- `formatFileSize(bytes)`.

### Changed

- `syncTransactionBestEffort` asks the backend again every 2 seconds while it answers 404 or `pending: true`, up to 20 seconds by default. It takes an optional `retryMs`.

## [0.182.0] — 2026-10-16

### Added

- `MedialaneClient.provider`: an `RpcProvider` at `${backendUrl}/v1/rpc` that sends the client's API key. Throws when `backendUrl` is not configured.
- `createChainProvider(backendUrl, apiKey?)`.
- `erc20Balance(provider, token, holder)`: reads `balanceOf`, falling back to `balance_of`.

### Changed

- `executeIntent(signer, client, intent, opts?)` and `executeIntents(signer, client, intents, opts?)` no longer take a provider; they read receipts through `client.provider`.
- `StarknetVenue.getOrderDetails` reads through the venue's `provider`.
- `DropService.claim` reads the drop through `account.provider`; the constructor no longer takes a reader.

### Removed

- `rpcUrl` from `MedialaneConfig` and `ResolvedConfig`, the `MedialaneClient.rpcUrl` getter, the built-in Starknet RPC URL, and `rpcUrl` from the chain coordinate types.
- `getOrderDetails`, `getCounter`, `getOrderDetails1155` and `getCounter1155`.
- Chain reads on the services: `club.isMember`, `isMemberOf`, `getMembership`; `ticket.isValid`, `getTicketCount`, `getTicket`; `sponsorship.getOffer`, `getBid`, `getProposal`, `getLastOfferId`, `getLastProposalId`, `getLastLicenseId`, `royaltyInfo`; `creatorCoin.getGuarantees`. The API client has these reads (`getClubMembership`, `getTicket`, `getTicketCount`, `getSponsorshipOffer`, `getSponsorshipProposal`, `getSponsorshipBids`, `getCoinGuarantees`).
- `createFailoverFetch`, `isTransientRpcError`, `isPolicyRefusal`, `POLICY_REFUSAL_CODES` and the `FailoverFetchOptions` type.

## [0.181.0] — 2026-10-14

### Added

- `apiKeyConfirmationTypedData` (`@medialane/sdk/starknet`): the message an account's wallet signs to approve one API key change. Types `ApiKeyAction`, `ApiKeyConfirmation`, `ApiKeyConfirmationInput`.

### Changed

- `createApiKey(input, confirmation)` and `deleteApiKey(id, confirmation)` send the wallet's confirmation in the body.
- Portal methods (`getMe`, `getApiKeys`, credits and funding) no longer take a wallet token; the account comes from the session.
- `createLaunchpadRunsClient` no longer takes `getToken`; `authorizedFetch` is now `fetch`.
- `fundingApiFor(client)` no longer takes a wallet token.

### Removed

- `x-fresh-signature`, and `TokenSource`.

### Fixed

- `createAppGateway` always removes `token` from wallet sign-in responses.

## [0.180.0] — 2026-10-14

### Changed

- `createApiKey` and `deleteApiKey` take a required `freshSignature` (a recent wallet sign-in token) and send it as `x-fresh-signature`, which app gateways forward.

## [0.179.0] — 2026-10-14

### Fixed

- `createAppGateway`: a wallet sign-in response without an `accountToken` is returned unchanged, so a signature-only request receives its `token`. A response with an `accountToken` still sets the session cookie and drops both tokens from the body.

## [0.178.0] — 2026-10-14

### Added

- `appSecret` on `createAppGateway` and `createAppSessionHandler`: sent to the backend as `x-app-secret`. An `x-app-secret` header from the browser is dropped.

## [0.177.0] — 2026-10-13

### Changed

- `completeDeployment` ends once the wallet is deployed and returns `{ sealed }`; it no longer signs in with the wallet. The `signing-in` step is removed.

## [0.176.0] — 2026-10-13

### Added

- `buildCollectionMetadata`: collection metadata with `name`, `description`, `image` and `external_link`; `external_link` defaults to the owner's account page.

## [0.175.0] — 2026-10-12

### Changed

- `users/register` is a public app route.

## [0.174.0] — 2026-10-12

### Added

- `getDropState(contract)`: a drop's terms and supply, read by the backend from chain.
- `drops/:contract/state` is a public app route.

## [0.173.0] — 2026-10-12

### Added

- `createAppGateway` and `createAppSessionHandler` for app server routes, `ACCOUNT_SESSION_COOKIE`, and `isPublicAppRoute`.
- `signInWithWallet` (`@medialane/sdk/starknet`).
- `getCoinGuarantees`, `getPopClaimInfo` and `getSwapQuote` API methods.

### Removed

- `createRpcProxyHandler` and `createBackendProxyHandler`; use `createAppGateway`.

## [0.172.0] — 2026-10-12

### Changed

- `executeSponsored(config, signer, request)` takes a `SponsoredRequest` — `{ intentIds }` or `{ userAddress }` — instead of `calls` and optional intent ids. Build sends the request; execute sends it with `typedData` and `signature`.
- `sponsoredExecutor` sends a transaction without intent ids straight to the self-pay consent and fallback.

## [0.171.0] — 2026-10-12

### Added

- `ApiClient.getDropFee()` → `ApiDropFee { launchpadBps }`: the platform fee added to a mint, in basis points.

### Changed

- `dropMintCost(price, quantity, feeBps)` and `dropMintState({ …, feeBps })` take the fee in basis points instead of a fee config.
- `dropCalls.claim` throws `RangeError` for a quantity below 1 or above `DROP_MAX_CLAIM_QUANTITY`; `dropCalls.issue` for a quantity below 1.

### Removed

- `getDropMintStatus`, `getDropInfo`, `getDropState` and the types `DropMintStatus`, `ApiDropInfo`, `ApiDropConditions`, `ApiDropState` — their routes no longer exist; use `getDrop`, `getDropMints` and `readDrop`.

## [0.170.0] — 2026-10-11

### Added

- `ApiClient.getDrops({ status, organizer, page, limit })`, `getDrop(contract)`, `getDropMints(contract, { page, limit })`; types `ApiDrop`, `ApiDropMint`, `ApiDropListStatus`.

## [0.169.0] — 2026-10-11

### Changed

- `drop-collection` points at the new drop factory. Anyone can create a drop; sale terms are fixed at creation and payments go straight to the organizer.
- `DropService`: `createDrop({ name, symbol, baseUri, maxSupply, terms, allowlistRoot })`, `claim({ collection, quantity, proof })`, `issue`, `setAllowlistRoot`.
- Drop ABIs are generated from the compiled contracts.
- `createDropClaimIntent` takes `quantity` and `proof`; `createDropManageIntent` actions are `issue` and `set_allowlist_root`; drop creation intents take `terms` and `allowlistRoot`.

### Added

- `dropCalls`, `dropMintCost`, `toDropContractTerms`, `readDrop`, `dropClaimedBy`, `dropMintState`, `dropClaimLinks`, `DROP_MAX_CLAIM_QUANTITY`, `dropHref`, `feeBps`, `feeAmount`, `STARKNET_DROP_FACTORY_START_BLOCK`.

### Removed

- `DropService.adminMint`, `setClaimConditions`, `setAllowlistEnabled`, `addToAllowlist`, `batchAddToAllowlist`, `setPaused`, `withdrawPayments`.
- `ClaimConditions`, `toDropContractConditions`, `createDropAllowlistIntent`, `CreateDropAllowlistIntentParams`.

## [0.168.0] — 2026-10-11

### Added

- `ApiClient` intent methods: `createTransferTokenIntent`, `createTransferNftIntent`, `createTransferCollectionOwnershipIntent`, `createCommentIntent`, `createGenesisMintIntent`, `createPopClaimIntent`, `createPopBurnIntent`, `createDropClaimIntent`, `createDropAllowlistIntent`, `createWalletManageIntent`, `createSwapIntent`, `createFundingTransferIntent`, `createDropManageIntent`, `createPopManageIntent`.
- `VenueSigner.execute(calls, { intentIds })`; `executeSponsored(config, signer, calls, intentIds)` sends intent ids instead of calls when given; `SponsoredExecuteConfig.headers`.
- `createBackendProxyHandler` option `forwardAuthorization`.
- `MediaWalletConfig.walletIntents`.

### Changed

- `executeIntent` and `executeIntents` pass their intent ids to the signer.
- Media Wallet guardian and device operations run through wallet-manage intents.

## [0.167.0] — 2026-10-10

### Added

- `fundWithChainTransfer` option `amount` (in the chosen token), alternative to `amountUsdc`.

## [0.166.0] — 2026-10-10

### Removed

- `ApiClient.getSession()`.
- `adoptSessionWallet` (use `ApiClient.getSessionWallet()`).

## [0.165.0] — 2026-10-10

### Removed

- `ApiClient.upsertMyWallet` option `accountToken`.

## [0.164.0] — 2026-10-10

### Added

- `ApiClient.getSession()`, `ApiSession`.

### Changed

- `ApiClient` methods taking `siwsToken`: the token is optional; without it no `Authorization` header is sent.

## [0.163.0] — 2026-10-10

### Changed

- `completeDeployment`: a stored owner whose address `isDeployed` is not reused; a new owner is created.
- `OwnerStore.save`: a stored owner with a different address is kept under `<storeKey>:<address>`.

## [0.162.1] — 2026-10-10

### Added

- `DeploymentDeps.isDeployedImpl` (optional).

### Changed

- `completeDeployment` calls `isDeployed` for a stored owner.

## [0.162.0] — 2026-10-09

### Added

- `PasskeyConfig.signalUnknownCredential` (optional).

### Changed

- Registration: `prf.enabled === false` -> `PasskeyUnsupportedError("no-prf")` without a follow-up `get`.
- On `no-prf` after registration: `PublicKeyCredential.signalUnknownCredential` for the new credential, when available.

## [0.161.0] — 2026-10-09

### Added

- `PasskeyUnsupportedError` (`reason`), exported from `@medialane/sdk` and `@medialane/sdk/starknet`.
- `PasskeyConfig.clientCapabilities` (optional).

### Changed

- Passkey errors no longer carry display text.
- Registration options no longer set `authenticatorAttachment`.

## [0.160.0] — 2026-10-09

### Added

- `popClaimLinks`, `popClaimLinksCsv`: claim links (and their CSV) for an allowlist.
- `popClaimInfo`: reads a POP collection's allowlist root and claim deadline.
- `popCalls.claim`, `popCalls.issue`, `popCalls.burn`, `popCalls.setAllowlistRoot`: POP collection calls, ready to execute.
- `popClaimState`: what a claim page should show — `claimed`, `closed`, `ended`, `no-link`, `wrong-wallet` or `ready` — before any transaction.

## [0.159.0] — 2026-10-09

### Changed

- `pop-protocol` and `certificate-emission` point at a new POP factory (`0x06af6ffdde310991a40570716dc3681acc7effc610aeb548ea0baa02d4208d5f`, start block 16126169). Anyone can create a collection; the caller is its organizer. Collections are soulbound (ERC-5192) with a Merkle-root allowlist.
- `PopService`: `createCollection({ name, symbol, baseUri, claimEndTime })`, `setAllowlistRoot`, `claim({ collection, proof })`, `issue`, `burn`.
- POP ABIs are generated from the compiled contracts.
- The `pop-protocol` registry entry lists only the factory's `CollectionCreated` event.

### Added

- `buildPopAllowlist`, `verifyPopProof`, `encodePopClaimFragment`, `decodePopClaimFragment`, `popHasClaimed`, `STARKNET_POP_FACTORY_START_BLOCK`.

### Removed

- `PopService.adminMint`, `addToAllowlist`, `batchAddToAllowlist`, `removeFromAllowlist`, `setTokenUri`, `setPaused`.
- `getPopEligibility`, `getPopEligibilityBatch`, `PopClaimStatus`, `PopBatchEligibilityItem`, `PopEventType`, and `eventType` on collection intents.

## [0.158.0] — 2026-10-08

### Added

- Data tokenization runs can mint to an email list: `NextStep` has a `wallets` step, and the runs client has `resolveGuests(id)` and `registerGuest(id, { recipient })`. Executors of data tokenization runs need a `wallets` step handler.

## [0.157.0] — 2026-10-08

### Removed

- `emailVerified` from `ApiUserWallet` and from the `changeMyEmail` result. The API no longer records or returns whether an email was verified; `emailDeadline` is set only for a pending sign-up.

## [0.156.1] — 2026-10-06

### Fixed

- `IPGenesisABI` is the deployed genesis contract's ABI. It declared counter and ownership functions and events that the contract does not have.

## [0.156.0] — 2026-10-06

### Removed

- The admin request signing helpers from `@medialane/sdk/starknet` (`adminRequestDigest`, `signAdminRequest`, `verifyAdminRequestSig`, `buildAdminSessionTypedData`, `sessionKeyHashOf`, `createAdminSessionGrant`, `ADMIN_HEADERS`, `randomNonce`, `encodeAdminHeaders`, `parseAdminHeaders` and their types). The API has no admin-signed routes.

### Fixed

- Shared code is built once instead of into every entry point, so an error thrown from `@medialane/sdk/starknet` is `instanceof MedialaneApiError` imported from `@medialane/sdk`.

### Changed

- Requests without a body no longer send `Content-Type: application/json`.

## [0.155.0] — 2026-10-05

### Removed

- `getWebhooks`, `createWebhook`, `deleteWebhook` and the `ApiWebhookEndpoint`, `ApiWebhookCreated`, `CreateWebhookParams`, `WebhookEventType` and `WebhookStatus` types. The API no longer has webhooks.
- `TenantPlan` and `ApiPortalMe.plan`. The API no longer has a plan.

## [0.154.0] — 2026-10-05

### Removed

- The `appSource` client option and the `x-app-source` header added in 0.153.0. Wallet sign-in still takes `appSource` for its own request, as before.
- `ApiKeyStatus` and `ApiPortalKey.status`. The API no longer returns a key's status: a removed key is deleted, so every key that exists is active.

### Changed

- `deleteApiKey` returns `ApiResponse<{ id: string }>`.

## [0.153.0] — 2026-10-05

### Added

- `appSource` config option: the upper-case name of the app using the client. It is sent as the `x-app-source` header on every API request and on the wallet sign-in requests. Nothing is sent when it is not set.

## [0.152.0] — 2026-10-04

### Fixed

- `isPrivateHost` now treats IPv4-compatible, NAT64 (`64:ff9b::/96`), 6to4 (`2002::/16`), site-local and multicast IPv6 addresses as private when the embedded IPv4 is private or the range is non-public, and treats `*.localhost` names as private.

## [0.151.0] — 2026-10-03

### Added

- `STARKNET_GENESIS_MINT_CONTRACT`: the one contract every Genesis mint uses.
- `STARKNET_GENESIS_NFT_URI`: the Genesis NFT metadata URI to pass to `mint_item`.

### Removed

- `STARKNET_GENESIS_NFT_CID`, published in 0.150.0, replaced by `STARKNET_GENESIS_NFT_URI`.

## [0.150.0] — 2026-10-03

### Added

- `STARKNET_GENESIS_NFT_CID`: the Genesis NFT metadata CID, bare, for the global genesis contract.

## [0.149.0] — 2026-10-03

### Added

- `ApiUserWallet.emailDeadline`: the date an unconfirmed io email must be confirmed by (an ISO string), or null.

## [0.148.0] — 2026-10-03

### Added

- `api.confirmEmail(token)` confirms an email from the link in the welcome email.

## [0.147.0] — 2026-10-03

### Added

- `mediaWallet.completeDeployment` is single-flight: a call made while a setup is running joins it (and hears its
  steps) instead of starting another, so the user is never asked for the passkey twice. `forceNew` during a running
  setup is refused.
- `mediaWallet.isDeploying()` and `createDeploymentCoordinator`.

## [0.146.0] — 2026-10-02

### Changed

- `setupWalletKey({ newOwnerPubkey })` returns `{ walletAddress, removeOwnerGuid }`.
- `setupSessionWalletKey` is replaced by `claimSessionWallet(api, walletAddress, deps)`: the device saves the new key
  before asking the server, and the user's own key removes the provisioning key.

### Removed

- `buildChangeOwnersCall`, `ownerAliveTypedData`, `OwnerAliveProof`.

## [0.144.0] — 2026-10-01

### Added

- `SelfFundFeeEstimate.balanceRaw`: the wallet's balance of the fee token, read by `estimateSelfFundedFee`; `null`
  when it could not be read.

## [0.143.0] — 2026-10-01

### Changed

- `registerBusinessProvisioning` takes `{ email }`; `emitToRecipients` takes `recipients` as emails, without
  `recipientScheme`.
- `isDeployed` throws when the read fails instead of answering `false`; only "contract not found" is `false`.

## [0.142.0] — 2026-10-01

### Added

- `encodeRecoveryKey({ walletAddress, privateKey })` and `parseRecoveryKey(input)`: a recovery key carries the wallet
  address with the key, so any owner key restores its wallet. `parseRecoveryKey` also reads a bare private key saved
  before this format. Invalid input throws `InvalidRecoveryKeyError`.

### Changed

- `sealImportedOwnerKey` takes the parsed recovery key, `{ walletAddress, privateKey }`.

### Removed

- `isRecoveryKeyForWallet` and `walletAddressForPrivateKey`.

## [0.141.0] — 2026-10-01

### Added

- `adoptSessionWallet(api, saveAddress)`: the session account's wallet, saved as this device's account. `null` only
  when the account has no wallet; a failed lookup throws.
- `setupSessionWalletKey(api, walletAddress, { createOwnerKey, saveOwner })`: makes a new owner key the only owner
  of the session account's wallet.

## [0.140.0] — 2026-10-01

### Changed

- `userMayPayInstead` is renamed `allowsFallbackFunding`.

### Removed

- `not_eligible` from `SponsorshipFailureCode`.

## [0.139.0] — 2026-10-01

### Added

- `setupWalletKey({ newOwnerPubkey, signature, expiration })`: makes the passkey the only owner of the session
  account's wallet. `409` when the wallet is already set up.

### Changed

- `registerBusinessProvisioning` takes only an email recipient and returns `{ chain, walletAddress }`.
- `checkEmail` returns `{ exists }`; `verifyEmailCode` returns nothing.
- `getSessionWallet` returns `{ walletAddress, needsKeySetup } | null`; when `needsKeySetup` is true, call
  `setupWalletKey`.

### Removed

- `claimWallet`, `walletWaiting` and `waitingWallets`.

## [0.138.0] — 2026-10-01

### Changed

- Writes are no longer retried after a server error or a failed connection, since the first attempt may
  already have taken effect (a duplicate mint intent, report or offer). A write turned away with 429 is
  still retried; reads keep retrying as before.

### Added

- `getClubMembershipCount(contract)`: the number of membership tiers in an IP Club.
- `listCollections` takes `standard`.

### Removed

- `getCollections`, `getCollectionsByOwner`, `getDropCollections` and `getPopCollections`. Use
  `listCollections({ ... })`, e.g. `{ owner }`, `{ service: "drop-collection" }`.

## [0.137.0] — 2026-10-01

### Added

- `getSponsorshipOffer(offerId)` and `getSponsorshipProposal(proposalId)`; `null` when not found.

### Fixed

- `getCollectionBySlug` returned the response envelope `{ data }` typed as the collection. It returns the
  collection itself, or `null`.

## [0.136.0] — 2026-10-01

### Added

- `listCollections(query)`: page, limit, owner, service, sort, isFeatured, hideEmpty and chain together.
- `getPricing()`: the public credit pricing table.
- `getCoins` takes `creator`; `getRemixOffers` takes `status`.

### Changed

- `submitReport` builds the report's `targetKey` from its target fields and normalizes the addresses;
  callers no longer pass `targetKey`. A report without a usable target is refused before any request.
- `updateCoinProfile` accepts `null` to clear the image or description.

## [0.135.0] — 2026-10-01

### Added

Methods for every backend route the apps and `@medialane/ui` still called directly, so they can reach the
backend only through the SDK:

- Drops and on-chain reads: `getDropInfo`, `getDropState`, `getTicket`, `getTicketCount`,
  `getClubMembership`, `isClubMember`, `getIpNftTokenData`.
- Lists: `getTokens` (page, sort, `ipType`, `derivatives`), `getReceivedOffers`, `getPlatformStats`,
  `getSponsorshipOffers`, `getSponsorshipBids`, `getSponsorshipProposals`, `getSponsorshipLicenses`.
- Accounts and creators: `isCreatorHidden`, `getMyUsernameClaim`, `checkUsernameAvailability`,
  `submitUsernameClaim`, `generateWallet`, `submitReport`.
- Writes: `syncCoin`, `registerCollection`, `uploadMetadataDirectory`.
- `createLaunchpadRunsClient`: paid launchpad runs (create, pay, execute, confirm), moved from the portal.
- `getCoins` takes `sort`.

### Fixed

- `getDropCollections` and `getPopCollections` asked for `COLLECTION_DROP` and `POP_PROTOCOL`, which match
  no collection. They use the canonical `drop-collection` and `pop-protocol`.

## [0.134.0] — 2026-10-01

### Removed

- `ApiUserRewards.accountId` and `publicId`. Rewards belong to the wallet; a wallet can now belong to a
  different account in each client.
- `appSource` in `registerUser`'s response. Accounts belong to the client whose API key registered them.
- `ApiAppSource` and `ApiPortalKey.appSource`.

## [0.133.0] — 2026-09-30

### Removed

- The email-verified token. `verifyEmailCode` returns only `waitingWallets`; the backend marks the email
  verified and activates the account in that one request, so `upsertMyWallet` no longer takes an
  `emailVerificationToken`.
- `ApiUserWallet.requiresEmailVerification`. An io signup that never verifies becomes inactive instead.
- The `appSource` option of `upsertMyWallet`, `registerUser` and `createApiKey`. The API key names the
  client; the backend ignores an app named in the request.

## [0.132.0] — 2026-09-30

### Removed

- The `checkRateLimit` option of `createBackendProxyHandler`, `createImageProxyHandler` and
  `createRpcProxyHandler`. The proxies forward every request; cost is covered by credits per API key.
- `createRateLimiter`, `requestIp`, `TRUSTED_APP_IP_HEADER`, `trustedClientIp` and
  `isSpoofableForwardingHeader`. The backend no longer reads a client IP, so nothing forwards one.

## [0.131.0] — 2026-09-30

### Added

- Email sign-in and wallet claiming. `ApiClient` gains `checkEmail` (whether the email exists and whether
  a wallet a business issued is waiting for it), `requestEmailCode`, `registerEmailAccount`,
  `verifyEmailCode` (returns the waiting wallets once the email is proven), `claimWallet` and
  `getSessionWallet`, so apps reach these routes only through the SDK.

### Changed

- `registerBusinessProvisioning` takes only the recipient (`chain`, `recipientScheme`, `recipientValue`).
  The backend now computes the wallet's temporary key and deploys it; the business signs nothing.
- `ApiBusinessProvisioning.status` is `DEPLOYED`, `REUSED` or `TRANSFERRED`, and `interimOwnerPubkey`
  is null for a reused wallet.

### Removed

- `ApiClient.checkEmailExists`. Use `checkEmail`.
- `ApiClient.completeBusinessProvisioning`. The user takes the wallet on medialane-io with `claimWallet`.

## [0.130.0] — 2026-09-29

### Added

- Funding intents. `ApiClient` gains `getFundingMethods`, `createFunding`, `getFunding`,
  `getFundingChallenge`, `authorizeFunding`, `submitFunding` and `cancelFunding`, and
  `@medialane/sdk/starknet` gains `fundWithChainTransfer`: one call that adds credits from any Starknet
  wallet (create, sign, authorize, pay, confirm), with `FundingWallet`, `FundingTransferNotSentError`,
  `buildFundingTransferCall` and `fundingApiFor` for apps that bring their own wallet.

### Deprecated

- `ApiClient.checkDeposit`. It only nudges a legacy scanner and never credits anything itself; use the
  funding methods. It is removed in a later release.

## [0.129.0] — 2026-09-28

### Removed

- `MedialaneApiError.isAuthored`. `message` is now either the reason the API gave or a plain
  statement of the status, so there is nothing left for a flag to distinguish. A response body that
  is not our shape stays in `details`, where it is still there to read while debugging.

## [0.128.0] — 2026-09-28

### Added

- `UserFacingError`, marking a message as written for a user. The two places the SDK authors copy a
  user should read — a reverted transaction and a verification timeout — now throw it, so an app can
  show them on the strength of their type instead of matching on their wording.

## [0.127.0] — 2026-09-28

### Added

- `MedialaneApiError.isAuthored`, true only when the response body carried an `error` string written
  by the API. A gateway HTML page or a JSON body without that field leaves it false, so a caller can
  show the message to a user on the strength of where it came from rather than guessing from its shape.
- `PasskeyCancelledError` is exported, so apps can tell a cancelled prompt from a failure by type.

## [0.126.0] — 2026-09-20

### Removed

- `identityToken` on the sponsored executor and `forwardHeaders` on the backend proxy. They carried a
  second proof of wallet ownership to the backend, which no longer asks for one: a sponsored
  transaction cannot execute without the owner's signature, so sponsorship rests on that.

## [0.125.0] — 2026-09-20

### Added

- `executeSponsored` and `sponsoredExecutor` accept `identityToken` and send it as a bearer token.
  A wallet sign-in token proves control of the address being sponsored, which is what the backend
  is deciding, so sponsorship no longer depends on an account session the caller may not hold.
- `createBackendProxyHandler` accepts `forwardHeaders`, so an app proxy can pass a caller's
  authorization through to the backend alongside its own api key.

## [0.124.0] — 2026-09-20

### Added

- `requestSiwsToken` accepts `appSource` and sends it with the verification. The backend answers a
  verification that names an app with an account session token, so signing in with a wallet
  establishes a session the same way an email code does. Without it a wallet sign-in proved
  ownership and left no session behind, and anything requiring one fell back to the app's own
  account.

## [0.123.0] — 2026-09-20

### Removed

- `PUBLIC_RPC_FALLBACKS`. The endpoint it held was retired and answers `410 Gone`, so every consumer
  that walked its failover chain to the end spent a round trip on a host that cannot answer. Starknet
  access is a keyed primary with a keyed fallback, both server side, and callers configure their own
  urls. `getProvider` builds its failover list from the configured `rpcUrl` alone.

## [0.122.1] — 2026-09-18

### Fixed

- `completeDeployment` waits until the account exists on Starknet before signing in. Submitting a deploy
  is not the same as the account being on chain, so sign-in could reach the backend first and be refused
  with `account_not_deployed`, leaving a new wallet with no session. `waitUntilDeployed` is exported and
  injectable, and gives up with a message worth showing rather than a bare 400.

## [0.122.0] — 2026-09-16

### Added

- Wallet deployment joins the client: `mediaWallet.completeDeployment(onStep, { forceNew })` creates or
  unlocks the owner key, deploys it, signs the user in and announces the change. `deploySponsored` and
  `deploySelfFunded` are exported for apps that need them directly.
- `createMediaWallet` takes `backendUrl` for sign-in and an optional `deployProxyUrl`. With a proxy the
  deploy is sponsored and falls back to the user paying if the sponsor fails, reporting both failures if
  that fails too. Without one it is self-funded, which is what MediaWallet does.
- The deploy and sign-in steps are injectable, so the orchestration is tested without faking a chain.

## [0.121.0] — 2026-09-15

### Changed

- The Media Wallet client moves from `@medialane/sdk/wallet` into `@medialane/sdk/starknet`. A second
  entry compiled its own copy of the passkey crypto, so an `InvalidStarkPrivateKeyError` thrown inside
  the wallet client never matched the class imported from `@medialane/sdk/starknet` and error handling
  around a malformed recovery key fell through. One entry means one class.
- `@medialane/sdk/wallet` is removed. Import the same names from `@medialane/sdk/starknet`.

## [0.120.0] — 2026-09-15

### Added

- `@medialane/sdk/wallet`: the Media Wallet client every app configures for itself, so io, portal and
  media-wallet stop keeping their own copies. `createMediaWallet({ store, passkey, executor, provider })`
  covers guardians, devices and signing, and one passkey prompt covers a signature and the transaction
  after it.
- `createPasskeyOwner(config)` takes each app's name, relying party, PRF salt and key-derivation info as
  required values, so the same device passkey still yields a different wallet per app.
- `createOwnerStore({ storeKey, changeEvent })`, `createSelfFundConsent(estimateFee)`,
  `selfFundedExecutor` and `sponsoredExecutor` (sponsored, falling back to the user paying only when the
  sponsor is unavailable and the user agrees).
- Device pairing, the recovery-key check, guardian status and address helpers move across unchanged.
- Golden vectors pin sealing, addresses and signatures against the live implementation, including that
  one app cannot unseal another app's wallet.

## [0.119.2] — 2026-09-15

### Changed

- `executeSponsored` decides from the backend's failure `code`: `sponsor_unavailable` and
  `credits_exhausted` return `unavailable`, so the user may pay instead; every other code throws
  `SponsoredCallRejectedError`, including `may_have_broadcast`. Responses without a code keep the
  0.119.1 status rules. `userMayPayInstead(code, status, stage)` and `SponsorshipFailureCode` are exported.

## [0.119.1] — 2026-09-15

### Fixed

- `executeSponsored` reports `unavailable` only when the sponsor itself is down (a 5xx from build,
  a 503 from execute). A refused call (400, 401, 403, 429) throws `SponsoredCallRejectedError`, so an
  app never offers to self-fund a transaction the sponsor refused.

## [0.119.0] — 2026-09-15

### Added

- `ApiClient.syncTransaction(txHash)` for `POST /v1/tx/sync`, returning `ApiTxSyncResult`.
- `syncTransactionBestEffort(client, txHash, timeoutMs = 6000)`: asks the backend to
  index a transaction now, waits at most `timeoutMs`, and never throws.
- `deployedCollectionFromReceipt(receipt, service)` reads the collection a factory
  deployed (`mip-erc1155`, `ip-tickets`, `ip-ticketing`, `ip-club`,
  `drop-collection`), accepting the event only from that service's factory.
- `mintedTokenIdFromReceipt(receipt, contract)` reads the token a collection minted:
  `IPMinted` for NFT Editions, the ERC-721 `Transfer` from zero for IP Collection.
- `ReceiptLike` type.

### Changed

- `assertTransactionSucceeded` returns the receipt it verified, and
  `executeIntent` / `executeIntents` return it as `receipt` next to `txHash`.
- `executeIntent` and `executeIntents` sync the transaction after it succeeds,
  alongside intent confirmation, so the assets and collections it created are
  indexed before they return.

## [0.118.2] — 2026-09-13

### Changed

- Renamed the batch-mint-to-a-list-of-recipients API: `ApiClient.mintCalls()` →
  `emitToRecipients()`, hitting `POST /v1/business/issuance/emission` (was
  `/mint-calls`). `MintCallsParams`/`ApiMintCallsResult`/`ApiMintCallsCall` →
  `EmissionParams`/`ApiEmissionResult`/`ApiEmissionCall`. The old names read as
  blockchain-mechanics jargon ("mint calls") rather than the product action
  (distributing an asset to a list of recipients).

## [0.118.1] — 2026-09-13

### Fixed

- `registerBusinessProvisioning`'s params didn't match what `/v1/business/provisioning`
  actually requires — missing `derivationSalt` and `deployment`, and a stale
  `walletAddress` field the route doesn't take. Fixed to match the real route.

## [0.118.0] — 2026-09-13

### Added

- `ApiClient.mintCalls()` for `POST /v1/business/issuance/mint-calls` — resolves
  each recipient to a wallet and returns batched mint calls to execute.
  `MintCallsParams`/`ApiMintCallsResult`/`ApiMintCallsCall` types added.
- `MedialaneApiError.details` carries the parsed error response body, so a
  caller can read structured fields a plain error message loses — e.g.
  `mint-calls`'s 409 `recipients_not_provisioned` includes which recipients.

### Fixed

- `TierServiceId`/`FactoryFamilyServiceId`/`CollectionServiceId` were missing
  `ip-ticketing`, and `CollectionServiceId` was missing
  `data-tokenization-erc721` — both real, registered services, so intent
  params typed against these unions rejected them.

## [0.117.0] — 2026-09-13

### Added

- `ip-ticketing` service: distributes tickets to a list of recipients in one
  run, each getting a wallet and their ticket. Shares `ip-tickets`' factory
  and class hash — same contract, same tradeable ticket — and adds `airdrop`
  to its capabilities on top of everything `ip-tickets` already declares.

## [0.116.0] — 2026-09-13

### Removed

- Cross-app wallet approval: `buildApprovalUrl`, `parseApprovalRequest`,
  `buildReturnUrl`, `isMedialaneOrigin`, `APPROVAL_PATH` and
  `InvalidApprovalRequestError`. An app holding no key asked another app to
  approve one so a wallet could be reached from both. Apps keep their own
  wallets now, so nothing calls it.

- `deriveStarkKeyPair`. Deriving a wallet's signing key from a passkey secret was
  added so a wallet could be rebuilt wherever the passkey goes. It reaches only
  wallets created after it shipped, and the apps have gone back to sealing a
  random key, so nothing calls it.

  Key export and import, and guardian recovery, cover what it was for.

## [0.115.0] — 2026-09-12

### Added

- Cross-app wallet approval. A Medialane app that holds no key for an account can
  ask an app that does to approve one, without the person copying anything
  between tabs and without a private key ever moving.

  `buildApprovalUrl` names the key being asked for, the app asking, and where to
  return. `parseApprovalRequest` reads it back. `buildReturnUrl` carries the
  outcome home.

  Both the app being asked and the app to return to must be Medialane origins, so
  neither the link nor its reply can be pointed elsewhere. A key outside the curve
  order and a request with no app name are both refused, since nobody should be
  asked to approve something unnamed.

## [0.114.0] — 2026-09-12

### Added

- `deriveStarkKeyPair(prfSecret)`, which produces a signing key from a passkey's
  PRF secret rather than sealing a random one. The same passkey yields the same
  key on any origin and on any device the passkey reaches, so a wallet does not
  have to be carried from the browser that made it.

  Derived with HKDF-SHA-256 over 384 bits, reduced into the curve order, under a
  label distinct from the one that derives the sealing key. Importing a key you
  already hold still seals it, since a key chosen elsewhere cannot be recomputed
  from anything.

## [0.113.0] — 2026-09-12

### Fixed

- `getUsage()` asked for `/v1/portal/usage`, which the backend does not serve.
  Spending is read with `getSpend()` from `/v1/portal/credits/spend`, where it
  lives.
- `ApiPortalMe` described a name and an email. The route returns an account id
  and a credit balance, and the type now says so.
- `ApiPortalKey` was missing the app a key was issued for.

### Added

- Every portal account method takes an optional SIWS token. The backend resolves
  whose account a request concerns from that token when one is sent, so an app
  holding its own key can read the account of the person signed into it. Without
  a token the key decides, as before, which is how a key-holder reaches its own
  account.
- `getCreditHistory()`, `getSpend()` and `checkDeposit()`, so buying credits and
  reading what they went on no longer needs a second client.
- `createApiKey()` accepts the app a key is for alongside its label.

## [0.112.0] — 2026-09-11

### Removed

- The exported marker list used by app guard tests. A published package is the
  wrong place to name which providers a platform depends on, and a guard that
  works by matching those names in source both misses a call assembled at
  runtime and trips on a string that never reaches anything.

## [0.111.1] — 2026-09-11

### Fixed

- `getTokenByAddress` and `getTokenBySymbol` return nothing for a missing or
  empty value instead of throwing on it. A caller passing a field that turned
  out to be absent took down whatever was rendering it.

## [0.111.0] — 2026-09-10

### Added

- `data-tokenization-erc721`, a service for businesses to establish verifiable
  ownership of their data with licensing terms that travel with it. It runs on
  its own factory (`0x07421b44…7af6d2`, block 14670294) so each business owns
  the collection it creates and is the only one who can issue into it, and so
  the indexer can tell its collections apart from IP Collection's.
- `STARKNET_DATA_TOKENIZATION_721_CONTRACT`, and `dataTokenization721` /
  `dataTokenization721StartBlock` on the Starknet chain config.

### Changed

- `ip-erc721` is now named "Programmable IP". It was "Programmable IP (genesis)",
  which named the whole service after one campaign running on it and read as if
  it were the Genesis Mint contract.

## [0.110.0] — 2026-09-10

### Changed

- `buildChangeOwnersCall` now requires an owner-alive proof and refuses to build
  without one. Handing an account over removes the owner that signs the
  transaction, and the account rejects that with `wallet/missing-owner-alive`
  unless the incoming owner has proven it can sign. The builder previously
  produced calldata that always reverted, so failing early replaces a
  transaction that could never land.

### Added

- `ownerAliveTypedData` — the SNIP-12 message the incoming owner signs, naming
  its own guid and an expiry. The account requires the expiry to be in the
  future and within a day.
- `OwnerAliveProof` — the shape passed back to `buildChangeOwnersCall`.

## [0.109.0] — 2026-09-09

### Fixed

- `buildChangeOwnersCall` omitted the third argument the account's
  `change_owners` takes, `owner_alive_signature`. Every call it produced was
  therefore undeserializable and would have reverted. The trailing
  `Option::None` is now emitted, encoded as `0x1` — the same encoding
  `ownerConstructorCalldata` already uses for the guardian argument. The builder
  appears to have never been executed on-chain, which is why this survived.

### Added

- `buildAddOwnerCall` / `buildRemoveOwnerCall` / `buildRemoveOwnerByGuidCall` —
  add or remove a single owner without replacing the existing one, which is what
  registering a second device needs. Adding alone requires no owner-alive proof:
  the account only demands one when the call removes the guid of the signer that
  signed the transaction. Removal comes in both forms because owners read back
  from the chain expose a guid, not a public key.
- `getOwners` — reads an account's owners via `get_owners_info`, mirroring
  `getGuardians`.

## [0.107.0] — 2026-08-30

### Added

- `starkKeyPairFromPrivateKey` — derives the public key, and therefore the
  account address, from a private key a user pasted back in. Refuses anything
  that is not a key rather than deriving from it: non-hex, empty, zero, longer
  than the field, or at or above the curve order. Without that check a mistyped
  or truncated value still produces a well-formed address, so the user is shown
  a wallet that is simply not theirs and no error is ever raised. Accepted input
  is normalised (optional `0x`, surrounding whitespace, short forms, mixed case)
  so one key always yields one address.
- `InvalidStarkPrivateKeyError` — thrown by the above, so callers can tell a bad
  paste apart from a genuine failure.
- `TRUSTED_APP_IP_HEADER` — the header name (`x-medialane-client-ip`) an app
  proxy sets from its edge for the change below.

### Changed

- **`requestIp` no longer returns the leftmost `x-forwarded-for` entry.** That
  value is supplied by the caller, so every limiter built on it — the backend
  proxy, the RPC proxy, the image proxy, and any per-IP cap an app layers on
  top — could be reset by rotating one header. It now prefers
  `x-medialane-client-ip`, then the edge's own value, and only then the
  *nearest* hop rather than the furthest.

  **This changes the rate-limit key for every consumer.** An app behind a proxy
  that does not set `x-medialane-client-ip` will now key on that proxy's own
  address, collapsing its users into one bucket. Set the header from the edge
  before upgrading.

## [0.106.0] — 2026-08-28

### Added

- `createImageProxyHandler` — the SSRF-guarded remote image proxy both apps
  carried as a byte-identical copy, so a fix to one never reached the other.
  Four guards: URL validation, re-checking the hostname's resolved addresses,
  manual redirect following that revalidates each hop, and a content-type
  allowlist with a byte cap. DNS resolution is injected, keeping this package
  isomorphic.
- `readBodyWithCap` — refuses an oversized body rather than buffering it.
- `isPrivateOrInsecureUrl` — the yes/no form the backend had locally.

### Changed

- `isPrivateHost` now parses addresses into bytes instead of pattern-matching
  strings, merging the two implementations that had drifted apart — one in this
  package, one in the backend, each catching cases the other missed. It now
  understands every spelling inet_aton accepts, so `127.1`, `0177.0.0.1`,
  `2130706433` and `0x7f000001` are all recognised as loopback. Cloud metadata
  hostnames and `.local`/`.internal` suffixes are covered too.
- `validateUrl` takes an optional `requireHttps`, defaulting to true. Callers
  that legitimately accept http opt out explicitly rather than the guard being
  lenient for everyone.
- `isSameOrigin` documents what it does not do: a non-browser client omits
  `Origin` and passes, so it is not a substitute for authentication.

## [0.105.0] — 2026-08-27

### Added

- `issueSiwsToken`, `verifySiwsToken`, `issueAccountSessionToken`,
  `verifyAccountSessionToken` — one implementation of the bearer tokens the
  platform signs with its own secret.

  Verification had drifted into three independent copies: the backend that
  issues these tokens, and each app that checks them on its own routes, all
  sharing one secret with no shared implementation. Changing how the signature
  was computed in one place silently invalidated every token for the others —
  which would have returned 401 on every SIWS-gated route in both apps,
  including all upload routes.

  Isomorphic: HMAC and base64url come from packages this SDK already ships, so
  no consumer needs Node builtins. Output is byte-identical to the previous
  `node:crypto` implementations, and tokens already in circulation — including
  ones signed before domain separation — still verify.

## [0.104.0] — 2026-08-27

### Added

- `POLICY_REFUSAL_CODES` and `isPolicyRefusal(...)` — the codes our own proxies
  emit to refuse a call on policy grounds (no API key, insufficient credits,
  rate limited, wrong origin).
- `CanonicalHash` — the branded return type of `normalizeHash`. Only
  `normalizeHash` can produce it, so a function that requires a canonical hash
  cannot be handed a raw caller-supplied string. It stays assignable to
  `string`, so existing readers are unaffected.

### Changed

- `isTransientRpcError` no longer reports our own policy refusals as transient.
  Those codes sit inside the JSON-RPC reserved server-error range and carry
  messages like "Too many requests", so every generic transient heuristic
  matched them — and a caller with a fallback list would quietly retry the
  same call against a different upstream. That turned a refusal into a
  redirect: the harder the meter said no, the faster traffic routed around it.
  A policy refusal is an answer, not a failure.

## [0.103.0] — 2026-08-26

### Added

- `UpdateCollectionProfileInput` — a dedicated write-side type for
  `updateCollectionProfile`, covering `gatedContentUrl`/`gatedContentType`
  which the read-side `ApiCollectionProfile` deliberately omits (the backend
  only reveals those to verified holders via `/gated-content`, never on the
  public profile response). Callers no longer need an `as any` cast to save
  exclusive-content fields.

## [0.91.0] — 2026-08-22

### Changed

- `CreateCheckoutIntentParams` accepts `items: [{ orderHash, quantity? }]` alongside
  the existing `orderHashes: string[]`. Checkout previously discarded quantity, so an
  ERC-1155 purchase of N units was fulfilled as one unit while the caller had already
  computed the platform fee on N. `orderHashes` still works and behaves as before.

## [0.90.0] — 2026-08-22

### Added

- `isPrivateHost`, `validateUrl`, `ALLOWED_IMAGE_CONTENT_TYPES`,
  `MAX_IMAGE_REDIRECTS`, `MAX_IMAGE_PROXY_BYTES` — the SSRF guard both apps'
  `/api/img` routes carried a byte-identical copy of. It blocks loopback,
  RFC1918, link-local, carrier-grade NAT, IPv6 unique-local, IPv4-mapped IPv6
  and cloud metadata endpoints, and requires https with no embedded
  credentials. Security-critical logic that previously had to be fixed twice
  and had no tests; it now has one copy with twelve.

## [0.89.0] — 2026-08-22

### Added

- `uploadJsonToBackend`, `uploadFileToBackend`, `uploadDirectoryToBackend` and
  `getBackendSignedUrl` — the metadata upload helpers both apps carried a
  byte-identical copy of. They now take a `BackendMetadataConfig` (`backendUrl`,
  `apiKey`, optional `fetchImpl`) instead of reading app constants.

## [0.88.0] — 2026-08-22

### Added

- `resolveAppFeeConfig(env)` — reads the four `NEXT_PUBLIC_FEE_*` variables with the
  platform defaults. Both apps had an identical `lib/fee.ts` differing only in the
  exported constant name.
- `getDerivativesTerm(attributes)` and `resolveRemixPolicy(input)` — the licensing
  logic behind whether an asset can be remixed directly or needs a deal. Both apps
  carried a byte-identical copy; it is license-attribute logic and belongs here.

## [0.87.0] — 2026-08-22

### Added

- `createBackendProxyHandler({ path, backendUrl, apiKey, checkRateLimit })` — the
  same-origin check, rate limit, key attachment and forwarding that `/api/rpc`
  already did, for any backend path. The swap routes now use it, and the paymaster
  routes will. `createRpcProxyHandler` becomes a preset over it with `path: "/v1/rpc"`.

## [0.86.0] — 2026-08-22

### Changed

- `createRpcProxyHandler` now forwards to the backend's `POST /v1/rpc` with the API
  key attached, instead of billing through `/v1/rpc/meter` and then calling the RPC
  node itself. Billing was previously self-reported by the caller, so any path that
  skipped the meter call reached the node for free. Forwarding through the backend
  means the credit is deducted by the backend's own middleware before the call is
  made, and the node URL no longer needs to exist in an app.
- `RpcProxyConfig` drops `rpcUrls` and `allowedMethods`; the upstream list and the
  method allowlist now live in the backend. It gains an optional `fetchImpl` for
  testing.

### Added

- `isSameOrigin(req)` — the same-origin check both apps had copied locally.

### Removed

- `DEFAULT_STARKNET_RPC_METHODS` — the allowlist moved to the backend, next to the
  gate that enforces it.

## [0.85.13] — 2026-08-20

### Added

- `getMetadataSignedUrl(kind)` — accepts an optional `"image" | "document" | "media"` kind,
  matching the backend's `/v1/metadata/signed-url` kinds. Previously always requested the
  `image` kind with no way to reach `document` or the new `media` kind (100MB, covers
  image/video/audio/PDF) through the typed client.

## [0.85.10] — 2026-08-19

### Added

- `isValidIpfsCidPath`, `resolveSafeImageContentType`, `IPFS_SAFE_CONTENT_TYPE_PREFIXES`,
  `MAX_IPFS_GATEWAY_RESPONSE_BYTES` — the CID-validation and safe-content-type logic
  duplicated across the backend's and both apps' `/api/ipfs` gateway proxies, unified
  behind one shared implementation.

## [0.85.9] — 2026-08-16

### Added

- `starknet` subpath: `deriveAesKey`, `generateStarkKeyPair`, `sealPrivateKey`,
  `unsealPrivateKey`, `signWithPrivateKey` — the passkey crypto kernel (HKDF key
  derivation, AES-GCM sealing, Stark keypair generation/signing) for self-custody
  wallets with a passkey-derived owner key.

## [0.85.8] — 2026-08-16

### Added

- `starknet` subpath: guardian calldata builders exported —
  `buildSetFirstGuardianCall`, `buildTriggerEscapeOwnerCall`,
  `buildCompleteEscapeOwnerCall`, `buildCancelEscapeCall`, `decodeGuardiansInfo`,
  `decodeEscapeAndStatus`, and related guardian/escape types.

## [0.85.7] — 2026-08-15

### Added

- `changeMyEmail` — API client method to update the authenticated user's email.

## [0.85.6] — 2026-08-15

### Added

- `ApiUserWallet.requiresEmailVerification` field.

## [0.85.5] — 2026-08-12

### Added

- `ApiCollectionsQuery.standard` + `ApiClient.getCollections()` now accept a `standard` filter
  (CSV of `ERC721`/`ERC1155`), matching the backend's existing `/v1/collections` query param so
  callers no longer need a raw fetch to filter by standard.

## [0.85.4] — 2026-08-11

### Added

- `ApiActivitiesQuery.contract` + `ApiClient.getActivities()` now accept a `contract` filter, scoping
  the activity feed (mints, listings, offers, sales, transfers) to one collection instead of only the
  global or per-address feeds.

## [0.85.0] — 2026-08-05

### Added

- `CollectionServiceId` (`FactoryFamilyServiceId | "pop-protocol" | "drop-collection"`);
  `CreateCollectionIntentParams` widened with `claimEndTimestamp`/`eventType` (pop-protocol) and
  `maxSupply`/`conditions` (drop-collection) — closes the pop-protocol/drop-collection backend-bypass
  gap: both were deploying their per-creator collection entirely client-side, so despite being priced
  services they were charged $0 in production.
- `CreateCoinIntentParams`/`LaunchCoinIntentParams` + `ApiClient.createCoinIntent`/`.launchCoinIntent`
  (`POST /v1/intents/create-coin`, `POST /v1/intents/launch-coin`) — same gap for creator-coin, closed
  with a new two-step intent shape (mirrors `createTierIntent` → `createMintIntent`; the coin address
  is only known from the create-coin receipt).
- `toDropContractConditions` exported from `@medialane/sdk/starknet` — the backend orchestrator now
  builds `create_drop` calldata with the exact same conversion `DropService` always used client-side,
  rather than a second hand-rolled copy.


## [0.84.0] — 2026-08-05

### Added

`FeeSurface` extends to `"sponsorship"`; `ResolvedFeeConfig.sponsorshipBps` (default 100 = 1%) — closes
the fee gap on `ACCEPT_SPONSORSHIP_BID`/`ACCEPT_SPONSORSHIP_PROPOSAL`, which previously charged 0%
platform fee anywhere. The fee is bundled by the calling app (not the backend), matching the existing
marketplace `fulfill_order` precedent.

## [0.83.0] — 2026-08-05

### Added

9 sponsorship intent client methods (`createSponsorshipOfferIntent`, `setSponsorshipOfferOpenIntent`,
`placeSponsorshipBidIntent`, `retractSponsorshipBidIntent`, `acceptSponsorshipBidIntent`,
`createSponsorshipProposalIntent`, `withdrawSponsorshipProposalIntent`, `acceptSponsorshipProposalIntent`,
`rejectSponsorshipProposalIntent`) and their param types — closes the `ip-sponsorship` backend-bypass
gap in medialane-io. None require SNIP-12 signing (the contract has no
order-signing scheme); every one returns `{ requiresSignature: false, calls }`, same shape as
`createMintIntent`.

## [0.82.0] — 2026-08-05

### Added

`ApiOrderTokenMeta.animationUrl` — the same living-render gap as 0.81.0's `ApiActivity.token.animationUrl`,
but on the orders side: `ListingCard` (Discover's "Activity" strip, marketplace grid — both apps) had no
way to render a living-render collection's on-chain animation, only its cached static `image`.

## [0.81.0] — 2026-08-04

### Added

`ApiActivity.chain` and `ApiActivity.token.animationUrl` — both were already present in the
live backend response (`chain` via the feed item's own field; `animationUrl` added
backend-side in the companion `medialane-backend` fix) but missing from the type. Needed by
consumers rendering living-render collections (e.g. gol_starknet) in activity feeds — without
`chain`, `isLivingRenderCollection(chain, contract)` can't be called; without `animationUrl`,
there's nothing to render instead of a potentially near-blank cached static image.

## [0.80.0] — 2026-08-04

### Added

`CreateCollectionIntentParams.service` and `CreateMintIntentParams.{collectionId,tokenId,amount,value}` —
factory-family (mip-erc1155/ip-tickets/ip-club) create-collection and mint intents were already live on
the backend (2026-07-28) but had no typed client surface. Added `createTierIntent` and
`createCheckoutIntent` client methods (routes already existed, no client method).

## [0.79.0] — 2026-08-04

### Added

`buildAssetMetadata(input)` (root export) — the OpenSea-ERC721 + Berne-Convention
asset metadata builder, previously hand-duplicated verbatim in both
`medialane-io` and `medialane-starknet`'s `lib/asset-metadata.ts`. Chain-neutral,
pure function, used by the single-asset and drop-collection upload routes in
both apps; they're now thin re-export shims.

`encodeU256(bigint)` (root export) — splits a bigint into Cairo u256 low/high
felt halves, the inverse of the existing `u256ToBigInt`. Was duplicated as
`encodeU256` in both apps' `lib/cairo-calldata.ts` alongside `serializeByteArray`,
which turned out to already be published here unused (as `encodeByteArray` in
`@medialane/sdk/starknet`, since bytearray.ts landed) — both apps' calldata
files are now shims over these two.

## [0.78.0] — 2026-08-03

### Changed — Breaking

`ApiClient.getWalletActivity(address, chain?)` no longer takes a `siwsToken`
parameter — the backend route it calls no longer requires a wallet-ownership
signature (transaction history is public on-chain data; the old check
protected nothing and only added passkey-signature friction to a plain
read). Callers passing a token positionally will get a compile error, not a
silent runtime failure.

## [0.77.0] — 2026-08-03

### Added

`ApiClient.updateCoinProfile(contract, data, siwsToken)` — PATCH
`/v1/coins/:contract` (creator-authed coin profile edit: image/description).
Added so first-party apps can route this call through the SDK's transport
(auth headers, error unwrapping, retry) instead of a hand-rolled `fetch`
(media-wallet's `coin-profile.ts`, part of the metered-API-client cleanup).

## [0.76.0] — 2026-08-01

### Added — Business account provisioning

`ApiClient.registerBusinessProvisioning(params)` / `completeBusinessProvisioning(id)`
— a business registers a MediaWallet account deployed under its own
business-derived interim key, then hands it off to the real recipient via the
account contract's `change_owners` once they've onboarded. Keyed by
`recipientScheme`/`recipientValue`, not `recipientEmail` — the identifier is
deliberately free-form (mirrors `Identity.scheme`), so a business can key
provisioning by phone, employee ID, or any other unique identifier it already
uses, not just email. `registerBusinessProvisioning`'s response includes
`claimUrl` — the backend only delivers the claim link itself for
`recipientScheme: "email"`; every other scheme gets the URL back to deliver
through its own channel. `ApiBusinessProvisioning.status`:
`"DEPLOYED" | "HANDOFF" | "TRANSFERRED"`.

### Added — Wallet-native activity

`ApiClient.getWalletActivity(address, siwsToken, chain?)` — a MediaWallet
account's chain-native activity (sends/receives of the platform's supported
tokens, swaps, self-deploy, guardian actions), synced server-side from chain
events and cached in Postgres. Complements the existing
`getActivitiesByAddress` (protocol activity: mints/trades of Medialane-issued
assets) rather than replacing it — the two stay separate feeds; merging them
is a UI-layer concern. `ApiWalletActivity.type`:
`"SEND" | "RECEIVE" | "SWAP" | "DEPLOY" | "GUARDIAN_SET" | "GUARDIAN_TRIGGER_ESCAPE" | "GUARDIAN_COMPLETE_ESCAPE" | "GUARDIAN_CANCEL_ESCAPE"`.

## [0.75.0] — 2026-07-31

### Added — `priceToEkuboParams`

Creator Coin launches were fixed to `VALIDATED_EKUBO_PARAMS`, which only
produces the intended 0.01 quote/coin price for an 18-decimal quote token
(STRK, ETH). `priceToEkuboParams(quoteDecimals, price?)` computes the
correct Ekubo starting-price tick for any quote token's decimals —
verified against Ekubo's own tick-math docs (`docs.ekubo.org`) and
cross-checked to reproduce `VALIDATED_EKUBO_PARAMS.startingPrice` exactly
for the 18-decimal case (rounding is truncation toward zero, confirmed
empirically against the known-good constant). Unblocks launching Creator
Coins against USDC/USDT/WBTC, not just STRK/ETH. `fee`/`tickSpacing`/
`bound` are unchanged (decimal-independent); only `startingPrice` is
computed per-launch now. No address/ordering parameters — the contract
itself determines `is_token1_quote` on-chain and compensates sign.

## [0.74.0] — 2026-07-29

### Removed (breaking) — `ApiCreatorProfile.bannerImage`

The creator profile's `avatarImage` (an owned NFT) already fills the profile
card and themes the platform — a separate creator banner was pure redundancy.
Dropped `bannerImage` from `ApiCreatorProfile` (matching the backend's
`AccountProfile.bannerImage` column removal); `collectionImage`'s fallback
condition is now just `!avatarImage`, not `!avatarImage && !bannerImage`.
`ApiCollectionProfile.bannerImage` (the collection cover image) is a separate,
unrelated field — unaffected.

## [0.73.0] — 2026-07-29

### Added — `ApiTokenMetadata.animationUrl`

A top-level OpenSea-baseline media field (`animation_url`), mirroring how
`image` is already typed — not a trait, a sibling media URI. Backing for the
gol_starknet partner-launch living-render feature (a small `medialane-ui`
allowlist + component render the token's own on-chain `animation_url` as a
sandboxed iframe); the field itself is generic and usable by any collection.
Depends on `medialane-backend`'s indexer parsing `metadata.animation_url` into
the new `Token.animationUrl` column.

## [0.72.0] — 2026-07-20

### Added — chain-scoped URL routing helpers

`SUPPORTED_URL_CHAINS`, `chainSlug`, `chainFromSlug`, `assetHref`,
`collectionHref`, `coinHref` — the chain-scoped URL builders `medialane-io`
already used locally, now the single source for both apps. `medialane-io`
collapses its local `src/lib/routes.ts` to a re-export; `medialane-starknet`
adopts the same shape for the first time.

## [0.71.1] — 2026-07-20

### Fixed — retry 429 (rate limited), honoring Retry-After

`withRetry` now retries HTTP 429 (previously it threw immediately, since 429 is
`< 500`). When the server sends a `Retry-After` header (delta-seconds or
HTTP-date), the retry waits that long instead of the exponential backoff —
capped at `maxDelayMs` so a client never hangs on a long server-asked wait.
`MedialaneApiError` carries the parsed `retryAfterMs`; `parseRetryAfter` is
exported. Other 4xx still fail fast. Added `retry.test.ts`.

## [0.71.0] — 2026-07-20

### Changed (breaking) — root no longer re-exports the Starknet adapter

The deprecated transition re-export (`export * from "./starknet"`) is removed
from the root entry. Starknet-adapter symbols — `MedialaneClient`,
`StarknetVenue`, all Cairo ABIs (`IPMarketplaceABI`, `IPNftABI`, …), service
classes, SNIP-12 builders (`buildOrderTypedData`, …), `buildFeeCall`, SIWS +
admin-auth helpers, coin math, `encodeByteArray`, `ADMIN_HEADERS` — must now be
imported from **`@medialane/sdk/starknet`**, not `@medialane/sdk`.

The root stays chain-neutral (config, types, `chains.ts`, service registry,
`ApiClient`, `normalizeAddress`, token/bigint/rpc utils, adapter ports). The
payoff: importing any core helper (e.g. `hasCapability`) no longer drags
starknet.js + `@noble/curves`/`@noble/hashes` v1 into a chain-agnostic
consumer's bundle — which had made `@medialane/ui` unbuildable in the pure
content sites (dao/docs). Migrate imports:

```diff
-import { IPNftABI, MedialaneClient } from "@medialane/sdk";
+import { IPNftABI, MedialaneClient } from "@medialane/sdk/starknet";
```

Consumers (backend, io, starknet) migrated in lock-step.

## [0.70.1] — 2026-07-20

### Fixed — token utils

- `getTokenByAddress` now matches by numeric felt value instead of a bare
  `.toLowerCase()` string compare, so an unpadded Starknet address
  (`0x33068f6…`, as often seen from RPC/events) resolves to the padded stored
  form (`0x033068f6…`). Non-hex inputs keep a case-insensitive fallback.
- `formatAmount` computes its divisor with `10n ** BigInt(decimals)` instead of
  `BigInt(Math.pow(10, decimals))` — exact BigInt math, consistent with
  `parseAmount` (the float path was a latent precision trap above 18 decimals).

### Changed — `ApiClient` internals (no public surface change)

Unified the two HTTP paths into one. ~16 methods that hand-rolled `fetch()` +
a `checkResponse()` helper (bypassing `withRetry`) now flow through `request()`,
which gained `allow404`/`allow403` options. Every read gets the same
5xx/network retry — profile, creator, gated-content, slug, and wallet reads
previously had none. Method signatures are unchanged; `checkResponse` removed.

## [0.70.0] — 2026-07-16

### Changed — IP Tickets v5: window gates validity, not minting

Coordinates cut over to the 2026-07-16 v5 deploy (factory instance
`0x0767bf5b…c15e99`, mainnet block 11933694; collection class
`0x0449e8eb…04acc`, on-chain `version()` "5.0.0"; factory class hash
unchanged). `mint` no longer reverts outside a ticket's validity window —
future-dated tickets can be minted and sold in advance; `is_valid` semantics
unchanged. New `ticket_count()` view; `TicketService.getTicketCount` added.
ABI regenerated. No breaking surface changes.

## [0.69.0] — 2026-07-16

### Changed (breaking) — IP Club rebuild: membership tiers as regular assets

`IPClubCollection` is now a per-creator **ERC-1155** deployed by
`IPClubCollectionFactory.deploy_collection(name, symbol, base_uri)` (factory
`0x06a0b0be…56a2b9`, mainnet block 11928775). Each token id is a membership
tier with per-tier `metadata_uri`, optional validity window (gates
`is_member`/`is_member_of`, never minting), supply, and royalty. Entry fee /
payment token / `set_open` are gone — memberships are minted by the creator
and trade on the marketplace like any edition.

- `ClubService` rewritten: `deployCollection`, `createMembership`, `mint`,
  `isMember`, `isMemberOf`, `getMembership`. Removed: `deployClub`, `setOpen`,
  `mintMembership` and the legacy registry methods (`createClub`,
  `setClubOpen`, `joinClub`, `leaveClub`).
- Types: `CreateMembershipParams` / `MintMembershipsParams` replace
  `CreateClubParams` / `DeployClubParams`.
- ABIs: `IPClubCollectionABI` / `IPClubFactoryABI` regenerated; legacy
  `IPClubABI` / `IPClubNFTABI` deleted.
- `chains.ts`: club coordinates updated to the 2026-07-16 deploy; legacy
  `ipClubRegistry` / `ipClubNftClassHash` / `ipClubStartBlock` removed (with
  their `STARKNET_IP_CLUB_REGISTRY_CONTRACT` / `STARKNET_IP_CLUB_NFT_CLASS_HASH`
  constants).
- Registry: `ip-club` is `standard: "ERC1155"` with capabilities
  `["mint", "list", "buy", "make_offer", "cancel", "transfer"]` (`subscribe`
  dropped — nothing recurring remains) and events `ClubDeployed` (factory) /
  `MembershipCreated` (instance).

## [0.68.0] — 2026-07-15

### Changed (breaking) — IP Sponsorship v3: single contract, soft license, symmetric proposals

`IPSponsorship` is now the whole service: it embeds `ERC721Component` directly
and mints the issued license internally from `accept_bid`/`accept_proposal` —
there is no more separate `IPSponsorshipLicense` contract, no `set_minter`
bootstrap, and no non-authoritative receipt NFT minted through a second
`ip-erc721` instance. `transferable`/expiry are now declarative terms only —
never contract-enforced against a transfer — carried in `license_terms_uri`
metadata and the `LicenseMinted` event; there is no on-chain
`is_license_valid()`/`get_license()` anymore, so validity must be derived by
an indexer from `LicenseMinted`, not read live. Adds symmetric initiation: a
sponsor can `proposeSponsorship`/`withdrawProposal` on an asset with no open
offer yet, and the asset owner `acceptProposal`s/`rejectProposal`s it —
mirroring the existing owner-initiated `createOffer`/bid flow. `createOffer`
and `proposeSponsorship` both now take a `royaltyBps` (EIP-2981, basis
points) that didn't exist on the v2 offer shape.

Deployed to Starknet mainnet 2026-07-15:
`0x03729ebe0fedf29ec97fca34db09174772af7f870af26a26e024a61040143e5c`
(class hash `0x0626daac2ed7e2bf630ef5b10104b3202db1559216c0c1a504c0e99be2fbfec3`,
start block `11896456`). **Supersedes the 2026-07-02 v2
`ipSponsorship`/`ipSponsorshipLicense` addresses** — the old registry had zero
offers and zero licenses ever issued, so this is a clean cutover with no
history to carry forward.

- `chains.ts`: `ipSponsorship` swapped in place to the new address;
  `ipSponsorshipClassHash` added; `ipSponsorshipLicense` **removed** (no
  second contract to point at).
- `constants.ts` / root `index.ts`: `STARKNET_IP_SPONSORSHIP_LICENSE_CONTRACT`
  **removed**, replaced by `STARKNET_IP_SPONSORSHIP_CLASS_HASH`.
- `IPSponsorshipABI` replaced wholesale (extracted from the deployed build
  artifact — includes ERC-721 + ERC-2981 + the full v3 interface: proposal
  entrypoints, `royalty_info`, `LicenseMinted`/`Proposal*` events).
  `IPSponsorshipLicenseABI` **deleted**.
- `SponsorshipService` (`starknet/services/sponsorship.ts`) rewritten:
  `acceptBid`/`acceptProposal` are now single calls (no more paired
  receipt-mint call); `transferLicense` **removed** — a v3 license is a
  standard ERC-721 on the sponsorship contract itself, moved via ordinary
  `transfer_from` like any other Medialane collection, not a bespoke
  entrypoint. Added `proposeSponsorship`/`withdrawProposal`/`acceptProposal`/
  `rejectProposal`/`getProposal`/`getLastProposalId`/`getOffer`/`getBid`/
  `getLastOfferId`/`getLastLicenseId`/`royaltyInfo` read wrappers.
- `types/services.ts`: `CreateSponsorshipOfferParams` gains `royaltyBps`; new
  `ProposeSponsorshipParams`.
- Service registry: `ip-sponsorship` gains an `onchain.STARKNET` block and a
  `transfer` capability (the license is now genuinely transferable protocol
  state, not a courtesy receipt); `ip-sponsorship-license` **retired** — it
  described a receipt-NFT concept that no longer exists architecturally.

Contract PRs:
[mediolano-contracts#156](https://github.com/mediolano-os/mediolano-contracts/pull/156),
[#158](https://github.com/mediolano-os/mediolano-contracts/pull/158).

## [0.67.0] — 2026-07-15

### Changed (breaking) — IP-Club redeployed on the standard per-token metadata fix

`IPClubCollection` was redeclared and a new `IPClubFactory` instance deployed to
pick up a standard-`token_uri` fix (previously every membership card in a club
resolved to the same URI — the collection's `base_uri`, not `base_uri + token_id`
— because `token_uri`/`tokenURI` were hand-rolled instead of using OZ's
`ERC721Component` metadata impl; same class of bug as the IP-Tickets rebuild).

- New coordinates in `chains.ts`: `ipClubFactory` →
  `0x05519705345ce225db666253a21cf89d1c675658f16cc6ae4320cefd1a1219a3`,
  `ipClubCollectionClassHash` →
  `0x35b8836a2269523ae9176077ec525451cce1053b2acd9fae3b05354aa4eded3`,
  `ipClubFactoryStartBlock` → `11884796`. `ipClubFactoryClassHash` is
  **unchanged** (`0x07197062…`) — the factory's own logic didn't change (only
  comments), so it reused its already-declared class; only its *constructor
  argument* (the collection class hash) is new, hence a fresh factory
  **instance** at a new address rather than a new factory class.
- **`deploy_club`'s `baseUri` must now end with `/`** — the contract asserts
  this on-chain; a bare `ipfs://CID` (no trailing slash) now reverts at
  deploy time instead of silently producing broken per-token URIs. Same
  requirement as `IPTicketCollectionFactory.deploy_collection`.
- `IPClubCollectionABI`/`IPClubFactoryABI` unchanged (verified byte-for-byte
  identical entry set against the freshly-compiled ABI — only impl
  declaration order differs in source, which doesn't change the ABI's
  semantic content).
- The previous factory (`0x0107263…`) and its collections keep working
  read/write as deployed but are legacy — new club creation should go through
  the new factory address.
- **Known quirk (not fixed):** the new `IPClubFactory` instance's own
  `version()` still reports `"1.0.0"` (unchanged from the prior factory,
  since only comments changed in `IPClubFactory.cairo`) while the
  `IPClubCollection` it deploys reports `"3.0.0"`. This mismatch was caught
  after the mainnet declare/deploy had already been paid for; fixing it would
  cost an additional declare+deploy with no refund on the sunk cost, so it's
  being left as a documented inconsistency rather than spending further to
  correct a cosmetic version string. `collection_class_hash()` is the
  authoritative way to confirm which collection version a factory deploys.

## [0.66.0] — 2026-07-14

### Changed (breaking) — IP-Tickets redesigned contract

The IP-Tickets contracts were redesigned with ticket-framed vocabulary and
redeployed (factory `0x059802639b…11ac5`, start block 11836622; the previous
factory's collections reclassify to `external-erc1155`). The SDK surface
follows:

- `TicketService.createEvent` → **`createTicket`** (`CreateEventParams` →
  `CreateTicketParams`, same shape); `getEvent` → **`getTicket`** (returns
  `TicketRecord` — the `creator` and `active` fields no longer exist on-chain,
  royalty receiver is the collection owner).
- `TicketService.deployCollection` now requires **`baseUri`** — the
  collection-level metadata URI goes on-chain in the deploy transaction
  (previously the factory silently dropped it). Collections expose
  `name()`/`symbol()`/`base_uri()` views.
- **`pauseEvent` removed** — the redesigned contract has no pause switch
  (minting was already owner-only, the flag guarded nothing).
- Fresh ABIs (`IPTicketCollectionABI`, `IPTicketCollectionFactoryABI`);
  coordinates updated in `chains.ts` (+ new `ipTicketsFactoryClassHash`).
- Registry: `ip-tickets.standard` corrected `ERC721` → **`ERC1155`**;
  capabilities now include the marketplace set
  (`list`/`buy`/`make_offer`/`cancel`); `onchain.STARKNET` coordinates added;
  description reworded to tickets framing.

## [0.65.0] — 2026-07-11

### Fixed — starknet-v8 `Contract` construction in every service class

All ~17 positional `new Contract(...)` sites in `starknet/services/*`
(pop/drop/ticket/club/sponsorship/creatorCoin/erc1155collection) now route
through the version-agnostic `newContract()` helper — the latent
`abi.find is not a function` under starknet-v8 hosts is gone from the whole
SDK, not just the marketplace (0.61.0).

### Changed — the SDK now builds and tests against starknet v8

devDependency `starknet` ^6.11 → ^8 (the version the dapp actually runs), so
a reintroduced positional constructor fails typecheck immediately. The peer
range stays `>=6.0.0` — `newContract()` handles both forms at runtime.

### Changed — `dist/` is no longer committed; builds happen at publish

`prepublishOnly` runs typecheck + tests + build. The committed-dist model
shipped two stale-dist releases (0.60.0's dist predated its own ticket ABI;
0.62.0 existed only to rebuild it) — that class of incident is now
structurally impossible.

## [0.64.1] — 2026-07-11

### Added — `"sideEffects": false`

The SDK has no import-time side effects (a documented convention), so
bundlers can now tree-shake unused exports — including the deprecated root
re-export of the Starknet adapter. Root importers stop paying for the ABIs
and modules they don't use, without waiting for the subpath-import migration.

## [0.64.0] — 2026-07-11

### Removed — the self-executing marketplace path (BREAKING)

Order construction now has exactly ONE source: `StarknetVenue` over the
`VenueSigner` capability port + the pure builders. Removed:

- `MarketplaceModule` / `Medialane1155Module` and `client.marketplace` /
  `client.marketplace1155` — the self-executing write paths
  (createListing/makeOffer/fulfillOrder/cancelOrder/checkoutCart/mint/
  createCollection/incrementCounter and the 1155 equivalents). Verified
  consumer-free before removal: the dapp is on the venue port, io drives
  backend intents, portal uses only admin-auth, ui uses none.
- Their dead param types (`CreateListingParams`, `CartItem`, `MintParams`, …).

Kept: pure venue reads (`getOrderDetails`/`getCounter` + 1155 equivalents, now
exported from `@medialane/sdk/starknet`), the pure builders (`build.ts`),
SNIP-12 `signing.ts`, `MedialaneError`, and the shared order-shape types.
Bulk-cancel lives on `StarknetVenue.incrementCounter(signer)`.

## [0.63.0] — 2026-07-10

### Changed — IP Tickets v3 (ERC-1155) deployed mainnet

New Starknet coordinates: `ipTicketsFactory` →
`0x03ffef4162fe2c44e17d6be2aad3553cab0ac2274cd0b1bb3fafb12fd66695c1`
(collection class hash `0x036393fb…b95e1d4`, start block 11689800) —
supersedes the retired ERC-721 factory at `0x0664c2d6…` (prior-version
collections reclassify `external-*`, per the protocol-upgrade routine).

## [0.62.0] — 2026-07-10

Dist rebuild of 0.60.0's ticket source (the published 0.60.0 dist predated
the ERC-1155 `IPTicketCollectionABI`). No source change beyond the rebuild.

### Changed — IP Tickets v3 SDK surface (BREAKING, from the 0.60-era source)

- `IPTicketCollectionABI` regenerated from the v3 scarb build (ERC-1155);
  `IPTicketCollectionFactoryABI` gains the renamed `deploy_collection`.
- `TicketService`: `deployCollection`, `createEvent`, `mint`, `pauseEvent`,
  `isValid`, `getEvent`. `CreateEventParams` replaces
  `CreateTicketCollectionParams`; new `MintTicketsParams` (owner-only mint).
- Removed v2 methods: `mintTicket`, `redeemTicket`, `setCollectionActive`,
  `createTicketCollection`, `deployTicketCollection`.

## [0.59.0] — 2026-07-10

### Added — IPClubFactory

`IPClubFactoryABI` + `IPClubCollectionABI`; `ClubService.deployClub` /
`setOpen` / `mintMembership` (factory pattern replaces the single registry —
registry methods are `@deprecated`). Published concurrently with the 0.57
venue-port branch; reconciled into `latest` by 0.60.0.

## [0.53.0 – 0.56.0] — 2026-07-09/10 (reconstructed)

`StarknetVenue` adapter era, pre-VenueSigner: `registerOrder` (721+1155,
receipt-derived orderRef), fulfill/cancel dispatch, `RegisterOrderParams.quantity`.
0.53.0/0.54.0 were partially-regressed foreign publishes superseded by 0.55.0;
0.56.0 fixed 1155 fulfil total = `unitPrice × quantity`. All superseded by
0.57.0's capability port.

## [0.61.0] — 2026-07-10

### Fixed — starknet v8 `Contract` constructor incompatibility (marketplace)

The marketplace builders/modules constructed `new Contract(abi, address, provider)`
(positional, starknet v6/v7). starknet **v8 removed the positional form** — it
takes a single options object `{ abi, address, providerOrAccount }` — so under a
v8 host (the dapp) the ABI landed in the options slot and the parser threw
`abi.find is not a function`, breaking `registerOrder`/`cancelOrder` (list, offer,
cancel) at build time. Added a version-agnostic `newContract()` helper (detects
constructor arity) and routed all marketplace `new Contract` sites through it.
`buildFulfillCalls` (buy) was unaffected because the dapp composes those calls
itself. Note: the `services/*` modules still use the positional form and need the
same treatment before they run on a v8 host.

## [0.60.0] — 2026-07-10

Reconcile release: merges the VenueSigner capability port (0.57.0) with the
IPClubFactory work published concurrently as 0.59.0, so `latest` carries both.

### Added
- Everything from 0.57.0 (VenueSigner / `StarknetVenueSigner`, pure marketplace
  call builders, `StarknetVenue` orchestrating over the port, 1155 fee parity).
- Everything from 0.59.0 (IPClubFactory ABIs, `ClubService.deployClub` /
  `setOpen` / `mintMembership`, sponsorship-license ABI).

## [0.57.0] — 2026-07-10

### Changed — VenueSigner capability port (Starknet venue execution model)

`VenueAdapter`'s `Signer` is now a three-method **capability port**,
`VenueSigner { address, signTypedData(data), execute(calls) }`, that the
app implements over its own wallet layer — not a raw chain account.
`StarknetVenue` no longer wraps `MarketplaceModule`/`Medialane1155Module`
and no longer self-executes: it *builds* typed data + calldata via new pure
builders, *reads* chain state (counter/approvals/receipt) on its
`deps.provider`, and delegates sign + submit + confirm to the injected
signer. This lets a single adapter drive every wallet (injected / Cartridge
/ Privy) and the AVNU paymaster.

**Breaking (Starknet adapter only):** `StarknetVenue`'s signer type is now
`StarknetVenueSigner` (exported from `@medialane/sdk/starknet`), not
starknet.js `AccountInterface`. No other adapter or `MedialaneClient`
surface changes.

### Added

- `VenueSigner` (root + `/starknet`) and `StarknetVenueSigner` (`/starknet`).
- Pure calldata builders exposed for both venues: `buildListingOrder` /
  `buildOfferOrder` / `buildRegisterCalls` / `buildFulfillCalls` /
  `buildCancelCalls` (+ `buildCancelTypedData`) and their `*1155*` mirrors.

### Fixed

- ERC-1155 fulfilment now composes the platform (creators-fund) fee, matching
  the 721 venue — closes a latent 1155 fee-parity gap.

## [0.51.0] — 2026-07-06

### Added — price sort for collection tokens

`CollectionTokensSort` gains `"price"` — orders a collection's tokens by
their cheapest active listing (ascending), tokens with no active listing
sort last. Backed by a raw-SQL join against `Order` on the backend
(`MIN(priceRaw::numeric)` over active listing orders per token, `NULLS
LAST`) — same cross-currency caveat as the existing `/v1/orders`
`price_asc` sort (raw amounts aren't currency-normalized). Additive.

## [0.50.0] — 2026-07-06

### Added — sortable collection tokens

`getCollectionTokens(contract, page?, limit?, sort?)` gains a 4th optional
param, `CollectionTokensSort = "recent" | "oldest" | "name"` (default
`"recent"`). Matches the backend's new `?sort=` param on
`GET /v1/collections/:contract/tokens`, which now defaults to
`createdAt desc` (was always `tokenId asc`, which read as alphabetical
order in the UI). Additive — existing call sites keep working unchanged
and get the new recent-first default automatically.

## [0.44.0] — 2026-07-01

### Added — SIWS client protocol (single source)

`medialane-starknet` and `medialane-io` each maintained their own copy of the
SIWS (Sign-In With Starknet) client logic — nonce request, sign, verify,
localStorage cache with expiry-awareness. Promoted into the SDK as the single
source; both apps now re-export thin wrappers instead of duplicating
the protocol.

- **`requestSiwsToken({ backendUrl, walletAddress, signer })`** — request a
  nonce, sign it via `signer.signMessage(typedData)`, verify with the backend,
  cache the resulting token. Returns the `siws_...` token.
- **`getStoredSiwsToken(address)` / `storeSiwsToken(address, token)` /
  `isSiwsTokenValid(token)` / `getSiwsStorageKey(address)`** — the
  localStorage cache, expiry-aware (browser-only; no-ops server-side).
- **`normalizeSiwsSignature(signature)`** — normalizes `string[] | { r, s } |
  other` signer return shapes into the `string[]` the backend expects.
- New types: `SiwsSigner`, `RequestSiwsTokenArgs`.

Additive — no existing exports changed.

## [0.40.0] — 2026-06-22

### Added — Admin signed-request auth

A wire format for authorizing privileged requests with an unforgeable Starknet signature instead of a shared secret. Single source for both signer (portal/agent) and verifier (backend).

- **`createAdminSessionGrant(signTypedData, opts)`** — one wallet SNIP-12 signature authorizes an ephemeral session keypair (scope `admin-api`, TTL). The private key never leaves the caller.
- **`signAdminRequest(sessionPrivateKey, req)` / `verifyAdminRequestSig(sessionPublicKey, req, sig)`** — per-request signatures over the canonical `adminRequestDigest` (binds method+path+query+body+nonce+ts).
- **`buildAdminSessionTypedData` / `sessionKeyHashOf`** — the grant typed data + session-key commitment, rebuilt identically on the backend.
- **`encodeAdminHeaders` / `parseAdminHeaders` / `ADMIN_HEADERS` / `randomNonce`** — the `x-ml-admin-*` header codec.
- New types: `AdminGrant`, `AdminSession`, `AdminRequest`, `AdminRequestSig`, `ParsedAdminHeaders`, `CreateGrantOpts`, `AdminSessionTypedDataInput`, `ADMIN_SCOPE`.

Additive — no existing exports changed.

## [0.38.0] — 2026-06-14

### Changed — Coin / Collection split (BREAKING)

Fungible coins get their own model, distinct from NFT collections. A coin is not a collection of NFTs — it has a supply, decimals, and a market price (live from Ekubo), no tokens and no orders.

- **New `ApiCoin` type** + **`client.api.getCoins(opts?)` / `getCoin(contract)`** — coins are served from `/v1/coins`, never `/v1/collections`.
- **`ApiCollection.standard` narrowed to `"ERC721" | "ERC1155"`** (BREAKING) — `Collection` is NFT-only now; the `"ERC20"`/`"UNKNOWN"` members are gone. Coins read `ApiCoin.standard` (`"ERC20"`).
- Fetching coins via `getCollections(standard="ERC20")` is **removed** — use `getCoins()`.
- `getCreatorCoinPrice` / `CreatorCoinService` unchanged (price stays live from Ekubo).

## [0.37.0] — 2026-06-14

### Changed — multichain-readiness foundations (BREAKING)

Chain becomes a first-class axis in the SDK. Starknet behavior is unchanged; the changes are structural so other chains slot in by registering coordinates (litmus test). **Not published** in this change set — it lives on `feat/multichain-readiness` until a deliberate publish + consumer migration.

- **New `chains.ts` — `coordinates[chain]` registry** is the single source of per-chain service coordinates. Exports `CHAINS`, `getCoordinates(chain)`, `DEFAULT_CHAIN`, and types `Chain` / `ChainCoordinates`. The flat `*_MAINNET` constants keep their names/values but now derive from this registry.
- **`MedialaneConfig.chain` replaces `network`** (BREAKING). The client is chain-scoped — one per chain — and resolves coordinates from the registry. The `client.network` getter is now `client.chain`.
- **`ServiceDefinition.onchain` is per-chain** (BREAKING) — `Partial<Record<Chain, { factoryAddress?; classHash?; startBlock? }>>`. Read `service.onchain?.STARKNET?.factoryAddress` instead of `service.onchain?.factoryAddress`.
- **Removed `SUPPORTED_NETWORKS`, `DEFAULT_RPC_URL`, and type `Network`** (BREAKING) — Medialane is mainnet-only, so coordinates key by chain alone (refines `decisions.md` D-9).
- **`getChainId(config)` throws for non-Starknet** — SNIP-12 signing is Starknet-only; other-chain signing arrives behind the verify seam.

## [0.33.0] — 2026-06-05

### Changed — finish the identity-model cutover (walletType is no longer an enum)

Follow-up to 0.32.0. The backend long since dropped the `WalletType` enum — `Identity.provider`
is free-form and lowercased server-side (permissionless). 0.32.0 loosened the
register **output** to `string` but left the **input** typed as the now-defunct `ApiWalletType`.
This finishes the cutover, symmetric on both sides:

- **`registerUser()` / `upsertMyWallet()` input `walletType` is now `string`** (was `ApiWalletType`).
  Send the wallet-software label directly (e.g. `"braavos"`, `"ready"`, `"chipipay"`); the backend
  lowercases it into `Identity.provider` and never gates on it. The wire field name is unchanged.
- **`registerUser()` response field `walletType` → `provider`** (BREAKING, type-only). The field
  always carried `Identity.provider`, so the old name lied. No app reads it today (the dapp's
  `.walletType` reads are all local wallet-session state), so the rename is low-risk — but a consumer
  destructuring `registerUser().walletType` will now get `undefined`; read `.provider`.
- `ApiWalletType` is still **exported** for any display/labelling use — it's just no longer the type
  of these inputs.

App migration: the dapp can drop its `toBackendWalletType` uppercase mapping and pass the lowercase
connector id straight through. io is unaffected (sends the literal `"CHIPIPAY"`, ignores the response).

## [0.32.0] — 2026-06-05

### Changed — identity model (`MEDIALANE_STARKNET`)

The backend unified its identity model (medialane-backend#51): a wallet is now one *kind* of
`Identity` (`scheme="wallet"`); the `Wallet`/`CreatorProfile`/`User` tables and the
`WalletType`/`IdentityProvider` enums were dropped.

- **`ApiAppSource` gains `"MEDIALANE_STARKNET"`** — the renamed `MEDIALANE_DAPP` (the "dapp" is the
  Starknet app; the platform is multichain). `MEDIALANE_DAPP` stays as a **deprecated alias** the
  backend normalizes, so existing apps keep working during cutover.
- **`registerUser()` response `walletType` is now a free-form `string`** (was `ApiWalletType`) — the
  backend folds walletType into `Identity.provider`. (Renamed to `provider` in 0.33.0.)

## [0.31.0] — 2026-06-05

### Added — BASE chain

- **`ApiChain` now includes `"BASE"`** (the EVM L2), alongside `STARKNET`/`ETHEREUM`/`SOLANA`/`BITCOIN`.
  Part of the chain-sovereignty foundations work (invariant I1: chain is first-class). The
  inline chain union in `registerUser()` was also collapsed to reference `ApiChain`, so the
  SDK chain list is now single-sourced. Additive, non-breaking.

## [0.30.0] — 2026-06-04

### Added — Creator Coin price reads + external ERC-20s

- **`getCreatorCoinPrice(coinAddress, provider)`** + `client.services.creatorCoin.getPrice(coin)`
  — read a Creator Coin's live spot price directly from its Ekubo pool. Self-contained,
  read-only, day-one: discovers pool params from the coin's `launched_with_liquidity_parameters`,
  reads `Core.get_pool_price`, and converts `sqrt_ratio` → quote-per-coin (handling token0/1
  ordering + quote decimals; normalizes the quote address so `getTokenByAddress` resolves
  symbol/decimals). No AVNU/backend dependency. Returns `null` if not launched on Ekubo.
  New `EKUBO_CORE_MAINNET` constant + `CreatorCoinPrice` type.
- **`external-erc20` registry service** (provenance `EXTERNAL`, `standard: ERC20`,
  `uiVariant: "coin"`, capabilities `swap`/`transfer`) — the ERC-20 parallel to
  `external-erc721`/`external-erc1155`, for claimed/partner/future-multichain coins (e.g.
  Starknet unrug memecoins). Curation is via the existing claim/admin-add path; no bulk
  indexing, no per-source service.

## [0.29.0] — 2026-06-04

### Added — Creator Coin service

- **`creator-coin` registry service** (`standard: ERC20`, capabilities
  `launch`/`swap`/`transfer`, onchain Factory + `startBlock` 10474544). Extends
  `ServiceCapability` (+`launch`, +`swap`) and `ServiceDefinition.standard` (+`ERC20`).
  **No `medialane-coin-trader` venue** — Medialane runs no coin-trading venue; `swap` drives
  an embedded Ekubo swap, settlement external.
- **`CreatorCoinService`** (`client.services.creatorCoin`): `createCreatorCoin`,
  `launchOnEkubo` (optional `quoteFundAmount` prepends the team-allocation buyback transfer),
  `isCreatorCoin`. `VALIDATED_EKUBO_PARAMS` (0.01 quote/coin, smoke-validated) + `CREATOR_COIN_*`
  constants + `CreatorCoinFactoryABI`.
- Published as 0.29.0 (not 0.28.0) to avoid colliding with main's concurrently-shipped 0.28.0.

## [0.28.0] — 2026-06-03

### Added — resilient RPC failover

- `createFailoverFetch(urls)` + `PUBLIC_RPC_FALLBACKS` + `isTransientRpcError` +
  `FailoverFetchOptions`. Single source of the RPC-failover policy (Alchemy primary →
  lava.build on transient `-32001`/`503`), shared across dapp / io / backend. Construct
  `RpcProvider` with `baseFetch: createFailoverFetch(...)` instead of a bare `nodeUrl`.

## [0.27.0] — 2026-06-01

### Changed

- `ApiIntentCreated` is now a discriminated union on `requiresSignature` (signature-required
  intents expose `typedData`; auto-executed intents expose `calls`).

## [0.26.0] — 2026-05-31

### BREAKING — redesigned marketplace venues

The marketplace contracts were redesigned and redeployed as fresh immutable
classes (Medialane721 / Medialane1155). The SDK now targets the new signed
schema; orders produced by ≤0.25.0 are not valid on the new venues.

- **Order schema:** `OfferItem`/`ConsiderationItem` use a single `amount`
  (removed `start_amount`/`end_amount`). `OrderParameters` adds `marketplace`,
  `royalty_max_bps`, `counter`; removes `nonce`. `Cancelation` drops `nonce`.
  SNIP-12 domain versions are now 721=`4`, 1155=`3`.
- **Fulfilment is unsigned** — the caller IS the fulfiller. `buildFulfillmentTypedData`
  and `build1155FulfillmentTypedData` are **removed**, as is
  `MarketplaceModule.buildFulfillmentTypedData`; `fulfillOrder`/`fulfillOrder1155`/
  `checkoutCart*` no longer prompt a signature.
- **Bulk cancel:** `nonces()`/`getNonce` removed → `getCounter()` + new
  `incrementCounter()` (per-offerer counter epoch) on both modules.
- **Royalties:** listings/offers now sign a `royaltyMaxBps` cap, derived from the
  NFT's live EIP-2981 (override via the new `royaltyMaxBps?` param).
- **Addresses/ABIs:** new mainnet `MARKETPLACE_721/1155_*` constants + regenerated
  `IPMarketplaceABI` / `Medialane1155ABI`.
- **salt** widened to a full random felt (sole hash-uniqueness source now).

Migration: consumers replace `getNonce`→`getCounter`, drop fulfillment-signing
flows, and read `OrderFulfilled.fulfiller` (the `OrderDetails.fulfiller` field is gone).

## [0.24.0] — 2026-05-25

### Added

- **`ApiCollection.isHidden: boolean`** — content-moderation flag. Backend already serializes this (`src/api/routes/collections.ts:551`), but the SDK type union was missing it, forcing consumers to cast through `any`. List endpoints filter `isHidden=true` rows out automatically; single-collection fetches still return them so the UI can render a "hidden" banner instead of a 404.
- **`ApiCollection.isFeatured: boolean`** — homepage / browse promotion flag. Backend serializes this on collection rows but the type union was missing it.
- **`ApiCreatorProfile.collectionImage?: string | null`** — computed fallback the backend populates on the creator-list / creator-page endpoints when both `avatarImage` and `bannerImage` are null (see `medialane-backend/src/api/routes/profiles.ts:253`). Undefined on profile-detail endpoints that don't perform the lookup. UI can use this to render hero banners without an extra fetch.

### Runtime impact

None — these fields are already returned by the backend; the SDK was simply not typing them, forcing consumers (`medialane-io`, `medialane-starknet`) to use `as any` casts. Adding the typed declarations unblocks ~3 `as any` removals in io's follow-up Batch D.2 sweep.

### Verification

Each new field is serialized by the backend:
- `Collection.isHidden` / `Collection.isFeatured`: see `serializeCollection()` in backend `src/api/routes/collections.ts:540-565`.
- `ApiCreatorProfile.collectionImage`: see `medialane-backend/src/api/routes/profiles.ts:231-256`.

`Token.isHidden` is intentionally NOT added — backend filters tokens by `isHidden=false` but does not serialize the field on token responses. Consumers checking `(token as any).isHidden` are reading a field that never exists at runtime.

## [0.23.0] — 2026-05-25

### BREAKING (type-only)
- **`OrderStatus` no longer includes `"COUNTER_OFFERED"`.** Canonical values are now `"ACTIVE" | "FULFILLED" | "CANCELLED" | "EXPIRED"`. Counter-offers are linked orders via `parentOrderHash`, not a third lifecycle state. Use `ApiOrder.hasActiveCounterOffer` (added in 0.22.0) for the "this bid has been countered" affordance.

  Runtime impact: zero — the backend hasn't written `COUNTER_OFFERED` since 0.22.0 + matching backend release (2026-05-25). Any consumer with a `status === "COUNTER_OFFERED"` predicate left over will get a TypeScript narrowing error and a permanently-false branch at runtime; replace with the `hasActiveCounterOffer` flag.

## [0.22.0] — 2026-05-25

### Added
- **`ApiOrder.hasActiveCounterOffer?: boolean`** — true when this order is a bid (ERC-20 offer) AND at least one ACTIVE counter exists with `parentOrderHash = this.orderHash`. Set by `GET /v1/orders/user/:address` and `GET /v1/orders/:orderHash`; undefined on other endpoints. Use this instead of `status === "COUNTER_OFFERED"` for "this bid has been countered" affordances — the status pattern is being phased out.

### Changed
- **`ApiOrder.parentOrderHash`** is now always emitted by the backend (was conditional). Type stays `string | null | undefined` for back-compat with older response shapes.

## [0.21.0] — 2026-05-24

Hardening release.

### Changed
- **`normalizeAddress` now validates input.** Routes through `BigInt(...)` — non-numeric input throws `Invalid Starknet address` instead of silently producing `0x000...0banana`. Existing valid Starknet addresses continue to normalize to the same 64-char lowercase hex.
- **SNIP-12 builder `chainId` parameter widened to `constants.StarknetChainId | string`** so callers using plain strings from `RpcProvider.getChainId()` (e.g. medialane-backend) can import directly without casts. No behavior change. (R1)

### Added
- **`normalizeHash`** export — same shape as `normalizeAddress`, separate name to make intent explicit at call sites. medialane-backend re-exports both from its `utils/starknet.ts`. (R0)
- **`ServiceEventDeclaration`** type + optional **`events`** field on `ServiceDefinition`. Populated for the 7 services that emit events (marketplace × 2, MIP factories × 2, POP, Drop). `emittedBy: "factory" | "instance"` + `poll: "fast" | "slow"` cadence hint. Foundation for the year-2 data-driven event-parser registry. Backend indexer keeps hand-coded pollers until it consumes this metadata.

### Fixed
- **`MedialaneClient.api` proxy whitelists known method names only.** When `backendUrl` is not configured, the previous proxy returned a throwing function for ANY property access — including `Symbol.iterator`, `.then` (made the proxy thenable; `Promise.resolve(client.api)` silently hung), `.toString`, `.constructor`. Narrowed to `ApiClient.prototype` method names; symbol/unknown access passes through to a sentinel instance. (P2-8)

## [0.8.3] — 2026-04-28

### Changed
- `MARKETPLACE_1155_CONTRACT_MAINNET` updated to `0x02bfa521c25461a09d735889b469418608d7d92f8b26e3d37ef174a4c2e22f99` (Medialane1155V2 — immutable ERC-1155 marketplace with bid/listing parity).
- `MARKETPLACE_1155_CLASS_HASH_MAINNET` updated to `0x01b674aad934be85abc7c1970265cbf7e9bc7d586a90f0a67112c201636dbdd3`.
- ERC-1155 SNIP-12 order signing now uses the nested V2 `OrderParameters` shape and domain `{ name: "Medialane", version: "2", revision: "1" }`.

### Added
- `MakeOfferIntentParams.tokenStandard` and `MakeOfferIntentParams.quantity` for ERC-1155 offer intents through the backend orchestrator.

---

## [0.8.0] — 2026-04-25

### Changed
- `MARKETPLACE_CONTRACT_MAINNET` updated to `0x004387e58d469f19332dd5d20846b10339ddc49ef208025ec7d5bef294a8daf3` (Medialane ERC-721 v3 — immutable, no admin keys)
- `MARKETPLACE_1155_CONTRACT_MAINNET` updated to `0x035836932ba1d219e00b8e42cd9a433fb2b211a08edcaa8bae40232f335f777d` (Medialane1155 v3 — immutable, no admin keys)

### Added
- `NFTCOMMENTS_CONTRACT_MAINNET` exported from `src/constants.ts` — `0x024f97eb5abe659fb650bf162b5fc16501f8f3863a7369901ce6099462e62799`

---

## [0.7.6] — 2026-04-21

### Changed
- `MARKETPLACE_1155_CONTRACT_MAINNET` updated to `0x03aab04e806542cd88bfd0c5bb2a37334fd742d477a2e0f97af09aa4a36137ca` (Medialane1155 v2 — partial fills)
- `build1155FulfillmentTypedData`: `OrderFulfillment` type now includes `quantity: felt` between `fulfiller` and `nonce` — **required by v2 contract**. Signatures built without this field are rejected on-chain.
- `FulfillOrder1155Params.quantity?: string` — units to purchase (1 ≤ quantity ≤ remaining). Defaults to `"1"`.
- `fulfillOrder1155`: `quantity` included in `fulfillmentParams` and typed data.

### Added
- `ApiOrder.remainingAmount: string | null` — units still available for ERC-1155 partial-fill orders.

---

## [0.7.5] — 2026-04-20

### Added
- `ApiToken.standard: "ERC721" | "ERC1155" | "UNKNOWN" | null` — token standard on all token API responses.

---

## [0.6.9] — 2026-04-16

### Added
- `CreateListingIntentParams.amount?: string` — optional quantity field for ERC-1155 multi-unit listings. Pass the number of units to list; omit for ERC-721 (single-unit).

---

## [0.6.8] — 2026-04-16

### Added
- `Medialane1155Module` — dedicated on-chain module for the ERC-1155 marketplace (`Medialane1155` contract, `0x042005e9b85536072bfa260b95aa6aaef07f48e622031657384d2375195d7123`). Accessible via `client.marketplace1155`.
  - `createListing(account, params)` — signs `OrderParameters` via SNIP-12 and calls `register_order`. Automatically grants `set_approval_for_all` if not already approved.
  - `fulfillOrder(account, params)` — signs `OrderFulfillment`, approves ERC-20 payment, then calls `fulfill_order` atomically. ERC-2981 royalties are handled by the contract.
  - `cancelOrder(account, params)` — signs `OrderCancellation` and calls `cancel_order`.
  - `buildListingTypedData` / `buildFulfillmentTypedData` / `buildCancellationTypedData` — SNIP-12 typed data builders for ChipiPay and custom signing flows.
- `Medialane1155ABI` — exported ABI for the ERC-1155 marketplace contract.
- `MARKETPLACE_1155_CONTRACT_MAINNET` — exported contract address constant.
- `build1155OrderTypedData`, `build1155FulfillmentTypedData`, `build1155CancellationTypedData` — exported signing helpers.
- `CreateListing1155Params`, `FulfillOrder1155Params`, `CancelOrder1155Params` — TypeScript param types.

### Changed
- `MedialaneConfig` and `ResolvedConfig` now include `marketplace1155Contract` (optional, defaults to mainnet address).
- Network support simplified to mainnet only — Sepolia references removed throughout.

---

## [0.6.7] — 2026-04-10

### Added
- `CollectionRegistryABI` exported from `@medialane/sdk` — minimal ABI covering `list_user_collections` and `get_collection` on the collection registry contract (`0x05c49ee5d3208a2c2e150fdd0c247d1195ed9ab54fa2d5dea7a633f39e4b205b`). Consumers no longer need to maintain an inline copy.

---

## [0.6.6] — 2026-04-10

### Changed
- `COLLECTION_CONTRACT_MAINNET` updated to audited v2 address `0x05c49ee5d3208a2c2e150fdd0c247d1195ed9ab54fa2d5dea7a633f39e4b205b`

---

## [0.6.5] — 2026-03-29

### Added
- `ApiTokenBalance` type — `{ owner: string; amount: string }` — one entry per holder per token ID for ERC-1155
- `ApiToken.balances: ApiTokenBalance[] | null` — populated on single-token fetches; null on list responses
- `ApiCollection.standard: "ERC721" | "ERC1155" | "UNKNOWN"` — detected via ERC-165 `supportsInterface` at collection index time

### Changed
- `ApiToken.owner` deprecated — always `null` after the ERC-1155 migration; use `balances` for ownership checks

---

## [0.6.4] — 2026-03-29

### Changed
- `MARKETPLACE_CONTRACT_MAINNET` updated to audited v2 address `0x0234f4e8838801ebf01d7f4166d42aed9a55bc67c1301162decf9e2040e05f16`

---

## [0.6.3] — 2026-03-28

### Added
- `DropFactoryABI` and `POPFactoryABI` exported from `@medialane/sdk`
- `DROP_FACTORY_CONTRACT_MAINNET`, `DROP_COLLECTION_CLASS_HASH_MAINNET`, `POP_FACTORY_CONTRACT_MAINNET`, `POP_COLLECTION_CLASS_HASH_MAINNET` constants exported

---

## [0.6.1] — 2026-03-28

### Added
- `DropService` (`client.services.drop`) — full on-chain Collection Drop management: `claim`, `adminMint`, `setClaimConditions`, `setAllowlistEnabled`, `addToAllowlist`, `batchAddToAllowlist`, `setPaused`, `withdrawPayments`, `createDrop`
- `client.api.getDropCollections(opts?)` — list all `COLLECTION_DROP` collections
- `client.api.getDropMintStatus(collection, wallet)` — returns `{ mintedByWallet, totalMinted }`
- `DropMintStatus`, `ClaimConditions`, `CreateDropParams` types exported
- `DropCollectionABI` and `DropFactoryABI` exported
- `CollectionSource` union extended with `"COLLECTION_DROP"`

---

## [0.6.0] — 2026-03-25

### Added
- `PopService` (`client.services.pop`) — POP Protocol on-chain operations: `claim`, `adminMint`, `addToAllowlist`, `batchAddToAllowlist`, `removeFromAllowlist`, `setTokenUri`, `setPaused`, `createCollection`
- `client.api.getPopCollections(opts?)` and `client.api.getPopEligibility(collection, wallet)`
- `client.api.getPopEligibilityBatch(collection, wallets)` — batch eligibility check (max 100 wallets)
- `POPCollectionABI` and `POPFactoryABI` exported

---

## [0.5.7] — 2026-03-22

### Added
- `ApiCollectionProfile.hasGatedContent: boolean` — whether collection has token-gated content configured
- `ApiCollectionProfile.gatedContentTitle: string | null` — public title of gated content (URL is holder-only via backend)

---

## [0.5.5] — 2026-03-21

### Added
- `extendRemixOffer(id, days, clerkToken)` — extend expiry of a PENDING/AUTO_PENDING remix offer by 1–30 days
- `ApiRemixOfferPrice` type — `{ raw, formatted, currency, decimals }` structured price object on `ApiRemixOffer.price`

---

## [0.5.4] — 2026-03-21

### Changed
- `ApiRemixOffer.price` now serialized as a structured object (`{ raw, formatted, currency, decimals }`) instead of raw wei strings

---

## [0.5.3] — 2026-03-21

### Added
- `getTokenComments(contract, tokenId, opts?)` — fetch on-chain NFT comments (`GET /v1/tokens/:contract/:tokenId/comments`)
- `ApiComment` type — `{ id, author, content, txHash, blockNumber, blockTimestamp, isHidden, createdAt }`

---

## [0.5.0] — 2026-03-21

### Added
- Counter-offer support: `createCounterOfferIntent(params, clerkToken)`, `getCounterOffers(query)`, `ApiCounterOffersQuery`, `CreateCounterOfferIntentParams`
- `OrderStatus` extended with `"COUNTER_OFFERED"`; `IntentType` with `"COUNTER_OFFER"`
- `ApiOrder` extended: `parentOrderHash?: string | null`, `counterOfferMessage?: string | null`
- Full remix licensing methods: `submitRemixOffer`, `submitAutoRemixOffer`, `confirmSelfRemix`, `getRemixOffers`, `getRemixOffer`, `confirmRemixOffer`, `rejectRemixOffer`, `getTokenRemixes`
- New types: `RemixOfferStatus`, `ApiRemixOffer`, `ApiPublicRemix`, `OPEN_LICENSES`, `OpenLicense`, `CreateRemixOfferParams`, `AutoRemixOfferParams`, `ConfirmSelfRemixParams`, `ConfirmRemixOfferParams`, `ApiRemixOffersQuery`

---

## [0.4.8] — 2026-03-20

### Added
- `ApiComment` type + `getTokenComments(contract, tokenId, opts?)` (patch release; backported into v0.5.3)

---

## [0.4.7] — 2026-03-20

### Added
- `IPType` union type exported: `"Audio" | "Art" | "Documents" | "NFT" | "Video" | "Photography" | "Patents" | "Posts" | "Publications" | "RWA" | "Software" | "Custom"` — the 12 canonical IP types supported on Medialane

---

## [0.4.6] — 2026-03-20

### Added
- `ApiUserWallet` type: `{ walletAddress: string; createdAt: string }`
- `ApiClient.upsertMyWallet(clerkToken)` — `POST /v1/users/me` — registers or updates the ChipiPay wallet for the authenticated user. Used as fallback during wallet setup when the main ChipiPay endpoint is unavailable
- `ApiClient.getMyWallet(clerkToken)` — `GET /v1/users/me` — returns `ApiUserWallet | null` (null on 404)

---

## [0.4.5] — 2026-03-19

### Added
- `ApiSearchCreatorResult` type — `{ walletAddress, username, displayName, image, bio }`
- `ApiSearchResult.creators: ApiSearchCreatorResult[]` — creator profiles included in search results

---

## [0.4.4] — 2026-03-19

### Added
- `ApiCreatorListResult` type — `{ creators: ApiCreatorProfile[]; total: number; page: number; limit: number }`
- `ApiClient.getCreators(opts?)` — `GET /v1/creators` with optional `search`, `page`, `limit` params

---

## [0.4.3] — 2026-03-19

### Added
- `ApiCreatorProfile.username: string | null` — optional slug field on creator profiles
- `ApiClient.getCreatorByUsername(username)` — `GET /v1/creators/by-username/:username` — resolves username slug to creator profile

---

## [0.4.2] — 2026-03-17

### Added
- `WBTC` token (`0x03fe2b97c1fd336e750087d68b9b867997fd64a2661ff3ca5a7c771641e8e7ac`, 8 decimals) added to `SUPPORTED_TOKENS`
- `listable: boolean` field on every `SUPPORTED_TOKENS` entry — controls whether a token appears in listing/offer dialogs (`true`) or only as a marketplace filter chip (`false`)
- `getListableTokens()` helper — returns `ReadonlyArray<SupportedToken>` filtered to `listable: true`; exported from package root

### Changed
- `ETH` promoted to `listable: true` — now available in listing and offer dialogs (was previously filter-only in the frontend)

### Removed
- `USDC.e` (bridged USDC via Starkgate, `0x053c91253bc9682c04929ca02ed00b3e423f6710d2ee7e0d5ebb06f3ecf368a8`) removed from `SUPPORTED_TOKENS` entirely — only Circle-native USDC (`0x033068f6539f8e6e6b131e6b2b814e6c34a5224bc66947c47dab9dfee93b35fb`) is supported going forward, to avoid user confusion

### Migration
If your code references `"USDC.e"` as a `SupportedTokenSymbol`-typed value, remove it. Existing on-chain orders denominated in USDC.e remain valid and will display correctly in the backend, but the UI no longer offers USDC.e for new listings or offers.

---

## [0.4.1] — 2026-03-14

### Added
- `claimCollection(contractAddress, walletAddress, clerkToken)` — on-chain ownership auto-claim
- `requestCollectionClaim(params)` — manual email-based claim request
- `getCollectionProfile / updateCollectionProfile` — enriched collection display metadata
- `getCreatorProfile / updateCreatorProfile` — creator display metadata
- New types: `ApiCollectionClaim`, `ApiAdminCollectionClaim`, `ApiCollectionProfile`, `ApiCreatorProfile`
- `ApiCollection` extended: `source` (enum) + `claimedBy: string | null` + optional `profile`

## [0.4.0] — 2026-03-12

### Added
- `MedialaneError.code` and `MedialaneApiError.code` — typed `MedialaneErrorCode` union
- Automatic exponential-backoff retry on all API requests (3 attempts, 4xx not retried)
- `RetryOptions` and `CollectionSort` exported from index
- Sepolia guard — throws `NETWORK_NOT_SUPPORTED` at construction if no contracts configured

## [0.3.3] — 2026-03-11

### Added
- `getCollections(page?, limit?, isKnown?, sort?)` — `sort` param: `"recent"` | `"supply"` | `"floor"` | `"volume"` | `"name"`

## [0.3.1] — 2026-03-09

### Added
- `ApiCollection.collectionId: string | null` — on-chain numeric registry ID (decimal string). Required by `createMintIntent`.

## [0.3.0] — 2026-03-09

### Added
- `normalizeAddress()` applied internally in all `ApiClient` methods
- `ApiCollection.owner: string | null`
- `ApiClient.getCollectionsByOwner(owner: string)`

## [0.2.8] — 2026-03-08

### Added
- `ApiCollection.owner: string | null`

## [0.2.7] — 2026-03-07

### Added
- `CreateCollectionIntentParams.image?: string`

## [0.2.6] — 2026-03-07

### Added
- `ApiOrderTokenMeta` — `{ name, image, description }`
- `ApiOrder.token: ApiOrderTokenMeta | null`
