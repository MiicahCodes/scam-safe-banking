"use client";

import { IconX } from "@tabler/icons-react";
import { ResultScreen } from "../../components/ResultScreen";

export default function CancelledPage() {
  return (
    <ResultScreen
      icon={<IconX size={40} />}
      iconColor="gray"
      iconVariant="light"
      title="Payment cancelled"
      message="Payment cancelled — nothing was sent."
    />
  );
}
