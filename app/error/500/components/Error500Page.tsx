"use client";

import {
  Box,
  Button,
  Container,
  Group,
  List,
  Paper,
  Stack,
  Text,
  ThemeIcon,
  Title,
  useComputedColorScheme,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import {
  IconAlertTriangle,
  IconArrowLeft,
  IconBug,
  IconHome,
  IconSparkles,
  IconTools,
} from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const Error500Page = () => {
  const router = useRouter();
  const isMobile = useMediaQuery("(max-width: 992px)");
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === "dark";

  return (
    <Box
      style={(theme) => ({
        minHeight: "100vh",
        background: isDark
          ? `linear-gradient(
                180deg,
                ${theme.colors.dark[8]} 0%,
                ${theme.colors.dark[7]} 50%,
                ${theme.colors.dark[6]} 100%
              )`
          : `linear-gradient(
                180deg,
                ${theme.colors.gray[1]} 0%,
                ${theme.colors.gray[2]} 50%,
                ${theme.colors.gray[3]} 100%
              )`,
        display: "flex",
        alignItems: "center",
      })}
    >
      <Container size="lg" py={isMobile ? "xl" : 80}>
        <Stack align="center" gap="xl">
          {/* 500 Display */}
          <Text
            ta="center"
            style={{
              fontSize: 180,
              fontWeight: 900,
              lineHeight: 1,
              letterSpacing: "-0.05em",
              willChange: "background",
            }}
          >
            500
          </Text>

          {/* Header */}
          <Stack align="center" gap="md" mb="xl">
            <Group gap="xl">
              <ThemeIcon size={40} radius="xl" variant={isDark ? "filled" : "light"}>
                <IconAlertTriangle size={22} />
              </ThemeIcon>

              <Title
                order={1}
                ta="center"
                style={{
                  fontSize: isMobile ? 36 : 48,
                  fontWeight: 800,
                }}
              >
                Server Error
              </Title>
            </Group>

            <Text
              size="xl"
              ta="center"
              maw={600}
              style={(theme) => ({
                lineHeight: 1.7,
                color: isDark ? theme.colors.gray[4] : theme.colors.gray[6],
              })}
            >
              Oops! Something went wrong on our end. Don&apos;t worry, it&apos;s not you, it&apos;s
              us. Our team has been notified and we&apos;re working on a fix!
            </Text>
          </Stack>

          {/* Action Buttons */}
          <Group gap="md" mb="xl">
            <Button
              size="lg"
              radius="xl"
              leftSection={<IconArrowLeft size={20} />}
              onClick={() => router.back()}
              styles={{
                root: {
                  padding: "12px 32px",
                  fontWeight: 700,
                  transition: "all 0.2s ease",
                  "&:hover": { transform: "translateY(-2px)" },
                },
              }}
              variant="light"
              color={isDark ? "white" : "dark"}
            >
              Go Back
            </Button>

            <Button
              component={Link}
              href="/"
              size="lg"
              radius="xl"
              leftSection={<IconHome size={20} />}
              styles={{
                root: {
                  padding: "12px 32px",
                  fontWeight: 700,
                  transition: "all 0.2s ease",
                  "&:hover": { transform: "translateY(-2px)" },
                },
              }}
            >
              Home Page
            </Button>
          </Group>

          {/* Troubleshooting Tips */}
          <Paper
            p="xl"
            radius="xl"
            w="100%"
            maw={700}
            style={{
              background: isDark ? "rgba(30, 30, 30, 0.7)" : "rgba(255, 255, 255, 0.8)",
            }}
          >
            <Stack gap="md">
              <Group>
                <ThemeIcon size={50} radius="xl" variant="light">
                  <IconTools size={26} />
                </ThemeIcon>
                <Box>
                  <Text fw={700} size="lg">
                    What you can try:
                  </Text>
                  <Text size="sm" c="dimmed">
                    While we fix this issue
                  </Text>
                </Box>
              </Group>

              <List
                spacing="sm"
                size="md"
                icon={
                  <ThemeIcon size={24} radius="xl" variant="light">
                    <IconBug size={14} />
                  </ThemeIcon>
                }
                style={(theme) => ({
                  color: isDark ? theme.colors.gray[4] : theme.colors.gray[7],
                })}
              >
                <List.Item>Refresh the page or try again in a few moments</List.Item>
                <List.Item>Clear your browser cache and cookies</List.Item>
                <List.Item>Try accessing the page from a different browser</List.Item>
                <List.Item>Check your internet connection</List.Item>
              </List>
            </Stack>
          </Paper>

          {/* Fun Message */}
          <Box
            p="xl"
            style={{
              background: isDark ? "rgba(30, 30, 30, 0.7)" : "rgba(255, 255, 255, 0.8)",
              backdropFilter: "blur(10px)",
              borderRadius: 20,
            }}
          >
            <Group gap="xs" justify="center">
              <IconSparkles size={24} color="gray" />

              <Text size="lg" fw={600} ta="center">
                Even the best manicures need a little touch-up sometimes! We&apos;ll have this fixed
                soon. 💅
              </Text>

              <IconSparkles size={24} color="gray" />
            </Group>
          </Box>
        </Stack>
      </Container>
    </Box>
  );
};

export default Error500Page;
