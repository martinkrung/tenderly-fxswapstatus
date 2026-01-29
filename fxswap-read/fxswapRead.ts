import {
  ActionFn,
  Context,
  Event,
  PeriodicEvent,
} from "@tenderly/actions";
import { ethers } from "ethers";
import axios from "axios";

// 24 hours in seconds
const TWENTY_FOUR_HOURS = 24 * 60 * 60;

// Network RPC URLs
const RPC_URLS: Record<string, string> = {
  BASE: "https://mainnet.base.org",
  ETHEREUM: "https://eth.llamarpc.com",
  ARBITRUM: "https://arb1.arbitrum.io/rpc",
  OPTIMISM: "https://mainnet.optimism.io",
  POLYGON: "https://polygon-rpc.com",
};

// ABI for pool functions
const POOL_ABI = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function donation_shares() view returns (uint256)",
  "function last_donation_release_ts() view returns (uint256)",
];

async function sendTelegramMessage(
  context: Context,
  message: string
): Promise<void> {
  const botToken = await context.secrets.get("TG_BOT_TOKEN");
  const chatId = await context.secrets.get("TG_CHAT_ID");

  const url = `https://api.telegram.org/bot${botToken}/sendMessage`;

  await axios.post(url, {
    chat_id: chatId,
    text: message,
    parse_mode: "HTML",
  });

  console.log("Telegram message sent");
}

export const readRefuelStatus: ActionFn = async (
  context: Context,
  event: Event
) => {
  const periodicEvent = event as PeriodicEvent;
  console.log(`Triggered at: ${periodicEvent.time}`);

  try {
    // Read config from storage
    const poolAddress = await context.storage.getStr("POOL_ADDRESS");
    const network = await context.storage.getStr("NETWORK");

    if (!poolAddress || !network) {
      throw new Error("POOL_ADDRESS or NETWORK not configured in storage");
    }

    const rpcUrl = RPC_URLS[network.toUpperCase()];
    if (!rpcUrl) {
      throw new Error(`Unknown network: ${network}`);
    }

    console.log(`Pool: ${poolAddress}`);
    console.log(`Network: ${network}`);

    // Setup provider
    const provider = new ethers.providers.JsonRpcProvider(rpcUrl);

    // Create pool contract instance
    const poolContract = new ethers.Contract(poolAddress, POOL_ABI, provider);

    // Read pool name and symbol
    const poolName = await poolContract.name();
    const poolSymbol = await poolContract.symbol();

    console.log("=== Pool Info ===");
    console.log(`Name: ${poolName}`);
    console.log(`Symbol: ${poolSymbol}`);
    console.log("=================");

    // Read refuel shares (donation_shares from contract)
    const refuelShares = await poolContract.donation_shares();

    // Read last refuel timestamp (last_donation_release_ts from contract)
    const lastRefuelTs = await poolContract.last_donation_release_ts();
    const lastReleaseTimestamp = lastRefuelTs.toNumber();
    const lastReleaseDate = new Date(lastReleaseTimestamp * 1000);

    // Calculate time since last release
    const now = Math.floor(Date.now() / 1000);
    const secondsSinceRelease = now - lastReleaseTimestamp;
    const hoursSinceRelease = secondsSinceRelease / 3600;

    console.log("=== Refuel Shares ===");
    console.log(`Refuel Shares (raw): ${refuelShares.toString()}`);
    console.log(
      `Refuel Shares (formatted): ${ethers.utils.formatUnits(refuelShares, 18)}`
    );
    console.log("=====================");

    // Check if donation_shares is 0
    if (refuelShares.isZero()) {
      console.log("🚨 WARNING: donation_shares is 0! Pool has no fuel for rebalancing!");

      const emptyAlert = `🚨 <b>${poolName} (${poolSymbol}) - No Fuel!</b>

<code>donation_shares</code> is <b>0</b>! The pool has no fuel left for rebalancing.

<b>Pool:</b> ${poolName}
<b>Symbol:</b> ${poolSymbol}
<b>Address:</b> <code>${poolAddress}</code>
<b>Network:</b> ${network}

Please add fuel to the pool.`;

      await sendTelegramMessage(context, emptyAlert);
    }

    console.log("=== Last Fuel Used to Reblance ===");
    console.log(`Timestamp (unix): ${lastReleaseTimestamp}`);
    console.log(`Date (UTC): ${lastReleaseDate.toUTCString()}`);
    console.log(`Date (ISO): ${lastReleaseDate.toISOString()}`);
    console.log(`Hours since last fuel used to rebalance: ${hoursSinceRelease.toFixed(2)}`);
    console.log("===================");

    // Check if more than 24 hours have passed
    if (secondsSinceRelease > TWENTY_FOUR_HOURS) {
      console.log("⚠️ WARNING: Last fuel used to reblance was more than 24 hours ago!");

      const alertMessage = `⚠️ <b>${poolName} (${poolSymbol}) Alert</b>

Last fuel used to reblance was more than 24 hours ago!

<b>Pool:</b> ${poolName}
<b>Symbol:</b> ${poolSymbol}
<b>Address:</b> <code>${poolAddress}</code>
<b>Network:</b> ${network}
<b>Last fuel used to rebalance:</b> ${lastReleaseDate.toUTCString()}
<b>Hours since last fuel used to rebalance:</b> ${hoursSinceRelease.toFixed(2)}

Please add fuel to the pool.`;

      await sendTelegramMessage(context, alertMessage);
    } else {
      console.log("✓ Last refuel is within 24 hours");
    }

    return {
      poolName,
      poolSymbol,
      refuelShares: refuelShares.toString(),
      lastRefuelTs: lastReleaseTimestamp,
      lastRefuelDate: lastReleaseDate.toISOString(),
      hoursSinceRefuel: hoursSinceRelease.toFixed(2),
    };
  } catch (error) {
    console.error("Error reading pool data:", error);
    throw error;
  }
};
