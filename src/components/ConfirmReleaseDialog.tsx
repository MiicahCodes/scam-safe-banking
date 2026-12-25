import { Button, Group, Modal, Stack, Text } from "@mantine/core";
import { IconAlertTriangle } from "@tabler/icons-react";
import { TONES } from "../lib/colors";
import { formatCents } from "../lib/format";
import { ApiErrorNote } from "./ApiErrorNote";

interface ConfirmReleaseDialogProps {
  opened: boolean;
  amountCents: number;
  finding: string;
  busy: boolean;
  error?: string | null;
  onClose: () => void;
  onConfirm: () => void;
}

/** The one extra confirmation before releasing a payment after a suspicious message check. */
export function ConfirmReleaseDialog({
  opened,
  amountCents,
  finding,
  busy,
  error,
  onClose,
  onConfirm,
}: ConfirmReleaseDialogProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Are you sure?"
      withCloseButton={false}
      closeOnEscape
      centered
      overlayProps={{ backgroundOpacity: 0.55, blur: 2 }}
    >
      <Stack gap="md" align="center" ta="center">
        <span
          aria-hidden="true"
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: 64,
            height: 64,
            borderRadius: "50%",
            backgroundColor: TONES.danger.backgroundColor,
            color: TONES.danger.color,
          }}
        >
          <IconAlertTriangle size={32} />
        </span>
        <Text size="md">{finding}</Text>
        {error && <ApiErrorNote message={error} />}
        <Group grow w="100%" gap="sm">
          <Button variant="outline" size="lg" disabled={busy} onClick={onClose}>
            Go back
          </Button>
          <Button variant="filled" color="red" size="lg" loading={busy} onClick={onConfirm}>
            Yes, send {formatCents(amountCents)}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
