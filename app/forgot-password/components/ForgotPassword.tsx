"use client";

import { insertError } from "@/app/actions";
import { isAppError } from "@/utils/functions";
import { supabaseClient } from "@/utils/supabase/client";
import {
  Alert,
  Anchor,
  Box,
  Button,
  Container,
  Group,
  Paper,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
  Title,
  useComputedColorScheme,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import {
  IconAlertCircle,
  IconArrowLeft,
  IconCheck,
  IconLock,
  IconMail,
  IconSparkles,
} from "@tabler/icons-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { sendResetPasswordEmail } from "../actions";

const ForgotPasswordPage = () => {
  const pathname = usePathname();
  const isMobile = useMediaQuery("(max-width: 992px)");
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === "dark";

  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleResetPassword = async () => {
    if (!email) {
      setError("Please enter your email address");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address");
      return;
    }

    setIsLoading(true);
    try {
      await sendResetPasswordEmail(supabaseClient, email);
      notifications.show({
        message: "Please check your email inbox.",
        color: "green",
        withCloseButton: true,
        autoClose: false,
      });

      setIsSuccess(true);
    } catch (e) {
      notifications.show({
        message: "Something went wrong. Please try again later.",
        color: "red",
      });
      if (isAppError(e)) {
        await insertError(supabaseClient, {
          errorTableInsert: {
            error_message: e.message,
            error_url: pathname,
            error_function: "handleResetPassword",
          },
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Box
      style={({ colors }) => ({
        minHeight: "50vh",
        backgroundColor: isDark ? colors.dark[5] : colors.gray[1],
        display: "flex",
        alignItems: "center",
        position: "relative",
        overflow: "hidden",
      })}
    >
      <Container size="xs" py={isMobile ? "xl" : 80}>
        <Stack align="center" gap="xl">
          {/* Logo/Icon */}
          <Box
            style={{
              animation: "fadeInDown 0.6s ease-out",
            }}
          >
            <ThemeIcon size={80} radius="xl">
              <IconLock size={40} />
            </ThemeIcon>
          </Box>

          {/* Main Card */}
          <Paper
            p={40}
            radius="xl"
            shadow="xl"
            w="100%"
            style={(theme) => ({
              background: isDark ? "rgba(30, 30, 30, 0.8)" : "rgba(255, 255, 255, 0.95)",
              backdropFilter: "blur(20px)",
              border: `1px solid ${isDark ? theme.colors.dark[4] : "rgba(255, 255, 255, 0.5)"}`,
              animation: "fadeInUp 0.6s ease-out 0.2s both",
            })}
          >
            {!isSuccess ? (
              <Stack gap="lg">
                {/* Header */}
                <Stack gap="xs" ta="center">
                  <Title
                    order={1}
                    style={{
                      fontSize: 32,
                      fontWeight: 800,
                    }}
                  >
                    Forgot Password?
                  </Title>
                  <Text
                    size="sm"
                    style={(theme) => ({
                      color: isDark ? theme.colors.gray[5] : theme.colors.gray[6],
                    })}
                  >
                    No worries! Enter your email and we&apos;ll send you reset instructions.
                  </Text>
                </Stack>

                <Stack gap="md">
                  {error && (
                    <Alert
                      icon={<IconAlertCircle size={16} />}
                      color="red"
                      radius="md"
                      variant="light"
                      styles={{
                        root: {
                          animation: "shake 0.5s ease-in-out",
                        },
                      }}
                    >
                      {error}
                    </Alert>
                  )}

                  <TextInput
                    label="Email Address"
                    placeholder="your.email@example.com"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.currentTarget.value)}
                    leftSection={<IconMail size={18} />}
                    size="md"
                    radius="md"
                    required
                    styles={{
                      input: {
                        borderWidth: 2,
                        transition: "all 0.2s ease",
                      },
                    }}
                  />

                  <Button
                    type="submit"
                    size="md"
                    radius="md"
                    fullWidth
                    loading={isLoading}
                    leftSection={!isLoading && <IconMail size={18} />}
                    onClick={handleResetPassword}
                    color={isDark ? "gray" : "dark"}
                  >
                    Send Reset Link
                  </Button>
                </Stack>

                <Group justify="center" gap="xs">
                  <IconArrowLeft size={16} />
                  <Anchor
                    component={Link}
                    href="/log-in"
                    size="sm"
                    fw={600}
                    c={isDark ? "gray.0" : "dark"}
                  >
                    Back to Login
                  </Anchor>
                </Group>
              </Stack>
            ) : (
              <Stack gap="lg" align="center" ta="center">
                <Box
                  style={{
                    animation: "scaleIn 0.5s ease-out",
                  }}
                >
                  <ThemeIcon
                    size={80}
                    radius="xl"
                    variant="light"
                    style={{
                      boxShadow: "0 8px 32px rgba(76, 175, 80, 0.2)",
                    }}
                  >
                    <IconCheck size={40} />
                  </ThemeIcon>
                </Box>

                <Stack gap="xs">
                  <Title
                    order={2}
                    style={(theme) => ({
                      color: isDark ? theme.colors.gray[4] : theme.colors.gray[7],
                    })}
                  >
                    Check Your Email!
                  </Title>
                  <Text
                    size="sm"
                    style={(theme) => ({
                      color: isDark ? theme.colors.gray[5] : theme.colors.gray[6],
                    })}
                  >
                    We&apos;ve sent password reset instructions to:
                  </Text>
                  <Text fw={600}>{email}</Text>
                </Stack>

                <Box
                  p="md"
                  style={({ colors, radius }) => ({
                    background: colors.gray,
                    borderRadius: radius.md,
                    border: `1px solid ${isDark ? colors.gray[6] : colors.gray[4]}`,
                  })}
                >
                  <Stack gap="xs">
                    <Group gap="xs" justify="center">
                      <IconSparkles size={16} />
                      <Text size="sm" fw={600}>
                        What&apos;s next?
                      </Text>
                    </Group>
                    <Text size="xs" c="dimmed">
                      Click the link in the email to reset your password. The link expires in 1
                      hour.
                    </Text>
                  </Stack>
                </Box>

                <Stack gap="sm" w="100%">
                  <Button
                    component={Link}
                    href="/log-in"
                    variant={isDark ? "filled" : "light"}
                    color={isDark ? "gray" : "dark"}
                    size="md"
                    radius="md"
                    fullWidth
                    leftSection={<IconArrowLeft size={18} />}
                  >
                    Back to Login
                  </Button>

                  <Text size="xs" c="dimmed" ta="center">
                    Didn&apos;t receive the email?{" "}
                    <Anchor
                      component="button"
                      type="button"
                      size="xs"
                      onClick={() => setIsSuccess(false)}
                      style={(theme) => ({
                        color: isDark ? theme.colors.dark[0] : theme.colors.dark[7],
                      })}
                    >
                      Try again
                    </Anchor>
                  </Text>
                </Stack>
              </Stack>
            )}
          </Paper>
        </Stack>
      </Container>
    </Box>
  );
};

export default ForgotPasswordPage;
