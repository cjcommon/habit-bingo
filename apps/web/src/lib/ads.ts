import { AdMob, MaxAdContentRating } from "@capacitor-community/admob";
import { Capacitor } from "@capacitor/core";

const TEST_INTERSTITIAL_ID = "ca-app-pub-3940256099942544/1033173712";
const TEST_REWARDED_ID = "ca-app-pub-3940256099942544/5224354917";
const BINGO_AD_COUNT_KEY = "habitbingo:ads:bingo-completions";
const INTERSTITIAL_FREQUENCY = 3;
const INTERSTITIAL_COOLDOWN_MS = 60_000;

const interstitialAdId =
  import.meta.env.VITE_ADMOB_INTERSTITIAL_ID || TEST_INTERSTITIAL_ID;
const rewardedAdId =
  import.meta.env.VITE_ADMOB_REWARDED_ID || TEST_REWARDED_ID;
const isTesting = import.meta.env.VITE_ADMOB_TESTING !== "false";

/** Ads are currently configured for the Android Capacitor app only. */
export const adsAvailable = Capacitor.getPlatform() === "android";

let initialization: Promise<void> | null = null;
let lastInterstitialAt = 0;

function initialize(): Promise<void> {
  if (!adsAvailable) return Promise.resolve();
  if (!initialization) {
    initialization = AdMob.initialize({
      initializeForTesting: isTesting,
      maxAdContentRating: MaxAdContentRating.General,
    }).catch((error) => {
      initialization = null;
      throw error;
    });
  }
  return initialization;
}

export async function initializeAds(): Promise<void> {
  try {
    await initialize();
  } catch (error) {
    console.warn("AdMob initialization failed", error);
  }
}

async function showInterstitial(): Promise<boolean> {
  if (!adsAvailable) return false;
  try {
    await initialize();
    const { adUnitId } = await AdMob.prepareInterstitial({
      adId: interstitialAdId,
      isTesting,
    });
    await AdMob.showInterstitial({ adId: adUnitId });
    return true;
  } catch (error) {
    console.warn("Interstitial ad unavailable", error);
    return false;
  }
}

function nextBingoCount(): number {
  try {
    const current = Number.parseInt(localStorage.getItem(BINGO_AD_COUNT_KEY) ?? "0", 10);
    const next = Number.isFinite(current) && current >= 0 ? current + 1 : 1;
    localStorage.setItem(BINGO_AD_COUNT_KEY, String(next));
    return next;
  } catch {
    return 1;
  }
}

/**
 * Shows an interstitial after every third bingo completion.
 * The counter advances even when an ad is unavailable so a failed load
 * does not cause the next bingo to show an unexpected ad.
 */
export async function maybeShowBingoInterstitial(): Promise<boolean> {
  const count = nextBingoCount();
  if (
    count % INTERSTITIAL_FREQUENCY !== 0 ||
    Date.now() - lastInterstitialAt < INTERSTITIAL_COOLDOWN_MS
  ) {
    return false;
  }
  lastInterstitialAt = Date.now();
  return showInterstitial();
}

/** Returns true only after the user has earned the rewarded ad reward. */
export async function showRewardedShuffle(): Promise<boolean> {
  if (!adsAvailable) return false;
  try {
    await initialize();
    const { adUnitId } = await AdMob.prepareRewardVideoAd({
      adId: rewardedAdId,
      isTesting,
    });
    await AdMob.showRewardVideoAd({ adId: adUnitId });
    return true;
  } catch (error) {
    console.warn("Rewarded ad unavailable", error);
    return false;
  }
}
