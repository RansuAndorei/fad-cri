"use client";

import { Box, Button, Stack, Text, Title, useMantineColorScheme } from "@mantine/core";
import Link from "next/link";

const HeroSection = () => {
  const { colorScheme } = useMantineColorScheme();

  const isDark = colorScheme === "dark";
  const overlayColor = isDark ? "rgba(0,0,0,0.6)" : "rgba(255,255,255,0.4)";

  return (
    <Box
      style={{
        position: "relative",
        height: 610,
        overflow: "hidden",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        textAlign: "center",
      }}
    >
      {/* Background Image */}
      <Box
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          backgroundImage: `url(/images/background.jpeg)`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          zIndex: 0,
        }}
      />

      {/* Overlay Color */}
      <Box
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          backgroundColor: overlayColor,
          zIndex: 1,
        }}
      />

      <Box
        style={{
          zIndex: 2,
          backgroundColor: "rgba(0,0,0,0.2)",
          alignItems: "center",
          justifyContent: "center",
          display: "flex",
          backdropFilter: "blur(4px)",
        }}
        w="100%"
        p="xl"
      >
        <Stack align="center" gap="md" maw={900} mx="auto">
          <Text size="lg" tt="uppercase" style={{ letterSpacing: 3 }} c="white" ta="center">
            Welcome to FAD CRI
          </Text>

          <Title
            order={1}
            maw={800}
            fw={700}
            c="white"
            style={{
              textShadow: "0 4px 20px rgba(0,0,0,0.9), 0 2px 4px rgba(0,0,0,0.8)",
            }}
            ta="center"
          >
            Where nail care is our top priority, luxury remains affordable, and quality is never
            compromised.
          </Title>
        </Stack>
      </Box>
      <Button
        component={Link}
        href="/user/booking-info"
        size="lg"
        radius="xl"
        variant="filled"
        style={{ zIndex: 10 }}
        my="xl"
      >
        Book Your Appointment
      </Button>
    </Box>
  );
};

export default HeroSection;
