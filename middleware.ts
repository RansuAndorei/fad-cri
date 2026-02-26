import { SupabaseClient, User } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { insertError } from "./app/actions";
import { Database } from "./utils/database";
import { createSupabaseServerClient } from "./utils/supabase/server";
import { UserRoleEnum } from "./utils/types";

export const config = {
  matcher: ["/user/:path*", "/admin/:path*", "/log-in", "/sign-up"],
};

export async function middleware(request: NextRequest) {
  const supabaseClient = await createSupabaseServerClient();
  const pathname = request.nextUrl.pathname;

  let user: User | null = null;
  try {
    const {
      data: { user: supabaseUser },
    } = await supabaseClient.auth.getUser();
    user = supabaseUser;
  } catch (e) {
    await logMiddlewareError(supabaseClient, e, pathname, "middleware-fetch-user");
    return NextResponse.json({ error: "Failed to fetch user" }, { status: 500 });
  }

  try {
    let userData: { user_role: UserRoleEnum } | null = null;
    if (user) {
      const { data, error } = await supabaseClient
        .from("user_table")
        .select("user_role")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw error;
      userData = data as { user_role: UserRoleEnum };
    }
    console.log("User in middleware:", userData, pathname);
    if (pathname.startsWith("/user")) return handleUserRoute(request, user, userData);
    else if (pathname.startsWith("/admin")) return handleAdminRoute(request, user, userData);
    else return handleNoUserRoute(request, user, userData);
  } catch (e) {
    await logMiddlewareError(supabaseClient, e, pathname, "middleware-main", user);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Unknown error" },
      { status: 500 },
    );
  }
}

const handleUserRoute = (
  request: NextRequest,
  user: User | null,
  userData: { user_role: UserRoleEnum } | null,
) => {
  const pathname = request.nextUrl.pathname;
  const isFromBooking = pathname === "/user/booking-info";
  const onboardingCookie = request.cookies.get("onboarding_complete");
  const isOnboarding = pathname === "/user/onboarding";

  if (!user) {
    return NextResponse.redirect(
      new URL(`/log-in${isFromBooking ? "?booking=true" : ""}`, request.url),
    );
  }

  if (!userData && isFromBooking && onboardingCookie) {
    return NextResponse.next(); // trust the cookie, let them through
  }

  // New user or not in DB → onboarding
  if (!userData)
    return isOnboarding
      ? NextResponse.next()
      : NextResponse.redirect(new URL("/user/onboarding", request.url));
  else {
    // Admin user
    if (userData.user_role === "ADMIN") {
      return NextResponse.redirect(new URL("/admin/dashboard", request.url));
    }
    // Prevent access to onboarding if user already exists
    if (isOnboarding) return NextResponse.redirect(new URL("/user/booking-info", request.url));
  }

  return NextResponse.next();
};

const handleNoUserRoute = (
  request: NextRequest,
  user: User | null,
  userData: { user_role: UserRoleEnum } | null,
) => {
  if (user) {
    if (userData) {
      if (userData.user_role === "ADMIN") {
        return NextResponse.redirect(new URL("/admin/dashboard", request.url));
      } else {
        return NextResponse.redirect(new URL("/user/booking-info", request.url));
      }
    } else {
      return NextResponse.redirect(new URL("/user/onboarding", request.url));
    }
  }
  return NextResponse.next();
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

  return NextResponse.next();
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
