import db from "../db.server";

const ORDERS_QUERY = `#graphql
  query getOrders($cursor: String, $query: String) {
    orders(first: 50, after: $cursor, query: $query) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        id
        createdAt
        lineItems(first: 50) {
          nodes {
            product {
              id
            }
            quantity
          }
        }
      }
    }
  }
`;

/**
 * Synchronizes purchase counts for a shop by querying the Shopify GraphQL Admin API
 * for orders created within the last 30 days and updating ProductPurchaseCount records.
 */
export async function syncProductPurchases(shopDomain: string, admin: any) {
  console.log(`[ProofPulse] Starting purchase sync for shop: ${shopDomain}`);

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  
  const oneDayAgo = new Date();
  oneDayAgo.setDate(oneDayAgo.getDate() - 24);

  // Map to hold aggregated counts: productId -> counters
  const productCounts: Record<string, { total: number; c24h: number; c7d: number; c30d: number }> = {};

  let hasNextPage = true;
  let cursor: string | null = null;

  try {
    // 1. Fetch orders from the last 30 days to calculate rolling windows
    while (hasNextPage) {
      const response: any = await admin.graphql(ORDERS_QUERY, {
        variables: {
          cursor,
          query: `created_at:>=${thirtyDaysAgo.toISOString()}`,
        },
      });
      
      const responseJson: any = await response.json();
      
      if (responseJson.errors) {
        console.error("[ProofPulse] GraphQL Errors fetching 30d orders:", responseJson.errors);
        break;
      }

      const ordersData: any = responseJson.data?.orders;
      if (!ordersData) break;

      const nodes = ordersData.nodes || [];
      for (const order of nodes) {
        const createdAt = new Date(order.createdAt);
        const lineItems = order.lineItems?.nodes || [];

        for (const item of lineItems) {
          const productId = item.product?.id;
          if (!productId) continue;

          const quantity = item.quantity || 0;

          if (!productCounts[productId]) {
            productCounts[productId] = { total: 0, c24h: 0, c7d: 0, c30d: 0 };
          }

          productCounts[productId].c30d += quantity;
          if (createdAt >= sevenDaysAgo) {
            productCounts[productId].c7d += quantity;
          }
          if (createdAt >= oneDayAgo) {
            productCounts[productId].c24h += quantity;
          }
        }
      }

      hasNextPage = ordersData.pageInfo.hasNextPage;
      cursor = ordersData.pageInfo.endCursor;
    }

    // 2. Fetch all-time orders (paginated up to a safety limit, e.g. 5 pages / 250 orders)
    hasNextPage = true;
    cursor = null;
    let pageCount = 0;
    const maxPages = 5;

    while (hasNextPage && pageCount < maxPages) {
      const response: any = await admin.graphql(ORDERS_QUERY, {
        variables: {
          cursor,
          query: "",
        },
      });
      
      const responseJson: any = await response.json();
      if (responseJson.errors) {
        console.error("[ProofPulse] GraphQL Errors fetching all-time orders:", responseJson.errors);
        break;
      }

      const ordersData: any = responseJson.data?.orders;
      if (!ordersData) break;

      const nodes = ordersData.nodes || [];
      for (const order of nodes) {
        const lineItems = order.lineItems?.nodes || [];
        for (const item of lineItems) {
          const productId = item.product?.id;
          if (!productId) continue;

          const quantity = item.quantity || 0;
          if (!productCounts[productId]) {
            productCounts[productId] = { total: 0, c24h: 0, c7d: 0, c30d: 0 };
          }
          productCounts[productId].total += quantity;
        }
      }

      hasNextPage = ordersData.pageInfo.hasNextPage;
      cursor = ordersData.pageInfo.endCursor;
      pageCount++;
    }

    // 3. Persist counts to the database
    const upsertPromises = Object.entries(productCounts).map(async ([productId, counts]) => {
      // Ensure all-time total is at least as large as the 30-day count
      const total = Math.max(counts.total, counts.c30d);
      
      return db.productPurchaseCount.upsert({
        where: {
          shopDomain_productId: {
            shopDomain,
            productId,
          },
        },
        update: {
          totalCount: total,
          count24h: counts.c24h,
          count7d: counts.c7d,
          count30d: counts.c30d,
          updatedAt: new Date(),
        },
        create: {
          shopDomain,
          productId,
          totalCount: total,
          count24h: counts.c24h,
          count7d: counts.c7d,
          count30d: counts.c30d,
        },
      });
    });

    await Promise.all(upsertPromises);
    console.log(`[ProofPulse] Sync completed successfully for ${shopDomain}. Synced ${Object.keys(productCounts).length} products.`);
  } catch (error) {
    console.error(`[ProofPulse] Error syncing purchase counts for ${shopDomain}:`, error);
  }
}

/**
 * Increments purchase counts for a shop by parsing order line items from a webhook payload.
 */
export async function incrementProductPurchases(shopDomain: string, orderPayload: any) {
  console.log(`[ProofPulse] Incrementing purchase count for shop: ${shopDomain}`);
  const lineItems = orderPayload?.line_items || [];

  for (const item of lineItems) {
    const numericProductId = item.product_id;
    if (!numericProductId) continue;

    const productId = `gid://shopify/Product/${numericProductId}`;
    const quantity = item.quantity || 1;

    try {
      await db.productPurchaseCount.upsert({
        where: {
          shopDomain_productId: {
            shopDomain,
            productId,
          },
        },
        update: {
          totalCount: { increment: quantity },
          count24h: { increment: quantity },
          count7d: { increment: quantity },
          count30d: { increment: quantity },
          updatedAt: new Date(),
        },
        create: {
          shopDomain,
          productId,
          totalCount: quantity,
          count24h: quantity,
          count7d: quantity,
          count30d: quantity,
        },
      });
      console.log(`[ProofPulse] Incremented count for ${productId} by ${quantity}`);
    } catch (error) {
      console.error(`[ProofPulse] Error incrementing count for ${productId}:`, error);
    }
  }
}

