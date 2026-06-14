(function () {
  function init() {
    const container = document.getElementById("proofpulse-widget");
    if (!container) return;

    const productId = container.getAttribute("data-product-id");
    const shop = container.getAttribute("data-shop");

    if (!productId || !shop) {
      console.warn("[ProofPulse] Missing product-id or shop domain attributes");
      return;
    }

    // Call storefront API via App Proxy (relative url bypasses CORS)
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
        widget.className = "proofpulse-container";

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
        console.error("[ProofPulse] Error fetching purchase metrics:", err);
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
