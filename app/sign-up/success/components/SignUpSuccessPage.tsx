"use client";

import { insertError } from "@/app/actions";
import { SkeletonStatus } from "@/app/components/Skeletons/Skeletons";
import { bookingServiceHref } from "@/utils/bookingService";
import { isAppError } from "@/utils/functions";
import { supabaseClient } from "@/utils/supabase/client";
import {
  Button,
  Center,
  Container,
  Flex,
  Paper,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconMail } from "@tabler/icons-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { getEmailResendTimer } from "../../actions";
import { recordConfirmationEmail } from "../actions";

const RESEND_COOLDOWN_SECONDS = 60;

const SignUpSuccessPage = () => {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const emailQuery = searchParams.get("email");

  const [isResending, setIsResending] = useState(false);
  const [timer, setTimer] = useState(0);
  const [isFetching, setIsFetching] = useState(true);

  useEffect(() => {
    let active = true;
    const fetchResendData = async () => {
      try {
        setIsFetching(true);
        setTimer(0);
        if (!emailQuery) return;
        const data = await getEmailResendTimer(supabaseClient, { email: emailQuery });

        if (active) setTimer(data > 0 ? data + 1 : 0);
      } catch (e) {
        if (active && isAppError(e)) {
          void insertError(supabaseClient, {
            errorTableInsert: {
              error_message: e.message,
              error_url: pathname,
              error_function: "fetchResendData",
            },
          });
        }
      } finally {
        if (active) setIsFetching(false);
      }
    };
    void fetchResendData();
    return () => {
      active = false;
    };
  }, [emailQuery, pathname]);

  useEffect(() => {
    let countdown: NodeJS.Timeout;
    if (timer > 0) {
      countdown = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(countdown);
  }, [timer]);

  const handleResend = async () => {
    if (!emailQuery || isFetching || isResending || timer > 0) return;

    try {
      setIsResending(true);

      const { error } = await supabaseClient.auth.resend({
        type: "signup",
        email: emailQuery,
        options: {
          emailRedirectTo: `${window.location.origin}${bookingServiceHref("/auth/callback", searchParams.get("service"))}`,
        },
      });
      const cooldown = error?.message.match(/request this after (\d+) seconds?/i);
      if (
        error &&
        (cooldown || error.status === 429 || error.code === "over_email_send_rate_limit")
      ) {
        const seconds = cooldown ? Math.max(1, Number(cooldown[1])) : RESEND_COOLDOWN_SECONDS;
        setTimer(seconds);
        notifications.show({
          message: `Please wait ${seconds} seconds before requesting another verification email.`,
          color: "orange",
        });
        return;
      }
      if (error) throw error;

      setTimer(RESEND_COOLDOWN_SECONDS);
      await recordConfirmationEmail(supabaseClient, { email: emailQuery });

      notifications.show({
        message: "Confirmation email sent. Please check your email inbox to proceed.",
        color: "green",
      });
    } catch (e) {
      notifications.show({
        message: "Something went wrong. Please try again later.",
        color: "red",
      });
      if (isAppError(e)) {
        void insertError(supabaseClient, {
          errorTableInsert: {
            error_message: e.message,
            error_url: pathname,
            error_function: "handleResend",
          },
        });
      }
    } finally {
      setIsResending(false);
    }
  };

  return (
    <Container h="100%" p={24}>
      <Center mt={65}>
        <Paper px={{ base: 32, sm: 64 }} py={32} w={493} shadow="sm" radius="md">
          <Flex w="100%" justify="center" direction="column" align="center" ta="center" gap={16}>
            <ThemeIcon size={84}>
              <IconMail size={84} />
            </ThemeIcon>

            <Title size={20}>Check your mailbox</Title>
            <Text c="dimmed">
              We have sent you a confirmation email to complete your registration. To proceed, click
              the link provided in the email. If you don&apos;t see it in your inbox, please check
              your spam folder.
            </Text>
            <Stack gap="xs">
              {isFetching ? (
                <SkeletonStatus label="Checking when you can resend the email">
                  <Skeleton height={38} />
                </SkeletonStatus>
              ) : (
                <Button
                  h={38}
                  fullWidth
                  variant="light"
                  onClick={handleResend}
                  loading={isResending}
                  disabled={!emailQuery || timer > 0}
                >
                  Resend Email Verification {timer ? timer : ""}
                </Button>
              )}
              <Link href={"/"} style={{ textDecoration: "none", width: "100%" }}>
                <Button h={38} fullWidth>
                  Return to Home Page
                </Button>
              </Link>
            </Stack>
          </Flex>
        </Paper>
      </Center>
    </Container>
  );
};

export default SignUpSuccessPage;
