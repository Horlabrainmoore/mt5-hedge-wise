# Nano node RPC used by the Nano page

The page talks to a Nano node through the server-side `/api/nano` function. The default node is the public
`https://rpc.nano.to`; set `NANO_RPC_URL` to point the function at another node. Every call is JSON over HTTP POST
with an `action` field, as described at https://docs.nano.org/commands/rpc-protocol/.

| Action | Parameters used | Fields read |
|---|---|---|
| `version` | none | `node_vendor`, `network`, `protocol_version` |
| `account_info` | `account`, `representative=true`, `receivable=true` | `frontier`, `balance`, `receivable`, `representative`, `block_count`, `confirmation_height`, `modified_timestamp` |
| `receivable` | `account`, `count=20`, `source=true` | `blocks[hash].amount`, `blocks[hash].source` |
| `account_history` | `account`, `count=10` | `history[].type`, `account`, `amount`, `height`, `hash`, `local_timestamp`, `confirmed` |
| `block_info` | `hash`, `json_block=true` | `block_account`, `subtype`, `amount`, `balance`, `height`, `local_timestamp`, `confirmed`, `successor`, `contents.previous`, `contents.representative`, `contents.link_as_account` |

Amounts are raw, as decimal strings: 1 XNO = 10^30 raw. A block is final when the node reports `confirmed` as true.
An address can hold receivable sends before its first block is published, so `account_info` returning
"Account not found" is treated as an empty account rather than an error.

Price and market data come from CoinGecko's `nano` coin id:
`https://api.coingecko.com/api/v3/coins/nano` (overview) and
`https://api.coingecko.com/api/v3/coins/nano/market_chart` (price history). No key is needed.
