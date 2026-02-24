"use client";

import { Box, Button, Title, useMantineColorScheme, useMantineTheme } from "@mantine/core";
import Link from "next/link";

const DividerSection = () => {
  const { colorScheme } = useMantineColorScheme();
  const theme = useMantineTheme();
  const isDark = colorScheme === "dark";

  const gradientColor = isDark
    ? [theme.colors.gray[7], theme.colors.gray[8]]
    : [theme.colors.gray[0], theme.colors.gray[2]];

  return (
    <Box
      style={{
        background: `linear-gradient(to bottom, ${gradientColor[0]}, ${gradientColor[1]})`,
        padding: "80px 24px",
        textAlign: "center",
      }}
    >
      <Title order={2} mb={20}>
        Book Fad Cri and experience the difference
      </Title>
      <Button
        variant="outline"
        color={isDark ? "white" : "dark"}
        component={Link}
        href="/user/booking-info"
      >
        Book your Appointment
      </Button>
    </Box>
  );
};

export default DividerSection;
