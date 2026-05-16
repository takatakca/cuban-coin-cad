# Solana Devnet Setup (CCT / CCPT)

Devnet only. Do not use mainnet keys or addresses.

## 1. Install Solana CLI

```bash
sh -c "$(curl -sSfL https://release.anza.xyz/stable/install)"
solana --version
solana config set --url https://api.devnet.solana.com
```

## 2. Create + fund a devnet wallet

```bash
solana-keygen new --outfile ~/.config/solana/devnet.json
solana config set --keypair ~/.config/solana/devnet.json
solana address
solana airdrop 2
solana balance
```

If the airdrop is rate-limited, use https://faucet.solana.com.

## 3. Create the CCT and CCPT SPL mints

```bash
spl-token create-token --decimals 9
# => prints CCT mint address — save as SOLANA_CCT_MINT_ADDRESS

spl-token create-token --decimals 9
# => prints CCPT mint address — save as SOLANA_CCPT_MINT_ADDRESS

# Create the treasury accounts that hold the supply
spl-token create-account <CCT_MINT>
spl-token create-account <CCPT_MINT>

# Mint test supply
spl-token mint <CCT_MINT> 1000000
spl-token mint <CCPT_MINT> 1000000
```

Your `solana address` is the **mint authority** and **treasury** for devnet.

## 4. Configure env vars (Lovable Cloud secrets)

| Name | Value |
| --- | --- |
| `SOLANA_NETWORK` | `devnet` |
| `SOLANA_RPC_URL` | `https://api.devnet.solana.com` |
| `SOLANA_CCT_MINT_ADDRESS` | output of step 3 |
| `SOLANA_CCPT_MINT_ADDRESS` | output of step 3 |
| `SOLANA_TREASURY_PUBLIC_KEY` | `solana address` |
| `SOLANA_MINT_AUTHORITY_PUBLIC_KEY` | `solana address` |

**Never** store the mint authority private key (`~/.config/solana/devnet.json`) in the app. If automated minting is needed, store the secret only as a server-side env var and use it exclusively inside server functions.

## 5. Register mints in the admin console

Sign in as admin → **Admin → Solana**:
- Add CCT mint (decimals 9, status `active`)
- Add CCPT mint (decimals 9, status `active`)

These appear on the user `/wallet` page.

## 6. Test Phantom on devnet

1. Install [Phantom](https://phantom.app/) browser extension.
2. Settings → Developer Settings → Change Network → **Devnet**.
3. In-app: visit `/wallet` → **Connect Phantom** → **Verify wallet** (signs a nonce).
4. From CLI, airdrop some test tokens to your Phantom address:

```bash
spl-token transfer <CCT_MINT> 100 <PHANTOM_ADDRESS> --fund-recipient --allow-unfunded-recipient
```

5. In Phantom (devnet), the CCT balance should appear.

## 7. Acceptance checklist

- [ ] `/wallet` shows the devnet warning banner.
- [ ] Connecting Phantom inserts a row in `solana_wallet_links` (unverified).
- [ ] Verifying signs the message; row becomes `verified = true`.
- [ ] Admin → Solana lists the linked wallet, both mints, and recorded transactions.
- [ ] No mainnet RPC URL appears anywhere in env or code.
- [ ] Internal CCT/CCPT ledger continues to work unchanged.
