"use client";

// The reference code and message form, plus its result. Used on /check and,
// inline, on the Scam questions screen so the user never leaves the payment.

import {
  Button,
  Group,
  Paper,
  Stack,
  Text,
  Textarea,
  TextInput,
  UnstyledButton,
} from "@mantine/core";
import { ApiErrorNote } from "./ApiErrorNote";
import { CheckResults } from "./CheckResults";
import { TONES } from "../lib/colors";
import { useMessageChecker } from "../lib/useMessageChecker";
import { SAMPLE_MESSAGES } from "../lib/sampleMessages";

export function MessageChecker() {
  const checker = useMessageChecker();
  return (
    <Stack gap="lg">
      <Paper p="lg" bg="white" withBorder>
        <Stack gap="lg">
          <form onSubmit={checker.submit} noValidate>
            <Stack gap="md">
              <Textarea
                label="The message"
                placeholder="Paste the whole message…"
                minRows={5}
                value={checker.body}
                onChange={(e) => checker.setBody(e.currentTarget.value)}
                error={checker.bodyError}
                size="md"
              />
              <TextInput
                label="Reference code"
                description="(if it has one)"
                placeholder="HBL-2026-…"
                value={checker.code}
                onChange={(e) => checker.setCode(e.currentTarget.value)}
                size="md"
              />
              <Button type="submit" variant="filled" size="lg" mih={44} fullWidth loading={checker.checking}>
                Check this message
              </Button>
              {checker.checkError && <ApiErrorNote message={checker.checkError} />}
            </Stack>
          </form>
          <Stack gap="xs">
            <Text fw={600} size="md">Try a sample</Text>
            <Group gap="sm" wrap="wrap" role="group" aria-label="Try a sample">
              {SAMPLE_MESSAGES.map((sample) => (
                <UnstyledButton
                  key={sample.id}
                  mih={44}
                  px="md"
                  disabled={checker.checking}
                  onClick={() => checker.runSample(sample)}
                  style={{
                    backgroundColor: TONES.info.backgroundColor,
                    color: TONES.info.color,
                    fontSize: "var(--mantine-font-size-md)",
                    borderRadius: 999,
                    opacity: checker.checking ? 0.6 : 1,
                  }}
                >
                  {sample.label}
                </UnstyledButton>
              ))}
            </Group>
          </Stack>
        </Stack>
      </Paper>
      <CheckResults checker={checker} />
    </Stack>
  );
}
