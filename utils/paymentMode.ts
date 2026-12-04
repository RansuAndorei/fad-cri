import "server-only";

export const isManualPaymentMode = () => process.env.BOOKING_PAYMENT_MODE === "manual";
