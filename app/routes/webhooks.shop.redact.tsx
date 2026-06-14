import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import db from "../db.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  console.log("[ProofPulse] Received GDPR shop/redact webhook");
  
  try {
    const { shop, topic } = await authenticate.webhook(request);
    console.log(`[ProofPulse] Validated GDPR ${topic} webhook for shop: ${shop}`);
    
    // Purge all shop details from database to satisfy GDPR requirements
    await db.widgetSettings.deleteMany({ where: { shopDomain: shop } });
    await db.productPurchaseCount.deleteMany({ where: { shopDomain: shop } });
    await db.shop.deleteMany({ where: { shopDomain: shop } });
    await db.session.deleteMany({ where: { shop } });
    
    return new Response(JSON.stringify({ message: "Shop data purged successfully" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("[ProofPulse] GDPR shop/redact webhook error:", error);
    return new Response("Webhook verification failed", { status: 401 });
  }
};
