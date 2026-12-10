"use client";

import { FieldAdornment } from "@/components/ui/field-adornment";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useStore } from "zustand";
import {
  ArrowDownToLine, ArrowLeft, ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, CircleHelp, Eye,
  Minus, Plus, ShieldCheck, MessageSquareText,
} from "lucide-react";
import { RequiredMark } from "@/components/shared/required-mark";
import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/shared/brand";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/shared/skeleton";
import { CircularProgress, LinearProgress } from "@/components/shared/progress-indicators";
import { SigningPageSkeleton } from "@/components/shared/page-loading-skeletons";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { finalizationService } from "@/features/finalization/finalization-service";
import { fileService } from "@/features/files/file-service";
import { GraphQLRequestError } from "@/lib/graphql-client";
import { useConnectivityStore } from "@/stores/connectivity-store";
import { useSigningStore } from "@/stores/signing-store";
import { createSigningDraft, type SigningDraft } from "./signing-draft";
import { FieldOverlay, SigningFieldEditor } from "./signing-field-controls";
import { signingService, type SigningCompletion, type SigningContext, type SigningField } from "./signing-service";
import { canFill, fieldLabel, fieldProgress, isSignature, type SignatureAppearance } from "./signing-values";

const PdfPageCanvas = dynamic(() => import("@/features/fields/pdf-page-canvas").then((module) => module.PdfPageCanvas), {
  ssr: false, loading: () => <Skeleton className="mx-auto h-[65vh] max-w-3xl" />,
});

const SignatureDialog = dynamic(() => import("./signature-adoption-dialog").then((module) => module.SignatureAdoptionDialog), { ssr: false });

const statusText = {
  saved: "All changes saved", unsaved: "Unsaved changes", saving: "Saving changes", retrying: "Retrying save",
  error: "Unable to save", offline: "Offline", checking: "Checking signing session",
};

const sessionErrors = [
  [/superseded/i, "A newer revision is available", "Use the most recent invitation from the sender."],
  [/already completed/i, "Your signing session is complete", "Check your email for access to the signed document."],
  [/waiting for signing order|not eligible/i, "Waiting for signing order", "You can sign after the earlier recipients finish. Use the invitation sent when it is your turn."],
  [/expired/i, "This signing link has expired", "Ask the sender for a fresh invitation."],
  [/revoked|session is invalid/i, "Signing access has ended", "Open the latest invitation or ask the sender for a new link."],
  [/agreement was voided/i, "This agreement was voided", "Contact the sender for more information."],
  [/agreement was declined/i, "This agreement was declined", "Contact the sender for more information."],
  [/invitation is invalid/i, "This signing link is invalid", "Open the link from the original invitation email."],
] as const;

function sessionProblem(error: unknown) {
  const message = error instanceof GraphQLRequestError ? error.message : "";
  const match = sessionErrors.find(([pattern]) => pattern.test(message));
  return match ? { title: match[1], description: match[2], retryable: false }
    : { title: "Signing is unavailable", description: "We couldn’t open the signing session. Check your connection and try again.", retryable: true };
}

function SigningBrand() {
  return <div className="flex shrink-0 items-center gap-2 text-sm font-semibold">
    <BrandMark className="size-8" />
    <span>Zep <span className="text-primary">docx</span></span>
  </div>;
}

function SigningMessage({ title, description, children }: { title: string; description: string; children?: React.ReactNode }) {
  return <main id="main-content" className="grid min-h-dvh place-items-center bg-muted px-4 py-12">
    <section className="w-full max-w-md rounded-3xl border bg-card p-6 shadow-lg shadow-primary/5 sm:p-8">
      <SigningBrand />
      <h1 className="mt-5 text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
      {children}
    </section>
  </main>;
}

export function RecipientSigningPortal({ invitationToken }: { invitationToken: string }) {
  const online = useConnectivityStore((state) => state.browserOnline && state.backendReachable !== false);
  const exchange = useRef<ReturnType<typeof signingService.exchange> | null>(null);
  const credential = useRef<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [session, setSession] = useState<SigningContext | null>(null);
  const [problem, setProblem] = useState<ReturnType<typeof sessionProblem> | null>(null);
  const [started, setStarted] = useState(false);
  const [consent, setConsent] = useState(false);
  const [starting, setStarting] = useState(false);
  const [consentError, setConsentError] = useState(false);

  useEffect(() => {
    let active = true;
    const pending = exchange.current ??= signingService.exchange(invitationToken);
    void pending.then(async (result) => {
      if (!active) return;
      credential.current = result.signingCredential;
      useSigningStore.getState().setExchange(result);
      const context = await signingService.context();
      if (active && context.revisionId === result.revisionId) setSession(context);
      else if (active) setProblem(sessionProblem(new GraphQLRequestError("Signing invitation belongs to a superseded revision")));
    }).catch((error: unknown) => { if (active) setProblem(sessionProblem(error)); });
    return () => {
      active = false;
      const currentCredential = credential.current;
      if (currentCredential && useSigningStore.getState().credential === currentCredential) useSigningStore.getState().clear();
    };
  }, [invitationToken, attempt]);

  const start = async () => {
    if (!session || starting || !online || (!session.consentAccepted && !consent)) return;
    setStarting(true);
    setConsentError(false);
    try {
      if (!session.consentAccepted) await signingService.consent();
      setStarted(true);
    } catch {
      setConsentError(true);
    } finally {
      setStarting(false);
    }
  };

  if (problem) return <SigningMessage title={problem.title} description={problem.description}>
    {problem.retryable && <Button className="mt-5" size="sm" disabled={!online} onClick={() => {
      exchange.current = null;
      setProblem(null);
      setAttempt((value) => value + 1);
    }}>Retry invitation</Button>}
  </SigningMessage>;
  if (!session) return <SigningPageSkeleton />;
  if (!started) return (
    <SigningMessage title={session.title} description={session.senderName ? `Requested by ${session.senderName}` : `Revision ${session.revisionNumber}`}>
      <Dialog open>
        <DialogContent className="max-w-md sm:p-7" hideClose onEscapeKeyDown={(event) => event.preventDefault()} onPointerDownOutside={(event) => event.preventDefault()}>
          <DialogHeader>
            <div className="mb-3 grid size-11 place-items-center rounded-xl bg-accent text-primary"><ShieldCheck size={22} /></div>
            <DialogTitle className="text-2xl tracking-tight">Review your agreement</DialogTitle>
            <DialogDescription>{session.senderName ? `${session.senderName} invited you to review ${session.title}.` : `You’ve been invited to review ${session.title}.`}</DialogDescription>
          </DialogHeader>
          <p className="mb-4 text-sm font-medium">For {session.recipient.name}</p>
          <p className="text-sm leading-6 text-muted-foreground">Use Next required to find your fields. You can review the full PDF before you confirm.</p>
          {!session.consentAccepted && <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-lg border bg-background p-3 text-sm leading-5">
            <input type="checkbox" aria-required="true" className="mt-0.5 size-4 shrink-0 accent-primary" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
            <span className="max-h-36 overflow-auto whitespace-pre-wrap"><ShieldCheck aria-hidden="true" className="me-2 inline-block size-4 align-text-bottom text-muted-foreground" />{session.consentText ?? "I agree to use electronic records and signatures for this agreement."}<RequiredMark /></span>
          </label>}
          {consentError && <p role="alert" className="mt-3 text-sm text-destructive">We couldn’t record your consent. Try again or reopen the invitation.</p>}
          {!online && <p role="status" className="mt-3 text-sm text-warning">Reconnect to open the agreement.</p>}
          <DialogFooter><Button disabled={starting || !online || (!session.consentAccepted && !consent)} onClick={() => void start()}>
            {starting ? "Opening…" : session.recipient.role === "APPROVER" ? "Start review" : "Start signing"} <ArrowRight size={16} />
          </Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </SigningMessage>
  );
  return <SigningDocument context={session} />;
}

function SigningDocument({ context }: { context: SigningContext }) {
  const [recipientScope] = useState(() => useSigningStore.getState().revisionRecipientId);
  const fieldsQuery = useQuery({
    queryKey: ["recipient-signing", context.revisionId, "fields", recipientScope],
    queryFn: signingService.fields, staleTime: Infinity, gcTime: 0, retry: false, refetchOnReconnect: false,
  });
  if (fieldsQuery.isError) {
    const problem = sessionProblem(fieldsQuery.error);
    return <SigningMessage title={problem.title} description={problem.description}>
      {problem.retryable && <Button className="mt-5" size="sm" onClick={() => void fieldsQuery.refetch()}>Retry loading fields</Button>}
    </SigningMessage>;
  }
  if (!fieldsQuery.data) return <SigningMessage title={context.title} description="Loading your document fields."><Skeleton className="mt-5 h-10 w-40" /></SigningMessage>;
  return <SigningWorkspace context={context} fields={fieldsQuery.data} />;
}

function SaveIndicator({ draft, canRetry }: { draft: SigningDraft; canRetry: boolean }) {
  const status = useStore(draft.store, (state) => state.status);
  return <div className="flex items-center gap-2 text-xs text-muted-foreground">
    <span role="status" className={status === "error" || status === "offline" ? "text-warning" : ""}>{statusText[status]}</span>
    {status === "error" && canRetry && <Button size="sm" variant="outline" onClick={() => void draft.flush(true).catch(() => undefined)}>Retry save</Button>}
  </div>;
}

function SigningProgress({ fields, draft }: { fields: SigningField[]; draft: SigningDraft }) {
  const values = useStore(draft.store, (state) => state.values);
  const { total, completed, missing, invalid } = fieldProgress(fields, values);
  const percent = total ? Math.round(100 * completed / total) : 100;
  return (
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-xs" aria-live="polite">
        <span className="font-semibold">{total ? `${completed} of ${total} required fields completed` : "No required fields"}</span>
        <span className="text-muted-foreground">{total ? `${percent}% · ${missing.length} remaining` : "Ready for review"}</span>
      </div>
      <progress className="signing-progress mt-1.5 block h-1.5 w-full overflow-hidden rounded-full" aria-label="Required signing fields" value={percent} max={100} />
      {invalid.length ? <p className="mt-1 text-xs text-destructive">Correct the highlighted fields before finishing.</p>
        : !missing.length && total > 0 && <p className="mt-1 text-xs text-primary">All required fields completed. Review your document and finish signing.</p>}
    </div>
  );
}

function SigningWorkspace({ context: initialContext, fields: unorderedFields }: { context: SigningContext; fields: SigningField[] }) {
  const fields = useMemo(() => [...unorderedFields].sort((a, b) => a.pageNumber - b.pageNumber || a.y - b.y || a.x - b.x), [unorderedFields]);
  const [draft] = useState(() => createSigningDraft(fields, async (updates, key) => { await signingService.saveFields(updates, key); }));
  const [recipientScope] = useState(() => useSigningStore.getState().revisionRecipientId);
  const [context, setContext] = useState(initialContext);
  const [selection, setSelection] = useState(() => fieldProgress(fields, draft.store.getState().values).missing[0] ?? fields.find(canFill) ?? null);
  const [page, setPage] = useState(selection?.pageNumber ?? 1);
  const [focusRequest, setFocusRequest] = useState(selection ? 1 : 0);
  const [zoom, setZoom] = useState(1);
  const [fitPage, setFitPage] = useState(false);
  const [modal, setModal] = useState<"info" | "review" | "decline" | null>(null);
  const [signatureField, setSignatureField] = useState<SigningField | null>(null);
  const [signatureDialogOpen, setSignatureDialogOpen] = useState(false);
  const [appearances, setAppearances] = useState<Partial<Record<"SIGNATURE" | "INITIALS", SignatureAppearance>>>({});
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [declineAttempted, setDeclineAttempted] = useState(false);
  const [declined, setDeclined] = useState(false);
  const [completion, setCompletion] = useState<SigningCompletion | null>(null);
  const [sessionError, setSessionError] = useState<ReturnType<typeof sessionProblem> | null>(null);
  const [mobileFieldOpen, setMobileFieldOpen] = useState(false);
  const [authorized, setAuthorized] = useState(true);
  const [verifiedPdfUrl, setVerifiedPdfUrl] = useState<string | null>(null);
  const [pdfMismatch, setPdfMismatch] = useState(false);
  const action = useRef(false);
  const submissionKey = useRef<string | null>(null);
  const [uncertainSubmission, setUncertainSubmission] = useState(false);
  const declineKey = useRef<string | null>(null);
  const wasOffline = useRef(false);
  const reachable = useConnectivityStore((state) => state.browserOnline && state.backendReachable === true);
  const readyToEdit = useStore(draft.store, (state) => state.status !== "checking" && state.status !== "offline");
  const eligibility = context.permissions.canSubmit || context.permissions.canApprove;
  const currentValues = useStore(draft.store, (state) => state.values);
  const reviewProgress = fieldProgress(fields, currentValues);
  const canEdit = reachable && readyToEdit && authorized && eligibility && context.permissions.canEditDraftFields && !busy && !uncertainSubmission;
  const canAct = reachable && (readyToEdit || uncertainSubmission || !context.permissions.canEditDraftFields) && authorized && eligibility && !busy;
  const active = !completion && !declined && !sessionError;
  const documentQuery = useQuery({
    queryKey: ["recipient-signing-document", initialContext.revisionId, recipientScope],
    queryFn: async (query) => {
      const access = await signingService.documentDownloadUrl();
      return fileService.fetchPdfBlob(access.downloadUrl, query.signal);
    },
    enabled: active, staleTime: Infinity, gcTime: 0, refetchOnReconnect: false, retry: false,
  });
  const [pdfResource, setPdfResource] = useState<{ bytes: Blob; url: string } | null>(null);
  useEffect(() => {
    const bytes = documentQuery.data;
    if (!bytes) return;
    const url = URL.createObjectURL(bytes);
    const frame = requestAnimationFrame(() => setPdfResource({ bytes, url }));
    return () => { cancelAnimationFrame(frame); URL.revokeObjectURL(url); };
  }, [documentQuery.data]);
  const pdfUrl = pdfResource?.bytes === documentQuery.data ? pdfResource?.url : undefined;
  const verifyPageCount = useCallback((count: number) => {
    const matches = count === initialContext.document.pageCount;
    setPdfMismatch(!matches);
    setVerifiedPdfUrl(matches ? pdfUrl ?? null : null);
  }, [initialContext.document.pageCount, pdfUrl]);

  useEffect(() => () => draft.dispose(), [draft]);
  useEffect(() => {
    let current = true;
    if (!active || uncertainSubmission) {
      draft.setAvailability(false);
      return;
    }
    if (!reachable) {
      wasOffline.current = true;
      draft.setAvailability(false, true);
      return;
    }
    if (!wasOffline.current) {
      draft.setAvailability(eligibility && context.permissions.canEditDraftFields);
      return;
    }
    draft.setAvailability(false);
    void (async () => {
      try {
        const next = await signingService.context();
        if (next.revisionId !== initialContext.revisionId || !next.permissions.canView) {
          throw new GraphQLRequestError("Signing invitation belongs to a superseded revision");
        }
        const serverFields = await signingService.fields();
        if (!current) return;
        draft.reconcile(serverFields);
        setContext(next);
        setAuthorized(true);
        wasOffline.current = false;
        draft.setAvailability(next.permissions.canEditDraftFields && (next.permissions.canApprove || next.permissions.canSubmit), false, true);
      } catch (error) {
        if (current) {
          setAuthorized(false);
          setSessionError(sessionProblem(error));
        }
      }
    })();
    return () => { current = false; };
  }, [active, context.permissions.canEditDraftFields, draft, eligibility, initialContext.revisionId, reachable, uncertainSubmission]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (active && draft.hasChanges()) event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [active, draft]);

  const radioGroups = useMemo(() => {
    const groups = new Map<string, SigningField[]>();
    for (const field of fields) {
      if (field.type !== "RADIO" || !canFill(field)) continue;
      const key = field.radioGroupId ?? field.fieldId;
      const group = groups.get(key) ?? [];
      group.push(field);
      groups.set(key, group);
    }
    return groups;
  }, [fields]);
  const onSelect = useCallback((field: SigningField) => {
    setSelection(field);
    setPage(field.pageNumber);
    setFocusRequest(0);
    if (!canEdit) return;
    if (isSignature(field)) {
      setSignatureField(field);
      setSignatureDialogOpen(true);
    }
    else if (field.type === "CHECKBOX") draft.change(field, { input: draft.store.getState().values[field.fieldId].input !== true });
    else if (window.matchMedia("(max-width: 1023px)").matches) setMobileFieldOpen(true);
    else requestAnimationFrame(() => document.getElementById(`input-${field.fieldId}`)?.focus());
  }, [canEdit, draft]);

  const goTo = (field: SigningField) => {
    setSelection(field);
    setPage(field.pageNumber);
    setMobileFieldOpen(false);
    setFocusRequest((value) => value + 1);
  };
  const navigateRequired = () => {
    const { missing } = fieldProgress(fields, draft.store.getState().values);
    const current = selection ? fields.indexOf(selection) : -1;
    const next = missing.find((field) => fields.indexOf(field) > current) ?? missing[0];
    if (next) goTo(next);
    else setActionError("All required fields are filled. Review your agreement when ready.");
  };
  const previous = () => {
    const index = selection ? fields.indexOf(selection) : fields.length;
    const target = fields.slice(0, index).findLast(canFill);
    if (target) goTo(target);
  };
  const onPage = (next: number) => {
    setPage(Math.max(1, Math.min(context.document.pageCount, next)));
    setFocusRequest(0);
  };
  const review = async () => {
    if (action.current || !canAct || !pdfUrl || verifiedPdfUrl !== pdfUrl || pdfMismatch) return;
    if (uncertainSubmission) { setModal("review"); return; }
    const progress = fieldProgress(fields, draft.store.getState().values);
    const issue = progress.invalid[0] ?? progress.missing[0];
    if (issue) {
      goTo(issue);
      if (window.matchMedia("(max-width: 1023px)").matches) setMobileFieldOpen(true);
      setActionError(`Complete ${fieldLabel(issue)} before finishing.`);
      return;
    }
    action.current = true;
    setBusy(true);
    setActionError(null);
    try {
      if (context.permissions.canEditDraftFields) await draft.flush();
      const current = await signingService.context();
      if (current.revisionId !== context.revisionId || !(current.permissions.canSubmit || current.permissions.canApprove)) {
        throw new GraphQLRequestError("Signing invitation belongs to a superseded revision");
      }
      const validation = await signingService.validate();
      if (!validation.valid) {
        const target = fields.find(({ fieldId }) => fieldId === validation.errors[0]?.fieldId);
        if (target && canFill(target)) goTo(target);
        setActionError("A field still needs attention. Check the selected field and retry.");
        return;
      }
      setContext(current);
      setModal("review");
    } catch (error) {
      const problem = sessionProblem(error);
      if (!problem.retryable) setSessionError(problem);
      else setActionError("Review couldn’t be opened. Check the save indicator and try again.");
    } finally {
      action.current = false;
      setBusy(false);
    }
  };

  const finish = async () => {
    if (action.current || !canAct || modal !== "review") return;
    action.current = true;
    setBusy(true);
    setActionError(null);
    submissionKey.current ??= crypto.randomUUID();
    try {
      const result = context.permissions.canApprove
        ? await signingService.approve(submissionKey.current) : await signingService.submit(submissionKey.current);
      setCompletion(result);
      setModal(null);
    } catch (error) {
      const status = error instanceof GraphQLRequestError ? error.statusCode : undefined;
      if (status && [400, 403, 404, 409, 410].includes(status)) {
        submissionKey.current = null;
        setUncertainSubmission(false);
        setModal(null);
        const problem = sessionProblem(error);
        if (!problem.retryable) setSessionError(problem);
        else setActionError("The agreement could not be submitted. Review your fields and try again.");
      } else {
        setUncertainSubmission(true);
        const connectivity = useConnectivityStore.getState();
        const interrupted = !connectivity.browserOnline || connectivity.backendReachable === false;
        const diagnostics = [
          status ? `HTTP ${status}` : null,
          error instanceof GraphQLRequestError && error.requestId
            ? `Request ID ${error.requestId}`
            : null,
        ].filter(Boolean).join(" · ");
        setActionError(
          `${interrupted ? "Connection interrupted." : "The signing service did not confirm the response."} ` +
          `Your signature may already be recorded. Retry the same submission; duplicate signing is prevented.` +
          `${diagnostics ? ` (${diagnostics})` : ""}`,
        );
      }
    } finally {
      action.current = false;
      setBusy(false);
    }
  };

  const decline = async () => {
    if (action.current || !canAct || uncertainSubmission) return;
    action.current = true;
    setBusy(true);
    declineKey.current ??= crypto.randomUUID();
    setDeclineAttempted(true);
    try {
      await signingService.decline(declineReason, declineKey.current);
      setDeclined(true);
      setModal(null);
    } catch {
      setActionError("We couldn’t confirm that you declined. Retry with the same reason.");
    } finally {
      action.current = false;
      setBusy(false);
    }
  };

  if (sessionError) return <SigningMessage title={sessionError.title} description={sessionError.description}>
    {sessionError.retryable && <Button size="sm" className="mt-5" onClick={() => {
      setSessionError(null);
      wasOffline.current = true;
    }}>Check connection</Button>}
  </SigningMessage>;
  if (declined) return <SigningMessage title="Agreement declined" description={`Your response for ${context.title} has been recorded.`} />;
  if (completion) return <CompletionScreen result={completion} context={context} />;

  const pageFields = fields.filter((field) => field.pageNumber === page);
  const pdfUsable = Boolean(pdfUrl) && pdfUrl === verifiedPdfUrl && !pdfMismatch && !documentQuery.isError;
  const selectionGroup = selection ? radioGroups.get(selection.radioGroupId ?? selection.fieldId) ?? [] : [];
  const selectionRequired = Boolean(selection?.required || selectionGroup.some((field) => field.required));
  const reviewLabel = uncertainSubmission ? "Retry submission" : "Review and finish";
  const editor = selection ? <SigningFieldEditor key={selection.fieldId} field={selection} draft={draft} disabled={!canEdit} radioFields={selectionGroup}
    onSignature={() => { setSignatureField(selection); setSignatureDialogOpen(true); }} canReuse={isSignature(selection) && Boolean(appearances[selection.type as "SIGNATURE" | "INITIALS"])}
    onReuse={() => {
      const signature = appearances[selection.type as "SIGNATURE" | "INITIALS"];
      if (signature) draft.change(selection, { input: null, signature });
    }} /> : null;

  return (
    <main id="main-content" className="min-h-dvh bg-muted pb-24 lg:pb-0">
      <header className="sticky top-0 z-30 border-b bg-card/95 backdrop-blur">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
          <SigningBrand />
          <div className="order-3 min-w-0 basis-full sm:order-none sm:flex-1 sm:basis-auto">
            <h1 className="truncate text-base font-semibold tracking-tight sm:text-lg" title={context.title}>{context.title}</h1>
            <p className="truncate text-xs text-muted-foreground">{context.senderName && `Requested by ${context.senderName} · `}{context.recipient.name}</p>
          </div>
          <span className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium text-primary"><ShieldCheck size={15} aria-hidden="true" /> <span className="sr-only sm:not-sr-only">Secure signing</span></span>
          <ThemeToggle />
          <Button size="icon" variant="ghost" aria-label="Agreement information" onClick={() => setModal("info")}><CircleHelp size={18} /></Button>
          <Button size="sm" className="hidden lg:inline-flex" disabled={!canAct || !pdfUsable} onClick={() => void review()}>{reviewLabel} <ArrowRight size={16} /></Button>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t bg-card px-4 py-2.5 sm:px-6">
          <SigningProgress fields={fields} draft={draft} />
          {uncertainSubmission
            ? <span role="status" className="text-xs text-warning">Submission unconfirmed</span>
            : <SaveIndicator draft={draft} canRetry={canEdit} />}
        </div>
        {(!reachable || !authorized) && <p role="status" className="border-t bg-warning/10 px-4 py-2 text-sm text-warning">Connection unavailable. Changes are retained in this tab while the session reconnects.</p>}
        {actionError && !modal && <p role="alert" className="border-t bg-card px-4 py-2 text-sm text-destructive">{actionError}</p>}
      </header>

      <div className="mx-auto grid max-w-[1680px] min-w-0 gap-3 p-3 sm:p-5 lg:grid-cols-[minmax(0,1fr)_278px]">
        <section className="min-w-0 overflow-hidden rounded-xl border bg-card" aria-label="Issued agreement PDF">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-b px-2 py-2 sm:px-4">
            <div className="flex items-center gap-1">
              <Button size="icon" variant="ghost" aria-label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft size={17} /></Button>
              <span className="whitespace-nowrap text-xs" aria-live="polite">Page {page} of {context.document.pageCount}</span>
              <Button size="icon" variant="ghost" aria-label="Next page" disabled={page >= context.document.pageCount} onClick={() => onPage(page + 1)}><ChevronRight size={17} /></Button>
            </div>
            <div className="flex flex-wrap items-center gap-0.5" role="group" aria-label="PDF zoom">
              <Button size="icon" variant="ghost" aria-label="Zoom out" disabled={zoom <= 0.5} onClick={() => setZoom(zoom - 0.25)}><Minus size={16} /></Button>
              <span className="w-11 text-center text-xs tabular-nums">{Math.round(100 * zoom)}%</span>
              <Button size="icon" variant="ghost" aria-label="Zoom in" disabled={zoom >= 2} onClick={() => setZoom(zoom + 0.25)}><Plus size={16} /></Button>
              <Button size="sm" variant="ghost" onClick={() => { setFitPage(false); setZoom(1); }}>Fit width</Button>
              <Button size="sm" variant="ghost" onClick={() => { setFitPage(true); setZoom(1); }}>Fit page</Button>
            </div>
          </div>
          <div className="h-[58dvh] min-h-72 overflow-auto overscroll-contain bg-muted p-2 [scrollbar-gutter:stable] sm:h-[67dvh] sm:p-5 lg:h-[calc(100dvh-12rem)]">
            {documentQuery.isError || pdfMismatch ? (
              <div className="mx-auto max-w-lg rounded-xl border bg-card p-5">
                <p role="alert" className="text-sm">The issued PDF is unavailable. Try again or contact the sender.</p>
                <Button className="mt-3" size="sm" variant="outline" disabled={!reachable} onClick={() => { setPdfMismatch(false); void documentQuery.refetch(); }}>Retry PDF</Button>
              </div>
            ) : pdfUrl ? (
              <PdfPageCanvas fileUrl={pdfUrl} pageNumber={page} onPageCount={verifyPageCount} zoom={zoom} fitPage={fitPage}>
                {pageFields.map((field) => <FieldOverlay key={field.fieldId} field={field} draft={draft} selected={selection?.fieldId === field.fieldId}
                  focusRequest={selection?.fieldId === field.fieldId ? focusRequest : 0} onSelect={onSelect} />)}
              </PdfPageCanvas>
            ) : <Skeleton className="mx-auto h-[55dvh] max-w-3xl" />}
          </div>
        </section>
        <aside className="hidden space-y-4 rounded-xl border bg-card p-4 lg:block" aria-label="Field navigation">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" disabled={!selection || busy} onClick={previous}><ArrowLeft size={15} /> Previous field</Button>
            <Button size="sm" variant="secondary" disabled={busy} onClick={navigateRequired}>Next required <ArrowRight size={15} /></Button>
          </div>
          {selection && <section className="rounded-lg border p-3">
            <label htmlFor={`input-${selection.fieldId}`} className="mb-2 block text-sm font-semibold">{fieldLabel(selection)}{selectionRequired && <RequiredMark />}
              {selectionRequired && isSignature(selection) && <span className="sr-only"> (required)</span>}</label>
            {editor}
          </section>}
          <details className="rounded-lg border p-3">
            <summary className="cursor-pointer text-sm font-medium">Your fields</summary>
            <ul className="mt-2 max-h-[34vh] space-y-1 overflow-auto">
              {fields.filter(canFill).map((field) => <li key={field.fieldId}><button type="button" aria-current={field === selection ? "true" : undefined}
                className="flex min-h-9 w-full items-center justify-between gap-2 rounded-md px-2 text-left text-xs hover:bg-muted aria-current:bg-accent" onClick={() => goTo(field)}>
                {fieldLabel(field)}<span className="shrink-0 text-muted-foreground">p. {field.pageNumber}</span>
              </button></li>)}
            </ul>
          </details>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 flex flex-wrap justify-between gap-2 border-t bg-card px-3 py-2 lg:hidden">
        <Button size="icon" variant="outline" aria-label="Previous field" disabled={!selection || busy} onClick={previous}><ArrowLeft size={16} /></Button>
        <Button size="sm" variant="outline" disabled={busy} onClick={navigateRequired}>Next required</Button>
        {selection && <Button size="sm" variant="ghost" disabled={!canEdit} onClick={() => {
          if (isSignature(selection)) {
            setSignatureField(selection);
            setSignatureDialogOpen(true);
          }
          else setMobileFieldOpen(true);
        }} aria-label="Fill selected field">Fill</Button>}
        <Button size="sm" aria-label={reviewLabel} disabled={!canAct || !pdfUsable} onClick={() => void review()}>{uncertainSubmission ? "Retry" : "Finish"}</Button>
      </div>

      <Dialog open={mobileFieldOpen && !!selection} onOpenChange={setMobileFieldOpen}>
        <DialogContent className="signing-mobile-sheet lg:hidden">
          <DialogHeader><DialogTitle>{selection ? fieldLabel(selection) : "Field"}{selectionRequired && <RequiredMark />}</DialogTitle>
            <DialogDescription>Page {selection?.pageNumber}{selectionRequired && <span className="sr-only">, required</span>}</DialogDescription></DialogHeader>
          {editor}
          <DialogFooter><Button size="sm" onClick={() => setMobileFieldOpen(false)}>Done</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={modal !== null} onOpenChange={(open) => { if (!open && !busy) setModal(null); }}>
        <DialogContent hideClose={busy}>
          <DialogHeader>
            <DialogTitle>{modal === "review" ? context.permissions.canApprove ? "Confirm approval" : "Confirm electronic signature"
              : modal === "decline" ? "Decline this agreement?" : "Agreement information"}</DialogTitle>
            <DialogDescription>{modal === "review" ? `${context.title} · Revision ${context.revisionNumber}` : context.title}</DialogDescription>
          </DialogHeader>
          {modal === "review" && <>
            <dl className="grid gap-3 rounded-xl border bg-muted/30 p-4 text-sm">
              <div><dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Document</dt><dd className="mt-1 break-words font-medium">{context.document.name}</dd></div>
              <div><dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Recipient</dt><dd className="mt-1">{context.recipient.name}</dd></div>
              <div><dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Required fields</dt>
                <dd className="mt-1">{reviewProgress.completed} of {reviewProgress.total} complete</dd></div>
            </dl>
            {reviewProgress.missing.length > 0 && <div className="rounded-lg border border-warning/40 bg-warning/5 p-3 text-sm">
              <p className="font-medium">Still missing</p>
              <ul className="mt-1 list-inside list-disc text-muted-foreground">
                {reviewProgress.missing.slice(0, 5).map((field) => <li key={field.fieldId}>{fieldLabel(field)}</li>)}
              </ul>
            </div>}
            <p className="text-sm leading-6">{context.permissions.canApprove
              ? "By confirming, you approve this agreement."
              : "By confirming, you agree to sign this agreement electronically."}</p>
            <p className="text-xs leading-5 text-muted-foreground">Your electronic-signature consent was recorded before review. You can continue reviewing the issued document without submitting.</p>
            {actionError && <p role="alert" className="mt-3 text-sm text-destructive">{actionError}</p>}
            <DialogFooter>
              <Button variant="outline" disabled={busy} onClick={() => setModal(null)}>{uncertainSubmission ? "Close" : "Continue reviewing document"}</Button>
              <Button disabled={!canAct} onClick={() => void finish()}>{busy ? "Confirming…" : uncertainSubmission ? "Retry submission" : "Confirm"}</Button>
            </DialogFooter>
          </>}
          {modal === "info" && <>
            <dl className="grid gap-3 text-sm">
              {context.senderName && <div><dt className="text-muted-foreground">Requested by</dt><dd>{context.senderName}</dd></div>}
              <div><dt className="text-muted-foreground">Recipient</dt><dd>{context.recipient.name} · {context.recipient.email}</dd></div>
              <div><dt className="text-muted-foreground">Document</dt><dd>{context.document.name} · Revision {context.revisionNumber}</dd></div>
            </dl>
            <DialogFooter>{context.permissions.canDecline && !uncertainSubmission && <Button variant="outline" disabled={!canAct} onClick={() => { setActionError(null); setModal("decline"); }}>Decline agreement</Button>}</DialogFooter>
          </>}
          {modal === "decline" && <>
            <label className="grid gap-2 text-sm">Reason (optional)
              <FieldAdornment icon={MessageSquareText} multiline>
                <textarea className="min-h-24 rounded-lg border bg-background p-3" value={declineReason} maxLength={500} disabled={busy || declineAttempted}
                  onChange={(event) => setDeclineReason(event.target.value)} />
              </FieldAdornment>
            </label>
            {actionError && <p role="alert" className="mt-3 text-sm text-destructive">{actionError}</p>}
            <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setModal(null)}>Cancel</Button>
              <Button variant="destructive" disabled={!canAct} onClick={() => void decline()}>{busy ? "Recording…" : "Confirm decline"}</Button></DialogFooter>
          </>}
        </DialogContent>
      </Dialog>

      {signatureField && isSignature(signatureField) && (
        <SignatureDialog open={signatureDialogOpen} key={signatureField.fieldId} fieldId={signatureField.fieldId}
          fieldType={signatureField.type as "SIGNATURE" | "INITIALS"} unavailable={!canEdit}
          initialName={signatureField.type === "INITIALS" ? context.recipient.name.split(/\s+/).filter(Boolean).map((part) => part[0]).join("") : context.recipient.name}
          onOpenChange={setSignatureDialogOpen}
          onAdopt={(artifactId, image, text) => {
            const signature = draft.keepAppearance(artifactId, image, text);
            setAppearances((previous) => ({ ...previous, [signatureField.type]: signature }));
            draft.change(signatureField, { input: null, signature });
          }} />
      )}
    </main>
  );
}

function CompletionScreen({ result, context }: { result: SigningCompletion; context: SigningContext }) {
  const completion = useQuery({
    queryKey: ["recipient-final-document", result.revisionId, result.completedAt],
    queryFn: () => finalizationService.completionLinkInfo(result.completionAccessToken!),
    enabled: !!result.completionAccessToken,
    retry: false,
    gcTime: 0,
    refetchInterval: (query) => {
      const status = query.state.data?.finalizationStatus;
      if (status === "COMPLETED" || status === "FAILED" || query.state.errorUpdateCount >= 8) return false;
      if (result.status === "AWAITING_OTHER_RECIPIENTS") return false;
      return 1_000;
    },
    refetchIntervalInBackground: false,
  });
  const [actionError, setActionError] = useState(false);
  const [documentAction, setDocumentAction] = useState<"view" | "download" | null>(null);
  const ready = completion.data?.signedDocumentAvailable && completion.data.finalizationStatus === "COMPLETED";
  const finalizing = result.status === "FINALIZATION_READY" && !ready;
  const failed = completion.data?.finalizationStatus === "FAILED";
  const openDocument = async (action: "view" | "download") => {
    if (!result.completionAccessToken) return;
    setDocumentAction(action);
    setActionError(false);
    try {
      const artifact = await finalizationService.completionArtifactDownload(
        result.completionAccessToken,
        "SIGNED_PDF",
        action === "download",
      );
      const link = document.createElement("a");
      link.href = artifact.url;
      if (action === "download") link.download = artifact.filename;
      else link.target = "_blank";
      link.rel = "noreferrer";
      document.body.append(link);
      link.click();
      link.remove();
    } catch {
      setActionError(true);
    } finally { setDocumentAction(null); }
  };
  const progress = completion.data?.progressPercent ?? 0;
  const stageIndex = ["QUEUED", "REVISION_VALIDATED", "ASSETS_LOADED", "SIGNED_PDF_RENDERED",
    "CERTIFICATE_RENDERED", "ARTIFACTS_UPLOADED", "ARTIFACTS_VERIFIED", "PUBLISHED"]
    .indexOf(completion.data?.processingStage ?? "QUEUED");
  const stages = [
    ["REVISION_VALIDATED", "Revision checked"],
    ["ASSETS_LOADED", "Evidence loaded"],
    ["SIGNED_PDF_RENDERED", "Signed document generated"],
    ["CERTIFICATE_RENDERED", "Audit certificate generated"],
    ["ARTIFACTS_UPLOADED", "Documents uploaded"],
    ["ARTIFACTS_VERIFIED", "Storage verified"],
    ["PUBLISHED", "Documents published"],
  ] as const;
  return <SigningMessage title={ready ? "Your document is ready!" : context.permissions.canApprove ? "Approval recorded" : "Signature submitted"} description={context.title}>
    <div className="mt-4 flex items-start gap-3 rounded-lg bg-accent p-3">
      <CheckCircle2 className="shrink-0 text-success" size={22} />
      <div><p className="text-sm font-semibold">{context.recipient.name}</p>
        <time dateTime={result.completedAt} className="text-xs text-muted-foreground">{new Date(result.completedAt).toLocaleString()}</time></div>
    </div>
    <div className="mt-4 flex items-center gap-3 rounded-xl border bg-card p-3">
      {finalizing && !failed && !completion.isError && <CircularProgress label="Preparing completed documents" className="text-primary" />}
      {ready && <CheckCircle2 size={18} className="shrink-0 text-success" aria-hidden />}
      <p className="text-sm leading-6" role="status">
        {ready ? "Your signed document and audit certificate are ready."
          : failed ? "Your signature is saved, but document preparation needs attention. The sender can retry finalization."
          : completion.isError ? "We couldn’t check the document status. Try checking again."
          : result.status === "AWAITING_OTHER_RECIPIENTS" ? "Your signing was successfully submitted. The document is waiting for the remaining recipients."
          : finalizing ? completion.data?.processingMessage ?? "Your completed documents are being prepared."
          : "Your response has been recorded."}
      </p>
    </div>
    {result.status === "AWAITING_OTHER_RECIPIENTS" && completion.data && (
      <p className="mt-3 text-sm text-muted-foreground">
        {completion.data.completedRecipientCount} of {completion.data.requiredRecipientCount} required recipients have completed signing.
        The final document will be available after everyone finishes.
      </p>
    )}
    {finalizing && !failed && !completion.isError && (
      <section className="mt-5 rounded-2xl border bg-card p-4 sm:p-5" aria-label="Document generation progress">
        <div className="flex items-center gap-4">
          <div
            role="progressbar"
            aria-label="Completed document generation"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            className="grid size-24 shrink-0 place-items-center rounded-full p-2 transition-[background] motion-reduce:transition-none"
            style={{ background: `conic-gradient(var(--primary) ${progress * 3.6}deg, var(--muted) 0deg)` }}
          >
            <div className="grid size-full place-items-center rounded-full bg-card text-xl font-semibold tabular-nums">{progress}%</div>
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold">Preparing your completed document</h2>
            <p className="mt-1 text-sm leading-5 text-muted-foreground">
              Your signature has been securely submitted. We are preparing the completed document and audit certificate.
            </p>
          </div>
        </div>
        <LinearProgress value={progress} label="Completed document generation" className="mt-4" />
        <p className="mt-2 text-sm text-muted-foreground" aria-live="polite">
          {completion.data?.processingMessage ?? "Finalization is queued."}
          {completion.data?.attemptCount ? ` · Attempt ${completion.data.attemptCount}` : ""}
        </p>
        <ul className="mt-3 grid gap-2 text-xs text-muted-foreground sm:grid-cols-2">
          {stages.map(([stage, label]) => {
            const stagePosition = ["QUEUED", "REVISION_VALIDATED", "ASSETS_LOADED", "SIGNED_PDF_RENDERED",
              "CERTIFICATE_RENDERED", "ARTIFACTS_UPLOADED", "ARTIFACTS_VERIFIED", "PUBLISHED"].indexOf(stage);
            const complete = stagePosition <= stageIndex;
            return <li key={stage} className="flex items-center gap-2">
              <CheckCircle2 size={14} className={complete ? "text-success" : "text-muted-foreground/50"} aria-hidden />
              {label}
            </li>;
          })}
        </ul>
        <p className="mt-4 text-xs leading-5 text-muted-foreground">
          You may safely close this page. Document preparation continues in the background.
        </p>
      </section>
    )}
    {ready && <div className="mt-4 flex flex-wrap gap-2">
      <Button variant="outline" disabled={documentAction !== null} onClick={() => void openDocument("view")}>
        {documentAction === "view" ? <CircularProgress label="Opening signed document" /> : <Eye size={16} />}
        View signed document
      </Button>
      <Button disabled={documentAction !== null} onClick={() => void openDocument("download")}>
        {documentAction === "download" ? <CircularProgress label="Preparing signed PDF download" /> : <ArrowDownToLine size={16} />}
        Download signed PDF
      </Button>
    </div>}
    {actionError && <p role="alert" className="mt-3 text-sm text-destructive">The document couldn’t be opened. Try again.</p>}
    {finalizing && result.completionAccessToken && <Button className="mt-3" size="sm" variant="outline" disabled={completion.isFetching} onClick={() => void completion.refetch()}>Check document status</Button>}
    {failed && result.completionAccessToken && <Button className="mt-3" size="sm" variant="outline" disabled={completion.isFetching} onClick={() => void completion.refetch()}>Check status</Button>}
  </SigningMessage>;
}
