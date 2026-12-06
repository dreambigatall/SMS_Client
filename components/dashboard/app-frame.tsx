"use client";

import { CalendarOutlined, MenuOutlined } from "@ant-design/icons";
import { PHONE_QUERY, TABLET_QUERY, useMediaQuery } from "@/components/ui/use-media-query";
import type { SessionUser } from "@/lib/session-user";
import {
  Drawer,
  DrawerBackdrop,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
} from "@ui-sdk/react/drawer";
import { useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { buildNav, findActive } from "./nav-config";
import { ShellSidebar } from "./shell-sidebar";
import "./shell.css";

const COLLAPSED_STORAGE_KEY = "school-mgmt:sidebarCollapsed";
const COLLAPSED_EVENT = "school-mgmt:sidebar-collapsed";

// The person's collapse choice, read so server HTML (expanded) and the first client render match.
function subscribeCollapsed(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(COLLAPSED_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(COLLAPSED_EVENT, onChange);
  };
}
const readCollapsed = () => localStorage.getItem(COLLAPSED_STORAGE_KEY) === "1";
const serverCollapsed = () => false;

const today = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

export type AppFrameProps = {
  user: SessionUser | null;
  pathname: string | null;
  onSignOut: () => void;
  children: ReactNode;
};

/** The signed-in layout: sidebar (or icon rail, or drawer on a phone), top bar and work area. */
export function AppFrame({ user, pathname, onSignOut, children }: AppFrameProps) {
  const collapsedPref = useSyncExternalStore(subscribeCollapsed, readCollapsed, serverCollapsed);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Breakpoints follow DESIGN.md: phone = drawer behind a menu button,
  // tablet = icon rail, laptop and up = full sidebar (collapsible).
  const isPhone = useMediaQuery(PHONE_QUERY);
  const isTablet = useMediaQuery(TABLET_QUERY);
  const rail = !isPhone && (isTablet || collapsedPref);

  const sections = useMemo(() => buildNav(user), [user]);
  const active = useMemo(() => findActive(sections, pathname), [sections, pathname]);

  const [drawerFor, setDrawerFor] = useState(pathname);
  if (pathname !== drawerFor) {
    // A link in the drawer was followed: put the drawer away.
    setDrawerFor(pathname);
    setDrawerOpen(false);
  }

  const toggleRail = () => {
    localStorage.setItem(COLLAPSED_STORAGE_KEY, collapsedPref ? "0" : "1");
    window.dispatchEvent(new Event(COLLAPSED_EVENT));
  };

  const sidebar = (inDrawer: boolean) => (
    <ShellSidebar
      user={user}
      sections={sections}
      activeKey={active.item?.key}
      rail={inDrawer ? false : rail}
      onToggleRail={inDrawer || isTablet ? undefined : toggleRail}
      onSignOut={onSignOut}
    />
  );

  return (
    <div className="app-shell">
      <a className="app-skip-link" href="#content">
        Skip to content
      </a>
      <div className="app-frame" data-rail={rail ? "" : undefined}>
        {!isPhone && <aside className="app-aside no-print">{sidebar(false)}</aside>}

        <div className="app-main">
          <header className="app-topbar no-print">
            <div className="app-topbar-start">
              {isPhone && (
                <Drawer side="left" open={drawerOpen} onOpenChange={setDrawerOpen}>
                  <DrawerTrigger className="app-menu-button">
                    <MenuOutlined aria-hidden="true" />
                    Menu
                  </DrawerTrigger>
                  <DrawerBackdrop className="app-drawer-backdrop" />
                  <DrawerContent className="app-drawer">
                    <DrawerTitle className="sr-only">Menu</DrawerTitle>
                    {sidebar(true)}
                  </DrawerContent>
                </Drawer>
              )}
              <nav aria-label="Breadcrumb" className="app-breadcrumb">
                <ol>
                  {active.section?.label && <li className="app-breadcrumb-section">{active.section.label}</li>}
                  <li aria-current="page">{active.item?.label ?? "Dashboard"}</li>
                </ol>
              </nav>
            </div>
            <p className="app-date">
              <CalendarOutlined aria-hidden="true" />
              {today.format(new Date())}
            </p>
          </header>

          <main id="content" tabIndex={-1} className="app-workspace">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
