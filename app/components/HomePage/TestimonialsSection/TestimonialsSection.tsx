"use client";

import {
  Box,
  Flex,
  Stack,
  Text,
  Title,
  useMantineColorScheme,
  useMantineTheme,
} from "@mantine/core";
import { IconStarFilled } from "@tabler/icons-react";

const data = [
  {
    name: "Athena R.",
    review:
      "Thank you for my nails! They came out even better than I expected 😍✨. I love how flawless and neat they are! Really appreciate your work—thank you so much, I love them 💅✨.",
  },
  {
    name: "Rizza D.",
    review:
      "Sobrang ganda! Lakas makababae ng kamay ko ngayon, haha. Kumikinang lalo kapag sumasayaw ako at natatamaan ng ilaw, haha. Salamat po! Ang pulido ng gawa—sulit ang bayad, worth it.",
  },

  {
    name: "Coleene S.",
    review:
      "Super ganda ng gawa mo at mura! I swear, mas magaling ka pang gumawa kaysa sa mga nail salon sa mall.",
  },
];

const TestimonialsSection = () => {
  const { colorScheme } = useMantineColorScheme();
  const theme = useMantineTheme();
  const isDark = colorScheme === "dark";

  const gradientColor = isDark
    ? [theme.colors.gray[7], theme.colors.gray[8]]
    : [theme.colors.gray[0], theme.colors.gray[2]];

  const fiveStar = () => (
    <Flex align="center" justify="center">
      {Array.from({ length: 5 }, (_, i) => (
        <IconStarFilled color={theme.colors.yellow[isDark ? 9 : 6]} size={24} key={i} />
      ))}
    </Flex>
  );

  return (
    <Box
      style={{
        background: `linear-gradient(to bottom, ${gradientColor[0]}, ${gradientColor[1]})`,
        padding: "80px 24px",
        textAlign: "center",
      }}
    >
      <Title order={2} mb={40}>
        What Our Clients Say
      </Title>
      <Flex justify="center" gap="xl" wrap="wrap">
        {data.map(({ name, review }, index) => (
          <Stack key={index} maw={600} gap="xs" style={{ flex: 1 }} miw={200}>
            <Flex align="center" justify="center">
              {fiveStar()}
            </Flex>
            <Text>{review}</Text>
            <Title order={3}>- {name}</Title>
          </Stack>
        ))}
      </Flex>
    </Box>
  );
};

export default TestimonialsSection;
