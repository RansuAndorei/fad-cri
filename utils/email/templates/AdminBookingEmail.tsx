import { PAYMONGO_PAYMENT_METHOD_LABEL } from "@/utils/constants";
import { formatDate, formatPeso, formatTime, mobileNumberFormatter } from "@/utils/functions";
import { AppointmentPaymentType, PaymentMethodType } from "@/utils/types";
import {
  Body,
  Button,
  Column,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Row,
  Section,
  Text,
} from "@react-email/components";

type Props = {
  appointment: AppointmentPaymentType;
};

const AdminBookingEmail = async ({ appointment }: Props) => {
  const { appointment_schedule, appointment_schedule_note } = appointment;
  const { payment_amount, payment_method } = appointment.appointment_payment;
  const { user_first_name, user_last_name, user_email, user_phone_number } =
    appointment.appointment_user;
  const {
    appointment_detail_type,
    appointment_detail_is_with_removal,
    appointment_detail_is_removal_done_by_fad_cri,
    appointment_detail_is_with_reconstruction,
  } = appointment.appointment_detail;

  const dashboardUrl = `${process.env.NEXT_PUBLIC_SITE_URL}/admin/schedule/list/${appointment.appointment_id}`;

  return (
    <Html>
      <Head />
      <Preview>New booking received</Preview>

      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>New Booking Received</Heading>

          <Text style={subtext}>A new appointment has been scheduled in Fad Cri.</Text>

          <Hr style={divider} />

          <Section>
            <Heading as="h3" style={sectionTitle}>
              Customer
            </Heading>
            <Row style={{ marginBottom: "6px" }}>
              <Column style={label}>Name</Column>
              <Column>{`${user_first_name} ${user_last_name}`}</Column>
            </Row>
            <Row style={{ marginBottom: "6px" }}>
              <Column style={label}>Email</Column>
              <Column>{user_email}</Column>
            </Row>
            <Row style={{ marginBottom: "6px" }}>
              <Column style={label}>Phone</Column>
              <Column>{mobileNumberFormatter(user_phone_number)}</Column>
            </Row>
          </Section>

          <Hr style={divider} />

          <Section>
            <Heading as="h3" style={sectionTitle}>
              Appointment
            </Heading>
            <Row style={{ marginBottom: "6px" }}>
              <Column style={label}>Schedule Date</Column>
              <Column>{formatDate(new Date(appointment_schedule))}</Column>
            </Row>
            <Row style={{ marginBottom: "6px" }}>
              <Column style={label}>Schedule Time</Column>
              <Column>{formatTime(new Date(appointment_schedule))}</Column>
            </Row>
            <Row style={{ marginBottom: "6px" }}>
              <Column style={label}>Type</Column>
              <Column>{appointment_detail_type}</Column>
            </Row>
            <Row style={{ marginBottom: "6px" }}>
              <Column style={label}>With Removal</Column>
              <Column>{appointment_detail_is_with_removal ? "Yes" : "No"}</Column>
            </Row>
            <Row style={{ marginBottom: "6px" }}>
              <Column style={label}>Removal Done by Fad Cri</Column>
              <Column>{appointment_detail_is_removal_done_by_fad_cri ? "Yes" : "No"}</Column>
            </Row>
            <Row style={{ marginBottom: "6px" }}>
              <Column style={label}>With Reconstruction</Column>
              <Column>{appointment_detail_is_with_reconstruction ? "Yes" : "No"}</Column>
            </Row>
            {appointment_schedule_note && (
              <Row style={{ marginBottom: "6px" }}>
                <Column style={label}>Notes</Column>
                <Column>{appointment_schedule_note}</Column>
              </Row>
            )}
            <Row style={{ marginBottom: "6px" }}>
              <Column style={label}>Status</Column>
              <Column>SCHEDULED</Column>
            </Row>
          </Section>

          <Hr style={divider} />

          <Section>
            <Heading as="h3" style={sectionTitle}>
              Payment
            </Heading>
            <Row style={{ marginBottom: "6px" }}>
              <Column style={label}>Status</Column>
              <Column>PAID</Column>
            </Row>
            <Row style={{ marginBottom: "6px" }}>
              <Column style={label}>Amount</Column>
              <Column>{formatPeso(payment_amount / 100)}</Column>
            </Row>
            <Row style={{ marginBottom: "6px" }}>
              <Column style={label}>Method</Column>
              <Column>{PAYMONGO_PAYMENT_METHOD_LABEL[payment_method as PaymentMethodType]}</Column>
            </Row>
          </Section>

          <Hr style={divider} />

          <Section style={buttonSection}>
            <Button style={button} href={dashboardUrl}>
              View Booking
            </Button>
          </Section>

          <Text style={footer}>Fad Cri Scheduling System • Automated Notification</Text>
        </Container>
      </Body>
    </Html>
  );
};

export default AdminBookingEmail;

const main = { backgroundColor: "#f4f6f8", fontFamily: "Arial, sans-serif", padding: "8px" };
const container = {
  margin: "0 auto",
  padding: "32px",
  maxWidth: "520px",
  backgroundColor: "#fff",
  borderRadius: "12px",
};
const heading = { fontSize: "24px", marginBottom: "6px" };
const subtext = { color: "#666", marginBottom: "10px" };
const sectionTitle = { fontSize: "16px", marginBottom: "10px" };
const label = { fontWeight: "bold", width: "150px" };
const divider = { margin: "20px 0" };
const buttonSection = { textAlign: "center" as const };
const button = {
  backgroundColor: "#111",
  color: "#fff",
  padding: "12px 20px",
  borderRadius: "8px",
  textDecoration: "none",
};
const footer = { marginTop: "20px", fontSize: "12px", textAlign: "center" as const, color: "#888" };
