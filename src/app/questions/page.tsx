"use client";

import {
  Alert,
  Button,
  Container,
  List,
  Paper,
  SegmentedControl,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { IconAlertTriangle } from "@tabler/icons-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { usePrototype } from "../../lib/prototypeState";
import { fakePauseRule, isSuspiciousResult } from "../../lib/fakeDecisions";
import { describePauseReason } from "../../lib/pauseReasonText";

type Answer = "yes" | "no" | null;

const QUESTIONS: { id: string; text: string }[] = [
  { id: "q1", text: "Did someone contact you first asking you to make this payment?" },
  { id: "q2", text: "Is someone pressuring you to pay quickly?" },
  { id: "q3", text: "Did someone ask you to keep this payment secret?" },
  { id: "q4", text: "Were you asked to buy gift cards or crypto?" },
];

export default function QuestionsPage() {
  const router = useRouter();
  const { currentPayment, messageCheckResult, setPaymentStatus, setHoldReason } = usePrototype();

  const [answers, setAnswers] = useState<Answer[]>([null, null, null, null]);
  const [showError, setShowError] = useState(false);

  // Guard — redirect to /send if no active payment.
  useEffect(() => {
    if (!currentPayment) {
      router.replace("/send");
    }
  }, [currentPayment, router]);

  if (!currentPayment) return null;

  const pauseReasons = fakePauseRule(currentPayment).reasons;

  function setAnswer(index: number, value: Answer) {
    setAnswers((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
    setShowError(false);
  }

  function handleContinue() {
    const allAnswered = answers.every((a) => a !== null);
    if (!allAnswered) {
      setShowError(true);
      return;
    }

    // A suspicious message check overrides all-no answers.
    const isSuspiciousMessage =
      messageCheckResult !== null && isSuspiciousResult(messageCheckResult);

    const hasYes = answers.some((a) => a === "yes");

    if (isSuspiciousMessage || hasYes) {
      const reason = isSuspiciousMessage ? "suspicious-message" : "questions";
      setPaymentStatus("held");
      setHoldReason(reason);
      router.push("/held");
    } else {
      setPaymentStatus("sent");
      router.push("/sent");
    }
  }

  return (
    <Container size="xs" py="xl">
      <Stack gap="lg">
        <Title order={2}>Before you send</Title>
        <Text size="md">We just want to check a few things. It only takes a moment.</Text>

        {pauseReasons.length > 0 && (
          <Stack gap="xs">
            <Text size="md" fw={600}>Why we&apos;re asking</Text>
            <List size="md" spacing="xs">
              {pauseReasons.map((reason) => {
                const text = describePauseReason(reason);
                return <List.Item key={text}>{text}</List.Item>;
              })}
            </List>
          </Stack>
        )}

        <Paper p="lg" withBorder>
          <Stack gap="lg">
            {QUESTIONS.map((q, i) => (
              <Stack key={q.id} gap="sm">
                <Text size="md" fw={500}>{q.text}</Text>
                <SegmentedControl
                  value={answers[i] ?? ""}
                  onChange={(v) => setAnswer(i, v as Answer)}
                  data={[
                    { value: "yes", label: "Yes" },
                    { value: "no", label: "No" },
                  ]}
                />

                {/* Inline offer to check the message — shown when Q1 is answered yes */}
                {i === 0 && answers[0] === "yes" && (
                  <Alert
                    color="harbor-amber"
                    variant="light"
                    icon={<IconAlertTriangle size={18} />}
                    styles={{ message: { color: "var(--mantine-color-dark-9)" } }}
                  >
                    <Stack gap="xs">
                      <Text size="sm">
                        Would you like to check if that message came from us?
                      </Text>
                      <Button
                        component={Link}
                        href="/check?from=pay"
                        variant="outline"
                        size="sm"
                        color="harbor-navy"
                      >
                        Check the message →
                      </Button>
                    </Stack>
                  </Alert>
                )}
              </Stack>
            ))}

            {showError && (
              <Text size="sm" c="red">
                Please answer each question.
              </Text>
            )}

            <Button
              variant="filled"
              size="lg"
              fullWidth
              onClick={handleContinue}
            >
              Continue
            </Button>
          </Stack>
        </Paper>
      </Stack>
    </Container>
  );
}
