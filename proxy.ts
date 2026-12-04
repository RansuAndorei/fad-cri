import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { SupabaseClient, User } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { insertError } from "./app/actions";
import { bookingServiceHref } from "./utils/bookingService";
import { Database } from "./utils/database";
import { UserRoleEnum } from "./utils/types";

export const config = {
  matcher: ["/user/:path*", "/admin/:path*", "/log-in", "/sign-up"],
};

export async function proxy(request: NextRequest) {
  const refreshedCookies: { name: string; value: string; options: CookieOptions }[] = [];
  const supabaseClient = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookies) => {
          for (const cookie of cookies) {
            request.cookies.set(cookie.name, cookie.value);
            refreshedCookies.push(cookie);
          }
        },
      },
    },
  );
  const respond = (response: NextResponse) => {
    for (const { name, value, options } of refreshedCookies)
      response.cookies.set(name, value, options);
    return response;
  };
  const pathname = request.nextUrl.pathname;

  let user: User | null = null;
  try {
    const {
      data: { user: supabaseUser },
    } = await supabaseClient.auth.getUser();
    user = supabaseUser;
  } catch (e) {
    await logMiddlewareError(supabaseClient, e, pathname, "middleware-fetch-user");
    return respond(NextResponse.json({ error: "Failed to fetch user" }, { status: 500 }));
  }

  try {
    let userData: { user_role: UserRoleEnum } | null = null;
    if (user) {
      const { data, error } = await supabaseClient
        .from("user_table")
        .select("user_role,user_is_disabled")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw error;
      if (data?.user_is_disabled) {
        return respond(NextResponse.json({ error: "This account is disabled." }, { status: 403 }));
      }
      userData = data;
    }

    if (pathname.startsWith("/user")) return respond(handleUserRoute(request, user, userData));
    if (pathname.startsWith("/admin")) return respond(handleAdminRoute(request, user, userData));
    return respond(handleNoUserRoute(request, user, userData));
  } catch (e) {
    await logMiddlewareError(supabaseClient, e, pathname, "middleware-main", user);
    return respond(NextResponse.json({ error: "Unable to load your account." }, { status: 500 }));
  }
}

const handleUserRoute = (
  request: NextRequest,
  user: User | null,
  userData: { user_role: UserRoleEnum } | null,
) => {
  const pathname = request.nextUrl.pathname;
  const isFromBooking = pathname === "/user/booking-info" || pathname === "/user/booking";
  const service =
    isFromBooking || pathname === "/user/onboarding"
      ? request.nextUrl.searchParams.get("service")
      : null;
  const isOnboarding = pathname === "/user/onboarding";
  const fromOnboarding = request.nextUrl.searchParams.get("from") === "onboarding";

  if (!user) {
    return NextResponse.redirect(
      new URL(
        bookingServiceHref(isFromBooking ? "/log-in?booking=true" : "/log-in", service),
        request.url,
      ),
    );
  }

  if (fromOnboarding && pathname === "/user/booking-info" && user) {
    return NextResponse.next({ request });
  }

  // New user or not in DB → onboarding
  if (!userData)
    return isOnboarding
      ? NextResponse.next({ request })
      : NextResponse.redirect(
          new URL(bookingServiceHref("/user/onboarding", service), request.url),
        );
  else {
    // Admin user
    if (userData.user_role === "ADMIN") {
      return NextResponse.redirect(new URL("/admin/dashboard", request.url));
    }
    // Prevent access to onboarding if user already exists
    if (isOnboarding)
      return NextResponse.redirect(
        new URL(bookingServiceHref("/user/booking-info", service), request.url),
      );
  }

  return NextResponse.next({ request });
};

const handleNoUserRoute = (
  request: NextRequest,
  user: User | null,
  userData: { user_role: UserRoleEnum } | null,
) => {
  const service = request.nextUrl.searchParams.get("service");
  if (user) {
    if (userData) {
      if (userData.user_role === "ADMIN") {
        return NextResponse.redirect(new URL("/admin/dashboard", request.url));
      } else {
        return NextResponse.redirect(
          new URL(bookingServiceHref("/user/booking-info", service), request.url),
        );
      }
    } else {
      return NextResponse.redirect(
        new URL(bookingServiceHref("/user/onboarding", service), request.url),
      );
    }
  }
  return NextResponse.next({ request });
};

const handleAdminRoute = (
  request: NextRequest,
  user: User | null,
  userData: { user_role: UserRoleEnum } | null,
) => {
  if (!user) {
    return NextResponse.redirect(new URL(`/log-in`, request.url));
  }
  if (!userData) return NextResponse.redirect(new URL("/user/onboarding", request.url));
  if (userData.user_role !== "ADMIN")
    return NextResponse.redirect(new URL("/user/booking-info", request.url));

  return NextResponse.next({ request });
};

const logMiddlewareError = async (
  supabaseClient: SupabaseClient<Database>,
  e: unknown,
  url: string,
  fnName: string,
  user?: User | null,
) => {
  if (isError(e)) {
    try {
      await insertError(supabaseClient, {
        errorTableInsert: {
          error_message: e.message,
          error_url: url,
          error_function: fnName,
          error_user_email: user?.email,
          error_user_id: user?.id,
        },
      });
    } catch (e) {
      console.error("Failed to log middleware error", e);
    }
  }
};

const isError = (error: unknown): error is Error => {
  return (
    error instanceof Error || (typeof error === "object" && error !== null && "message" in error)
  );
};
