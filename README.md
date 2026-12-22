# ShieldNote

[Open the offline replay](https://aiyingliulang.github.io/ShieldNote/) · [Project releases](https://github.com/aiyingliulang/ShieldNote/releases)

A teammate sends you a transaction hash inside a private message. Looking it up directly can show the RPC provider which IP address asked about that hash. ShieldNote encrypts the handoff in the browser and lets the reader decide whether to check the receipt through the Nym mixnet.

**Unaudited prototype. Use sample data only.** Anyone with the complete link can decrypt the note. The lookup is read-only on BSC testnet. It has no wallet connection, transaction signing, broadcast or asset transfer. Never enter a private key or recovery phrase.

## Two ways to try ShieldNote

| | Static walkthrough | Local network edition |
|---|---|---|
| Entry | [judge/index.html](judge/index.html) opened from disk or served over HTTPS | Node.js 22 on the reader's machine |
| Note | Editable sample, up to 220 UTF-16 units, in-memory fragment | Shareable link, optional local vault, expiry and burn |
| Receipt | One fixed hash, four saved responses, no live query | Optional public hash, explicit lookup through Nym |

## Judges • start offline

Open **judge/index.html** in a current desktop browser with Web Crypto. No installation, wallet or bridge is needed. **Encrypt sample → Open as reader → Reveal note → Replay saved Nym receipt → Compare recorded routes → View live setup**. Expand the raw evidence below the walkthrough. The note is editable and the transaction is fixed. The encrypted fragment stays in memory. This is an offline walkthrough of the core flow. The network edition below adds shareable links, vault and policy controls.

The replay uses [evidence.json](evidence.json) from the December 19, 2026 diagnostic. It runs the same receipt verifier against the four recorded Nym results. It cannot refresh confirmations or query other hashes. The separate browser-live.txt capture was taken later. See [routing report](REPORT-bnb2.md).

Rebuild with `node build-replay.mjs` from this directory. The generated page in judge/ is self-contained. The builder inlines shield.svg, crypto.mjs, the verifier from network.mjs and evidence.json into replay.html.in. After changing these files, rebuild and run `node judge-check.cjs` with Playwright and Chromium available. For the optional browser tests install with `npm install --no-save --package-lock=false playwright@1.66.0` and `npx playwright install chromium` after npm ci.

## Run the network edition

From the directory containing package.json, use Node.js 22 and npm. Installation fetches dependencies. The tests use local fixtures.

```sh
npm ci
npm test
npm start
```

Open http://127.0.0.1:8092/ exactly. The loopback bridge accepts only that host and origin. Each reader runs their own copy. Use a free port 8092 and keep the server on loopback.

Choose **Try sample** to attach a known public transaction, or paste a 0x hash with 64 hex digits. Select **Encrypt & create link**, copy the full URL into a new tab on the same machine, select **Reveal note**, then explicitly select **Verify on BSC testnet via Nym**. Check the status, sender, destination, wei, block and confirmation count. Allow 150 seconds. A gateway failure, pending transaction or busy bridge can require retrying. No direct fallback.

## What leaves the browser

1. Opening a link decrypts the payload locally. Revealing the text triggers no RPC request.
2. On verification, the browser posts only the 66-byte public hash to `/verify`. [server.mjs](server.mjs) checks the host, origin and body, accepts one lookup at a time and forks [lookup.mjs](lookup.mjs). The hash is visible in the local child process arguments.
3. The SDK joins Nym using direct discovery and gateway connections. [network.mjs](network.mjs) uses mix-fetch 3.1.2 for the four JSON-RPC reads at `https://bsc-testnet-rpc.publicnode.com/`. A tunnel failure stops verification.
4. The verifier requires `eth_chainId` to return `0x61` (97), matches the transaction and receipt hashes and block details from `eth_getTransactionByHash` and `eth_getTransactionReceipt`, then calculates confirmations from `eth_blockNumber`. The interface displays success or revert as reported by one provider.

The recorded Nym result shows block 149401450, 110 confirmations at capture and 0 wei of transaction value. The direct baseline had 68 confirmations. The [separate browser run](browser-live.txt) had 362. None is a current count or proof of payment. One pair of different IP echoes cannot establish anonymity.

## Demo video

The accompanying **ShieldNote — A private handoff and a BSC testnet receipt** pitch runs 2 minutes 22.5 seconds with burned-in English captions and instrumental music. It shows browser encryption and reveal, the saved receipt at 01:07.5, route timings at 01:30 and a simulated HTTP 503 at 02:07.5. The pitch is distributed separately. Follow the steps above for a fresh query.

## Verification

- `npm test` runs local crypto, policy, routing failure and evidence replay tests.
- With Playwright and Chromium installed and the server running, `node browser.cjs` checks the offline failure path and request body. `LIVE=1 node browser.cjs` exercises the real bridge.
- `node probe.mjs fresh.json` explicitly performs both direct and mixed RPC requests for the public fixture and compares api.ipify.org responses. This diagnostic reveals your direct IP to those services. Compare with [evidence.json](evidence.json). The saved example omits IP values. Review fresh diagnostic errors before sharing. Without a filename the probe overwrites evidence.json. See [routing report](REPORT-bnb2.md).
- For a static preview use judge/index.html. The root index.html belongs to the local network edition.

## Walkthrough

1. Select **Try sample**, set an expiry, enable **Burn after reading** and inspect **View threat model**.
2. Encrypt, copy the complete link and optionally save it to the local vault. Keep a copy before opening it. The reader clears the fragment from the address bar.
3. Open it and reveal the note. Reopen in the same browser profile, then in a separate profile to see the limits of burn. Delete saved links from **Local vault**.

## Design and trust boundaries

- Each creation generates a fresh AES-256-GCM key and random 96-bit IV using Web Crypto. UTF-8 JSON contains text, absolute expiry in milliseconds (zero means never) burn flag and optional public transaction hash. The default 128-bit authentication tag travels with the ciphertext. Fragment format is `#v1.iv.ciphertextWithTag.rawKey` with unpadded base64url fields. Decryption checks authenticity under the supplied key. Anyone can generate a replacement link. Sender identity is unverified.
- The browser omits the fragment from HTTP requests. The app loads only local static resources, uses no analytics and restricts connections to its own origin. Only an explicit verification posts the public hash to the bridge. The bridge sees the hash and the Nym gateway sees the client IP. The RPC provider sees the public query through an exit. RPC results rely on one provider and do not prove finality. The host can observe IP and timing. A malicious host could replace the code. Extensions, clipboard managers, history sync, screenshots and messaging providers can expose the full URL. Possession of that URL grants access. Some channels truncate long links. The editor caps input at 2,000 UTF-16 units.
- The reader decrypts in memory before reveal to inspect policy. Expiry uses the device clock. Burn records a SHA-256 digest of ciphertext with an atomic IndexedDB add on reveal. Other profiles, clearing site data or a modified client circumvent these controls. No remote revocation, secure erasure or protection against copying. Burn markers persist until site data is cleared.
- Saving is explicit. IndexedDB stores each full URL encrypted with AES-GCM under a separate non-exportable origin key and fresh IV. The key lives alongside the records. Timestamps and counts are visible. Profile users and same-origin scripts can use the key. Deleting a record leaves shared copies intact. No backup or recovery.
- The privacy score illustrates settings only. Its weights appear in the threat model. The score does not measure network anonymity.
