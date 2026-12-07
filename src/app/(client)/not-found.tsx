import { NotFoundContent } from "@/components/NotFoundContent";

// Inside the client portal: a campaign this client can't see or that no longer exists.
export default function ClientNotFound() {
  return <NotFoundContent full={false} primary={{ href: "/client", label: "Your campaigns" }} />;
}
