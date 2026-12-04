import { FormPageSkeleton } from "@/app/components/Skeletons/Skeletons";

export default function Loading() {
  return (
    <FormPageSkeleton label="Loading account setup" variant="booking" sections={1} steps={3} />
  );
}
