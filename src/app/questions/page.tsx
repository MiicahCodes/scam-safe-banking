"use client";

import { Button, Container, Group, List, Paper, Stack, Text } from "@mantine/core";
import { IconHandStop, IconShieldCheck } from "@tabler/icons-react";
import { useRequirePayment } from "../../lib/useRequirePayment";
import { useScamQuestions } from "../../lib/useScamQuestions";
import { describePauseReason } from "../../lib/pauseReasonText";
import { answeredProgress } from "../../lib/answeredProgress";
import { formatCents } from "../../lib/format";
import { BANK_PHONE_NUMBER } from "../../lib/bank";
import { TONES } from "../../lib/colors";
import { CONTACTED_FIRST_QUESTION_ID, QUESTIONS } from "../../lib/questions";
import { ApiErrorNote } from "../../components/ApiErrorNote";
import { AnswerNote } from "../../components/AnswerNote";
import { Banner } from "../../components/Banner";
import { MessageChecker } from "../../components/MessageChecker";
import { PhoneButton } from "../../components/PhoneButton";
import { ProgressLabel } from "../../components/ProgressLabel";
import { YesNoQuestion } from "../../components/YesNoQuestion";

export default function QuestionsPage() {
  const currentPayment = useRequirePayment();
  const { answers, pauseReasons, showError, submitting, submitError, setAnswer, submit } = useScamQuestions(currentPayment);

  if (!currentPayment) return null;

  const progress = answeredProgress(answers, QUESTIONS.map((q) => q.id));
  const payee = currentPayment.isNewPayee ? "someone new" : currentPayment.payee;

  return (
    <Container size="xs" py="xl">
      <Stack gap="lg">
        <Banner tone="held" icon={<IconHandStop size={28} />} title="We paused this payment">
          {`${formatCents(currentPayment.amountCents)} to ${payee}. A few quick questions first.`}
        </Banner>

        <ProgressLabel {...progress} />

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

        <Paper p="lg" radius="lg" withBorder>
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
                    <Paper
                      p="md"
                      radius="md"
                      role="status"
                      data-testid="message-offer"
                      style={{ backgroundColor: TONES.teal.backgroundColor, color: TONES.teal.color }}
                    >
                      <Group wrap="nowrap" align="flex-start" gap="md">
                        <IconShieldCheck size={24} aria-hidden="true" style={{ flexShrink: 0 }} />
                        <div>
                          <Text fw={700} size="md" c="inherit">Got a message about it?</Text>
                          <Text size="md" c="inherit">Paste it and we&apos;ll check it before you go on.</Text>
                        </div>
                      </Group>
                    </Paper>
                    <MessageChecker />
                  </Stack>
                )}
                {q.id !== CONTACTED_FIRST_QUESTION_ID && answers[q.id] === "yes" && q.yesNote && (
                  <AnswerNote text={q.yesNote} />
                )}
              </YesNoQuestion>
            ))}

            {showError && (
              <Text size="md" c="red">
                Please answer each question.
              </Text>
            )}

            {submitError && <ApiErrorNote message={submitError} />}
            <Button variant="filled" size="lg" fullWidth loading={submitting} onClick={submit}>
              Continue
            </Button>
          </Stack>
        </Paper>

        <Group justify="center">
          <PhoneButton variant="link" label={`Talk to us: ${BANK_PHONE_NUMBER}`} />
        </Group>
      </Stack>
    </Container>
  );
}
