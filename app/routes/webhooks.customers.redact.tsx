import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  console.log("[ProofPulse] Received GDPR customers/redact webhook");
  
  try {
    const { shop, topic } = await authenticate.webhook(request);
    console.log(`[ProofPulse] Validated GDPR ${topic} webhook for shop: ${shop}`);
    
    // We do not store any customer personal data, so nothing to redact
    return new Response(JSON.stringify({ message: "No customer personal data to redact" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("[ProofPulse] GDPR customers/redact webhook error:", error);
    return new Response("Webhook verification failed", { status: 401 });
  }
};
