"use client";

import { loadStripe } from "@stripe/stripe-js";

/*
  Start downloading Stripe.js as soon as the publishable key is known.

  Without this, the script is fetched only after the donor presses Pay and the API answers.
  Those two waits stack up, and the card form looks frozen while they run. Loading it early
  means the click has no download left to do.

  `loadStripe` keeps one instance per key, so calling this repeatedly is safe: the later real
  call reuses the same promise. A failure here is ignored on purpose — the card form still
  loads the script itself, so a network hiccup now cannot break the payment.
*/
const started = new Set();

export function preloadStripe(publishableKey) {
  const key = typeof publishableKey === "string" ? publishableKey.trim() : "";
  if (!key || typeof window === "undefined") return;
  if (!key.startsWith("pk_")) return;
  if (started.has(key)) return;

  started.add(key);
  try {
    // The promise is kept by loadStripe itself; this call only warms it.
    void loadStripe(key);
  } catch {
    started.delete(key);
  }
}

/* Reads the key out of a `payment/settings` response and warms it. */
export function preloadStripeFromSettings(res) {
  const gateways = res?.data?.gateways ?? {};
  const stripe = gateways?.stripe;
  const firstConfig = Array.isArray(stripe?.configurations) ? stripe.configurations[0] : null;

  /*
    `stripe.publishableKey` is the gateway the popup will actually draw its card with, so it is
    read first. The configuration list is only a fallback for an older response shape.
  */
  preloadStripe(
    stripe?.publishableKey ??
      firstConfig?.publishableKey ??
      res?.data?.stripePublishableKey ??
      res?.data?.publishableKey,
  );
}
