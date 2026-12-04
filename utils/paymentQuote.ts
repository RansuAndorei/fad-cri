import { PAYMONGO_PAYMENT_METHOD } from "./constants";
import { PaymentMethodType } from "./types";

export const isCheckoutMethod = (method: unknown): method is PaymentMethodType =>
  PAYMONGO_PAYMENT_METHOD.some(({ value }) => value === method);

export const getBookingAmount = (bookingFee: number) => Math.round(bookingFee * 100);

// Manual bank transfers follow the studio's previous PayMongo QR Ph rate.
const QR_PH_FEE_BASIS_POINTS = 150;
const BASIS_POINTS_PER_WHOLE = 10_000;

export const getManualTransferAmount = (bookingAmount: number) =>
  Math.ceil(
    (bookingAmount * BASIS_POINTS_PER_WHOLE) / (BASIS_POINTS_PER_WHOLE - QR_PH_FEE_BASIS_POINTS),
  );
