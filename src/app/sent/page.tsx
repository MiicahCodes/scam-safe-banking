"use client";

import Link from "next/link";
import { Button, Container, Paper, Stack } from "@mantine/core";
import { IconCircleCheck } from "@tabler/icons-react";
import { usePrototype } from "../../lib/prototypeState";
import { useSentDetails } from "../../lib/useSentDetails";
import { formatCents, formatDate } from "../../lib/format";
import { DetailRows } from "../../components/DetailRows";
import { ScreenHero } from "../../components/ScreenHero";

export default function SentPage() {
  const { currentPayment } = usePrototype();
  const { balanceCents, date } = useSentDetails(currentPayment?.id ?? null);

  const rows: { label: string; value: string }[] = [];
  if (balanceCents !== null) rows.push({ label: "New balance", value: formatCents(balanceCents) });
  if (date) rows.push({ label: "Date", value: formatDate(date) });
  if (currentPayment?.memo) rows.push({ label: "Memo", value: currentPayment.memo });

  return (
    <Container size="xs" py="xl">
      <Stack gap="lg">
        <ScreenHero
          tone="sent"
          icon={<IconCircleCheck size={36} />}
          title="Payment sent"
          subtitle={
            currentPayment
              ? `${formatCents(currentPayment.amountCents)} to ${currentPayment.payee}`
              : "Your payment has been sent."
          }
        />
        {rows.length > 0 && (
          <Paper p="lg" bg="white" withBorder>
            <DetailRows rows={rows} />
          </Paper>
        )}
        <Button component={Link} href="/" variant="filled" size="lg" fullWidth>
          Back to account
        </Button>
      </Stack>
    </Container>
  );
}
