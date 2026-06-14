import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import db from "../db.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, session, topic } = await authenticate.webhook(request);

  console.log(`Received ${topic} webhook for ${shop}`);

  // Clean up shop-specific records on uninstallation
  try {
    await db.widgetSettings.deleteMany({ where: { shopDomain: shop } });
    await db.productPurchaseCount.deleteMany({ where: { shopDomain: shop } });
    await db.shop.deleteMany({ where: { shopDomain: shop } });
    
    if (session) {
      await db.session.deleteMany({ where: { shop } });
    }
  } catch (error) {
    console.error(`[ProofPulse] Error during uninstalled webhook cleanup for ${shop}:`, error);
  }

  return new Response();
};
