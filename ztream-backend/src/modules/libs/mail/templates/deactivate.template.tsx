import { SessionMetadata } from '@/src/shared/types/session-metadata.type';
import {
  Body,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Section,
  Tailwind,
  Text,
} from '@react-email/components';
import * as React from 'react';

interface DeactivateTemplateProps {
  token: string;
  metadata: SessionMetadata;
}

export function DeactivateTemplate({
  token,
  metadata,
}: DeactivateTemplateProps): React.ReactNode {
  return (
    <Html>
      <Head />
      <Preview>Account deactivation</Preview>
      <Tailwind>
        <Body className="max-w-2xl mx-auto p-6 bg-slate-50">
          <Section className="text-center mb-8">
            <Heading className="text-3xl text-black font-bold">
              Account deactivation
            </Heading>
            <Text className="text-black text-base mt-2">
              You have requested to deactivate your Ztream account.
            </Text>
            <Text className="text-black text-base mt-2">
              Use the following code to confirm deactivation:
            </Text>
            <Text className="text-2xl font-bold tracking-widest text-[#AE1818] mt-4">
              {token}
            </Text>
          </Section>

          <Section className="bg-gray-100 rounded-lg p-6 mb-6">
            <Heading className="text-xl font-semibold text-[#AE1818]">
              Information about the request:
            </Heading>
            <ul className="list-disc list-inside mt-2">
              <li>
                📍 Location: {metadata.location.country},{' '}
                {metadata.location.city}
              </li>
              <li>💻 Operating system: {metadata.device.os}</li>
              <li>🌐 Browser: {metadata.device.browser}</li>
              <li>🔢 IP address: {metadata.ip}</li>
            </ul>

            <Text className="text-gray-600 mt-2">
              If you did not initiate this request, please ignore this message.
              Your account will remain active.
            </Text>
          </Section>

          <Section className="text-center mt-8">
            <Text className="text-gray-600">
              If you have any questions or encounter difficulties, please do not
              hesitate to contact our support service at{' '}
              <Link
                href="mailto:help@ztream.com"
                className="text-[#18b9ae] underline"
              >
                help@ztream.com
              </Link>
              .
            </Text>
          </Section>
        </Body>
      </Tailwind>
    </Html>
  );
}
