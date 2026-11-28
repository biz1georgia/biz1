export const DEFAULT_ROLE_TEMPLATES = {
  tenant: {
    manager: {
      key: "manager",
      name: "Manager",
      permissions: ["business:read", "business:update"],
    },
  },
  business: {
    manager: {
      key: "manager",
      name: "Manager",
      permissions: ["website:read", "website:update", "user:read"],
    },
  },
};
