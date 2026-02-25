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
  List,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  Title,
  useComputedColorScheme,
  useMantineTheme,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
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
  const isMobile = useMediaQuery("(max-width: 992px)");
  const computedColorScheme = useComputedColorScheme();

  const isDark = computedColorScheme === "dark";
  const yearsSince2019 = moment(serverTime).year() - 2019;

  const team = [
    {
      name: "Ms. Jemy",
      role: "Owner and Head Nail Master",
      avatar: "MJ",
    },
    {
      name: "Ms. Bianca",
      role: "Lash Artist",
      avatar: "MB",
    },
  ];

  const values = [
    {
      icon: IconHeart,
      title: "Health First",
      description:
        "Proper care is our top priority for both nails and lashes, ensuring your satisfaction and comfort with every service.",
    },
    {
      icon: IconShieldCheck,
      title: "Hygiene & Safety",
      description:
        "Strict sterilization and safety protocols guarantee a clean and safe environment for every client.",
    },
    {
      icon: IconAward,
      title: "Excellence",
      description:
        "We perform with precision and continuously train in advanced techniques to stay ahead of industry trends. We use only premium products to ensure top-tier remark.",
    },
    {
      icon: IconUsers,
      title: "Family",
      description:
        "We build lasting relationships with our clients and give back by sharing blessings to those in need.",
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
      <Container size="lg" py={isMobile ? "xl" : 80}>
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
                  OUR STORY
                </Title>
                <Stack>
                  <Text
                    size="lg"
                    c="dimmed"
                    style={{ lineHeight: 1.8, textIndent: "2em", textAlign: "justify" }}
                  >
                    Fad Cri was born from a little girl who loved adding colors to her nails, with a
                    simple dream: to become a manicurist serving beautiful nails where quality,
                    artistry, and care come together seamlessly. Founded in 2019 by Jeremy Joy
                    Jeremias De Guzman at 18 years old, what started as a hobby has grown into a
                    loyal clientele who believed in her passion and continues to support from
                    different places.
                  </Text>
                  <Text
                    size="lg"
                    c="dimmed"
                    style={{ lineHeight: 1.8, textIndent: "2em", textAlign: "justify" }}
                  >
                    Through family, friends, acquaintances, and word of mouth, Fad Cri grew from her
                    dedication, hard work, perseverance, and love for what she does. It was not
                    started as a business, but simply to continue creating beautiful nails until
                    people from different places began to recognize her works, where her passion
                    turned into her source of livelihood.
                  </Text>
                  <Text
                    size="lg"
                    c="dimmed"
                    style={{ lineHeight: 1.8, textIndent: "2em", textAlign: "justify" }}
                  >
                    When Fad Cri was starting to establish, it was to built with a heart for sharing
                    blessings and helping others. The outreach program did not start immediately
                    because the income was first used to support her sibling’s education. The act of
                    helping and sharing blessings with others began in 2025, and it has become a
                    tradition to continue every year.
                  </Text>
                  <Text
                    size="lg"
                    c="dimmed"
                    style={{ lineHeight: 1.8, textIndent: "2em", textAlign: "justify" }}
                  >
                    Pursuing this passion over a corporate profession is something she would never
                    regret. Through it, she has shaped herself and her dreams. Beyond establishing
                    and succeeding in this passion, Fad Cri has been able to help many people
                    because of its heart to share the blessings it receives.
                  </Text>
                  <Text
                    size="lg"
                    c="dimmed"
                    style={{ lineHeight: 1.8, textIndent: "2em", textAlign: "justify" }}
                  >
                    And now, as blessings continue to pour in for Fad Cri because of the people who
                    support and believe in it, everyone can be assured that what has been started
                    will be cared for, improved, and cherished even more. Fad Cri would not exist
                    without the people who believed in her passion, especially her mother, Principal
                    Joerlin Jeremias De Guzman.
                  </Text>
                  <Text
                    size="lg"
                    c="dimmed"
                    style={{ lineHeight: 1.8, textIndent: "2em", textAlign: "justify" }}
                  >
                    Fad Cri is the very best and most meaningful investment Ms. Jemy has ever made.
                    This is something she would never trade or let go of.
                  </Text>
                  <Text
                    size="lg"
                    c="dimmed"
                    style={{ lineHeight: 1.8, textIndent: "2em", textAlign: "justify" }}
                  >
                    This is the legacy she wants to leave for the future.
                  </Text>
                </Stack>
              </Box>
            </Flex>

            <Divider my="xl" />

            <Stack gap="lg">
              <Text
                size="lg"
                c="dimmed"
                style={{ lineHeight: 1.8, textIndent: "2em", textAlign: "justify" }}
              >
                We believe that beautiful nails and lashes are more than just accessories but a form
                of self-expression and self-love. Every service we provide, in an aesthetically
                pleasing and relaxing ambiance, comes with exceptional care and attention to detail,
                upholding our studio’s high standards.
              </Text>
              <Text
                size="lg"
                c="dimmed"
                style={{ lineHeight: 1.8, textIndent: "2em", textAlign: "justify" }}
              >
                What makes us different is our commitment to both artistry and health. We don’t just
                make your nails and lashes look good; we ensure they remain strong and healthy. Our
                technicians are continuously trained in the latest techniques, ensuring you receive
                nothing but the best service.
              </Text>
              <Text
                size="lg"
                c="dimmed"
                style={{ lineHeight: 1.8, textIndent: "2em", textAlign: "justify" }}
              >
                Today, Fad Cri is proud to serve hundreds of clients from various places who have
                trusted us. We’ve built more than a business. We’ve built not only a
                client-technician bond but also strong and deep relationship. We’ve also built a
                community of people who share our values, appreciate quality and creativity, and
                embrace the confidence that comes with it.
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
                <List>
                  <List.Item>
                    <Text
                      size="lg"
                      style={{
                        lineHeight: 1.7,
                        opacity: 0.95,
                      }}
                      c={isDark ? "white" : "dark"}
                    >
                      To provide proper nail health along with exceptional care and services that
                      combine quality, artistry, and professionalism, making every client feel
                      valued and beautiful.
                    </Text>
                  </List.Item>
                  <List.Item>
                    <Text
                      size="lg"
                      style={{
                        lineHeight: 1.7,
                        opacity: 0.95,
                      }}
                      c={isDark ? "white" : "dark"}
                    >
                      To share blessings and help those in need.
                    </Text>
                  </List.Item>
                </List>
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
                <List>
                  <List.Item>
                    <Text
                      size="lg"
                      style={{
                        lineHeight: 1.7,
                        opacity: 0.95,
                      }}
                      c={isDark ? "white" : "dark"}
                    >
                      To be recognized as Bulacan & Valenzuela’s premier destination for nails and
                      lashes, known for its attention to detail and excellent care.
                    </Text>
                  </List.Item>
                </List>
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

            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xl">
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
                      <Text size="md">{specificAddress}</Text>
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
