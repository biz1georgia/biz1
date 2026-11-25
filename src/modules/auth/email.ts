interface PasswordResetEmailPayload {
  email: string;
  name: string;
  resetUrl: string;
}

/**
 * Self-contained email dispatch abstraction for password reset.
 * Plug in SMTP / Resend / Nodemailer here for production; in local development,
 * the reset URL is logged directly to the server console for zero-setup testing.
 */
export async function sendPasswordResetEmail(
  payload: PasswordResetEmailPayload
): Promise<void> {
  console.info(
    `[Auth][PasswordReset] To: ${payload.email} (${payload.name}) | Link: ${payload.resetUrl}`
  );
}
