import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BucketListProvider } from "../store/BucketListContext";
import { AuthMenu } from "./AuthMenu";

function renderMenu() {
  return render(
    <BucketListProvider>
      <AuthMenu />
    </BucketListProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe("AuthMenu", () => {
  it("renders nothing and makes no request in local development", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { container } = renderMenu();

    expect(container).toBeEmptyDOMElement();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows the signed-in account and a sign-out link on Static Web Apps", async () => {
    vi.stubEnv("PROD", true);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          clientPrincipal: {
            identityProvider: "aad",
            userDetails: "me@example.com",
            userRoles: ["anonymous", "authenticated", "owner"],
          },
        }),
      }),
    );
    renderMenu();

    expect(await screen.findByText("me@example.com")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign out" })).toHaveAttribute(
      "href",
      "/.auth/logout?post_logout_redirect_uri=/auth/login.html",
    );
  });

  it("stays hidden when there is no Static Web Apps session", async () => {
    vi.stubEnv("PROD", true);
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ clientPrincipal: null }) });
    vi.stubGlobal("fetch", fetchMock);
    const { container } = renderMenu();

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/.auth/me", expect.any(Object)));
    expect(container).toBeEmptyDOMElement();
  });
});
