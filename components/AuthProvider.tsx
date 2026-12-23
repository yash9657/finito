import type { ComponentProps } from "react";
import { ClerkProvider } from "@clerk/nextjs";

type ClerkProps = ComponentProps<typeof ClerkProvider>;

/**
 * The light tokens from globals.css, by value. Clerk's buttons declare their own `--accent` and
 * `--border`, so passing `var(--accent)` makes a variable that refers to itself and paints nothing.
 */
const color = {
  paper: "#ffffff",
  ink: "#082a2c",
  muted: "#4b6263",
  border: "#c5d6d5",
  hover: "#e8f3f2",
  accent: "#006b6e",
  accentStrong: "#00474b",
  warning: "#9a4200",
  error: "#b3201a",
};

const focusRing = {
  "&:focus-visible": { outline: `2px solid ${color.accent}`, outlineOffset: "2px" },
};

/** Clerk draws control borders as faint shadows on `[data-variant]`; replace them with a real one. */
const outlined = {
  minHeight: "48px",
  "&, &[data-variant]": {
    border: `1px solid ${color.muted}`,
    boxShadow: "none",
  },
  "&[data-variant]:hover": { borderColor: color.accent, boxShadow: "none" },
  '&[data-variant][aria-invalid="true"]': { borderColor: color.error },
  ...focusRing,
};

const link = { color: color.accent, fontWeight: 600, textDecoration: "underline", ...focusRing };

const appearance: ClerkProps["appearance"] = {
  variables: {
    colorPrimary: color.accent,
    colorPrimaryForeground: color.paper,
    colorBackground: color.paper,
    colorForeground: color.ink,
    colorMutedForeground: color.muted,
    colorNeutral: color.ink,
    colorInput: color.paper,
    colorInputForeground: color.ink,
    colorRing: color.accent,
    colorDanger: color.error,
    colorWarning: color.warning,
    colorSuccess: color.accent,
    fontFamily: "var(--font-sans)",
    fontFamilyButtons: "var(--font-sans)",
    fontSize: "0.9375rem",
    borderRadius: "10px",
  },
  elements: {
    headerTitle: {
      fontSize: "1.875rem",
      lineHeight: 1.1,
      fontWeight: 700,
      letterSpacing: "-0.03em",
    },
    headerSubtitle: { fontSize: "1rem" },
    socialButtonsBlockButton: {
      ...outlined,
      "&:hover": { backgroundColor: color.hover },
    },
    socialButtonsBlockButtonText: { fontSize: "1rem", color: color.ink },
    alternativeMethodsBlockButton: { ...outlined, color: color.ink },
    dividerLine: { backgroundColor: color.border },
    formFieldLabel: { fontWeight: 600 },
    // The padding makes a 44px target; the margin keeps the label row at its own height.
    formFieldAction: { ...link, padding: "13px 0", margin: "-13px 0" },
    formFieldInput: {
      ...outlined,
      fontSize: "1rem",
      maxHeight: "none",
    },
    formFieldInputShowPasswordButton: {
      minWidth: "44px",
      minHeight: "44px",
      color: color.muted,
      ...focusRing,
    },
    formButtonPrimary: {
      minHeight: "48px",
      fontSize: "1rem",
      fontWeight: 700,
      "&, &[data-variant][data-color]": { boxShadow: "none" },
      "&[data-variant]::after": { display: "none" },
      "&:hover": { backgroundColor: color.accentStrong },
      ...focusRing,
    },
    otpCodeFieldInput: {
      ...outlined,
      fontSize: "1.25rem",
      fontFamily: "var(--font-mono)",
    },
    formResendCodeLink: { ...link, minHeight: "44px" },
    identityPreview: { justifyContent: "flex-start", marginInline: 0 },
    identityPreviewEditButton: { minWidth: "44px", minHeight: "44px", color: color.accent, ...focusRing },
    footerActionLink: { ...link, padding: "12px 4px" },
    buttonArrowIcon: { display: "none" },
    footerAction: { alignItems: "center" },
    backLink: link,
    // Long unbroken text, such as a URL in a Clerk error, must wrap inside the sheet.
    alert: { minWidth: 0 },
    alertTextContainer: { minWidth: 0 },
    alertText: { overflowWrap: "anywhere" },
  },
};

const localization: ClerkProps["localization"] = {
  signIn: {
    start: {
      title: "Sign in to FinFlow",
      subtitle: "Use the account you signed up with.",
    },
  },
  signUp: {
    start: {
      title: "Create your FinFlow account",
      subtitle: "You will need access to your email to finish.",
    },
  },
};

/**
 * Clerk for the signed-in app and the sign-in/sign-up pages. Kept off the root layout so the
 * marketing page stays static and the build needs no Clerk keys.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider
      signInUrl="/login"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/dashboard"
      signUpFallbackRedirectUrl="/dashboard"
      appearance={appearance}
      localization={localization}
    >
      {children}
    </ClerkProvider>
  );
}
