export { auth, isGoogleOAuthConfigured, type AuthSession, type AuthUser } from "./auth";
export {
  getCurrentSession,
  getPostAuthRedirectPath,
  requireAuth,
  requireOnboardedUser,
  requireUserType,
} from "./guards";
export {
  DEFAULT_ROLE_BY_USER_TYPE,
  HOME_PATH_BY_USER_TYPE,
  SELECTABLE_USER_TYPES,
  USER_ROLES,
  USER_TYPES,
  hasDashboardAccess,
  isPlatformAdminEmail,
  type SelectableUserType,
  type UserRole,
  type UserType,
} from "./roles";
export {
  completeOnboardingSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
  updateProfileSchema,
  type CompleteOnboardingInput,
  type ForgotPasswordInput,
  type ResetPasswordInput,
  type SignInInput,
  type SignUpInput,
  type UpdateProfileInput,
} from "./schemas";
