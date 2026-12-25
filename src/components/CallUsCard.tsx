import { Anchor, Paper, Stack, Text, Title } from "@mantine/core";
import { BANK_PHONE_HREF, BANK_PHONE_NUMBER } from "../lib/bank";

const CARD_NOTE = "Or use the number on the back of your card.";

type CallUsCardProps =
  /** A bordered card with a heading, for the held and confirm-release screens. */
  | { variant?: "card"; title: string }
  /** The number and note only, to sit inside an alert that has its own frame. */
  | { variant: "plain"; title?: never };

export function CallUsCard(props: CallUsCardProps) {
  if (props.variant === "plain") {
    return (
      <>
        <Text size="md" fw={700}>{BANK_PHONE_NUMBER}</Text>
        <Text size="md">{CARD_NOTE}</Text>
      </>
    );
  }

  return (
    <Paper p="md" withBorder>
      <Stack gap="xs">
        <Title order={3} size="md">{props.title}</Title>
        <Anchor
          href={BANK_PHONE_HREF}
          size="lg"
          fw={700}
          mih={44}
          style={{ display: "flex", alignItems: "center", minHeight: 44 }}
        >
          {BANK_PHONE_NUMBER}
        </Anchor>
        <Text size="md" c="dimmed">{CARD_NOTE}</Text>
      </Stack>
    </Paper>
  );
}
