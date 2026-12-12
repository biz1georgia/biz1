import { create } from "zustand";
import type { StaffScope } from "@/modules/access/staff-types";

export interface StaffDialogDraft {
  returnPath: string;
  method: "direct" | "invite";
  scope: StaffScope;
  businessId: string;
  businessScope: "all" | "selected";
  selectedBusinessIds: string[];
  name: string;
  email: string;
  tempPassword: string;
  createdRoleId: string | null;
  readyToReopen: boolean;
}

interface StaffDraftState {
  draft: StaffDialogDraft | null;
  saveDraft: (draft: Omit<StaffDialogDraft, "createdRoleId" | "readyToReopen">) => void;
  markRoleCreated: (roleId: string) => void;
  clearDraft: () => void;
}

export const useStaffDraftStore = create<StaffDraftState>((set) => ({
  draft: null,
  saveDraft: (draft) =>
    set({
      draft: {
        ...draft,
        createdRoleId: null,
        readyToReopen: false,
      },
    }),
  markRoleCreated: (roleId) =>
    set((state) =>
      state.draft
        ? {
            draft: {
              ...state.draft,
              createdRoleId: roleId,
              readyToReopen: true,
            },
          }
        : state
    ),
  clearDraft: () => set({ draft: null }),
}));
