import { NotFoundContent } from "@/components/NotFoundContent";

// Inside the admin shell: a campaign, clipper or client that was deleted or never existed.
export default function AdminNotFound() {
  return (
    <NotFoundContent
      full={false}
      primary={{ href: "/admin", label: "Admin overview" }}
      secondary={{ href: "/admin/campaigns", label: "Campaigns" }}
    />
  );
}
