"use client";

import { PrototypeProvider } from "../lib/prototypeState";

export function Providers({ children }: { children: React.ReactNode }) {
  return <PrototypeProvider>{children}</PrototypeProvider>;
}
