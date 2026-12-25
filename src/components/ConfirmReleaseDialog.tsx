interface ConfirmReleaseDialogProps {
  opened: boolean;
  amountCents: number;
  finding: string;
  busy: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

// Stub for PD-T8.1: renders nothing until the dialog is built in PD-T8.2.
export function ConfirmReleaseDialog(props: ConfirmReleaseDialogProps) {
  void props;
  return null;
}
