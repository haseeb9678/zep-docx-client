import { UsersRound } from "lucide-react";
import { FeatureUnavailable } from "@/components/shared/feature-unavailable";

export default function ContactsPage() {
  return (
    <FeatureUnavailable
      title="Contacts"
      icon={UsersRound}
      description="A recipient-management preview. This screen does not save or invite contacts."
      available={["Sign in and manage your account", "Review profile and session security"]}
    />
  );
}
