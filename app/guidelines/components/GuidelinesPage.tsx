"use client";

import CTASection from "@/app/components/Shared/CTASection/CTASection";
import HeroSection from "@/app/components/Shared/HeroSection/HeroSection";
import { LATE_FEES_LABEL } from "@/utils/constants";
import { formatPeso, mobileNumberFormatter } from "@/utils/functions";
import {
  Alert,
  Badge,
  Box,
  Container,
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
  IconAlertCircle,
  IconAlertOctagon,
  IconCalendar,
  IconCheck,
  IconChecklist,
  IconClipboardList,
  IconClock,
  IconClockExclamation,
  IconClockPause,
  IconCurrencyPeso,
  IconHeartHandshake,
  IconMail,
  IconPhone,
  IconShieldCheck,
  IconSparkles,
  IconWallet,
  IconX,
} from "@tabler/icons-react";

type Props = {
  contactNumber: string;
  bookingFee: number;
  lateFee1: number;
  lateFee2: number;
  lateFee3: number;
  lateFee4: number;
  email: string;
};

const GuidelinesPage = ({
  contactNumber,
  bookingFee,
  lateFee1,
  lateFee2,
  lateFee3,
  lateFee4,
  email,
}: Props) => {
  const { colors } = useMantineTheme();
  const isMobile = useMediaQuery("(max-width: 992px)");
  const computedColorScheme = useComputedColorScheme();

  const isDark = computedColorScheme === "dark";

  const policies = [
    {
      icon: IconCalendar,
      title: "Booking & Appointments",
      points: [
        "Book your appointment online by PC or mobile",
        "Arriving 5-10mins early for check-in is highly appreciated",
        "10 minute grace period for late arrivals",
        "Appointments are confirmed via web application",
        "By appointment. Walk-ins are welcome based on availability",
      ],
    },
    {
      icon: IconCurrencyPeso,
      title: "Payment & Fees",
      points: [
        `${formatPeso(bookingFee)} reservation fee is required to secure your slot which is deductible to your total service cost`,
        "We accept cash or online banking payments",
        "Transparency every after service",
        "Prices subject to change without prior notice",
      ],
    },
    {
      icon: IconX,
      title: "Rescheduling & Cancellation",
      points: [
        "Rescheduling is allowed only once within the same month, 3 days prior to your appointment",
        "Cancellation is allowed, fee applies",
        "No-show: Cancelled appointment, fee applies",
        "Emergency exceptions are always considered ",
      ],
    },
    {
      icon: IconShieldCheck,
      title: "Health & Safety",
      points: [
        "All tools are sterilized every client",
        "Disposables are used per client",
        "Work stations are sanitized between clients",
      ],
    },
  ];

  const dos = [
    "Apply cuticle oil time to time daily",
    "Use nail file when trimming nails",
    "Fills / maintenance every 2-4 weeks for best nail care results",
    "Return for proper removal",
  ];

  const donts = [
    "Do not use your nails as tools. Use your fingers",
    "Do not peel your nail enhancement",
    "Do not DIY removals",
    "Do not skip appointments for fills/maintenance",
    "Avoid harsh chemicals without gloves",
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
          <Stack align="center" gap="xl">
            <HeroSection
              icon={IconClipboardList}
              badgeLabel="Important Information"
              title="Client Guidelines"
              description="Everything you need to know about our policies, preparation tips, and how to care for
            your beautiful nails. Please read carefully before your appointment."
            />

            {/* Important Notice */}
            <Alert
              variant="light"
              color="gray"
              radius="lg"
              title="Please Read Carefully"
              icon={<IconAlertCircle size={24} />}
              styles={{
                root: {
                  border: `2px solid ${colors.gray[6]}`,
                },
                title: {
                  fontSize: 18,
                  fontWeight: 700,
                },
                message: {
                  fontSize: 16,
                },
              }}
            >
              By booking an appointment with Fad Cri, you agree to follow our policies and
              guidelines. These ensure a smooth experience for all clients and help us maintain our
              high standards of service.
            </Alert>
          </Stack>

          {/* Policies Grid */}
          <Paper p={{ base: "xl", xs: 60 }} radius="xl" shadow="lg">
            <Stack align="center" mb={40}>
              <Badge size="xl" radius="xl" variant="light">
                <Group gap="xs">
                  <IconChecklist size={18} />
                  <Text fw={700}>Our Policies</Text>
                </Group>
              </Badge>
              <Title order={2} ta="center">
                HOME-BASED PRIVATE NAIL STUDIO GUIDELINES AND POLICIES
              </Title>
              <Text size="lg" c="dimmed" ta="center" maw={700}>
                Important policies to ensure a great experience for everyone
              </Text>
            </Stack>

            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="xl">
              {policies.map((policy, index) => {
                const Icon = policy.icon;
                return (
                  <Paper
                    key={index}
                    p="xl"
                    radius="xl"
                    shadow="sm"
                    style={{
                      border: `2px solid ${colors.gray[1]}`,
                    }}
                  >
                    <Group mb="md">
                      <ThemeIcon size={50} radius="xl" variant="light">
                        <Icon size={26} />
                      </ThemeIcon>
                      <Text fw={700} size="lg" style={{ flex: 1 }}>
                        {policy.title}
                      </Text>
                    </Group>
                    <List
                      spacing="xs"
                      size="sm"
                      icon={
                        <ThemeIcon
                          size={20}
                          radius="xl"
                          variant="light"
                          color={isDark ? "white" : "dark"}
                        >
                          <IconCheck size={12} />
                        </ThemeIcon>
                      }
                    >
                      {policy.points.map((point, idx) => (
                        <List.Item key={idx}>{point}</List.Item>
                      ))}
                    </List>
                  </Paper>
                );
              })}
            </SimpleGrid>
          </Paper>

          {/* Cancellation Fee Breakdown */}
          <Paper p={{ base: "xl", xs: 60 }} radius="xl" shadow="lg">
            <Stack align="center" mb={40}>
              <Badge size="xl" radius="xl" variant="light">
                <Group gap="xs">
                  <IconWallet size={18} />
                  <Text fw={700}>Fee Structure</Text>
                </Group>
              </Badge>
              <Title order={2} ta="center">
                Late Fees
              </Title>
            </Stack>

            <SimpleGrid cols={{ base: 1, sm: 4 }} spacing="lg">
              <Paper
                p="xl"
                radius="xl"
                style={{
                  background: colors.dark[2],
                  transition: "all 0.3s ease",
                  position: "relative",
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
                <Stack align="center" ta="center" gap="md">
                  <ThemeIcon size={60} radius="xl" color="white" variant="light">
                    <IconClock size={32} />
                  </ThemeIcon>
                  <Text fw={800} size="xl" c="white">
                    {LATE_FEES_LABEL[0]}
                  </Text>
                  <Text opacity={0.9} c="white">
                    {formatPeso(lateFee1)}
                  </Text>
                </Stack>
              </Paper>

              <Paper
                p="xl"
                radius="xl"
                style={{
                  background: colors.dark[4],
                  transition: "all 0.3s ease",
                  position: "relative",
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
                <Stack align="center" ta="center" gap="md">
                  <ThemeIcon size={60} radius="xl" color="white" variant="light">
                    <IconClockPause size={32} />
                  </ThemeIcon>
                  <Text fw={800} size="xl" c="white">
                    {LATE_FEES_LABEL[1]}
                  </Text>
                  <Text opacity={0.9} c="white">
                    {formatPeso(lateFee2)}
                  </Text>
                </Stack>
              </Paper>

              <Paper
                p="xl"
                radius="xl"
                style={{
                  background: colors.dark[6],
                  transition: "all 0.3s ease",
                  position: "relative",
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
                <Stack align="center" ta="center" gap="md">
                  <ThemeIcon size={60} radius="xl" color="white" variant="light">
                    <IconClockExclamation size={32} />
                  </ThemeIcon>
                  <Text fw={800} size="xl" c="white">
                    {LATE_FEES_LABEL[2]}
                  </Text>
                  <Text opacity={0.9} c="white">
                    {formatPeso(lateFee3)}
                  </Text>
                </Stack>
              </Paper>

              <Paper
                p="xl"
                radius="xl"
                style={{
                  background: colors.dark[8],
                  transition: "all 0.3s ease",
                  position: "relative",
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
                <Stack align="center" ta="center" gap="md">
                  <ThemeIcon size={60} radius="xl" color="white" variant="light">
                    <IconAlertOctagon size={32} />
                  </ThemeIcon>
                  <Text fw={800} size="xl" c="white">
                    {LATE_FEES_LABEL[3]}
                  </Text>
                  <Text opacity={0.9} c="white">
                    {formatPeso(lateFee4)}
                  </Text>
                </Stack>
              </Paper>
            </SimpleGrid>
          </Paper>

          {/* Do's and Don'ts */}
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
            {/* Do's */}
            <Paper p={40} radius="xl" shadow="lg">
              <Stack gap="lg">
                <Group>
                  <ThemeIcon size={60} radius="xl" variant="light">
                    <IconCheck size={32} />
                  </ThemeIcon>
                  <Box>
                    <Title order={3}>Do&apos;s</Title>
                    <Text c="dimmed">Best practices for nail care</Text>
                  </Box>
                </Group>

                <List
                  spacing="md"
                  icon={
                    <ThemeIcon size={24} radius="xl" variant="light">
                      <IconCheck size={14} />
                    </ThemeIcon>
                  }
                >
                  {dos.map((item, idx) => (
                    <List.Item key={idx}>
                      <Text size="md">{item}</Text>
                    </List.Item>
                  ))}
                </List>
              </Stack>
            </Paper>

            {/* Don'ts */}
            <Paper p={40} radius="xl" shadow="lg">
              <Stack gap="lg">
                <Group>
                  <ThemeIcon size={60} radius="xl" variant="light">
                    <IconX size={32} />
                  </ThemeIcon>
                  <Box>
                    <Title order={3}>Don&apos;ts</Title>
                    <Text c="dimmed">Things to avoid</Text>
                  </Box>
                </Group>

                <List
                  spacing="md"
                  icon={
                    <ThemeIcon size={24} radius="xl" variant="light">
                      <IconX size={14} />
                    </ThemeIcon>
                  }
                >
                  {donts.map((item, idx) => (
                    <List.Item key={idx}>
                      <Text size="md">{item}</Text>
                    </List.Item>
                  ))}
                </List>
              </Stack>
            </Paper>
          </SimpleGrid>

          {/* Contact for Questions */}
          <Paper p={{ base: "xl", xs: 60 }} radius="xl" shadow="lg">
            <Stack align="center" gap="lg">
              <ThemeIcon size={80} radius="xl" variant="light">
                <IconHeartHandshake size={40} />
              </ThemeIcon>

              <Box ta="center">
                <Title order={2} mb="sm">
                  Have Questions?
                </Title>
                <Text size="lg" c="dimmed" maw={600}>
                  If you have any questions about our policies or need clarification on anything,
                  we&apos;re here to help!
                </Text>
              </Box>

              <Group gap="xl">
                <Group gap="xs">
                  <ThemeIcon size={40} radius="xl" variant="light">
                    <IconPhone size={20} />
                  </ThemeIcon>
                  <Box>
                    <Text size="xs" c="dimmed" fw={600}>
                      Call Us
                    </Text>
                    <Text fw={700}>{mobileNumberFormatter(contactNumber)}</Text>
                  </Box>
                </Group>

                <Group gap="xs">
                  <ThemeIcon size={40} radius="xl" variant="light">
                    <IconMail size={20} />
                  </ThemeIcon>
                  <Box>
                    <Text size="xs" c="dimmed" fw={600}>
                      Email Us
                    </Text>
                    <Text fw={700}>{email}</Text>
                  </Box>
                </Group>
              </Group>
            </Stack>
          </Paper>

          {/* CTA Section */}
          <CTASection
            icon={IconSparkles}
            title="Ready to Book Your Appointment?"
            description="Now that you know our policies, let's get you scheduled for beautiful nails!"
          />
        </Stack>
      </Container>
    </Box>
  );
};

export default GuidelinesPage;
