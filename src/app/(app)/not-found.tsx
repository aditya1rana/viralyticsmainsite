import { NotFoundContent } from "@/components/NotFoundContent";

// Inside the clipper dashboard, so the sidebar stays and the message sits in the page area.
export default function AppNotFound() {
  return (
    <NotFoundContent
      full={false}
      primary={{ href: "/app/discover", label: "Discover campaigns" }}
      secondary={{ href: "/app", label: "Dashboard home" }}
    />
  );
}
