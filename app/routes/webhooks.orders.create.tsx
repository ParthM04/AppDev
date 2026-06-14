import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate, unauthenticated } from "../shopify.server";
import { syncProductPurchases, incrementProductPurchases } from "../utils/purchaseCounter";

export const action = async ({ request }: ActionFunctionArgs) => {
  console.log("[ProofPulse] Received orders/create webhook");
  const { shop, admin, topic, payload } = await authenticate.webhook(request);

  console.log(`[ProofPulse] Validated ${topic} webhook for shop: ${shop}`);

  let adminClient = admin;
  if (!adminClient) {
    try {
      const auth = await unauthenticated.admin(shop);
      adminClient = auth.admin;
    } catch (error) {
      console.error(`[ProofPulse] Failed to initialize unauthenticated admin client for ${shop}:`, error);
      return new Response("Could not authorize Admin API", { status: 401 });
    }
  }

  // Increment counts from webhook payload directly (reliable without Protected Customer Data API access)
  try {
    await incrementProductPurchases(shop, payload);
  } catch (error) {
    console.error(`[ProofPulse] Error incrementing purchases from webhook payload:`, error);
  }

  // Sync purchase counts for the shop in the background/async or inline (historical order backfill)
  try {
    await syncProductPurchases(shop, adminClient);
    return new Response("OK", { status: 200 });
  } catch (error) {
    console.warn(`[ProofPulse] Historical order sync failed or blocked:`, error);
    // Return 200 since we processed the incremental webhook successfully
    return new Response("Webhook processed, sync failed", { status: 200 });
  }
};

