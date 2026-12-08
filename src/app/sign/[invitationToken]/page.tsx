"use client";

import { useParams } from "next/navigation";
import { RecipientSigningPortal } from "@/features/signing/recipient-signing-portal";

export default function SigningInvitationPage() {
  const { invitationToken } = useParams<{ invitationToken: string }>();
  return <RecipientSigningPortal key={invitationToken} invitationToken={invitationToken} />;
}
