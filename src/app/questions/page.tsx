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
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { usePrototype } from "../../lib/prototypeState";
import { fakeHoldDecision, fakePauseRule } from "../../lib/fakeDecisions";
import { describePauseReason } from "../../lib/pauseReasonText";
import { MessageChecker } from "../../components/MessageChecker";
import type { Answer } from "../../types/payment";

const QUESTIONS: { id: string; text: string }[] = [
  { id: "q1", text: "Did someone contact you first asking you to make this payment?" },
  { id: "q2", text: "Is someone pressuring you to pay quickly?" },
  { id: "q3", text: "Did someone ask you to keep this payment secret?" },
  { id: "q4", text: "Were you asked to buy gift cards or crypto?" },
];

export default function QuestionsPage() {
  const router = useRouter();
  const {
    currentPayment,
    answers,
    setAnswers,
    messageCheckResult,
    setPaymentStatus,
    setHoldReason,
  } = usePrototype();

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
    setAnswers(answers.map((existing, i) => (i === index ? value : existing)));
    setShowError(false);
  }

  function handleContinue() {
    if (answers.some((a) => a === null)) {
      setShowError(true);
      return;
    }

    const hold = fakeHoldDecision(answers, messageCheckResult);
    if (hold.outcome === "hold") {
      setPaymentStatus("held");
      setHoldReason(hold.reason);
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

                {/* Inline check: the user never leaves the payment. */}
                {i === 0 && answers[0] === "yes" && (
                  <Stack gap="md">
                    <Alert
                      color="harbor-amber"
                      variant="light"
                      icon={<IconAlertTriangle size={18} />}
                      styles={{ message: { color: "var(--mantine-color-dark-9)" } }}
                    >
                      <Text size="md">
                        Would you like to check if that message came from us?
                      </Text>
                    </Alert>
                    <MessageChecker />
                  </Stack>
                )}
              </Stack>
            ))}

            {showError && (
              <Text size="md" c="red">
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
