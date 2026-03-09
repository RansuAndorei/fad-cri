import { Resend } from "resend";
import { AppointmentPaymentType } from "../types";
import AdminBookingEmail from "./templates/AdminBookingEmail";

const resend = new Resend(process.env.RESEND_API_KEY);

type Props = {
  appointment: AppointmentPaymentType;
  email: string;
};

const sendAdminBookingEmail = async ({ appointment, email }: Props) => {
  await resend.emails.send({
    from: "Fad Cri <noreply@fadcri.xyz>",
    to: email,
    subject: "New Booking Received",
    react: <AdminBookingEmail appointment={appointment} />,
  });
};

export default sendAdminBookingEmail;
