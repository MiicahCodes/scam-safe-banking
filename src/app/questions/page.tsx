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
import { CONTACTED_FIRST_QUESTION_ID, QUESTIONS } from "../../lib/questions";
import { MessageChecker } from "../../components/MessageChecker";
import { YesNoQuestion } from "../../components/YesNoQuestion";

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
            {QUESTIONS.map((q) => (
              <YesNoQuestion
                key={q.id}
                text={q.text}
                value={answers[q.id] ?? null}
                onChange={(value) => setAnswer(q.id, value)}
              >
                {/* Inline check: the user never leaves the payment. */}
                {q.id === CONTACTED_FIRST_QUESTION_ID && answers[q.id] === "yes" && (
                  <Stack gap="md">
                    <Alert
                      icon={<IconAlertTriangle size={20} />}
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
