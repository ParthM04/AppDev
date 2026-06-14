import { json } from "@remix-run/node";
import type { LoaderFunctionArgs } from "@remix-run/node";
import db from "../db.server";
import crypto from "crypto";

// Helper to normalize product ID from numeric or GID formats
function normalizeProductId(id: string): string {
  if (id.startsWith("gid://shopify/Product/")) {
    return id;
  }
  if (/^\d+$/.test(id)) {
    return `gid://shopify/Product/${id}`;
  }
  return id;
}

// Verify HMAC signature of shopify app proxy request
function verifyAppProxySignature(url: URL, apiSecret: string): boolean {
  const signature = url.searchParams.get("signature");
  if (!signature) return false;

  const params: Record<string, string> = {};
  for (const [key, value] of url.searchParams.entries()) {
    if (key !== "signature") {
      params[key] = value;
    }
  }

  const sortedKeys = Object.keys(params).sort();
  const inputString = sortedKeys
    .map((key) => `${key}=${params[key]}`)
    .join("");

  const calculatedSignature = crypto
    .createHmac("sha256", apiSecret)
    .update(inputString)
    .digest("hex");

  return calculatedSignature === signature;
}

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const url = new URL(request.url);
  const productIdRaw = params.productId;
  
  if (!productIdRaw) {
    return json({ error: "Product ID is required" }, { status: 400 });
  }
  
  const productId = normalizeProductId(productIdRaw);
  const shopDomain = url.searchParams.get("shop");

  if (!shopDomain) {
    return json({ error: "Shop parameter is required" }, { status: 400 });
  }

  // Security: Verify App Proxy Signature in production
  const apiSecret = process.env.SHOPIFY_API_SECRET || "";
  const isDev = process.env.NODE_ENV === "development";
  
  if (!isDev && apiSecret) {
    const isValidSignature = verifyAppProxySignature(url, apiSecret);
    if (!isValidSignature) {
      return json({ error: "Invalid signature verification" }, { status: 401 });
    }
  }

  try {
    // 1. Fetch widget settings for the shop
    let settings = await db.widgetSettings.findUnique({
      where: { shopDomain },
    });

    // Default settings if none are saved yet
    if (!settings) {
      settings = {
        id: "",
        shopDomain,
        enabled: true,
        displayStyle: "🔥 {count} people purchased this product",
        timeRange: "all-time",
        minThreshold: 0,
        fontSize: "14px",
        color: "#1a1a1a",
        backgroundColor: "#ffffff",
        borderRadius: "8px",
        icon: "🔥",
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    }

    // If widget is disabled, instruct widget frontend not to render
    if (!settings.enabled) {
      return json(
        { count: 0, label: "", show: false },
        {
          headers: {
            "Cache-Control": "public, max-age=60, stale-while-revalidate=30",
            "Access-Control-Allow-Origin": "*",
          },
        }
      );
    }

    // 2. Fetch purchase count for the product
    const purchaseCount = await db.productPurchaseCount.findUnique({
      where: {
        shopDomain_productId: {
          shopDomain,
          productId,
        },
      },
    });

    // Extract count based on settings timeRange
    let count = 0;
    if (purchaseCount) {
      switch (settings.timeRange) {
        case "24h":
          count = purchaseCount.count24h;
          break;
        case "7d":
          count = purchaseCount.count7d;
          break;
        case "30d":
          count = purchaseCount.count30d;
          break;
        case "all-time":
        default:
          count = purchaseCount.totalCount;
          break;
      }
    }

    // Check minimum threshold
    const show = count >= settings.minThreshold;

    // Construct customized label (replace {count} pattern)
    const label = settings.displayStyle.replace("{count}", count.toLocaleString());

    return json(
      {
        count,
        label,
        show,
        style: {
          fontSize: settings.fontSize,
          color: settings.color,
          backgroundColor: settings.backgroundColor,
          borderRadius: settings.borderRadius,
          icon: settings.icon,
        },
      },
      {
        headers: {
          "Cache-Control": "public, max-age=60, stale-while-revalidate=30", // CDN cache 60s
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  } catch (error) {
    console.error("[ProofPulse] Error in storefront API loader:", error);
    return json({ error: "Internal server error" }, { status: 500 });
  }
};
