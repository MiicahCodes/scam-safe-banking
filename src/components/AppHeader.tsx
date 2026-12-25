"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Anchor, Box, Group } from "@mantine/core";
import { IconBuildingBank } from "@tabler/icons-react";
import { getAccount } from "@/lib/api";
import { BRAND_TEAL } from "@/lib/colors";
import { ownerInitials } from "@/lib/initials";

// The header sits in the root layout, outside any screen, so it loads the owner name itself.
// While loading or on failure there is no name, and so no initials and no placeholder.
function useOwnerName(): string {
  const [ownerName, setOwnerName] = useState("");
  useEffect(() => {
    let stale = false;
    getAccount().then((result) => {
      if (!stale && result.ok) setOwnerName(result.data.ownerName);
    });
    return () => {
      stale = true;
    };
  }, []);
  return ownerName;
}

export function AppHeader() {
  const ownerName = useOwnerName();
  const initials = ownerInitials(ownerName);
  return (
    <Group justify="space-between" h="100%" px="lg" wrap="nowrap">
      <Anchor component={Link} href="/" c="white" fw={700} fz="lg" underline="never">
        <Group gap="xs" wrap="nowrap">
          <IconBuildingBank size={28} color={BRAND_TEAL} aria-hidden="true" />
          Harborlight Bank
        </Group>
      </Anchor>
      {initials && (
        <Box
          role="img"
          aria-label={ownerName}
          w={40}
          h={40}
          bg={BRAND_TEAL}
          c="white"
          fw={700}
          fz="sm"
          style={{ borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}
        >
          {initials}
        </Box>
      )}
    </Group>
  );
}
