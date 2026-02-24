"use client";

import { Box, Button, Text, Title, useMantineColorScheme, useMantineTheme } from "@mantine/core";
import Link from "next/link";

const HeroSection = () => {
  const { colorScheme } = useMantineColorScheme();
  const { colors } = useMantineTheme();
  const isDark = colorScheme === "dark";
  const overlayColor = isDark ? 10 : 256;

  const outlineColor = isDark ? colors.dark[3] : colors.dark[0];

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

      <Box
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          backgroundColor: `rgba(${overlayColor}, ${overlayColor}, ${overlayColor}, 0.5)`,
          zIndex: 1,
        }}
      />

      <Box style={{ zIndex: 2 }}>
        <Text size="xl" mb={8}>
          WELCOME TO FAD CRI
        </Text>
        <Title
          mb={20}
          style={{
            textShadow: `
              -1px -1px 0 ${outlineColor},
              1px -1px 0 ${outlineColor},
              -1px  1px 0 ${outlineColor},
              1px  1px 0 ${outlineColor}
            `,
          }}
        >
          Where nail care is our top priority, luxury remains affordable, and quality is never
          compromised.
        </Title>
        <Button component={Link} href="/user/booking-info">
          Book an Appointment
        </Button>
      </Box>
    </Box>
  );
};

export default HeroSection;
