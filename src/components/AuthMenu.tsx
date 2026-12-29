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
      <span className="hidden max-w-[12rem] truncate text-xs font-medium text-ink-soft lg:inline" title={signedInLabel}>
        {label}
      </span>
      <a
        href="/.auth/logout?post_logout_redirect_uri=/auth/login.html"
        aria-label={t("auth.signOut")}
        title={signedInLabel}
        className="icon-button"
      >
        <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
      </a>
    </>
  );
}
