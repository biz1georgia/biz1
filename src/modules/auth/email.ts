interface PasswordResetEmailPayload {
  email: string;
  name: string;
  resetUrl: string;
}

interface StaffInvitationEmailPayload {
  email: string;
  inviterName: string;
  targetLabel: string;
  roleName: string;
  inviteUrl: string;
}

/**
 * Self-contained email dispatch abstraction for auth & staff invites.
 * Plug in SMTP / Resend / Nodemailer here for production; in local development,
 * the links are logged directly to the server console for zero-setup testing.
 */
export async function sendPasswordResetEmail(
  payload: PasswordResetEmailPayload
): Promise<void> {
  console.info(
    `[Auth][PasswordReset] To: ${payload.email} (${payload.name}) | Link: ${payload.resetUrl}`
  );
}

export async function sendStaffInvitationEmail(
  payload: StaffInvitationEmailPayload
): Promise<void> {
  console.info(
    `[Auth][StaffInvite] To: ${payload.email} | Target: ${payload.targetLabel} | Role: ${payload.roleName} | InvitedBy: ${payload.inviterName} | Link: ${payload.inviteUrl}`
  );
}
