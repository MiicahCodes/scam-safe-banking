"use client";

import {
  Alert,
  Button,
  Container,
  List,
  Paper,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { IconAlertTriangle } from "@tabler/icons-react";
import { useRequirePayment } from "../../lib/useRequirePayment";
import { useScamQuestions } from "../../lib/useScamQuestions";
import { describePauseReason } from "../../lib/pauseReasonText";
import { MessageChecker } from "../../components/MessageChecker";
import { YesNoQuestion } from "../../components/YesNoQuestion";

const QUESTIONS: { id: string; text: string }[] = [
  { id: "q1", text: "Did someone contact you first asking you to make this payment?" },
  { id: "q2", text: "Is someone pressuring you to pay quickly?" },
  { id: "q3", text: "Did someone ask you to keep this payment secret?" },
  { id: "q4", text: "Were you asked to buy gift cards or crypto?" },
];

export default function QuestionsPage() {
  const currentPayment = useRequirePayment();
  const { answers, pauseReasons, showError, setAnswer, submit } = useScamQuestions(currentPayment);

  if (!currentPayment) return null;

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
              <YesNoQuestion
                key={q.id}
                text={q.text}
                value={answers[i]}
                onChange={(value) => setAnswer(i, value)}
              >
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
              </YesNoQuestion>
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
              onClick={submit}
            >
              Continue
            </Button>
          </Stack>
        </Paper>
      </Stack>
    </Container>
  );
}
