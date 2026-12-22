# ShieldNote · 2026-12-19 network verification


## Observed traffic

At 14:30:44 UTC the diagnostic began a direct baseline followed by a fresh Nym mix-fetch 3.1.2 tunnel. [Evidence](evidence.json) contains selected response fields and elapsed milliseconds from the same public [transaction](https://testnet.bscscan.com/tx/0xc1c7d49278863a4eabfb49262cae8bd881e8dca6d1685453003491028407554c). Both returned chain 97, status 0x1 and block 149401450. Confirmations rose from 68 to 110 as the head advanced. Tunnel setup took 6541 ms. The two IP echoes differed. One observation cannot establish anonymity or typical latency.

| RPC | Direct ms | Nym ms |
|---|---:|---:|
| eth_chainId |476|9985|
| eth_getTransactionByHash |245|723|
| eth_getTransactionReceipt |268|1173|
| eth_blockNumber |195|432|

## Routing inventory

- Browser assets and /verify stay on loopback. The latter accepts only the 66-byte hash after reveal and an explicit click. No link, plaintext or key goes to RPC.
- Node starts an isolated SDK process per lookup. Nym topology discovery, gateway registration and WebSocket bootstrap require direct connectivity to join the network. Setup may fail, as seen on the first gateway. A new attempt connected successfully.
- All four application RPC calls to bsc-testnet-rpc.publicnode.com pass through mixFetch. A failed tunnel blocks lookup. The process exits after one result or a 150-second timeout. Closing the reader clears its display but an in-flight request may finish.
- Only the separate CLI diagnostic uses direct RPC and direct plus mixed api.ipify.org. npm downloads dependencies during installation. No faucet, wallet, payments or writes.
- This is a single-provider read. The public fixture carries zero wei. A successful receipt alone proves neither payment nor identity.

## Checks

The original run passed nine Node tests. The release adds a regression test for stopping before hash disclosure on a wrong chain. Chromium checked the encrypted attachment, zero pre-consent POSTs, hash-only body and simulated 503 refusal. A separate live Chromium run returned [362 confirmations](browser-live.txt). Reproduction commands are in README.md.
