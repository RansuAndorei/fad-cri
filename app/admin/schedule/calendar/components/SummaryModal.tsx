import { insertError } from "@/app/actions";
import { useLoadingActions } from "@/stores/useLoadingStore";
import { useUserData } from "@/stores/useUserStore";
import { PAYMONGO_PAYMENT_FEE, PAYMONGO_PAYMENT_METHOD_LABEL } from "@/utils/constants";
import { formatPeso, formatWordDate, isAppError } from "@/utils/functions";
import { supabaseClient } from "@/utils/supabase/client";
import { CalendarAppointmentType, PaymentMethodType } from "@/utils/types";
import {
  Accordion,
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
  Flex,
  Image,
  Modal,
  Paper,
  Stack,
  Text,
  Title,
  UnstyledButton,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import {
  IconAlertTriangle,
  IconCalendarClock,
  IconCircleCheck,
  IconCircleX,
  IconInfoCircle,
  IconTool,
} from "@tabler/icons-react";
import moment from "moment";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cancelSchedule } from "../../list/actions";

type Props = {
  appointmentData: CalendarAppointmentType;
  openRescheduleModal: () => void;
  closeSelectedAppointmentModal: () => void;
  openCompleteModal: () => void;
  fetchScheduleInitialData: () => Promise<void>;
};

const SummaryModal = ({
  appointmentData,
  openRescheduleModal,
  closeSelectedAppointmentModal,
  openCompleteModal,
  fetchScheduleInitialData,
}: Props) => {
  const userData = useUserData();
  const { setIsLoading } = useLoadingActions();
  const pathname = usePathname();

  const appointmentDetails = appointmentData.appointment_detail;
  const appointmentCompletion = appointmentData.appointment_completion;

  const [isBanChecked, setIsBanChecked] = useState(true);

  const [cancelModalOpened, { open: openCancelModal, close: closeCancelModal }] =
    useDisclosure(false);

  const handleCancelSchedule = async (appointmentId: string) => {
    if (!userData) return;
    try {
      setIsLoading(true);
      await cancelSchedule(supabaseClient, {
        appointmentId: appointmentId,
        isBanned: isBanChecked,
        bannedByUserId: userData.id,
      });
      await fetchScheduleInitialData();
      closeCancelModal();
      closeSelectedAppointmentModal();
      notifications.show({
        message: "Schedule successfully cancelled.",
        color: "green",
      });
    } catch (e) {
      notifications.show({
        message: "Something went wrong. Please try again later.",
        color: "red",
      });
      if (isAppError(e)) {
        await insertError(supabaseClient, {
          errorTableInsert: {
            error_message: e.message,
            error_url: pathname,
            error_function: "handleCancelSchedule",
            error_user_email: userData.email,
            error_user_id: userData.id,
          },
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Paper p={{ base: "xs", xs: "sm" }}>
      <Modal
        opened={cancelModalOpened}
        onClose={closeCancelModal}
        title="Cancel Schedule"
        centered
        withCloseButton={false}
        closeOnClickOutside={false}
      >
        <Stack gap="md" p="xs">
          <Alert icon={<IconAlertTriangle size={16} />} color="red" radius="md">
            <Text size="sm">
              Are you sure you want to cancel this schedule? This action cannot be undone.
            </Text>
          </Alert>

          <Checkbox
            label="Automatically ban this user from future scheduling"
            checked={isBanChecked}
            onChange={(event) => setIsBanChecked(event.currentTarget.checked)}
          />

          <Flex gap="xs" align="center" justify="flex-end">
            <Button
              variant="light"
              onClick={() => {
                closeCancelModal();
                setIsBanChecked(true);
              }}
            >
              Cancel
            </Button>

            <Button
              color="red"
              onClick={() => handleCancelSchedule(appointmentData.appointment_id)}
            >
              Submit
            </Button>
          </Flex>
        </Stack>
      </Modal>
      <Stack gap="xs">
        {/* Appointment Card */}
        <Card shadow="sm" radius="md" p="md" withBorder>
          <Title order={5} mb={8} c="gray">
            Appointment Details
          </Title>
          <Stack gap={4}>
            <Text>
              <strong>Type:</strong> {appointmentDetails.appointment_detail_type}
            </Text>
            <Text>
              <strong>Removal:</strong>{" "}
              {appointmentDetails.appointment_detail_is_with_removal
                ? "With Removal"
                : "Without Removal"}
            </Text>
            <Text>
              <strong>Removal Type:</strong>{" "}
              {appointmentDetails.appointment_detail_is_removal_done_by_fad_cri
                ? "Fad Cri's Work"
                : "Not Fad Cri's Work"}
            </Text>
            <Text>
              <strong>Reconstruction:</strong>{" "}
              {appointmentDetails.appointment_detail_is_with_reconstruction
                ? "With Reconstruction"
                : "Without Reconstruction"}
            </Text>
          </Stack>
        </Card>
        {/* Nail Inspiration Card */}
        {appointmentDetails.appointment_nail_design?.attachment_path ? (
          <Card shadow="sm" radius="md" p="md" withBorder>
            <Title order={5} mb={8} c="gray">
              Nail Design Inspiration
            </Title>
            <Stack align="center" gap={6}>
              <UnstyledButton
                onClick={() =>
                  window.open(appointmentDetails.appointment_nail_design?.attachment_path, "_blank")
                }
                style={{ display: "inline-block" }}
              >
                <Image
                  src={appointmentDetails.appointment_nail_design.attachment_path}
                  alt="Nail Inspiration"
                  radius="md"
                  height={200}
                  fit="contain"
                  onLoad={(e) => URL.revokeObjectURL((e.target as HTMLImageElement).src)}
                />
              </UnstyledButton>

              <Badge variant="light">Uploaded Nail Design Inspiration</Badge>
            </Stack>
          </Card>
        ) : null}
        {/* Schedule Card */}
        <Card shadow="sm" radius="md" p="md" withBorder>
          <Title order={5} mb={8} c="gray">
            {`Schedule${appointmentData.appointment_is_rescheduled ? " (Rescheduled)" : ""}`}
          </Title>
          <Stack gap={4}>
            <Text>
              <strong>Date:</strong>{" "}
              {formatWordDate(new Date(appointmentData.appointment_schedule))}
            </Text>
            <Text>
              <strong>Time:</strong> {moment(appointmentData.appointment_schedule).format("h:mm A")}
            </Text>
            {appointmentData.appointment_schedule_note ? (
              <Alert
                icon={<IconInfoCircle size={16} />}
                title="Additional Information"
                color="blue"
                radius="md"
                variant="light"
                mt="xs"
              >
                {appointmentData.appointment_schedule_note}
              </Alert>
            ) : null}
          </Stack>
        </Card>
        {/* Payment Card */}
        <Card shadow="sm" radius="md" p="md" withBorder>
          <Title order={5} mb={8} c="gray">
            Payment
          </Title>
          <Stack gap={4}>
            <Text>
              <strong>Payment Method:</strong>{" "}
              {
                PAYMONGO_PAYMENT_METHOD_LABEL[
                  appointmentData.payment.payment_method as PaymentMethodType
                ]
              }
            </Text>
            {(() => {
              const payment = appointmentData.payment;

              const gross = payment.payment_amount / 100;

              const rate = PAYMONGO_PAYMENT_FEE[payment.payment_method as PaymentMethodType];

              const transferFee = Math.round(gross * rate * 100) / 100;
              const basePrice = Math.round((gross - transferFee) * 100) / 100;

              return (
                <>
                  <Text>
                    <strong>Payment Processing Fee:</strong> {formatPeso(transferFee)}
                  </Text>

                  <Text>
                    <strong>Booking Fee:</strong> {formatPeso(basePrice)}
                  </Text>
                </>
              );
            })()}
          </Stack>
        </Card>
        {/* Completion Card */}
        {appointmentData.appointment_status === "COMPLETED" && appointmentCompletion ? (
          <Card shadow="sm" radius="md" p="md" withBorder>
            <Title order={5} mb={8} c="gray">
              Completion
            </Title>
            <Stack align="center" gap={6}>
              <UnstyledButton
                onClick={() =>
                  window.open(
                    appointmentCompletion.appointment_completion_image.attachment_path,
                    "_blank",
                  )
                }
                style={{ display: "inline-block" }}
              >
                <Image
                  src={appointmentCompletion.appointment_completion_image.attachment_path}
                  alt="Completed Nails"
                  radius="md"
                  height={200}
                  fit="contain"
                  onLoad={(e) => URL.revokeObjectURL((e.target as HTMLImageElement).src)}
                />
              </UnstyledButton>

              <Badge variant="light">Completed Nail Design</Badge>
            </Stack>
            <Text>
              <strong>Price:</strong>{" "}
              {formatPeso(appointmentCompletion.appointment_completion_price)}
            </Text>
          </Card>
        ) : null}
        {appointmentData.appointment_status === "SCHEDULED" ? (
          <Accordion variant="separated">
            <Accordion.Item value="action">
              <Accordion.Control icon={<IconTool size={16} color="#15AABF" />}>
                <Title c="gray" order={4}>
                  Actions
                </Title>
              </Accordion.Control>
              <Accordion.Panel>
                <Stack gap="xs">
                  <Button
                    leftSection={<IconCircleCheck size={16} />}
                    variant="gradient"
                    gradient={{ from: "green", to: "lime", deg: 45 }}
                    onClick={() => {
                      closeSelectedAppointmentModal();
                      openCompleteModal();
                    }}
                  >
                    Complete
                  </Button>
                  <Button
                    leftSection={<IconCalendarClock size={16} />}
                    variant="gradient"
                    gradient={{ from: "orange", to: "yellow", deg: 45 }}
                    onClick={() => {
                      closeSelectedAppointmentModal();
                      openRescheduleModal();
                    }}
                  >
                    Reschedule
                  </Button>
                  <Button
                    leftSection={<IconCircleX size={16} />}
                    variant="gradient"
                    gradient={{ from: "red", to: "pink", deg: 45 }}
                    onClick={openCancelModal}
                  >
                    Cancel
                  </Button>
                </Stack>
              </Accordion.Panel>
            </Accordion.Item>
          </Accordion>
        ) : null}
      </Stack>
    </Paper>
  );
};

export default SummaryModal;
