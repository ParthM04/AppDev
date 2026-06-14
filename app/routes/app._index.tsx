import { useState, useEffect } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useLoaderData, useSubmit, useNavigation, useActionData } from "@remix-run/react";
import {
  Page,
  Layout,
  Text,
  Card,
  Button,
  BlockStack,
  Box,
  InlineStack,
  TextField,
  Select,
  Checkbox,
  Banner,
} from "@shopify/polaris";
import { TitleBar, SaveBar } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import db from "../db.server";
import { syncProductPurchases } from "../utils/purchaseCounter";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shopDomain = session.shop;

  // 1. Fetch existing settings or use default values
  let settings = await db.widgetSettings.findUnique({
    where: { shopDomain },
  });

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
      backgroundColor: "#f9f9f9",
      borderRadius: "8px",
      icon: "🔥",
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  // 2. Fetch count of active purchase count records for this shop to show summary stats
  const totalCountedProducts = await db.productPurchaseCount.count({
    where: { shopDomain },
  });

  return json({ settings, totalCountedProducts });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session, admin } = await authenticate.admin(request);
  const shopDomain = session.shop;
  
  const formData = await request.formData();
  const intent = formData.get("intent");

  // Sync purchase data manually from Shopify API
  if (intent === "sync") {
    try {
      await syncProductPurchases(shopDomain, admin);
      return json({ success: true, message: "Manual sync completed successfully!" });
    } catch (error) {
      console.error("[ProofPulse] Manual sync error:", error);
      return json({ success: false, message: "Manual sync failed. Check server logs." }, { status: 500 });
    }
  }

  // Save customized widget configuration
  if (intent === "save") {
    const enabled = formData.get("enabled") === "true";
    const displayStyle = formData.get("displayStyle") as string;
    const timeRange = formData.get("timeRange") as string;
    const minThreshold = parseInt(formData.get("minThreshold") as string, 10) || 0;
    const fontSize = formData.get("fontSize") as string;
    const color = formData.get("color") as string;
    const backgroundColor = formData.get("backgroundColor") as string;
    const borderRadius = formData.get("borderRadius") as string;
    const icon = formData.get("icon") as string;

    try {
      const updatedSettings = await db.widgetSettings.upsert({
        where: { shopDomain },
        update: {
          enabled,
          displayStyle,
          timeRange,
          minThreshold,
          fontSize,
          color,
          backgroundColor,
          borderRadius,
          icon,
        },
        create: {
          shopDomain,
          enabled,
          displayStyle,
          timeRange,
          minThreshold,
          fontSize,
          color,
          backgroundColor,
          borderRadius,
          icon,
        },
      });

      // Also ensure the Shop entry exists
      await db.shop.upsert({
        where: { shopDomain },
        update: {},
        create: { shopDomain },
      });

      return json({ success: true, message: "Settings saved successfully!", settings: updatedSettings });
    } catch (error) {
      console.error("[ProofPulse] Error saving settings:", error);
      return json({ success: false, message: "Failed to save settings." }, { status: 500 });
    }
  }

  return json({ success: false, message: "Invalid action" }, { status: 400 });
};

export default function Index() {
  const { settings, totalCountedProducts } = useLoaderData<typeof loader>();
  const submit = useSubmit();
  const navigation = useNavigation();
  const actionData = useActionData<typeof action>();

  // Widget settings states
  const [enabled, setEnabled] = useState(settings.enabled);
  const [displayStyle, setDisplayStyle] = useState(settings.displayStyle);
  const [timeRange, setTimeRange] = useState(settings.timeRange);
  const [minThreshold, setMinThreshold] = useState(String(settings.minThreshold));
  const [fontSize, setFontSize] = useState(settings.fontSize);
  const [color, setColor] = useState(settings.color);
  const [backgroundColor, setBackgroundColor] = useState(settings.backgroundColor);
  const [borderRadius, setBorderRadius] = useState(settings.borderRadius);
  const [icon, setIcon] = useState(settings.icon);
  const [showBanner, setShowBanner] = useState(true);

  const isSaving = navigation.state === "submitting" && navigation.formData?.get("intent") === "save";
  const isSyncing = navigation.state === "submitting" && navigation.formData?.get("intent") === "sync";

  // Sync state variables with loader settings when they change (e.g. after database update)
  useEffect(() => {
    setEnabled(settings.enabled);
    setDisplayStyle(settings.displayStyle);
    setTimeRange(settings.timeRange);
    setMinThreshold(String(settings.minThreshold));
    setFontSize(settings.fontSize);
    setColor(settings.color);
    setBackgroundColor(settings.backgroundColor);
    setBorderRadius(settings.borderRadius);
    setIcon(settings.icon);
  }, [settings]);

  // Handle Toast feedback for actions
  useEffect(() => {
    if (actionData) {
      const globalShopify = typeof window !== "undefined" && (window as any).shopify;
      if (globalShopify) {
        if (actionData.success) {
          globalShopify.toast.show(actionData.message || "Settings updated successfully");
        } else {
          globalShopify.toast.show(actionData.message || "An error occurred", { isError: true });
        }
      }
    }
  }, [actionData]);

  // Check if form is dirty compared to settings in the DB
  const isDirty =
    enabled !== settings.enabled ||
    displayStyle !== settings.displayStyle ||
    timeRange !== settings.timeRange ||
    Number(minThreshold) !== settings.minThreshold ||
    fontSize !== settings.fontSize ||
    color !== settings.color ||
    backgroundColor !== settings.backgroundColor ||
    borderRadius !== settings.borderRadius ||
    icon !== settings.icon;

  // Log dirty state check in the console for debugging
  useEffect(() => {
    console.log("[ProofPulse] Form values comparison:", {
      isDirty,
      enabled: `${enabled} (state) vs ${settings.enabled} (db)`,
      displayStyle: `"${displayStyle}" (state) vs "${settings.displayStyle}" (db)`,
      timeRange: `"${timeRange}" (state) vs "${settings.timeRange}" (db)`,
      minThreshold: `${Number(minThreshold)} (state) vs ${settings.minThreshold} (db)`,
      fontSize: `"${fontSize}" (state) vs "${settings.fontSize}" (db)`,
      color: `"${color}" (state) vs "${settings.color}" (db)`,
      backgroundColor: `"${backgroundColor}" (state) vs "${settings.backgroundColor}" (db)`,
      borderRadius: `"${borderRadius}" (state) vs "${settings.borderRadius}" (db)`,
      icon: `"${icon}" (state) vs "${settings.icon}" (db)`
    });
  }, [isDirty, enabled, displayStyle, timeRange, minThreshold, fontSize, color, backgroundColor, borderRadius, icon, settings]);

  // Fallback explicit SaveBar display control using App Bridge global API
  useEffect(() => {
    const globalShopify = typeof window !== "undefined" && (window as any).shopify;
    if (globalShopify && globalShopify.saveBar) {
      if (isDirty) {
        console.log("[ProofPulse] Explicitly showing App Bridge SaveBar");
        globalShopify.saveBar.show("proofpulse-settings-save-bar");
      } else {
        console.log("[ProofPulse] Explicitly hiding App Bridge SaveBar");
        globalShopify.saveBar.hide("proofpulse-settings-save-bar");
      }
    }
  }, [isDirty]);

  const handleSave = () => {
    const formData = new FormData();
    formData.append("intent", "save");
    formData.append("enabled", String(enabled));
    formData.append("displayStyle", displayStyle);
    formData.append("timeRange", timeRange);
    formData.append("minThreshold", minThreshold);
    formData.append("fontSize", fontSize);
    formData.append("color", color);
    formData.append("backgroundColor", backgroundColor);
    formData.append("borderRadius", borderRadius);
    formData.append("icon", icon);
    
    submit(formData, { method: "POST", action: "?index" });
  };

  const handleDiscard = () => {
    setEnabled(settings.enabled);
    setDisplayStyle(settings.displayStyle);
    setTimeRange(settings.timeRange);
    setMinThreshold(String(settings.minThreshold));
    setFontSize(settings.fontSize);
    setColor(settings.color);
    setBackgroundColor(settings.backgroundColor);
    setBorderRadius(settings.borderRadius);
    setIcon(settings.icon);
  };

  const handleSync = () => {
    const formData = new FormData();
    formData.append("intent", "sync");
    submit(formData, { method: "POST", action: "?index" });
  };

  const timeRangeOptions = [
    { label: "All-time", value: "all-time" },
    { label: "Last 24 Hours", value: "24h" },
    { label: "Last 7 Days", value: "7d" },
    { label: "Last 30 Days", value: "30d" },
  ];

  const iconOptions = [
    { label: "🔥 Fire", value: "🔥" },
    { label: "👥 Group/People", value: "👥" },
    { label: "⭐ Star", value: "⭐" },
    { label: "🛍️ Shopping Bag", value: "🛍️" },
    { label: "📦 Box", value: "📦" },
    { label: "❤️ Heart", value: "❤️" },
  ];

  // Live preview calculations
  const previewCount = 127;
  const previewText = displayStyle.replace("{count}", previewCount.toLocaleString());

  return (
    <Page>
      <TitleBar title="ProofPulse Widget Settings" />
      
      <SaveBar id="proofpulse-settings-save-bar" open={isDirty}>
        <button variant="primary" onClick={handleSave} disabled={isSaving}>
          {isSaving ? "Saving..." : "Save"}
        </button>
        <button onClick={handleDiscard} disabled={isSaving}>
          Discard
        </button>
      </SaveBar>

      <BlockStack gap="500">
        {showBanner && (
          <Banner
            title="Complete your setup: Add the widget to your storefront"
            tone="info"
            onDismiss={() => setShowBanner(false)}
            action={{
              content: "Customize in Theme Editor",
              url: `https://${settings.shopDomain}/admin/themes/current/editor?context=apps`,
              target: "_blank",
            }}
          >
            <p>
              To start showing purchase proof notifications on your product pages, make sure to enable the <strong>ProofPulse Widget</strong> app block in your Shopify Theme Editor.
            </p>
          </Banner>
        )}

        <Layout>
          {/* Main settings column */}
          <Layout.Section>
            <BlockStack gap="500">
              <Card>
                <BlockStack gap="400">
                  <Text as="h2" variant="headingMd">
                    Widget Settings
                  </Text>
                  
                  <Checkbox
                    label="Enable ProofPulse Widget on Storefront"
                    checked={enabled}
                    onChange={(val: boolean) => setEnabled(val)}
                  />

                  <Select
                    label="Icon Selection"
                    options={iconOptions}
                    value={icon}
                    onChange={(val: string) => setIcon(val)}
                  />

                  <TextField
                    label="Display Style Template"
                    value={displayStyle}
                    onChange={(val: string) => setDisplayStyle(val)}
                    helpText="Use {count} where you want the number of purchases to appear. E.g., '🔥 {count} people purchased this product'"
                    autoComplete="off"
                  />

                  <Select
                    label="Purchase Counting Time Window"
                    options={timeRangeOptions}
                    value={timeRange}
                    onChange={(val: string) => setTimeRange(val)}
                  />

                  <TextField
                    label="Minimum Purchase Threshold"
                    type="number"
                    value={minThreshold}
                    onChange={(val: string) => setMinThreshold(val)}
                    helpText="Only display the widget if purchases are equal to or greater than this number."
                    autoComplete="off"
                  />
                </BlockStack>
              </Card>

              <Card>
                <BlockStack gap="400">
                  <Text as="h2" variant="headingMd">
                    Appearance Customization
                  </Text>

                  <TextField
                    label="Font Size"
                    value={fontSize}
                    onChange={(val: string) => setFontSize(val)}
                    placeholder="e.g. 14px or 0.9rem"
                    autoComplete="off"
                  />

                  <TextField
                    label="Text Color"
                    value={color}
                    onChange={(val: string) => setColor(val)}
                    placeholder="Hex color e.g., #1a1a1a"
                    autoComplete="off"
                  />

                  <TextField
                    label="Background Color"
                    value={backgroundColor}
                    onChange={(val: string) => setBackgroundColor(val)}
                    placeholder="Hex color e.g., #ffffff"
                    autoComplete="off"
                  />

                  <TextField
                    label="Border Radius"
                    value={borderRadius}
                    onChange={(val: string) => setBorderRadius(val)}
                    placeholder="e.g. 8px"
                    autoComplete="off"
                  />
                </BlockStack>
              </Card>
            </BlockStack>
          </Layout.Section>

          {/* Sidebar preview column */}
          <Layout.Section variant="oneThird">
            <BlockStack gap="500">
              <Card>
                <BlockStack gap="400">
                  <Text as="h2" variant="headingMd">
                    Live Storefront Preview
                  </Text>
                  <Text as="p" variant="bodySm" tone="subdued">
                    This is how the widget will appear on your product pages.
                  </Text>

                  <Box
                    padding="400"
                    background="bg-surface-secondary"
                    borderRadius="200"
                    borderColor="border"
                    borderWidth="025"
                  >
                    {enabled ? (
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "8px",
                          fontSize: fontSize || "14px",
                          color: color || "#1a1a1a",
                          backgroundColor: backgroundColor || "#f9f9f9",
                          borderRadius: borderRadius || "8px",
                          padding: "10px 16px",
                          border: "1px solid rgba(0, 0, 0, 0.1)",
                          boxShadow: "0 2px 4px rgba(0,0,0,0.05)",
                          fontWeight: "500",
                          fontFamily: "Inter, system-ui, sans-serif",
                          transition: "all 0.2s ease-in-out",
                        }}
                      >
                        <span>{icon}</span>
                        <span>{previewText}</span>
                      </div>
                    ) : (
                      <Text tone="subdued" as="p">
                        Widget is currently disabled.
                      </Text>
                    )}
                  </Box>
                </BlockStack>
              </Card>

              <Card>
                <BlockStack gap="400">
                  <Text as="h2" variant="headingMd">
                    Data Sync & Status
                  </Text>
                  
                  <BlockStack gap="100">
                    <Text as="p" variant="bodyMd">
                      Currently tracking purchase data for:
                    </Text>
                    <Text as="p" variant="headingLg" tone="success">
                      {totalCountedProducts} Products
                    </Text>
                  </BlockStack>

                  <Text as="p" variant="bodySm" tone="subdued">
                    Purchase data automatically updates on order events. Click below to manually force a recalculation of all-time order history.
                  </Text>

                  <Button
                    loading={isSyncing}
                    onClick={handleSync}
                    variant="secondary"
                  >
                    Sync Historical Orders
                  </Button>
                </BlockStack>
              </Card>
            </BlockStack>
          </Layout.Section>
        </Layout>
      </BlockStack>
    </Page>
  );
}
