(function () {
  function getProductId() {
    // 1. Check ShopifyAnalytics meta
    if (window.ShopifyAnalytics?.meta?.page?.resourceType === 'product') {
      return window.ShopifyAnalytics.meta.page.resourceId;
    }
    // 2. Check meta.product
    if (window.meta?.product?.id) {
      return window.meta.product.id;
    }
    // 3. Try to parse from product json on window
    if (window.Shopify?.product?.id) {
      return window.Shopify.product.id;
    }
    // 4. Try from og:id meta tag
    const ogId = document.querySelector('meta[property="og:id"]');
    if (ogId) return ogId.getAttribute('content');
    
    return null;
  }

  function init() {
    const container = document.getElementById("proofpulse-widget-embed");
    if (!container) return;

    const shop = container.getAttribute("data-shop") || window.Shopify?.shop;
    const productId = getProductId();

    if (!productId || !shop) {
      // Not a product page, or missing shop domain context
      return;
    }

    const proxyUrl = `/apps/proofpulse/product/${productId}?shop=${encodeURIComponent(shop)}`;

    fetch(proxyUrl)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        if (!data || !data.show) {
          // If widget is disabled or count is below threshold, do not render
          return;
        }

        // Build widget element
        const widget = document.createElement("div");
        widget.className = "proofpulse-embed-container";

        // Apply merchant customized styling
        if (data.style) {
          widget.style.fontSize = data.style.fontSize || "14px";
          widget.style.color = data.style.color || "#1a1a1a";
          widget.style.backgroundColor = data.style.backgroundColor || "#ffffff";
          widget.style.borderRadius = data.style.borderRadius || "8px";
        }

        // Add contents
        const iconSpan = document.createElement("span");
        iconSpan.className = "proofpulse-icon";
        iconSpan.textContent = data.style.icon || "🔥";

        const textSpan = document.createElement("span");
        textSpan.className = "proofpulse-text";
        textSpan.textContent = data.label;

        widget.appendChild(iconSpan);
        widget.appendChild(textSpan);

        // Mount widget
        container.appendChild(widget);
      })
      .catch((err) => {
        console.error("[ProofPulse] Error fetching purchase metrics for embed:", err);
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
