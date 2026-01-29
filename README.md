# Read Curve FXPool Status

Tenderly Web3 Action that monitors a FXswap Curve pool and sends Telegram alerts when:
- No refuel is used for rebalancing in 24h
- `donation_shares` is 0 (pool has no fuel)

## Pool

- **Contract**: `0x1c53971800c111a32b7889177c56e3488cfe0be0`
- **Network**: Base

## How It Works

1. Reads pool address and network from storage
2. Connects to the network via public RPC
3. Reads pool name, symbol, refuel shares, and last refuel timestamp
4. If `donation_shares` is 0, sends a Telegram alert (no fuel left)
5. If last rebalancing event supported by fuel is more than 24 hours ago, sends a Telegram alert

---

## Section 1: Use the Existing Code

If you already have a Tenderly account and the CLI installed, follow these steps to deploy.

### Prerequisites

- [Tenderly CLI](https://github.com/Tenderly/tenderly-cli) installed and authenticated (`tenderly login`)
- Node.js 18+

### 1. Create tenderly.yaml

Copy the example file and fill in your values. Run `tenderly whoami` to get your account ID and username:

```bash
cp tenderly.yaml.example tenderly.yaml
```

```yaml
account_id: "your-account-id"
actions:
  your-username/fxswap-read:
    runtime: v2
    sources: fxswap-read
    specs:
      readRefuelStatus:
        description: "Read refuel status from FXswap pool"
        function: fxswapRead:readRefuelStatus
        trigger:
          type: periodic
          periodic:
            cron: "10 */12 * * *"  # Every 12 hours at :10
```

### 2. Configure Secrets and Storage in Tenderly Dashboard

In **Actions → Storage** add:

| Key | Description | Example |
|-----|-------------|---------|
| `POOL_ADDRESS` | Pool contract address | `0x1c53971800c111a32b7889177c56e3488cfe0be0` |
| `NETWORK` | Network name | `BASE` |

Supported networks: `BASE`, `ETHEREUM`, `ARBITRUM`, `OPTIMISM`, `POLYGON`

In **Actions → Secrets** add:

| Secret Key | Description | Example |
|------------|-------------|---------|
| `TG_BOT_TOKEN` | Bot token from BotFather | `123456789:ABCdef...` |
| `TG_CHAT_ID` | Your numeric chat ID | `123456789` |

(See [Section 2](#create-a-telegram-bot) for how to create a bot and get your chat ID.)

### 3. Install, Build, and Deploy

```bash
cd fxswap-read
npm install
```

```bash
tenderly actions build
tenderly actions deploy
```

Or use the included script:

```bash
./run_everything.sh
```

### Schedule

The action runs every 12 hours at :10 past the hour (00:10 and 12:10 UTC). Modify the cron expression in `tenderly.yaml` to change the schedule:

| Schedule | Cron Expression |
|----------|-----------------|
| Daily at midnight UTC | `0 0 * * *` |
| Daily at 12:00 UTC | `0 12 * * *` |
| Every 6 hours | `0 */6 * * *` |
| Every Monday at 9:00 UTC | `0 9 * * 1` |

### Monitoring

View execution logs in the Tenderly Dashboard under **Actions → Executions**.

The action logs:
- Pool name and symbol
- Refuel shares (raw and formatted)
- Last refuel timestamp
- Hours since last refuel

---

## Section 2: Start from Scratch

If you have no Tenderly account or CLI set up, start here.

### Install Tenderly CLI

**macOS:**
```bash
curl https://raw.githubusercontent.com/Tenderly/tenderly-cli/master/scripts/install-macos.sh | sh
```

**Linux:**
```bash
curl https://raw.githubusercontent.com/Tenderly/tenderly-cli/master/scripts/install-linux.sh | sh
```

### Create a Tenderly Account and Log In

1. Sign up at [tenderly.co](https://tenderly.co) (free tier is enough)
2. Authenticate the CLI:

```bash
tenderly login
```

3. Check your account info (you'll need the account ID and username for `tenderly.yaml`):

```bash
tenderly whoami
```

### Initialize a New Project (optional)

Only needed if you want to create a fresh project instead of using the existing `fxswap-read` folder:

```bash
tenderly actions init
```

Or with specific options:

```bash
tenderly actions init --sources=actions --language=typescript
```

### Create a Telegram Bot

1. Message [@BotFather](https://t.me/BotFather) on Telegram
2. Send `/newbot` and follow the prompts
3. Copy the bot token (e.g., `123456789:ABCdefGHIjklMNOpqrsTUVwxyz`)

### Get Your Chat ID

1. Start a conversation with your new bot (send any message)
2. Visit: `https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getUpdates`
3. Find your chat ID in the response:

```bash
curl "https://api.telegram.org/bot123456789:ABCdefGHIjklMNOpqrsTUVwxyz/getUpdates"
```

Example response:
```json
{
  "ok": true,
  "result": [{
    "message": {
      "chat": {
        "id": 123456789,
        "first_name": "Your Name",
        "type": "private"
      }
    }
  }]
}
```
The `id` field (123456789) is your `TG_CHAT_ID`.

### Get an RPC (optional)

The code uses free public RPCs by default. If you want to use Tenderly's RPC instead:

Enable Node RPC in Tenderly Dashboard → Go to your project → Node RPC and enable the network you need.

### Continue with Section 1

Once you have the CLI installed, a Telegram bot created, and your account info ready, go back to [Section 1](#section-1-use-the-existing-code) to configure and deploy.

---

## Tenderly CLI Reference

| Command | Description |
|---------|-------------|
| `tenderly actions init` | Initialize a new Web3 Actions project |
| `tenderly actions init --sources=actions --language=typescript` | Init with custom folder and language |
| `tenderly actions build` | Build the project locally |
| `tenderly actions deploy` | Deploy actions to Tenderly (zero downtime) |
| `tenderly actions publish` | Publish without auto-execution (start manually via Dashboard) |

