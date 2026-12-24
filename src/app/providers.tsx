"use client";

import { MantineProvider } from "@mantine/core";
import { PrototypeProvider } from "../lib/prototypeState";
import { cssVariablesResolver, theme } from "./theme";

// A client component, because the CSS variable resolver is a function and a
// server component (layout.tsx) cannot pass functions to client components.
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MantineProvider theme={theme} cssVariablesResolver={cssVariablesResolver}>
      <PrototypeProvider>{children}</PrototypeProvider>
    </MantineProvider>
  );
}
