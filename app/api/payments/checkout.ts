import "server-only";

export const isPayMongoCheckoutUrl = (value: unknown): value is string => {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname.endsWith(".paymongo.com") &&
      !url.username &&
      !url.password &&
      !url.port
    );
  } catch {
    return false;
  }
};

export const getCheckoutConfig = () => {
  const secretKey = process.env.PAYMONGO_SECRET_KEY?.trim();
  if (!secretKey || !/^sk_(test|live)_.+$/.test(secretKey)) {
    console.error("PAYMONGO_SECRET_KEY must contain a PayMongo test or live secret key.");
    return null;
  }
  if (!process.env.PAYMONGO_WEBHOOK_SECRET?.trim()) {
    console.error("PAYMONGO_WEBHOOK_SECRET is required for checkout.");
    return null;
  }

  try {
    const url = new URL(process.env.NEXT_PUBLIC_SITE_URL?.trim() ?? "");
    if (["http:", "https:"].includes(url.protocol)) {
      return {
        authorization: `Basic ${Buffer.from(`${secretKey}:`).toString("base64")}`,
        siteOrigin: url.origin,
      };
    }
  } catch {
    // The configuration error below also covers malformed URLs.
  }

  console.error("NEXT_PUBLIC_SITE_URL must be an absolute HTTP or HTTPS URL.");
  return null;
};

export const createCheckoutSession = async ({
  authorization,
  siteOrigin,
  amount,
  method,
  appointmentId,
  paymentId,
}: {
  authorization: string;
  siteOrigin: string;
  amount: number;
  method: string;
  appointmentId: string;
  paymentId: string;
}) => {
  const appointmentUrl = `${siteOrigin}/user/appointment/${appointmentId}`;

  try {
    const response = await fetch("https://api.paymongo.com/v2/checkout_sessions", {
      method: "POST",
      signal: AbortSignal.timeout(10_000),
      headers: {
        Authorization: authorization,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        data: {
          attributes: {
            line_items: [{ name: "Booking Fee", amount, currency: "PHP", quantity: 1 }],
            pass_on_fees: true,
            payment_method_types: [method.toLowerCase()],
            description: "Booking Fee Payment",
            success_url: `${appointmentUrl}?status=success`,
            cancel_url: `${appointmentUrl}?status=cancelled`,
            metadata: { appointmentId, paymentId, checkoutFlow: "pass_on_fees" },
          },
        },
      }),
    });

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      console.error("PayMongo rejected checkout session creation", {
        status: response.status,
        errors: payload?.errors ?? payload?.error?.errors,
      });
      return null;
    }

    const checkoutSessionId = payload?.data?.id;
    const checkoutUrl = payload?.data?.attributes?.checkout_url;
    if (typeof checkoutSessionId !== "string" || !isPayMongoCheckoutUrl(checkoutUrl)) {
      console.error("PayMongo checkout response is missing session details", {
        status: response.status,
      });
      return null;
    }

    return { checkoutSessionId, checkoutUrl };
  } catch (error) {
    console.error("Could not reach PayMongo to create a checkout session", error);
    return null;
  }
};

export const expireCheckoutSession = async (authorization: string, checkoutId: string) => {
  const url = `https://api.paymongo.com/v1/checkout_sessions/${encodeURIComponent(checkoutId)}`;
  const headers = { Authorization: authorization };
  const expired = await fetch(`${url}/expire`, {
    method: "POST",
    headers,
    signal: AbortSignal.timeout(10_000),
  });
  if (expired.ok) return true;
  if (expired.status !== 400) return false;

  const current = await fetch(url, { headers, signal: AbortSignal.timeout(10_000) });
  if (!current.ok) return false;
  const payload = await current.json();
  return payload?.data?.attributes?.status === "expired";
};
