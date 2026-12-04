import { FormPageSkeleton } from "@/app/components/Skeletons/Skeletons";

export default function Loading() {
  return <FormPageSkeleton label="Loading appointment details" variant="details" sections={3} />;
}
