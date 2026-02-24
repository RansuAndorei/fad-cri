"use client";

import { Carousel } from "@mantine/carousel";
import { Box, Container, Paper, Text, Title, useMantineTheme } from "@mantine/core";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";

const data = [
  {
    image: "/images/carousel-4.jpg",
    title: "Hard Builder Gel",
    category: "Builder Gel",
    textColor: "white",
  },
  {
    image: "/images/carousel-5.jpg",
    title: "Soft Builder Gel",
    category: "Builder Gel",
    textColor: "white",
  },
  {
    image: "/images/carousel-6.jpg",
    title: "Gel-X",
    category: "Extensions",
    textColor: "white",
  },
  {
    image: "/images/carousel-1.jpg",
    title: "Dry Manicure",
    category: "Manicure",
    textColor: "black",
  },
  {
    image: "/images/carousel-2.jpg",
    title: "Dry Pedicure",
    category: "Pedicure",
    textColor: "white",
  },
  {
    image: "/images/carousel-3.jpg",
    title: "Dry Pedicure With Builder Gel & Polish",
    category: "Pedicure",
    textColor: "black",
  },

  {
    image: "/images/carousel-7.jpg",
    title: "Lash Lift",
    category: "Lashes",
    textColor: "white",
  },
];
type Props = {
  image: string;
  title: string;
  category: string;
  textColor: string;
};

const Card = ({ image, title, category, textColor }: Props) => {
  return (
    <Paper
      shadow="md"
      p="xl"
      style={{
        backgroundImage: `url(${image})`,
        height: 450,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        alignItems: "flex-start",
        backgroundSize: "cover",
        backgroundPosition: "center",
        userSelect: "none",
      }}
    >
      <Box>
        <Text
          style={{
            color: textColor,
            textTransform: "uppercase",
          }}
        >
          {category}
        </Text>
        <Title
          style={{
            color: textColor,
          }}
        >
          {title}
        </Title>
      </Box>
    </Paper>
  );
};

const CarouselSection = () => {
  const { colors } = useMantineTheme();

  const slides = data.map((item) => (
    <Carousel.Slide key={item.title}>
      <Card {...item} />
    </Carousel.Slide>
  ));

  return (
    <Container py={80} fluid maw={1200}>
      <Title mb={24}>Featured Services</Title>
      <Carousel
        slideSize={{ base: "100%", sm: "50%", md: "50%", lg: "33.33%" }}
        slideGap={2}
        emblaOptions={{ align: "start", slidesToScroll: 1, loop: true, dragFree: true }}
        controlSize={50}
        previousControlIcon={<IconChevronLeft size={16} />}
        nextControlIcon={<IconChevronRight size={16} />}
        styles={{
          control: {
            backgroundColor: colors.dark[6],
            color: "white",
            "&:hover": {
              backgroundColor: colors.dark[9],
            },
          },
        }}
      >
        {slides}
      </Carousel>
    </Container>
  );
};

export default CarouselSection;
