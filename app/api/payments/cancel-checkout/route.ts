import { handleCheckout } from "../handleCheckout";

export const POST = (request: Request) => handleCheckout(request, "cancel");
