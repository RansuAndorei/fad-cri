import SignUpPage from "./components/SignUpPage";

const Page = async ({ searchParams }: PageProps<"/sign-up">) => {
  const { service } = await searchParams;
  const serviceId = typeof service === "string" ? service : undefined;
  return <SignUpPage service={serviceId} />;
};

export default Page;
