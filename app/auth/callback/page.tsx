import AuthCallbackPage from "./components/AuthCallbackPage";

const Page = async ({ searchParams }: PageProps<"/auth/callback">) => {
  const { service } = await searchParams;
  const serviceId = typeof service === "string" ? service : undefined;
  return <AuthCallbackPage service={serviceId} />;
};

export default Page;
