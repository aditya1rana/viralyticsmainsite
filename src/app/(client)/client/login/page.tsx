import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getClientViewer } from "@/lib/server/clients";
import { ClientSignInForm } from "@/components/client/ClientSignInForm";

// Per-client page: it renders on request, so it opts out of instant-navigation checks.
export const instant = false;

export const metadata: Metadata = { title: "Sign in" };

export default async function ClientLogin() {
  if (await getClientViewer()) redirect("/client");
  return (
    <div className="mx-auto max-w-md pt-6 sm:pt-16">
      <h1 className="display text-[clamp(2rem,4vw,2.8rem)] text-bone">Your campaign reports</h1>
      <p className="mt-3 text-mute">Sign in with the username and password your Viralytics contact sent you.</p>
      <ClientSignInForm />
    </div>
  );
}
