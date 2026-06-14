import { Page, Card, BlockStack, Text } from "@shopify/polaris";
import { TitleBar } from "@shopify/app-bridge-react";

export default function TermsOfService() {
  return (
    <Page>
      <TitleBar title="Terms of Service" />
      <Card>
        <BlockStack gap="400">
          <Text as="h1" variant="headingLg">
            ProofPulse Terms of Service
          </Text>
          <Text as="p" variant="bodyMd" tone="subdued">
            Last Updated: June 13, 2026
          </Text>

          <Text as="p" variant="bodyMd">
            By installing and using the ProofPulse app, you agree to comply with and be bound by the following terms and conditions.
          </Text>

          <Text as="h2" variant="headingMd">
            1. Grant of License
          </Text>
          <Text as="p" variant="bodyMd">
            We grant you a limited, non-exclusive, non-transferable, revocable license to install and run the App on your Shopify store solely to display purchase counts and social proof metrics.
          </Text>

          <Text as="h2" variant="headingMd">
            2. Merchant Responsibilities
          </Text>
          <Text as="p" variant="bodyMd">
            You are responsible for ensuring that your utilization of the App satisfies your local laws and regulations. You must not:
          </Text>
          <Text as="p" variant="bodyMd">
            - Modify, reverse engineer, or decompile the storefront JavaScript code.
            - Falsify purchase data or counts in order to deceive consumers.
            - Use the App for any illegal or unauthorized purposes.
          </Text>

          <Text as="h2" variant="headingMd">
            3. Disclaimer of Warranties
          </Text>
          <Text as="p" variant="bodyMd">
            The App is provided "as is" and "as available" without any warranties of any kind, express or implied. We do not guarantee that the App will be completely bug-free, secure, or uninterrupted.
          </Text>

          <Text as="h2" variant="headingMd">
            4. Limitation of Liability
          </Text>
          <Text as="p" variant="bodyMd">
            In no event shall ProofPulse be liable for any indirect, incidental, special, or consequential damages (including loss of profits, revenue, or data) arising out of or in connection with your use or inability to use the App.
          </Text>

          <Text as="h2" variant="headingMd">
            5. Termination
          </Text>
          <Text as="p" variant="bodyMd">
            We reserve the right to suspend or terminate your access to the App at any time, with or without cause. Uninstalling the App terminates your license to use it.
          </Text>
        </BlockStack>
      </Card>
    </Page>
  );
}
