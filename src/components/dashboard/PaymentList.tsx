import { Box, Button, Divider, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { REVIEW_LINK_COLOR, TONES, type ToneName } from "../../lib/colors";
import { formatCents, formatDate } from "../../lib/format";
import { payeeTileInitials } from "../../lib/initials";
import type { RecentPayment } from "../../types/api";
import { StatusChip } from "../StatusChip";

interface PaymentListProps {
  payments: RecentPayment[];
  onReview: (id: string) => void;
  /** The id of the payment being loaded for review, if any. */
  busyId: string | null;
}

const ROW_TONE: Record<RecentPayment["status"], { tone: ToneName; label: string }> = {
  sent: { tone: "info", label: "Sent" },
  held: { tone: "held", label: "Held" },
};

export function PaymentList({ payments, onReview, busyId }: PaymentListProps) {
  return (
    <Paper p="lg" radius="lg" withBorder>
      <Title order={3} mb="sm">
        Recent payments
      </Title>
      <Stack gap={0}>
        {payments.map((p) => {
          const { tone, label } = ROW_TONE[p.status];
          const tile = TONES[tone];
          return (
            <Box key={p.id}>
              <Divider />
              <Group py="md" gap="md" wrap="nowrap" align="flex-start">
                <span
                  aria-hidden="true"
                  style={{
                    flex: "0 0 auto",
                    width: 48,
                    height: 48,
                    borderRadius: 12,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 700,
                    fontSize: "var(--mantine-font-size-md)",
                    ...tile,
                  }}
                >
                  {payeeTileInitials(p.payee)}
                </span>
                <Stack gap={2} style={{ flex: 1, minWidth: 0 }} align="flex-start">
                  <Text size="md">{p.payee}</Text>
                  <Text size="md" c="dimmed">
                    {formatDate(p.createdAt)}
                  </Text>
                  {p.status === "held" && (
                    <Button
                      variant="subtle"
                      px={0}
                      mih={44}
                      style={{ "--button-color": REVIEW_LINK_COLOR }}
                      loading={busyId === p.id}
                      onClick={() => onReview(p.id)}
                    >
                      Review payment
                    </Button>
                  )}
                </Stack>
                <Stack gap={4} align="flex-end">
                  <Text size="md" fw={700}>
                    {formatCents(p.amountCents)}
                  </Text>
                  <StatusChip tone={tone}>{label}</StatusChip>
                </Stack>
              </Group>
            </Box>
          );
        })}
      </Stack>
    </Paper>
  );
}
