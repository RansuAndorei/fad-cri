"use client";

import {
  Box,
  Button,
  Container,
  Group,
  Stack,
  Text,
  ThemeIcon,
  Title,
  useComputedColorScheme,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { IconArrowLeft, IconHome, IconSearch, IconSparkles } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const Error404Page = () => {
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
      <Container size="xl" py={isMobile ? "xl" : 80}>
        <Stack align="center" gap="xl">
          {/* 404 */}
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
            404
          </Text>

          {/* Header */}
          <Stack align="center" gap="md" mb="xl">
            <Group gap="xl">
              <ThemeIcon size={40} radius="xl" variant={isDark ? "filled" : "light"}>
                <IconSearch size={22} />
              </ThemeIcon>

              <Title
                order={1}
                ta="center"
                style={{
                  fontSize: isMobile ? 36 : 48,
                  fontWeight: 800,
                }}
              >
                Page Not Found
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
              Oops! Looks like this page got a fresh coat of polish and moved somewhere new.
              Let&apos;s get you back on track!
            </Text>
          </Stack>

          {/* Actions */}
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
                Don&apos;t worry, your nails can still look fabulous! Book an appointment today! 💅
              </Text>

              <IconSparkles size={24} color="gray" />
            </Group>
          </Box>
        </Stack>
      </Container>
    </Box>
  );
};

export default Error404Page;
