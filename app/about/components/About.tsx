"use client";

import CTASection from "@/app/components/Shared/CTASection/CTASection";
import HeroSection from "@/app/components/Shared/HeroSection/HeroSection";
import {
  formatDaysInOperatingHours,
  formatTimeInOperatingHours,
  mobileNumberFormatter,
} from "@/utils/functions";
import { ScheduleRangeType } from "@/utils/types";
import {
  Avatar,
  Badge,
  Box,
  Container,
  Divider,
  Flex,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  Title,
  useComputedColorScheme,
  useMantineTheme,
} from "@mantine/core";
import {
  IconAward,
  IconCalendar,
  IconClock,
  IconDiamond,
  IconHeart,
  IconInfoCircle,
  IconLocation,
  IconMail,
  IconMapPin,
  IconPhone,
  IconShieldCheck,
  IconSparkles,
  IconStar,
  IconTarget,
  IconTrendingUp,
  IconUsers,
} from "@tabler/icons-react";
import moment from "moment";
import Link from "next/link";

type Props = {
  scheduleList: ScheduleRangeType[];
  specificAddress: string;
  contactNumber: string;
  serverTime: string;
  pinLocation: string;
  email: string;
};

const AboutPage = ({
  scheduleList,
  specificAddress,
  contactNumber,
  serverTime,
  pinLocation,
  email,
}: Props) => {
  const { colors } = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === "dark";

  const yearsSince2019 = moment(serverTime).year() - 2019;

  const team = [
    {
      name: "Jeremy De Guzman",
      role: "Founder & Head Nail Technician",
      bio: `With ${yearsSince2019} years of experience in the nail industry, Jemy founded Fad Cri to bring premium nail care to Bulacan.`,
      avatar: "JD",
    },
  ];

  const values = [
    {
      icon: IconHeart,
      title: "Client First",
      description:
        "Your satisfaction and comfort are our top priorities. We listen to your needs and deliver personalized service.",
    },
    {
      icon: IconShieldCheck,
      title: "Hygiene & Safety",
      description:
        "Hospital-grade sterilization and strict safety protocols ensure a clean, safe environment for every client.",
    },
    {
      icon: IconAward,
      title: "Excellence",
      description:
        "We use only premium products and continuously train to stay ahead of industry trends and techniques.",
    },
    {
      icon: IconUsers,
      title: "Community",
      description:
        "Building lasting relationships with our clients and contributing positively to the Bulacan community.",
    },
  ];

  const stats = [
    { label: "Years in Business", value: `${yearsSince2019}+`, icon: IconCalendar },
    { label: "Happy Clients", value: `${yearsSince2019 * 25}+`, icon: IconHeart },
    {
      label: "Services Completed",
      value: `${yearsSince2019 * 250}+`,
      icon: IconSparkles,
    },
    {
      label: "Five Star Reviews",
      value: `${yearsSince2019 * 100}+`,
      icon: IconStar,
    },
  ];

  return (
    <Box
      style={{
        minHeight: "100vh",
        background: `linear-gradient(135deg, ${
          isDark ? colors.dark[6] : colors.gray[1]
        } 0%, ${isDark ? colors.gray[6] : colors.gray[2]} 100%)`,

        position: "relative",
        overflow: "hidden",
      }}
    >
      <Container size="lg" py={80}>
        <Stack gap={50}>
          {/* Hero Section */}
          <Stack align="center">
            <HeroSection
              icon={IconInfoCircle}
              badgeLabel="Our Story"
              title="About Fad Cri"
              description="More than just a home-based private nail studio, Fad Cri is a community that cares. Our services you enjoy help us extend a hand to those in need. By supporting us, you become part of a tradition of sharing blessings and spreading kindness. Welcome to Fad Cri family!"
            />
          </Stack>

          {/* Stats Section */}
          <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="lg">
            {stats.map((stat, index) => {
              const Icon = stat.icon;
              return (
                <Paper
                  key={index}
                  p="xl"
                  radius="xl"
                  shadow="md"
                  style={{
                    backdropFilter: "blur(10px)",
                    transition: "transform 0.2s ease",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = "translateY(-8px) scale(1.02)";
                    e.currentTarget.style.boxShadow = "0 20px 60px rgba(0, 0, 0, 0.15)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "translateY(0) scale(1)";
                    e.currentTarget.style.boxShadow =
                      "0 10px 30px rgba(0, 0, 0, 0.1), 0 1px 8px rgba(0, 0, 0, 0.06)";
                  }}
                >
                  <Stack align="center" gap="md">
                    <ThemeIcon size={60} radius="xl" variant="light">
                      <Icon size={32} />
                    </ThemeIcon>
                    <Box ta="center">
                      <Text fw={900} size="32px">
                        {stat.value}
                      </Text>
                      <Text size="sm" c="dimmed" fw={600} mt={4}>
                        {stat.label}
                      </Text>
                    </Box>
                  </Stack>
                </Paper>
              );
            })}
          </SimpleGrid>

          {/* Our Story */}
          <Paper p={{ base: "xl", xs: 60 }} radius="xl" shadow="lg">
            <Flex align="flex-start" gap="xl" mb="xl" wrap="wrap">
              <ThemeIcon size={70} radius="xl" variant="light">
                <IconDiamond size={36} />
              </ThemeIcon>
              <Box style={{ flex: 1 }} miw={200}>
                <Title order={2} mb="md">
                  Our Story
                </Title>
                <Text size="lg" c="dimmed" style={{ lineHeight: 1.8 }}>
                  Fad Cri was born from a simple dream: to create a nail salon where quality,
                  artistry, and care come together seamlessly. Founded in 2019, what started as a
                  passion project in Obando, Bulacan has grown into a beloved destination for nail
                  enthusiasts across the region.
                </Text>
              </Box>
            </Flex>

            <Divider my="xl" />

            <Stack gap="lg">
              <Text size="lg" c="dimmed" style={{ lineHeight: 1.8 }}>
                We believe that beautiful nails are more than just an accessory — they&apos;re a
                form of self-expression and self-care. Every service we provide is crafted with
                attention to detail, using only premium products that we trust on our own nails.
              </Text>
              <Text size="lg" c="dimmed" style={{ lineHeight: 1.8 }}>
                What sets us apart is our commitment to both artistry and nail health. We don&apos;t
                just make your nails look good; we ensure they stay strong and healthy. Our
                technicians are continuously trained in the latest techniques, from BIAB
                applications to intricate nail art, ensuring you receive nothing but the best.
              </Text>
              <Text size="lg" c="dimmed" style={{ lineHeight: 1.8 }}>
                Today, Fad Cri is proud to serve hundreds of clients who trust us with their nail
                care. We&apos;ve built more than a business — we&apos;ve built a community of people
                who value quality, creativity, and the confidence that comes with beautifully
                maintained nails.
              </Text>
            </Stack>
          </Paper>

          {/* Mission & Vision */}
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
            <Paper
              p={40}
              radius="xl"
              shadow="lg"
              style={{
                background: `linear-gradient(135deg, ${colors.gray[isDark ? 7 : 4]} 0%, ${colors.gray[isDark ? 6 : 2]} 100%)`,
                color: "white",
              }}
            >
              <Stack gap="md">
                <ThemeIcon size={60} radius="xl" color={isDark ? "white" : "dark"} variant="light">
                  <IconTarget size={32} />
                </ThemeIcon>
                <Title order={3} c={isDark ? "white" : "dark"}>
                  Our Mission
                </Title>
                <Text
                  size="lg"
                  style={{ lineHeight: 1.7, opacity: 0.95 }}
                  c={isDark ? "white" : "dark"}
                >
                  To provide exceptional nail care services that combine artistry, quality, and
                  professionalism, making every client feel valued, beautiful, and confident.
                </Text>
              </Stack>
            </Paper>

            <Paper
              p={40}
              radius="xl"
              shadow="lg"
              style={{
                background: `linear-gradient(135deg, ${colors.gray[isDark ? 7 : 4]} 0%, ${colors.gray[isDark ? 6 : 2]} 100%)`,
                color: "white",
              }}
            >
              <Stack gap="md">
                <ThemeIcon size={60} radius="xl" color={isDark ? "white" : "dark"} variant="light">
                  <IconTrendingUp size={32} />
                </ThemeIcon>
                <Title order={3} c={isDark ? "white" : "dark"}>
                  Our Vision
                </Title>
                <Text
                  size="lg"
                  style={{ lineHeight: 1.7, opacity: 0.95 }}
                  c={isDark ? "white" : "dark"}
                >
                  To be Bulacan&apos;s premier destination for nail care, known for our innovation,
                  excellence, and the warm, welcoming environment we create for every guest.
                </Text>
              </Stack>
            </Paper>
          </SimpleGrid>

          {/* Our Values */}
          <Paper p={{ base: "xl", xs: 60 }} radius="xl" shadow="lg">
            <Stack align="center" mb={40}>
              <Badge size="xl" radius="xl" variant="light">
                <Group gap="xs">
                  <IconHeart size={18} />
                  <Text fw={700}>What We Stand For</Text>
                </Group>
              </Badge>
              <Title order={2} ta="center">
                Our Values
              </Title>
            </Stack>

            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xl">
              {values.map((value, index) => {
                const Icon = value.icon;
                return (
                  <Group key={index} align="flex-start" gap="lg">
                    <ThemeIcon size={60} radius="xl" variant="light">
                      <Icon size={30} />
                    </ThemeIcon>
                    <Box style={{ flex: 1 }}>
                      <Text fw={700} size="lg" mb={8}>
                        {value.title}
                      </Text>
                      <Text c="dimmed" style={{ lineHeight: 1.6 }}>
                        {value.description}
                      </Text>
                    </Box>
                  </Group>
                );
              })}
            </SimpleGrid>
          </Paper>

          {/* Meet the Team */}
          <Paper p={{ base: "xl", xs: 60 }} radius="xl" shadow="lg">
            <Stack align="center" mb={40}>
              <Badge size="xl" radius="xl" variant="light">
                <Group gap="xs">
                  <IconUsers size={18} />
                  <Text fw={700}>The Artists</Text>
                </Group>
              </Badge>
              <Title order={2} ta="center">
                Meet Our Team
              </Title>
              <Text size="lg" c="dimmed" ta="center" maw={600}>
                Talented, passionate, and dedicated professionals who bring artistry and care to
                every appointment.
              </Text>
            </Stack>

            <SimpleGrid cols={{ base: 1, sm: 1 }} spacing="xl">
              {team.map((member, index) => (
                <Paper
                  key={index}
                  p="xl"
                  radius="xl"
                  shadow="sm"
                  style={{
                    border: `4px solid ${colors.dark[0]}`,
                    transition: "transform 0.2s ease",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.transform = "translateY(-8px)")}
                  onMouseLeave={(e) => (e.currentTarget.style.transform = "translateY(0)")}
                >
                  <Stack align="center" ta="center" gap="md">
                    <Avatar
                      size={100}
                      radius={100}
                      styles={{
                        root: {},
                        placeholder: {
                          fontSize: 40,
                          fontWeight: 700,
                        },
                      }}
                    >
                      {member.avatar}
                    </Avatar>
                    <Box>
                      <Text fw={700} size="lg">
                        {member.name}
                      </Text>
                      <Text size="sm" c="dimmed" fw={600} mb="md">
                        {member.role}
                      </Text>
                      <Text size="sm" c="dimmed" style={{ lineHeight: 1.6 }}>
                        {member.bio}
                      </Text>
                    </Box>
                  </Stack>
                </Paper>
              ))}
            </SimpleGrid>
          </Paper>

          {/* Visit Us */}
          <Paper p={{ base: "xl", xs: 60 }} radius="xl" shadow="lg">
            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="xl">
              <Stack gap="lg">
                <Group>
                  <ThemeIcon size={60} radius="xl" variant="light">
                    <IconLocation size={32} />
                  </ThemeIcon>
                  <Box>
                    <Text fw={700} size="lg">
                      Visit Our Salon
                    </Text>
                    <Text c="dimmed">We&apos;d love to see you!</Text>
                  </Box>
                </Group>

                <Stack gap="md">
                  <Group gap="md">
                    <ThemeIcon size={40} radius="xl" variant="light">
                      <IconMapPin size={20} />
                    </ThemeIcon>
                    <Box>
                      <Text fw={600} size="sm" c="dimmed">
                        Location
                      </Text>
                      <Text size="md">Exact location will be sent after successful booking.</Text>
                    </Box>
                  </Group>

                  <Group gap="md">
                    <ThemeIcon size={40} radius="xl" variant="light">
                      <IconClock size={20} />
                    </ThemeIcon>
                    <Box>
                      <Text fw={600} size="sm" c="dimmed">
                        Hours
                      </Text>
                      <Hours data={scheduleList} />
                    </Box>
                  </Group>

                  <Group gap="md">
                    <ThemeIcon size={40} radius="xl" variant="light">
                      <IconPhone size={20} />
                    </ThemeIcon>
                    <Box>
                      <Text fw={600} size="sm" c="dimmed">
                        Phone
                      </Text>
                      <Text size="md">{mobileNumberFormatter(contactNumber)}</Text>
                    </Box>
                  </Group>

                  <Group gap="md">
                    <ThemeIcon size={40} radius="xl" variant="light" color="white">
                      <IconMail size={20} color="black" />
                    </ThemeIcon>
                    <Box>
                      <Text fw={600} size="sm" c="dimmed">
                        Email
                      </Text>
                      <Text size="md">{email}</Text>
                    </Box>
                  </Group>
                </Stack>
              </Stack>

              {/* Placeholder Map */}
              <Paper
                p={0}
                radius="xl"
                style={{
                  background: `linear-gradient(
                    135deg,
                    ${colors.dark[1]} 0%,
                    ${colors.gray[5]} 100%
                  )`,
                  height: "100%",
                  minHeight: 400,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  position: "relative",
                  overflow: "hidden",
                  cursor: "pointer",
                  transition: "transform 0.2s ease",
                }}
                component={Link}
                href={pinLocation}
                target="_blank"
                rel="noopener noreferrer"
                onMouseEnter={(e) => (e.currentTarget.style.transform = "translateY(-8px)")}
                onMouseLeave={(e) => (e.currentTarget.style.transform = "translateY(0)")}
              >
                <IconMapPin size={120} color="gray" />
                <Box
                  style={{
                    position: "absolute",
                    bottom: 20,
                    left: 20,
                    right: 20,
                    background: "rgba(255, 255, 255, 0.9)",
                    backdropFilter: "blur(10px)",
                    padding: 16,
                    borderRadius: 12,
                  }}
                >
                  <Text fw={700} c="dark">
                    📍 {specificAddress}
                  </Text>
                  <Text size="sm" c="dimmed">
                    Click for directions
                  </Text>
                </Box>
              </Paper>
            </SimpleGrid>
          </Paper>

          {/* CTA Section */}
          <CTASection
            icon={IconHeart}
            title="Become Part of Our Story"
            description="Experience the Fad Cri difference and see why hundreds of clients trust us with their
                nail care."
          />
        </Stack>
      </Container>
    </Box>
  );
};

const Hours = ({ data }: { data: ScheduleRangeType[] }) => {
  return (
    <Stack style={{ flex: 1 }} gap="xs">
      {data?.map((range, index) => (
        <Stack key={index} gap={0}>
          <Text>{formatDaysInOperatingHours(range.days)}</Text>
          <Text c="dimmed">
            {formatTimeInOperatingHours(range.earliest_time)} —{" "}
            {formatTimeInOperatingHours(range.latest_time)}
          </Text>
        </Stack>
      ))}
    </Stack>
  );
};

export default AboutPage;
