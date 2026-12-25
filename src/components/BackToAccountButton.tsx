"use client";
import Link from "next/link";
import { Button } from "@mantine/core";

// A client component because a server page cannot hand Button the Link function as its `component` prop.
export function BackToAccountButton() {
  return (
    <Button component={Link} href="/" variant="filled" size="lg" fullWidth>
      Back to account
    </Button>
  );
}
