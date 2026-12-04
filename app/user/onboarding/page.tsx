import OnboardingPage from "./components/OnboardingPage";

const Page = async ({ searchParams }: PageProps<"/user/onboarding">) => {
  const { service } = await searchParams;
  const serviceId = typeof service === "string" ? service : undefined;
  return <OnboardingPage service={serviceId} />;
};

export default Page;
