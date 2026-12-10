"use client";

import { FieldAdornment } from "@/components/ui/field-adornment";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  CircleAlert,
  Download,
  Eye,
  FileText,
  History,
  LoaderCircle,
  Mail,
  Pencil,
  ShieldCheck,
  Trash2,
  MessageSquareText,
  Palette,
  UserRound,
  UserRoundPlus,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { CircularProgress, LinearProgress } from "@/components/shared/progress-indicators";
import { PageHeading } from "@/components/shared/page-heading";
import { EnvelopeDetailPageSkeleton } from "@/components/shared/page-loading-skeletons";
import { Skeleton, SkeletonList } from "@/components/shared/skeleton";
import { UserAvatar } from "@/components/shared/user-avatar";
import { PdfUploadPicker } from "@/features/documents/pdf-upload-picker";
import { documentService } from "@/features/documents/document-service";
import { fileService } from "@/features/files/file-service";
import { finalizationService } from "@/features/finalization/finalization-service";
import { EnvelopeActivityPanel } from "@/features/activity/envelope-activity-panel";
import { useEnvelopeDetail } from "@/features/envelopes/envelope-hooks";
import { envelopeDetailService } from "@/features/envelopes/envelope-detail-service";
import { envelopeQueryKeys } from "@/features/envelopes/envelope-hooks";
import { RequiredMark } from "@/components/shared/required-mark";
import { TemplateSteps } from "@/features/templates/template-steps";
import { ContactPicker } from "@/features/contacts/contact-picker";
import { contactName } from "@/features/contacts/contact-service";
import { RecipientDot, recipientColor, recipientPalette } from "@/features/recipients/recipient-color";
import { recipientService } from "@/features/recipients/recipient-service";
import { invitationStatusLabel, revisionService, type RevisionDetail } from "@/features/revisions/revision-service";
import { getErrorMessage } from "@/lib/graphql-client";
import { showErrorToast } from "@/lib/toast-notifications";
import { useConnectivityStore } from "@/stores/connectivity-store";
import type { EnvelopeRecipient, RecipientRole } from "@/types/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EnvelopeStatusBadge } from "@/features/envelopes/envelope-status-badge";
import { Input } from "@/components/ui/input";

const terminalStatuses = new Set(["COMPLETED", "DECLINED", "VOIDED", "EXPIRED"]);

function statusTone(status: string) {
  if (status === "COMPLETED" || status === "SIGNED" || status === "APPROVED") return "success";
  if (status === "DRAFT" || status === "PENDING" || status === "WAITING") return "muted";
  if (["DECLINED", "VOIDED", "EXPIRED", "FAILED"].includes(status)) return "warning";
  return "default";
}

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown" : format(date, "PPp");
}

function formatBytes(value: string) {
  const bytes = Number(value);
  if (!Number.isFinite(bytes) || bytes < 0) return "Unknown size";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let size = bytes;
  let unitIndex = -1;
  do {
    size /= 1024;
    unitIndex += 1;
  } while (size >= 1024 && unitIndex < units.length - 1);
  return `${size.toFixed(size < 10 ? 1 : 0)} ${units[unitIndex]}`;
}

function triggerDownload(url: string) {
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.referrerPolicy = "no-referrer";
  link.click();
}

function isDownloadableArtifactType(
  type: string,
): type is "SIGNED_PDF" | "AUDIT_CERTIFICATE" {
  return type === "SIGNED_PDF" || type === "AUDIT_CERTIFICATE";
}

function RecipientRow({
  recipient,
  index,
  total,
  fieldsAssigned,
  activity,
  activityLoading,
  activityError,
  hasIssuedRevision,
  busy,
  resendBusy,
  resendAllowed,
  onEdit,
  onRemove,
  onMove,
  onResend,
}: {
  recipient: EnvelopeRecipient;
  index: number;
  total: number;
  fieldsAssigned: number;
  activity: RevisionDetail["recipients"][number] | undefined;
  activityLoading: boolean;
  activityError: boolean;
  hasIssuedRevision: boolean;
  busy: boolean;
  resendBusy: boolean;
  resendAllowed: boolean;
  onEdit: () => void;
  onRemove: () => void;
  onMove: (direction: -1 | 1) => void;
  onResend: () => void;
}) {
  return (
    <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-sm font-semibold text-primary">
          {recipient.signingOrder + 1}
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="flex items-center gap-2 text-sm font-semibold"><RecipientDot recipient={recipient} /><span className="truncate">{recipient.name}</span></p>
            <Badge tone={statusTone(recipient.role)}>{recipient.role}</Badge>
            <Badge tone={statusTone(activity?.status ?? recipient.status)}>{activity?.status ?? recipient.status}</Badge>
          </div>
          <p className="mt-1 truncate text-sm text-muted-foreground">{recipient.email}</p>
          {fieldsAssigned > 0 && (
            <p className="mt-1 text-xs text-muted-foreground">{fieldsAssigned} assigned field(s)</p>
          )}
          {hasIssuedRevision && (
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              {activityLoading ? (
                <span className="text-muted-foreground">Loading invitation activity…</span>
              ) : activityError ? (
                <span className="text-destructive">Invitation activity unavailable.</span>
              ) : activity ? (
                <>
                  <span className="inline-flex items-center gap-1">
                    Email
                    <Badge tone={statusTone(activity.invitationEmailStatus)}>
                      {invitationStatusLabel(activity.invitationEmailStatus)}
                    </Badge>
                    {activity.invitationEmailRetryAt && <span>{formatDate(activity.invitationEmailRetryAt)}</span>}
                  </span>
                  {activity.invitationEmailAcceptedAt && (
                    <span className="text-muted-foreground">Accepted by provider {formatDate(activity.invitationEmailAcceptedAt)}</span>
                  )}
                  {activity.invitedAt && (
                    <span className="text-muted-foreground">Invitation issued {formatDate(activity.invitedAt)}</span>
                  )}
                  <span className="text-muted-foreground">
                    Invitation: {activity.status.replaceAll("_", " ")}
                  </span>
                  {(activity.name !== recipient.name || activity.email !== recipient.email) && (
                    <span className="text-muted-foreground">
                      Issued to {activity.name} ({activity.email})
                    </span>
                  )}
                  {activity.viewedAt && (
                    <span className="text-muted-foreground">Signing link opened {formatDate(activity.viewedAt)}</span>
                  )}
                  {activity.completedAt && (
                    <span className="font-medium text-success">Completed {formatDate(activity.completedAt)}</span>
                  )}
                </>
              ) : (
                <span className="text-muted-foreground">Not included in the current issued revision.</span>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <Button size="icon" variant="ghost" aria-label={`Move ${recipient.name} earlier`} disabled={busy || index === 0} onClick={() => onMove(-1)}>
          <ArrowUp size={15} />
        </Button>
        <Button size="icon" variant="ghost" aria-label={`Move ${recipient.name} later`} disabled={busy || index === total - 1} onClick={() => onMove(1)}>
          <ArrowDown size={15} />
        </Button>
        <Button size="sm" variant="outline" disabled={busy} onClick={onEdit}><Pencil size={14} /> Edit</Button>
        <Button size="icon" variant="ghost" aria-label={`Remove ${recipient.name}`} disabled={busy} onClick={onRemove}>
          <Trash2 size={15} className="text-destructive" />
        </Button>
        {resendAllowed && recipient.status !== "SIGNED" && recipient.status !== "APPROVED" && recipient.status !== "DECLINED" && (
          <Button size="icon" variant="ghost" aria-label={`Resend invitation to ${recipient.name}`} title="Resend invitation" disabled={resendBusy} onClick={onResend}>
            <Mail size={15} />
          </Button>
        )}
      </div>
    </div>
  );
}

export function EnvelopeWorkspace({ envelopeId }: { envelopeId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const query = useEnvelopeDetail(envelopeId, true);
  const isOffline = useConnectivityStore((state) => !state.browserOnline || state.backendReachable === false);
  const envelope = query.data;
  const activeRevisionId = envelope?.currentRevisionId ?? null;
  const revisionActivityQuery = useQuery({
    queryKey: ["envelopes", envelopeId, "revision", activeRevisionId],
    queryFn: () => revisionService.get(envelopeId, activeRevisionId ?? ""),
    enabled: Boolean(activeRevisionId),
    refetchInterval: isOffline || !envelope || !["SENT", "IN_PROGRESS", "FINALIZING"].includes(envelope.status)
      ? false
      : 5_000,
  });
  const documentInfo = envelope?.document ?? null;
  const recipients = useMemo(
    () => [...(envelope?.recipients ?? [])].sort((a, b) => a.signingOrder - b.signingOrder),
    [envelope?.recipients],
  );
  const hasSigningRecipient = recipients.some((recipient) =>
    recipient.role === "SIGNER" || recipient.role === "APPROVER",
  );
  const fields = documentInfo?.fields ?? [];
  const [dialog, setDialog] = useState<"add" | "edit" | "edit-envelope" | "remove" | "replace" | "void" | "reissue" | "delete" | "send" | null>(null);
  const [selectedRecipient, setSelectedRecipient] = useState<EnvelopeRecipient | null>(null);
  const [envelopeTitle, setEnvelopeTitle] = useState("");
  const [envelopeSubject, setEnvelopeSubject] = useState("");
  const [envelopeMessage, setEnvelopeMessage] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [recipientRole, setRecipientRole] = useState<RecipientRole>("SIGNER");
  const [colorIndex, setColorIndex] = useState<number>();
  const editingVersion = useRef<number>(0);
  const [clearAssignedFields, setClearAssignedFields] = useState(false);
  const [clearFieldsOnReplace, setClearFieldsOnReplace] = useState(false);
  const [reason, setReason] = useState("");
  const [validation, setValidation] = useState<Awaited<ReturnType<typeof envelopeDetailService.validate>> | null>(null);
  const [sendResult, setSendResult] = useState<Awaited<ReturnType<typeof envelopeDetailService.send>> | null>(null);
  const [invitationDraft, setInvitationDraft] = useState<{ subject?: string; message?: string }>({});
  const [integrityHash, setIntegrityHash] = useState("");
  const [artifactAction, setArtifactAction] = useState<string | null>(null);
  const sendKey = useRef<{ configurationVersion: number; key: string } | null>(null);
  const fromTemplate = searchParams.get("fromTemplate") === "1";
  const sendRequested = searchParams.get("send") === "1";
  const sendDialogOpen = dialog === "send" || sendRequested;
  const voidKey = useRef<{ fingerprint: string; key: string } | null>(null);
  const reissueKey = useRef<{ fingerprint: string; key: string } | null>(null);
  const addRecipientKey = useRef<{ fingerprint: string; key: string } | null>(null);
  const resendKey = useRef<{ fingerprint: string; key: string } | null>(null);

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: envelopeQueryKeys.detail(envelopeId) }),
      queryClient.invalidateQueries({ queryKey: envelopeQueryKeys.all }),
      ...(activeRevisionId
        ? [queryClient.invalidateQueries({ queryKey: ["envelopes", envelopeId, "revision", activeRevisionId] })]
        : []),
    ]);
  };

  const addRecipient = useMutation({
    mutationFn: () => {
      const input = { name: recipientName.trim(), email: recipientEmail.trim(), role: recipientRole, colorIndex };
      const fingerprint = JSON.stringify(input);
      if (addRecipientKey.current?.fingerprint !== fingerprint) {
        addRecipientKey.current = { fingerprint, key: crypto.randomUUID() };
      }
      return recipientService.add(envelopeId, input, addRecipientKey.current.key);
    },
    onSuccess: async () => {
      addRecipientKey.current = null;
      setDialog(null);
      setRecipientName("");
      setRecipientEmail("");
      setRecipientRole("SIGNER");
      setColorIndex(undefined);
      toast.success("Recipient added.");
      await invalidate();
    },
    onError: showErrorToast,
  });

  const updateEnvelope = useMutation({
    mutationFn: () => envelopeDetailService.update(envelopeId, {
      title: envelopeTitle.trim(),
      subject: envelopeSubject.trim(),
      message: envelopeMessage.trim() || null,
      expectedConfigurationVersion: envelope?.configurationVersion,
    }),
    onSuccess: async () => {
      setDialog(null);
      toast.success("Envelope details updated.");
      await invalidate();
    },
    onError: showErrorToast,
  });

  const updateRecipient = useMutation({
    mutationFn: async () => {
      if (!selectedRecipient) throw new Error("Choose a recipient to edit.");
      return recipientService.update(envelopeId, selectedRecipient.id, {
        ...(selectedRecipient.name !== recipientName.trim() && { name: recipientName.trim() }),
        ...(selectedRecipient.email !== recipientEmail.trim() && { email: recipientEmail.trim() }),
        ...(selectedRecipient.role !== recipientRole && { role: recipientRole }),
        colorIndex,
        expectedConfigurationVersion: editingVersion.current,
        clearAssignedFields,
      });
    },
    onSuccess: async () => {
      setDialog(null);
      setSelectedRecipient(null);
      toast.success("Recipient updated.");
      await invalidate();
    },
    onError: showErrorToast,
  });

  const removeRecipient = useMutation({
    mutationFn: async () => {
      if (!selectedRecipient) throw new Error("Choose a recipient to remove.");
      return recipientService.remove(envelopeId, selectedRecipient.id, clearAssignedFields);
    },
    onSuccess: async () => {
      setDialog(null);
      setSelectedRecipient(null);
      setClearAssignedFields(false);
      toast.success("Recipient removed.");
      await invalidate();
    },
    onError: showErrorToast,
  });

  const updateOrder = useMutation({
    mutationFn: ({ ids, mode }: { ids: string[]; mode: "SEQUENTIAL" | "PARALLEL" }) => {
      if (!envelope) throw new Error("Envelope is unavailable.");
      return recipientService.updateOrder(envelopeId, ids, mode, envelope.configurationVersion);
    },
    onSuccess: async () => {
      await invalidate();
    },
    onError: showErrorToast,
  });

  const send = useMutation({
    mutationFn: async () => {
      if (!envelope) throw new Error("Envelope is unavailable.");
      const subject = invitationDraft.subject?.trim() ?? envelope.subject;
      const message = invitationDraft.message === undefined ? envelope.message : invitationDraft.message.trim() || null;
      if (subject !== envelope.subject || message !== envelope.message) {
        const saved = await envelopeDetailService.update(envelopeId, { subject, message });
        queryClient.setQueryData(envelopeQueryKeys.detail(envelopeId), saved);
      }
      const currentValidation = await envelopeDetailService.validate(envelopeId);
      setValidation(currentValidation);
      if (!currentValidation.valid) throw new Error("Resolve the validation issues before sending.");
      if (sendKey.current?.configurationVersion !== currentValidation.configurationVersion) {
        sendKey.current = {
          configurationVersion: currentValidation.configurationVersion,
          key: crypto.randomUUID(),
        };
      }
      return envelopeDetailService.send(envelopeId, currentValidation.configurationVersion, sendKey.current.key);
    },
    onSuccess: async (result) => {
      sendKey.current = null;
      setDialog(null);
      setInvitationDraft({});
      setSendResult(result);
      if (sendRequested) router.replace(`/envelopes/${envelopeId}`, { scroll: false });
      await invalidate();
    },
    onError: (error) => {
      if (!(error instanceof Error && error.message === "Resolve the validation issues before sending.")) {
        const message = getErrorMessage(error);
        showErrorToast(
          message.includes("Invitation encryption is not configured")
            ? "The server is missing INVITATION_ENCRYPTION_KEY. Configure a stable 32-byte (64-hex-character) key in the server environment and restart it."
            : message,
        );
      }
    },
  });

  const voidEnvelope = useMutation({
    mutationFn: async () => {
      if (!envelope?.currentRevisionId) throw new Error("There is no current issued revision.");
      const fingerprint = JSON.stringify({ revisionId: envelope.currentRevisionId, reason: reason.trim() });
      if (voidKey.current?.fingerprint !== fingerprint) {
        voidKey.current = { fingerprint, key: crypto.randomUUID() };
      }
      return revisionService.void(envelopeId, envelope.currentRevisionId, reason.trim(), voidKey.current.key);
    },
    onSuccess: async () => {
      voidKey.current = null;
      setDialog(null);
      setReason("");
      toast.success("Envelope voided.");
      await invalidate();
    },
    onError: showErrorToast,
  });

  const reissue = useMutation({
    mutationFn: async () => {
      if (!envelope?.currentRevisionId) throw new Error("There is no current issued revision.");
      const fingerprint = JSON.stringify({
        configurationVersion: envelope.configurationVersion,
        currentRevisionId: envelope.currentRevisionId,
        reason: reason.trim(),
      });
      if (reissueKey.current?.fingerprint !== fingerprint) {
        reissueKey.current = { fingerprint, key: crypto.randomUUID() };
      }
      return revisionService.reissue(
        envelopeId,
        {
          expectedConfigurationVersion: envelope.configurationVersion,
          expectedCurrentRevisionId: envelope.currentRevisionId,
          reason: reason.trim(),
          confirmReissue: true,
        },
        reissueKey.current.key,
      );
    },
    onSuccess: async (result) => {
      reissueKey.current = null;
      setDialog(null);
      setReason("");
      toast.success(`Revision ${result.revisionNumber} issued.`);
      await invalidate();
    },
    onError: showErrorToast,
  });

  const resend = useMutation({
    mutationFn: ({ recipientId }: { recipientId: string }) => {
      const fingerprint = JSON.stringify({ envelopeId, recipientId });
      if (resendKey.current?.fingerprint !== fingerprint) {
        resendKey.current = { fingerprint, key: crypto.randomUUID() };
      }
      return revisionService.resend(envelopeId, recipientId, resendKey.current.key);
    },
    onSuccess: async () => {
      resendKey.current = null;
      toast.success("Invitation resend requested.");
      await invalidate();
    },
    onError: showErrorToast,
  });

  const deleteEnvelope = useMutation({
    mutationFn: () => envelopeDetailService.delete(envelopeId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: envelopeQueryKeys.all });
      toast.success("Draft envelope deleted.");
      router.push("/envelopes");
    },
    onError: showErrorToast,
  });

  const finalizationQuery = useQuery({
    queryKey: ["finalization", envelopeId, envelope?.currentRevisionId],
    queryFn: () => finalizationService.status(envelopeId, envelope?.currentRevisionId ?? ""),
    enabled: Boolean(envelope?.currentRevisionId && ["FINALIZING", "COMPLETED"].includes(envelope.status)),
    refetchInterval: ({ state }) => {
      if (isOffline || state.data?.finalizationStatus === "FAILED" || state.data?.finalizationStatus === "COMPLETED") return false;
      if (state.error) return 15_000;
      return state.data?.finalizationStatus === "PROCESSING" ? 1_000 : 3_000;
    },
    refetchIntervalInBackground: false,
  });

  const artifactsQuery = useQuery({
    queryKey: ["finalization-artifacts", envelopeId, envelope?.currentRevisionId],
    queryFn: () => finalizationService.artifacts(envelopeId, envelope?.currentRevisionId ?? ""),
    enabled: finalizationQuery.data?.finalizationStatus === "COMPLETED",
  });

  const retryFinalization = useMutation({
    mutationFn: () => {
      if (!envelope?.currentRevisionId) throw new Error("There is no current issued revision.");
      return finalizationService.retry(envelopeId, envelope.currentRevisionId, crypto.randomUUID());
    },
    onSuccess: () => {
      toast.success("Finalization retry queued.");
      void queryClient.invalidateQueries({ queryKey: ["finalization", envelopeId] });
    },
    onError: showErrorToast,
  });

  const verifyHash = useMutation({
    mutationFn: async () => {
      if (!envelope?.currentRevisionId) throw new Error("There is no current issued revision.");
      const artifact = artifactsQuery.data?.find((item) => item.artifactType === "SIGNED_PDF");
      if (!artifact) throw new Error("A signed PDF is not available for verification.");
      return finalizationService.verify(envelopeId, envelope.currentRevisionId, artifact.artifactType, integrityHash.trim());
    },
    onSuccess: (result) => toast[result.matches ? "success" : "warning"](
      result.matches ? "The checksum matches the signed PDF." : "The checksum does not match the signed PDF.",
    ),
    onError: showErrorToast,
  });

  const openSourcePdf = async () => {
    if (!documentInfo) return;
    try {
      const access = await fileService.downloadUrl(documentInfo.sourceAssetId);
      triggerDownload(access.downloadUrl);
    } catch (error) {
      showErrorToast(error);
    }
  };

  const openArtifact = async (type: string, attachment = false) => {
    if (!envelope?.currentRevisionId || artifactAction) return;
    setArtifactAction(`${type}:${attachment}`);
    try {
      const access = type === "SIGNED_PDF"
        ? await finalizationService.signedDownload(envelopeId, envelope.currentRevisionId, attachment)
        : type === "AUDIT_CERTIFICATE"
          ? await finalizationService.certificateDownload(envelopeId, envelope.currentRevisionId, attachment)
          : null;
      if (!access) throw new Error(`No download operation is available for ${type}.`);
      if (attachment) {
        const link = document.createElement("a");
        link.href = access.url;
        link.download = access.filename;
        link.rel = "noreferrer";
        document.body.append(link);
        link.click();
        link.remove();
      } else {
        triggerDownload(access.url);
      }
    } catch (error) {
      showErrorToast(error);
    } finally {
      setArtifactAction(null);
    }
  };

  const startEditRecipient = (recipient: EnvelopeRecipient) => {
    setSelectedRecipient(recipient);
    setRecipientName(recipient.name);
    setRecipientEmail(recipient.email);
    setRecipientRole(recipient.role);
    setColorIndex(recipientPalette.indexOf(recipientColor(recipient)));
    setClearAssignedFields(false);
    editingVersion.current = envelope?.configurationVersion ?? 0;
    setDialog("edit");
  };

  const moveRecipient = (recipient: EnvelopeRecipient, direction: -1 | 1) => {
    const reordered = [...recipients];
    const index = reordered.findIndex((item) => item.id === recipient.id);
    const target = index + direction;
    if (target < 0 || target >= reordered.length) return;
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    updateOrder.mutate({
      ids: reordered.map((item) => item.id),
      mode: envelope?.signingMode ?? "SEQUENTIAL",
    });
  };

  const handleUpload = async (assetId: string, filename: string, replace: boolean) => {
    if (!envelope) throw new Error("Envelope is unavailable.");
    if (replace && documentInfo) {
      await documentService.replace(
        envelopeId,
        assetId,
        envelope.configurationVersion,
        clearFieldsOnReplace,
      );
    } else {
      await documentService.add(envelopeId, assetId, filename, crypto.randomUUID());
    }
    setDialog(null);
    setClearFieldsOnReplace(false);
    toast.success(replace ? "Source PDF replaced." : "PDF added and verified.");
    await invalidate();
  };

  if (query.isLoading) {
    return <EnvelopeDetailPageSkeleton />;
  }
  if (query.isError || !envelope) {
    return (
      <Card className="p-6">
        <p role="alert" className="text-sm text-destructive">{getErrorMessage(query.error)}</p>
        <Button className="mt-4" variant="outline" onClick={() => void query.refetch()}>Retry</Button>
      </Card>
    );
  }

  const editingDisabled = isOffline;
  const finalization = finalizationQuery.data;
  const terminal = terminalStatuses.has(envelope.status);

  return (
    <>
      <div className="mb-5">
        <Link href="/envelopes" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft size={15} /> Documents
        </Link>
      </div>
      <PageHeading
        title={envelope.title}
        description={envelope.subject}
        action={
          <div className="flex flex-wrap gap-2">
            <EnvelopeStatusBadge status={envelope.status} />
            <Button size="sm" variant="outline" disabled={editingDisabled} onClick={() => {
              setEnvelopeTitle(envelope.title);
              setEnvelopeSubject(envelope.subject);
              setEnvelopeMessage(envelope.message ?? "");
              setDialog("edit-envelope");
            }}>
              <Pencil size={14} /> Edit envelope
            </Button>
            {envelope.currentRevisionId && (
              <Button variant="outline" size="sm" asChild>
                <Link href={`/envelopes/${envelopeId}/revisions`}><History size={15} /> Revisions</Link>
              </Button>
            )}
          </div>
        }
      />

      {sendResult && (
        <Dialog open onOpenChange={(open) => { if (!open) setSendResult(null); }}>
          <DialogContent className="max-w-xl text-center sm:p-8">
            <CheckCircle2 size={42} className="mx-auto mb-4 text-success" aria-hidden="true" />
            <DialogTitle className="text-2xl tracking-tight">Document issued</DialogTitle>
            <DialogDescription className="mt-2">
              Revision {sendResult.revisionNumber} is ready for signing. {sendResult.eligibleRecipientCount > 0 && "Invitations for eligible recipients were queued."}
            </DialogDescription>
            <div className="mt-5 flex items-center gap-3 rounded-xl border bg-background p-4 text-left">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-primary"><FileText size={20} /></span>
              <div className="min-w-0"><p className="truncate font-semibold">{envelope.title}</p><p className="mt-0.5 truncate text-xs text-muted-foreground">{recipients.map(({ name }) => name).join(", ")}</p></div>
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Button size="sm" asChild><Link href="/envelopes/new">Send another document</Link></Button>
              <Button size="sm" variant="outline" asChild><Link href="/envelopes">Go to documents</Link></Button>
              <Button size="sm" variant="ghost" onClick={() => setSendResult(null)}>View document</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {isOffline && (
        <div role="status" className="mb-5 flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/5 p-4 text-sm">
          <CircleAlert size={18} className="mt-0.5 shrink-0 text-warning" />
          <div>
            <p className="font-semibold">Editing is disabled while the API is unavailable.</p>
            <p className="mt-1 text-muted-foreground">Read-only information remains available. Mutations are also blocked at the request boundary.</p>
          </div>
        </div>
      )}

      {envelope.currentRevisionId && (
        <div className="mb-5 rounded-xl border bg-card p-4 text-sm leading-6 text-muted-foreground">
          You can edit this working envelope in any status. Previously issued revisions, recipient activity, and completed signature artifacts remain unchanged.
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(300px,0.65fr)]">
        <div className="space-y-5">
          <Card className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-accent text-primary"><FileText size={19} /></span>
                <div>
                  <h2 className="font-semibold">Source document</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    One verified PDF · {documentInfo ? `${documentInfo.pageCount} page(s)` : "not uploaded"}
                  </p>
                </div>
              </div>
              {documentInfo && (
                <Button size="sm" variant="outline" onClick={() => void openSourcePdf()}>
                  <FileText size={14} /> Open source PDF
                </Button>
              )}
            </div>
            {documentInfo ? (
              <div className="mt-4 rounded-xl border bg-muted/25 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{documentInfo.name}</p>
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      {documentInfo.sourceAsset.originalFilename} · {documentInfo.sourceAsset.mimeType} · {documentInfo.sourceAsset.sizeBytes} bytes
                    </p>
                  </div>
                  <Button size="sm" variant="outline" disabled={editingDisabled} onClick={() => setDialog("replace")}>
                    Replace PDF
                  </Button>
                </div>
                <p className="mt-3 break-all text-xs text-muted-foreground">
                  Verified {formatDate(documentInfo.sourceAsset.verifiedAt)} · SHA-256 {documentInfo.sourceAsset.checksum}
                </p>
              </div>
            ) : (
              <div className="mt-4">
                <PdfUploadPicker
                  required
                  disabled={editingDisabled}
                  onUploaded={(asset, file) => handleUpload(asset.id, file.name, false)}
                />
              </div>
            )}
            {documentInfo && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-4">
                <p className="text-xs text-muted-foreground">{fields.length} field(s) on the working document</p>
                <Button size="sm" disabled={editingDisabled} asChild>
                  <Link href={`/envelopes/${envelopeId}/prepare`}>Prepare fields</Link>
                </Button>
              </div>
            )}
          </Card>

          <Card className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-semibold">Recipients</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Email status means provider acceptance; “signing link opened” is not an email read receipt.
                </p>
              </div>
              <Button size="sm" disabled={editingDisabled} onClick={() => setDialog("add")}>
                <UserRoundPlus size={15} /> Add recipient
              </Button>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3 border-b pb-3">
              <label className="text-sm font-medium" htmlFor="signing-mode">Signing mode</label>
              <select
                id="signing-mode"
                className="h-10 rounded-xl border bg-background px-3 text-sm"
                value={envelope.signingMode}
                disabled={editingDisabled || updateOrder.isPending}
                onChange={(event) => updateOrder.mutate({
                  ids: recipients.map((item) => item.id),
                  mode: event.target.value as "SEQUENTIAL" | "PARALLEL",
                })}
              >
                <option value="SEQUENTIAL">Sequential</option>
                <option value="PARALLEL">Parallel</option>
              </select>
              {updateOrder.isPending && <LoaderCircle size={15} className="animate-spin text-muted-foreground" />}
            </div>
            {recipients.length ? (
              <div className="divide-y">
                {recipients.map((recipient, index) => (
                  <RecipientRow
                    key={recipient.id}
                    recipient={recipient}
                    index={index}
                    total={recipients.length}
                    fieldsAssigned={fields.filter((field) => field.recipientId === recipient.id).length}
                    activity={revisionActivityQuery.data?.recipients.find((item) => item.recipientId === recipient.id)}
                    activityLoading={revisionActivityQuery.isLoading}
                    activityError={revisionActivityQuery.isError}
                    hasIssuedRevision={Boolean(envelope.currentRevisionId)}
                    busy={editingDisabled || updateOrder.isPending || addRecipient.isPending || updateRecipient.isPending}
                    resendBusy={isOffline || resend.isPending}
                    resendAllowed={Boolean(envelope.currentRevisionId && ["SENT", "IN_PROGRESS"].includes(envelope.status))}
                    onEdit={() => startEditRecipient(recipient)}
                    onRemove={() => {
                      setSelectedRecipient(recipient);
                      setClearAssignedFields(false);
                      setDialog("remove");
                    }}
                    onMove={(direction) => moveRecipient(recipient, direction)}
                    onResend={() => resend.mutate({ recipientId: recipient.id })}
                  />
                ))}
              </div>
            ) : (
              <EmptyState icon={UserRoundPlus} title="No recipients yet" description="Add signers, approvers or CC recipients before issuing the envelope." />
            )}
          </Card>

          <EnvelopeActivityPanel
            envelopeId={envelopeId}
            polling={!isOffline && ["SENT", "IN_PROGRESS", "FINALIZING"].includes(envelope.status)}
          />

          {validation && (
            <Card className={`p-5 ${validation.valid ? "border-success/30" : "border-warning/40"}`}>
              <div className="flex items-start gap-3">
                {validation.valid ? <CheckCircle2 className="text-success" size={18} /> : <CircleAlert className="text-warning" size={18} />}
                <div>
                  <h2 className="text-sm font-semibold">{validation.valid ? "Ready to issue" : "Resolve these issues first"}</h2>
                  {validation.errors.map((issue, index) => (
                    <p key={`${issue.code}-${index}`} className="mt-2 text-sm text-destructive">{issue.message}</p>
                  ))}
                  {validation.warnings.map((issue, index) => (
                    <p key={`${issue.code}-${index}`} className="mt-2 text-sm text-warning">{issue.message}</p>
                  ))}
                </div>
              </div>
            </Card>
          )}
        </div>

        <aside className="space-y-5">
          <Card className="p-5">
            <h2 className="font-semibold">Workflow</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Created</dt><dd className="text-right">{formatDate(envelope.createdAt)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Updated</dt><dd className="text-right">{formatDate(envelope.updatedAt)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Configuration</dt><dd>v{envelope.configurationVersion}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Structure</dt><dd>v{envelope.structuralVersion}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Current revision</dt><dd>{envelope.currentRevisionId ? `Issued` : "Not issued"}</dd></div>
            </dl>
            {envelope.workingConfigurationDiffersFromIssuedRevision && (
              <p className="mt-4 rounded-lg bg-warning/5 p-3 text-xs leading-5 text-warning">
                The working configuration differs from the issued revision. Prior signing evidence remains attached to its original revision.
              </p>
            )}
            <div className="mt-5 grid gap-2">
              {envelope.status === "DRAFT" && (
                <Button disabled={editingDisabled || send.isPending || !hasSigningRecipient} onClick={() => {
                  setValidation(null);
                  setSendResult(null);
                  setDialog("send");
                }}>
                  Review and send
                </Button>
              )}
              {envelope.currentRevisionId && envelope.workingConfigurationDiffersFromIssuedRevision && !terminal && (
                <Button variant="outline" disabled={isOffline || reissue.isPending} onClick={() => setDialog("reissue")}>
                  Reissue updated revision
                </Button>
              )}
              {envelope.currentRevisionId && !terminal && (
                <Button variant="outline" disabled={isOffline} onClick={() => setDialog("void")}>Void envelope</Button>
              )}
              {envelope.status === "DRAFT" && (
                <Button variant="destructive" disabled={isOffline || deleteEnvelope.isPending} onClick={() => setDialog("delete")}>
                  <Trash2 size={15} /> Delete draft
                </Button>
              )}
            </div>
            {send.isPending && (
              <p role="status" className="mt-3 text-xs text-muted-foreground">
                The server is validating the current configuration before issuing a revision.
              </p>
            )}
          </Card>

          {envelope.currentRevisionId && ["FINALIZING", "COMPLETED"].includes(envelope.status) && (
            <Card className="p-5">
              <div className="flex items-start gap-3">
                <span className="grid size-9 place-items-center rounded-xl bg-accent text-primary"><ShieldCheck size={17} /></span>
                <div>
                  <h2 className="font-semibold">Finalization</h2>
                  {finalizationQuery.isLoading ? (
                    <div className="mt-2 space-y-2" role="status" aria-label="Checking PDF status">
                      <Skeleton className="h-4 w-44" /><Skeleton className="h-3 w-28" />
                    </div>
                  ) : <p className="mt-1 text-sm text-muted-foreground">
                    {finalization?.finalizationStatus === "PENDING"
                      ? "Signed PDF queued."
                      : finalization?.finalizationStatus === "PROCESSING"
                        ? "Generating and verifying the signed PDF."
                        : finalization?.finalizationStatus === "COMPLETED"
                          ? "Signed PDF finalized and ready."
                          : finalization?.finalizationStatus === "FAILED"
                            ? "Finalization needs attention."
                            : "PDF status unavailable"}
                  </p>}
                  {finalization && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {finalization.completedRecipientCount} of {finalization.requiredRecipientCount} required recipients finished
                    </p>
                  )}
                </div>
              </div>
              {finalizationQuery.isError && (
                <p role="alert" className="mt-3 text-sm text-destructive">{getErrorMessage(finalizationQuery.error)}</p>
              )}
              {finalization?.finalizationStatus === "PENDING" || finalization?.finalizationStatus === "PROCESSING" ? (
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                    <span className="flex min-w-0 items-center gap-2" role="status">
                      <CircularProgress label="Finalization in progress" />
                      <span className="truncate">{finalization.processingMessage}</span>
                    </span>
                    <span className="shrink-0 tabular-nums">{finalization.progressPercent}%</span>
                  </div>
                  <LinearProgress value={finalization.progressPercent} label="PDF finalization progress" />
                  <p className="text-xs text-muted-foreground">
                    Stage: {finalization.processingStage.replaceAll("_", " ").toLowerCase()}
                    {finalization.attemptCount > 0 ? ` · Attempt ${finalization.attemptCount}` : ""}
                  </p>
                </div>
              ) : null}
              {finalization?.finalizationStatus === "FAILED" && (
                <div className="mt-4">
                  <p className="text-sm text-destructive">Finalization failed{finalization.errorCode ? ` (${finalization.errorCode})` : ""}.</p>
                  {finalization.canRetry && <Button className="mt-3" size="sm" disabled={isOffline || retryFinalization.isPending} onClick={() => retryFinalization.mutate()}>
                    {retryFinalization.isPending && <CircularProgress label="Retrying finalization" />}
                    {retryFinalization.isPending ? "Retrying…" : "Retry finalization"}
                  </Button>}
                </div>
              )}
              {finalization?.finalizationStatus === "COMPLETED" && (
                <div className="mt-4 space-y-3">
                  {artifactsQuery.isLoading ? (
                    <div role="status" aria-label="Loading finalized files"><SkeletonList rows={2} /></div>
                  ) : artifactsQuery.isError ? (
                    <p role="alert" className="text-sm text-destructive">{getErrorMessage(artifactsQuery.error)}</p>
                  ) : (
                    artifactsQuery.data?.map((artifact) => (
                      <div key={artifact.artifactType} className="rounded-xl border p-3">
                        <p className="text-sm font-medium">{artifact.filename}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {artifact.artifactType.replaceAll("_", " ")} · {formatBytes(artifact.sizeBytes)} · Published {formatDate(artifact.publishedAt)}
                        </p>
                        <p className="mt-1 break-all text-xs text-muted-foreground">
                          SHA-256 {artifact.checksumSha256}
                        </p>
                        {isDownloadableArtifactType(artifact.artifactType) ? (
                          <div className="mt-3 flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={artifactAction !== null || isOffline}
                              onClick={() => void openArtifact(artifact.artifactType)}
                            >
                              {artifactAction === `${artifact.artifactType}:false` ? <CircularProgress label="Opening PDF" /> : <Eye size={14} />}
                              {artifact.artifactType === "SIGNED_PDF" ? "View final PDF" : "View certificate"}
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={artifactAction !== null || isOffline}
                              onClick={() => void openArtifact(artifact.artifactType, true)}
                            >
                              {artifactAction === `${artifact.artifactType}:true` ? <CircularProgress label="Preparing download" /> : <Download size={14} />}
                              {artifact.artifactType === "SIGNED_PDF" ? "Download final PDF" : "Download certificate"}
                            </Button>
                          </div>
                        ) : (
                          <p className="mt-2 text-xs text-muted-foreground">A download operation is not exposed for this artifact type.</p>
                        )}
                      </div>
                    ))
                  )}
                  {artifactsQuery.data?.some((item) => item.artifactType === "SIGNED_PDF") && (
                    <form
                      className="border-t pt-3"
                      onSubmit={(event) => {
                        event.preventDefault();
                        verifyHash.mutate();
                      }}
                    >
                      <label className="grid gap-2 text-xs font-medium">
                        <span>Verify supplied signed-PDF SHA-256<RequiredMark /></span>
                        <Input aria-required="true"
                          value={integrityHash}
                          onChange={(event) => setIntegrityHash(event.target.value)}
                          placeholder="64 hexadecimal characters"
                          minLength={64}
                          maxLength={64}
                          pattern="[0-9a-fA-F]{64}"
                        />
                      </label>
                      <Button className="mt-2" size="sm" variant="outline" disabled={!integrityHash.trim() || verifyHash.isPending}>
                        Verify integrity
                      </Button>
                    </form>
                  )}
                </div>
              )}
            </Card>
          )}
        </aside>
      </div>

      <Dialog
        open={sendDialogOpen && !sendResult}
        onOpenChange={(open) => {
          if (!open && !send.isPending) {
            setDialog(null);
            setInvitationDraft({});
            if (sendRequested) router.replace(`/envelopes/${envelopeId}`, { scroll: false });
          }
        }}
      >
        <DialogContent className="max-h-[90dvh] sm:max-w-3xl sm:p-8" hideClose={send.isPending}>
          <DialogHeader>
            <DialogTitle>Review and send document</DialogTitle>
            <DialogDescription>
              Confirm the recipients, signing order, and invitation for {envelope.title}.
            </DialogDescription>
          </DialogHeader>
          {fromTemplate && <TemplateSteps step={3} conversion />}
          <div className="grid gap-5 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <section>
              <h3 className="text-sm font-semibold">People filling out this document</h3>
              {recipients.length ? (
                <ul className="mt-3 divide-y rounded-xl border px-3">
                  {recipients.map((recipient, index) => (
                    <li key={recipient.id} className="flex items-center gap-2 py-3">
                      <UserAvatar firstName={recipient.name} className="size-8" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{recipient.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{recipient.email}</p>
                        {envelope.signingMode === "SEQUENTIAL" && recipient.role !== "CC" && (
                          <p className="mt-1 text-xs text-muted-foreground">Signing order {index + 1}</p>
                        )}
                      </div>
                      <Badge tone="muted">{recipient.role}</Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 rounded-xl border border-warning/40 bg-warning/5 p-3 text-sm text-warning">
                  Add at least one recipient before sending.
                </p>
              )}
              {recipients.length > 0 && !hasSigningRecipient && (
                <p className="mt-3 rounded-xl border border-warning/40 bg-warning/5 p-3 text-sm text-warning">
                  Add at least one signer or approver. CC recipients do not sign.
                </p>
              )}
              <p className="mt-3 text-xs text-muted-foreground">
                {envelope.signingMode === "SEQUENTIAL" ? "Recipients sign in order." : "Recipients can sign in parallel."}
              </p>
              {envelope.status === "DRAFT" && <Link className="mt-2 inline-block text-xs font-medium text-primary underline" href={`/envelopes/${envelopeId}/setup?step=recipients`}>Edit recipients and order</Link>}
            </section>
            <section className="space-y-3">
              <label className="grid gap-2 text-sm font-medium"><span>Email subject<RequiredMark /></span>
                <Input icon={Mail} aria-required="true" maxLength={255} value={invitationDraft.subject ?? envelope.subject} disabled={send.isPending || editingDisabled}
                  onChange={(event) => setInvitationDraft((current) => ({ ...current, subject: event.target.value }))} />
              </label>
              <label className="grid gap-2 text-sm font-medium">Invitation message
                <FieldAdornment icon={MessageSquareText} multiline>
                  <textarea className="min-h-36 rounded-lg border bg-background p-3 text-sm font-normal" maxLength={10_000}
                    value={invitationDraft.message ?? envelope.message ?? ""} disabled={send.isPending || editingDisabled}
                    onChange={(event) => setInvitationDraft((current) => ({ ...current, message: event.target.value }))} />
                </FieldAdornment>
              </label>
              {validation && !validation.valid && (
                <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3">
                  <p className="text-sm font-semibold text-destructive">Resolve validation issues first</p>
                  {validation.errors.map((issue, index) => (
                    <p key={`${issue.code}-${index}`} className="mt-2 text-sm text-destructive">{issue.message}</p>
                  ))}
                </div>
              )}
            </section>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              disabled={send.isPending}
              onClick={() => {
                setDialog(null);
                setInvitationDraft({});
                if (sendRequested) router.replace(`/envelopes/${envelopeId}`, { scroll: false });
              }}
            >
              Cancel
            </Button>
            <Button
              disabled={editingDisabled || send.isPending || !hasSigningRecipient || !(invitationDraft.subject ?? envelope.subject).trim()}
              onClick={() => send.mutate()}
            >
              {send.isPending ? "Validating and issuing…" : "Issue document"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "add" || dialog === "edit"} onOpenChange={(open) => {
        if (!open) {
          setDialog(null);
          setSelectedRecipient(null);
          setColorIndex(undefined);
        }
      }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{dialog === "edit" ? "Edit recipient" : "Add recipient"}</DialogTitle>
            <DialogDescription>Recipient details are saved to the envelope configuration.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <ContactPicker name={recipientName} email={recipientEmail} disabled={editingDisabled || addRecipient.isPending || updateRecipient.isPending}
              onSelect={(contact) => { setRecipientName(contactName(contact)); setRecipientEmail(contact.email); }} />
            <label className="grid gap-2 text-sm font-medium"><span>Name<RequiredMark /></span>
              <Input icon={UserRound} aria-required="true" value={recipientName} maxLength={200} onChange={(event) => setRecipientName(event.target.value)} />
            </label>
            <label className="grid gap-2 text-sm font-medium"><span>Email<RequiredMark /></span>
              <Input icon={Mail} aria-required="true" type="email" autoComplete="email" value={recipientEmail} maxLength={254} onChange={(event) => setRecipientEmail(event.target.value)} />
            </label>
            <label className="grid gap-2 text-sm font-medium"><span>Role<RequiredMark /></span>
              <FieldAdornment icon={UsersRound}>
                <select aria-required="true" className="h-11 rounded-xl border bg-background px-3" value={recipientRole} onChange={(event) => setRecipientRole(event.target.value as RecipientRole)}>
                  <option value="SIGNER">Signer</option>
                  <option value="APPROVER">Approver</option>
                  <option value="CC">CC</option>
                </select>
              </FieldAdornment>
            </label>
            <label className="grid gap-2 text-sm font-medium">Field color
              <FieldAdornment icon={Palette}>
                <select className="h-11 rounded-xl border bg-background px-3" value={colorIndex ?? "auto"}
                  onChange={(event) => setColorIndex(event.target.value === "auto" ? undefined : Number(event.target.value))}>
                  {dialog === "add" && <option value="auto">Automatic</option>}
                  {recipientPalette.map(({ name }, index) => <option key={name} value={index}>{name}</option>)}
                </select>
              </FieldAdornment>
            </label>
            {dialog === "edit" && recipientRole === "CC" && selectedRecipient && fields.some(({ recipientId }) => recipientId === selectedRecipient.id) && (
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" aria-required="true" checked={clearAssignedFields}
                onChange={(event) => setClearAssignedFields(event.target.checked)} /><span><Trash2 aria-hidden="true" className="me-2 inline-block size-4 align-text-bottom text-muted-foreground" />Clear this recipient’s working fields<RequiredMark /></span></label>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setDialog(null); setColorIndex(undefined); }}>Cancel</Button>
            <Button
              disabled={!recipientName.trim() || !recipientEmail.trim() || addRecipient.isPending || updateRecipient.isPending || editingDisabled}
              onClick={() => dialog === "edit" ? updateRecipient.mutate() : addRecipient.mutate()}
            >
              {addRecipient.isPending || updateRecipient.isPending ? "Saving…" : dialog === "edit" ? "Save recipient" : "Add recipient"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "edit-envelope"} onOpenChange={(open) => { if (!open) setDialog(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit envelope details</DialogTitle>
            <DialogDescription>
              Changes update the working envelope. Previously issued revisions and completed signatures remain unchanged.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <label className="grid gap-2 text-sm font-medium">
              <span>Envelope title<RequiredMark /></span>
              <Input icon={FileText} aria-required="true" value={envelopeTitle} maxLength={255} onChange={(event) => setEnvelopeTitle(event.target.value)} />
            </label>
            <label className="grid gap-2 text-sm font-medium">
              <span>Email subject<RequiredMark /></span>
              <Input icon={Mail} aria-required="true" value={envelopeSubject} maxLength={255} onChange={(event) => setEnvelopeSubject(event.target.value)} />
            </label>
            <label className="grid gap-2 text-sm font-medium">
              Invitation message
              <FieldAdornment icon={MessageSquareText} multiline>
                <textarea
                  className="min-h-28 rounded-xl border bg-background px-3 py-2 text-sm"
                  value={envelopeMessage}
                  maxLength={10000}
                  onChange={(event) => setEnvelopeMessage(event.target.value)}
                />
              </FieldAdornment>
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" disabled={updateEnvelope.isPending} onClick={() => setDialog(null)}>Cancel</Button>
            <Button
              disabled={editingDisabled || updateEnvelope.isPending || !envelopeTitle.trim() || !envelopeSubject.trim()}
              onClick={() => updateEnvelope.mutate()}
            >
              {updateEnvelope.isPending ? "Saving…" : "Save details"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "remove"} onOpenChange={(open) => { if (!open) setDialog(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove recipient?</DialogTitle>
            <DialogDescription>
              {selectedRecipient?.name} will be removed from the working configuration. Historical issued revision evidence is retained.
            </DialogDescription>
          </DialogHeader>
          {selectedRecipient && fields.some((field) => field.recipientId === selectedRecipient.id) && (
            <label className="flex items-start gap-3 rounded-xl border p-3 text-sm">
              <input type="checkbox" aria-required="true" checked={clearAssignedFields} onChange={(event) => setClearAssignedFields(event.target.checked)} />
              <span><Trash2 aria-hidden="true" className="me-2 inline-block size-4 align-text-bottom text-muted-foreground" />Also clear {fields.filter((field) => field.recipientId === selectedRecipient.id).length} currently assigned field(s).<RequiredMark /></span>
            </label>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)}>Cancel</Button>
            <Button
              variant="destructive"
              disabled={
                removeRecipient.isPending ||
                editingDisabled ||
                Boolean(selectedRecipient && fields.some((field) => field.recipientId === selectedRecipient.id) && !clearAssignedFields)
              }
              onClick={() => removeRecipient.mutate()}
            >
              {removeRecipient.isPending ? "Removing…" : "Remove recipient"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "replace"} onOpenChange={(open) => { if (!open) setDialog(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Replace source PDF</DialogTitle>
            <DialogDescription>
              Replacing the document changes the working configuration. Previously issued revisions remain immutable.
            </DialogDescription>
          </DialogHeader>
          {fields.length > 0 && (
            <label className="mb-4 flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/5 p-3 text-sm">
              <input type="checkbox" aria-required="true" checked={clearFieldsOnReplace} onChange={(event) => setClearFieldsOnReplace(event.target.checked)} />
              <span><Trash2 aria-hidden="true" className="me-2 inline-block size-4 align-text-bottom text-muted-foreground" />Clear the {fields.length} working field(s) on the current document.<RequiredMark /></span>
            </label>
          )}
          <PdfUploadPicker
            required
            disabled={editingDisabled || (fields.length > 0 && !clearFieldsOnReplace)}
            onUploaded={(asset) => handleUpload(asset.id, asset.originalFilename, true)}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "reissue" || dialog === "void"} onOpenChange={(open) => { if (!open) setDialog(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{dialog === "reissue" ? "Issue a new revision?" : "Void this envelope?"}</DialogTitle>
            <DialogDescription>
              {dialog === "reissue"
                ? "The current configuration will be snapshotted as a new immutable revision. The prior revision remains in history."
                : "This will terminate the current issued workflow. Completed evidence remains associated with its revision."}
            </DialogDescription>
          </DialogHeader>
          <label className="grid gap-2 text-sm font-medium">
            <span>Reason<RequiredMark /></span>
            <FieldAdornment icon={MessageSquareText} multiline>
              <textarea aria-required="true" className="min-h-24 rounded-xl border bg-background px-3 py-2" value={reason} maxLength={500} onChange={(event) => setReason(event.target.value)} />
            </FieldAdornment>
          </label>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)}>Cancel</Button>
            <Button
              variant={dialog === "void" ? "destructive" : "default"}
              disabled={reason.trim().length === 0 || isOffline || reissue.isPending || voidEnvelope.isPending}
              onClick={() => dialog === "reissue" ? reissue.mutate() : voidEnvelope.mutate()}
            >
              {reissue.isPending || voidEnvelope.isPending ? "Processing…" : dialog === "reissue" ? "Issue revision" : "Void envelope"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "delete"} onOpenChange={(open) => { if (!open) setDialog(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this draft?</DialogTitle>
            <DialogDescription>This permanently removes the draft envelope and its working configuration.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)}>Cancel</Button>
            <Button variant="destructive" disabled={deleteEnvelope.isPending || isOffline} onClick={() => deleteEnvelope.mutate()}>
              {deleteEnvelope.isPending ? "Deleting…" : "Delete draft"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
