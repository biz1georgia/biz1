import type { PermissionForScope } from "./permissions";

type RoleTemplate<Scope extends "tenant" | "business"> = {
  readonly key: string;
  readonly name: string;
  readonly permissions: readonly PermissionForScope<Scope>[];
};

export const DEFAULT_ROLE_TEMPLATES: {
  readonly tenant: {
    readonly manager: RoleTemplate<"tenant">;
  };
  readonly business: {
    readonly manager: RoleTemplate<"business">;
    readonly customer: RoleTemplate<"business">;
  };
};
