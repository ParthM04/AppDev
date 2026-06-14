import { Page, Card, BlockStack, Text, List } from "@shopify/polaris";
import { TitleBar } from "@shopify/app-bridge-react";

export default function PrivacyPolicy() {
  return (
    <Page>
      <TitleBar title="Privacy Policy" />
      <Card>
        <BlockStack gap="400">
          <Text as="h1" variant="headingLg">
            ProofPulse Privacy Policy
          </Text>
          <Text as="p" variant="bodyMd" tone="subdued">
            Last Updated: June 13, 2026
          </Text>

          <Text as="p" variant="bodyMd">
            This Privacy Policy describes how ProofPulse ("we", "our", or "us") collects, uses, and discloses information when you install and use our Shopify application (the "App").
          </Text>

          <Text as="h2" variant="headingMd">
            1. Information We Collect
          </Text>
          <Text as="p" variant="bodyMd">
            When you install the App, we automatically access certain information from your Shopify account:
          </Text>
          <List>
            <List.Item>
              <strong>Shop details:</strong> We store your shop domain, access tokens, and settings to enable widget functionality.
            </List.Item>
            <List.Item>
              <strong>Order information:</strong> To compute social proof metrics, we process your store's orders (specifically order creation dates, items purchased, and quantities). We only store aggregated purchase counts and do not persist identifiable customer details.
            </List.Item>
          </List>

          <Text as="h2" variant="headingMd">
            2. How We Use Your Information
          </Text>
          <Text as="p" variant="bodyMd">
            We use the information we collect to:
          </Text>
          <List>
            <List.Item>Provide the core purchase counter and widget functionalities.</List.Item>
            <List.Item>Customize and style storefront widgets based on your preferences.</List.Item>
            <List.Item>Improve our App performance and prevent abuse.</List.Item>
          </List>

          <Text as="h2" variant="headingMd">
            3. Data Retention
          </Text>
          <Text as="p" variant="bodyMd">
            We retain your aggregated product purchase statistics and settings for as long as you maintain the App on your store. If you uninstall the App, we will purge all data associated with your store within 48 hours, in accordance with Shopify's data protection requirements.
          </Text>

          <Text as="h2" variant="headingMd">
            4. Your Rights & GDPR Compliance
          </Text>
          <Text as="p" variant="bodyMd">
            Under GDPR and other privacy legislations, you have rights to access, edit, or delete any data we have collected. Since we do not collect personal consumer data directly, requests for consumer data removal are handled via Shopify's mandatory GDPR compliance endpoints, which we support fully.
          </Text>
        </BlockStack>
      </Card>
    </Page>
  );
}
