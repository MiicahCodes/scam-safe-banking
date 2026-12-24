import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import {
  AppShell,
  AppShellHeader,
  AppShellMain,
  ColorSchemeScript,
  Group,
  Text,
  Title,
  mantineHtmlProps,
} from "@mantine/core";
import { Notifications } from "@mantine/notifications";
import "@mantine/core/styles.css";
import "@mantine/notifications/styles.css";
import "./globals.css";
import { Providers } from "./providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Harborlight Bank",
  description: "Harborlight Bank — demo",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" {...mantineHtmlProps} className={`${geistSans.variable} ${geistMono.variable}`}>
      <head>
        <ColorSchemeScript />
      </head>
      <body>
        <Providers>
          <Notifications />
          <AppShell header={{ height: 60 }}>
            <AppShellHeader px="lg">
              <Group justify="space-between" h="100%">
                <Title order={3} c="harbor-navy">Harborlight Bank</Title>
                <Text size="md" c="dimmed">Margaret Chen</Text>
              </Group>
            </AppShellHeader>
            <AppShellMain>{children}</AppShellMain>
          </AppShell>
        </Providers>
      </body>
    </html>
  );
}
