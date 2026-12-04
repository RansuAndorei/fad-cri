"use client";

import { useIsLoading } from "@/stores/useLoadingStore";
import { BookingFormValues, ScheduleSlotTableRow, SelectDataType } from "@/utils/types";
import {
  Box,
  Button,
  Container,
  Group,
  Progress,
  Stack,
  Stepper,
  Text,
  Title,
} from "@mantine/core";
import { IconCalendarPlus } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import AppointmentType from "./AppointmentType";
import NailDesign from "./NailDesign";
import Payment from "./Payment";
import Reminders from "./Reminders";
import Schedule from "./Schedule";
import Summary from "./Summary";
import classes from "./BookingPage.module.css";

const stepNames = [
  "Appointment details",
  "Nail inspiration",
  "Choose a time",
  "Review booking",
  "Reminders",
  "Payment",
];
const continueLabels = [
  "Continue to nail inspiration",
  "Choose a time",
  "Review booking",
  "Read reminders",
  "Continue to payment",
];

type Props = {
  initialService?: string;
  serviceTypeOptions: (SelectDataType & { disabled: boolean })[];
  scheduleSlot: ScheduleSlotTableRow[];
  maxScheduleDate: string;
  reminderList: string[];
  serverTime: string;
  manualPaymentMode: boolean;
};

const BookingPage = ({
  initialService,
  serviceTypeOptions,
  scheduleSlot,
  maxScheduleDate,
  reminderList,
  serverTime,
  manualPaymentMode,
}: Props) => {
  const isLoading = useIsLoading();

  const [active, setActive] = useState(0);
  const [scheduleConflict, setScheduleConflict] = useState(false);
  const stepHeading = useRef<HTMLParagraphElement>(null);

  const shouldAllowSelectStep = (step: number) => step < active && !isLoading;

  const methods = useForm<BookingFormValues>({
    mode: "onChange",
    defaultValues: {
      type: initialService ?? "",
      removal: "",
      removalType: "",
      inspo: null,
      scheduleDate: "",
      scheduleTime: "",
      scheduleNote: null,
      availableSlot: [],
    },
  });
  const { trigger, setValue } = methods;
  const previousStep = useRef(0);

  useEffect(() => {
    if (active !== previousStep.current) stepHeading.current?.focus();
    previousStep.current = active;
  }, [active]);

  const handleStepChange = async (nextStep: number) => {
    if (nextStep < 0 || nextStep >= stepNames.length) return;
    if (nextStep > active && !(await trigger(undefined, { shouldFocus: true }))) return;
    setActive(nextStep);
  };

  const returnToSchedule = () => {
    setValue("scheduleTime", "");
    setValue("scheduleNote", null);
    setValue("availableSlot", []);
    setScheduleConflict(true);
    setActive(2);
  };

  return (
    <FormProvider {...methods}>
      <Container size="md" py="xl">
        <Group mb="md" wrap="nowrap">
          <IconCalendarPlus color="gray" />
          <Title order={2}>Booking Form</Title>
        </Group>

        <form onSubmit={(event) => event.preventDefault()}>
          <Stack gap="xs" mt="md" mb="md">
            <Text ref={stepHeading} tabIndex={-1} fw={600}>
              Step {active + 1} of {stepNames.length} · {stepNames[active]}
            </Text>
            <Progress
              hiddenFrom="md"
              value={((active + 1) / stepNames.length) * 100}
              aria-label="Booking progress"
            />
          </Stack>
          <Stepper
            active={active}
            onStepClick={setActive}
            allowNextStepsSelect={false}
            classNames={{ steps: classes.steps }}
          >
            <Stepper.Step
              label="Appointment Details"
              description="Type, Removal, Reconstruction"
              allowStepSelect={shouldAllowSelectStep(0)}
            >
              <AppointmentType serviceTypeOptions={serviceTypeOptions} />
            </Stepper.Step>

            <Stepper.Step
              label="Nail Design"
              description="Upload your nail inspiration."
              allowStepSelect={shouldAllowSelectStep(1)}
            >
              <NailDesign />
            </Stepper.Step>

            <Stepper.Step
              label="Schedule"
              description="Date and Time"
              allowStepSelect={shouldAllowSelectStep(2)}
            >
              <Schedule
                scheduleSlot={scheduleSlot}
                maxScheduleDate={maxScheduleDate}
                serverTime={serverTime}
                slotChanged={scheduleConflict}
                onAvailabilityCheck={() => setScheduleConflict(false)}
              />
            </Stepper.Step>

            <Stepper.Step
              label="Summary"
              description="Review details"
              allowStepSelect={shouldAllowSelectStep(3)}
            >
              <Summary />
            </Stepper.Step>

            <Stepper.Step
              label="Reminders"
              description="Message from Fad Cri"
              allowStepSelect={shouldAllowSelectStep(4)}
            >
              <Reminders reminderList={reminderList} isWithTopBorder={true} />
            </Stepper.Step>

            <Stepper.Step
              label="Payment"
              description="Secure your schedule"
              allowStepSelect={shouldAllowSelectStep(5)}
            >
              <Payment onSlotUnavailable={returnToSchedule} manualPaymentMode={manualPaymentMode} />
            </Stepper.Step>
          </Stepper>

          <Box className={classes.actions}>
            <Group justify="flex-end" gap="xs">
              {active > 0 && (
                <Button
                  type="button"
                  variant="default"
                  onClick={() => handleStepChange(active - 1)}
                  disabled={isLoading}
                >
                  Back
                </Button>
              )}
              {active < 5 ? (
                <Button
                  type="button"
                  onClick={() => handleStepChange(active + 1)}
                  disabled={isLoading}
                >
                  {continueLabels[active]}
                </Button>
              ) : null}
            </Group>
          </Box>
        </form>
      </Container>
    </FormProvider>
  );
};

export default BookingPage;
