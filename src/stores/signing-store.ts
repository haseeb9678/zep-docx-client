import { create } from "zustand";

interface SigningState {
  credential: string | null;
  revisionId: string | null;
  revisionRecipientId: string | null;
  setExchange: (input: {
    signingCredential: string;
    revisionId: string;
    revisionRecipientId: string;
  }) => void;
  clear: () => void;
}

export const useSigningStore = create<SigningState>((set) => ({
  credential: null,
  revisionId: null,
  revisionRecipientId: null,
  setExchange: (input) => set({
    credential: input.signingCredential,
    revisionId: input.revisionId,
    revisionRecipientId: input.revisionRecipientId,
  }),
  clear: () => set({
    credential: null,
    revisionId: null,
    revisionRecipientId: null,
  }),
}));
