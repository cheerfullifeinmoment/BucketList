import { LogOut } from "lucide-react";
import { useStaticWebAuthUser } from "../hooks/useStaticWebAuth";
import { useI18n } from "../i18n/useI18n";

/**
 * Shows the signed-in account and a sign-out link when the app is hosted on
 * Azure Static Web Apps with built-in authentication. Renders nothing locally.
 */
export function AuthMenu() {
  const { t } = useI18n();
  const user = useStaticWebAuthUser();
  if (!user) return null;

  const label = user.userDetails ?? "Microsoft";
  const signedInLabel = t("auth.signedInAs", { name: label });

  return (
    <>
      <span className="hidden max-w-[12rem] truncate text-xs font-medium text-white/85 lg:inline" title={signedInLabel}>
        {label}
      </span>
      <a
        href="/.auth/logout?post_logout_redirect_uri=/auth/login.html"
        aria-label={t("auth.signOut")}
        title={signedInLabel}
        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
      </a>
    </>
  );
}
