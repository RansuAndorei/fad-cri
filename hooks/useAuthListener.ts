"use client";

import { insertError } from "@/app/actions";
import { useUserActions } from "@/stores/useUserStore";
import { isAppError } from "@/utils/functions";
import { supabaseClient } from "@/utils/supabase/client";
import { readWithRetry } from "@/utils/supabase/read";
import { User } from "@supabase/supabase-js";
import { useEffect } from "react";

export function useAuthListener() {
  const { setUserData, setUserProfile, setIsLoading, reset, setHasInitialized } = useUserActions();

  useEffect(() => {
    let currentUserId: string | null | undefined;
    let profileLoaded = false;
    let profileRequest: AbortController | undefined;
    let profileTimer: number | undefined;

    const fetchUserProfile = async (user: User, pathname: string, signal: AbortSignal) => {
      try {
        const profile = await readWithRetry(
          (requestSignal) =>
            supabaseClient
              .from("user_table")
              .select("*")
              .eq("user_id", user.id)
              .abortSignal(requestSignal)
              .maybeSingle(),
          signal,
        );
        if (signal.aborted) return;
        setUserProfile(profile);
        profileLoaded = true;
      } catch (error) {
        if (!signal.aborted && isAppError(error)) {
          void insertError(supabaseClient, {
            errorTableInsert: {
              error_message: error.message,
              error_url: pathname,
              error_function: "fetchUserProfile",
              error_user_email: user.email,
              error_user_id: user.id,
            },
          });
        }
      } finally {
        if (!signal.aborted) {
          profileRequest = undefined;
          setIsLoading(false);
          setHasInitialized(true);
        }
      }
    };

    const { data } = supabaseClient.auth.onAuthStateChange((event, session) => {
      const user = session?.user ?? null;
      if (
        (event === "INITIAL_SESSION" && currentUserId !== undefined) ||
        ((event === "SIGNED_IN" || event === "TOKEN_REFRESHED") &&
          user &&
          user.id === currentUserId &&
          (profileRequest || profileLoaded))
      ) {
        return;
      }

      window.clearTimeout(profileTimer);
      profileRequest?.abort();

      const previousUserId = currentUserId;
      currentUserId = user?.id ?? null;
      if (!user) {
        reset();
        setHasInitialized(true);
        return;
      }

      if (previousUserId !== currentUserId) {
        profileLoaded = false;
        setUserProfile(null);
      }
      setUserData(user);
      if (event === "SIGNED_IN") setIsLoading(true);

      const request = new AbortController();
      profileRequest = request;
      const pathname = window.location.pathname;
      // Supabase can hold the auth lock while notifying subscribers.
      profileTimer = window.setTimeout(() => {
        void fetchUserProfile(user, pathname, request.signal);
      }, 0);
    });

    return () => {
      data.subscription.unsubscribe();
      window.clearTimeout(profileTimer);
      profileRequest?.abort();
    };
  }, [reset, setHasInitialized, setIsLoading, setUserData, setUserProfile]);
}
