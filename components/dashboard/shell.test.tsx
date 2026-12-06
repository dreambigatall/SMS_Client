import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { AppFrame } from "./app-frame";
import { SAMPLE_PARENT, SAMPLE_STAFF, SAMPLE_STUDENT } from "./sample-users";

vi.mock("next/link", () => ({
  default: ({ href, ...props }: ComponentProps<"a"> & { href: string }) => <a href={href} {...props} />,
}));

const router = { replace: vi.fn(), push: vi.fn() };
let pathname = "/dashboard/academics/attendance";
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => pathname,
}));

const session = vi.hoisted(() => ({
  token: null as string | null,
  user: null as unknown,
  getCurrentUser: vi.fn(),
  logout: vi.fn(),
  clearFullAuth: vi.fn(),
}));
vi.mock("@/store/uistate/auth-session", () => ({ getAccessToken: () => session.token }));
vi.mock("@/store/uistate/user-session", () => ({ getSessionUser: () => session.user }));
vi.mock("@/store/uistate/onboarding-session", () => ({ getOnboarding: () => null }));
vi.mock("@/store/uistate/auth-logout", () => ({ clearFullAuth: session.clearFullAuth }));
vi.mock("@/store/serverstate/server/auth/mutation", () => ({
  getCurrentUser: session.getCurrentUser,
  logout: session.logout,
}));

/** Pretends the window is a given size for the shell's media queries. */
function setViewport(kind: "desktop" | "tablet" | "phone") {
  window.matchMedia = ((query: string) => ({
    matches:
      (kind === "phone" && query.includes("max-width: 767px")) ||
      (kind === "tablet" && query.includes("min-width: 768px")),
    media: query,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
}

function renderFrame(props: Partial<ComponentProps<typeof AppFrame>> = {}) {
  const onSignOut = vi.fn();
  render(
    <AppFrame user={SAMPLE_STAFF} pathname="/dashboard/academics/attendance" onSignOut={onSignOut} {...props}>
      <p>Page content</p>
    </AppFrame>,
  );
  return { onSignOut };
}

beforeEach(() => {
  localStorage.clear();
  setViewport("desktop");
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("full sidebar", () => {
  test("lists links under their headings and marks the current page", () => {
    renderFrame();
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).getByRole("list", { name: "Overview" })).toBeInTheDocument();
    expect(within(nav).getByRole("list", { name: "Academics" })).toBeInTheDocument();
    const current = within(nav).getByRole("link", { name: "Attendance" });
    expect(current).toHaveAttribute("aria-current", "page");
    expect(current).toHaveAttribute("href", "/dashboard/academics/attendance");
    expect(within(nav).getByRole("link", { name: "Dashboard" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("main")).toHaveTextContent("Page content");
  });

  test("the group holding the current page starts open; others open when pressed", async () => {
    const user = userEvent.setup();
    renderFrame();
    expect(screen.getByRole("button", { name: "Teaching" })).toHaveAttribute("aria-expanded", "true");
    const people = screen.getByRole("button", { name: "People" });
    expect(people).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "Students" })).not.toBeInTheDocument();
    await user.click(people);
    expect(people).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Students" })).toHaveAttribute("href", "/dashboard/students");
    await user.click(people);
    expect(people).toHaveAttribute("aria-expanded", "false");
  });

  test("the breadcrumb names the section and the page", () => {
    renderFrame();
    const crumbs = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(crumbs).getByText("Teaching")).toBeInTheDocument();
    expect(within(crumbs).getByText("Attendance")).toHaveAttribute("aria-current", "page");
  });

  test("the account menu links to settings and signs out", async () => {
    const user = userEvent.setup();
    const { onSignOut } = renderFrame();
    await user.click(screen.getByRole("button", { name: /Hana Bekele/ }));
    const menu = await screen.findByRole("menu");
    expect(within(menu).getByRole("menuitem", { name: "Settings" })).toHaveAttribute("href", "/dashboard/settings");
    expect(within(menu).getByRole("menuitem", { name: "Password & sessions" })).toHaveAttribute(
      "href",
      "/dashboard/account/password",
    );
    await user.click(within(menu).getByRole("menuitem", { name: "Sign out" }));
    expect(onSignOut).toHaveBeenCalledOnce();
  });

  test("a student sees only their own pages, and the brand goes to their home", () => {
    renderFrame({ user: SAMPLE_STUDENT, pathname: "/dashboard/student/exams" });
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).getAllByRole("link").map((link) => link.textContent)).toEqual(["My dashboard", "My exams"]);
    expect(screen.getByRole("link", { name: "SchoolHub home" })).toHaveAttribute("href", "/dashboard/student");
  });
});

describe("icon rail", () => {
  test("collapsing keeps every link, named by its tooltip, and remembers the choice", async () => {
    const user = userEvent.setup();
    renderFrame();
    await user.click(screen.getByRole("button", { name: "Collapse menu" }));
    expect(localStorage.getItem("school-mgmt:sidebarCollapsed")).toBe("1");
    const nav = screen.getByRole("navigation", { name: "Main" });
    const dashboard = within(nav).getByRole("link", { name: "Dashboard" });
    expect(dashboard).not.toHaveTextContent("Dashboard");
    expect(within(nav).queryByRole("list", { name: "Overview" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Expand menu" }));
    expect(localStorage.getItem("school-mgmt:sidebarCollapsed")).toBe("0");
    expect(within(nav).getByRole("list", { name: "Overview" })).toBeInTheDocument();
  });

  test("a group opens its links in a menu beside the rail", async () => {
    const user = userEvent.setup();
    localStorage.setItem("school-mgmt:sidebarCollapsed", "1");
    renderFrame();
    await user.click(screen.getByRole("button", { name: "Exams & results" }));
    const menu = await screen.findByRole("menu");
    expect(within(menu).getByRole("menuitem", { name: "Online exams" })).toHaveAttribute(
      "href",
      "/dashboard/academics/online-exams",
    );
  });

  test("a tablet always gets the rail, without the expand button", () => {
    setViewport("tablet");
    renderFrame({ user: SAMPLE_PARENT, pathname: "/dashboard/parent/report-cards" });
    expect(screen.getByRole("link", { name: "Report cards" })).toHaveAttribute("aria-current", "page");
    expect(screen.queryByRole("button", { name: /menu$/ })).not.toBeInTheDocument();
  });
});

describe("phone", () => {
  test("the menu sits in a drawer behind the Menu button", async () => {
    setViewport("phone");
    const user = userEvent.setup();
    renderFrame();
    expect(screen.queryByRole("navigation", { name: "Main" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Menu" }));
    const drawer = await screen.findByRole("dialog", { name: "Menu" });
    expect(within(drawer).getByRole("link", { name: "Attendance" })).toHaveAttribute("aria-current", "page");
    expect(within(drawer).queryByRole("button", { name: "Collapse menu" })).not.toBeInTheDocument();
  });
});

describe("DashboardShell session checks", () => {
  test("without a session it sends the person to sign in, coming back here after", async () => {
    const { DashboardShell } = await import("./dashboard-shell");
    session.token = null;
    session.user = null;
    pathname = "/dashboard/academics/attendance";
    render(<DashboardShell>Secret</DashboardShell>);
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith("/login?next=%2Fdashboard%2Facademics%2Fattendance"),
    );
    expect(screen.queryByText("Secret")).not.toBeInTheDocument();
  });

  test("with a session it shows the frame, and Sign out signs out and goes to the login page", async () => {
    const { DashboardShell } = await import("./dashboard-shell");
    session.token = "token";
    session.user = SAMPLE_STAFF;
    session.getCurrentUser.mockResolvedValue(SAMPLE_STAFF);
    session.logout.mockResolvedValue(undefined);
    pathname = "/dashboard/students";
    const user = userEvent.setup();
    render(<DashboardShell>Students page</DashboardShell>);
    expect(await screen.findByRole("main")).toHaveTextContent("Students page");
    expect(screen.getByRole("link", { name: "Students" })).toHaveAttribute("aria-current", "page");
    await user.click(screen.getByRole("button", { name: /Hana Bekele/ }));
    await user.click(await screen.findByRole("menuitem", { name: "Sign out" }));
    expect(session.logout).toHaveBeenCalledOnce();
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/login"));
  });
});
