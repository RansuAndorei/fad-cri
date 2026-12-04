import { Resend } from "resend";
import { AppointmentPaymentType } from "../types";
import AdminBookingEmail from "./templates/AdminBookingEmail";

type Props = {
  appointment: AppointmentPaymentType;
  email: string;
};

const sendAdminBookingEmail = async ({ appointment, email }: Props, paymentId: string) => {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("Booking notifications require RESEND_API_KEY");
  if (!email) throw new Error("Booking notifications require an admin email address");
  const resend = new Resend(key);
  const payment = appointment.appointment_payment;
  const message = payment.payment_review_reason
    ? {
        subject: "Booking payment needs review",
        text: `A payment of PHP ${(payment.payment_amount / 100).toFixed(2)} was received for appointment ${appointment.appointment_id}. It did not confirm the requested time. Review payment ${payment.payment_external_id} in PayMongo and contact the customer to resolve it.`,
      }
    : { subject: "New Booking Received", react: <AdminBookingEmail appointment={appointment} /> };
  const { error } = await resend.emails.send(
    { from: "Fad Cri <noreply@fadcri.xyz>", to: email, ...message },
    { idempotencyKey: `booking-payment/${paymentId}` },
  );
  if (error) throw new Error(error.message);
};

export default sendAdminBookingEmail;
