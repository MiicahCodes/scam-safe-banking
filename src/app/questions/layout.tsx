import type { Metadata } from "next";

export const metadata: Metadata = { title: "Before you send" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
