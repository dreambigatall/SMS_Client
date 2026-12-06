"use client";

import {
  LockOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SettingOutlined,
} from "@ant-design/icons";
import { Button } from "@/components/ui";
import { BRAND_NAME } from "@/lib/constants";
import type { SessionUser } from "@/lib/session-user";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import { Separator } from "@ui-sdk/react/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/react/tooltip";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { ACCOUNT_ITEMS, type NavItem, type NavSection } from "./nav-config";

const ACCOUNT_ICONS: Record<string, React.ReactNode> = {
  "/dashboard/settings": <SettingOutlined />,
  "/dashboard/account/password": <LockOutlined />,
};

/** Ant Design icons label themselves ("check-square"); next to text that would garble the name. */
function Icon({ children }: { children: React.ReactNode }) {
  return (
    <span className="app-icon" aria-hidden="true">
      {children}
    </span>
  );
}

function GraduationCapIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 3L2 8.5L12 14L22 8.5L12 3Z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
      <path
        d="M5 11.5V16.5C5 16.5 8 19 12 19C16 19 19 16.5 19 16.5V11.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M22 8.5V14" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

export function initials(user: SessionUser | null): string {
  const first = user?.firstName?.trim()?.[0] ?? "";
  const last = user?.lastName?.trim()?.[0] ?? "";
  return (first + last).toUpperCase() || "?";
}

/** The role people recognise, e.g. "Principal", rather than "STAFF". */
export function roleLabel(user: SessionUser | null): string {
  if (user?.profileType === "STUDENT") return "Student";
  if (user?.profileType === "PARENT") return "Parent";
  const names = (user?.roles ?? []).map((r) => r.name).filter(Boolean);
  if (!names.length) return "Staff";
  return names.length > 1 ? `${names[0]} +${names.length - 1}` : names[0]!;
}

export function displayName(user: SessionUser | null): string {
  return [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Account";
}

/** A group with a label and more than one link opens and closes; others show their links. */
function isGroup(section: NavSection) {
  return Boolean(section.label) && section.items.length > 1;
}

type Block = { heading?: string; sections: NavSection[] };

/** Consecutive sections that share a heading sit under it together. */
function toBlocks(sections: NavSection[]): Block[] {
  const blocks: Block[] = [];
  for (const section of sections) {
    const last = blocks.at(-1);
    if (last && last.heading === section.heading) last.sections.push(section);
    else blocks.push({ heading: section.heading, sections: [section] });
  }
  return blocks;
}

function NavLink({ item, activeKey, rail }: { item: NavItem; activeKey?: string; rail: boolean }) {
  const current = item.key === activeKey;
  const props = {
    href: item.key,
    className: "app-nav-link",
    "aria-current": current ? ("page" as const) : undefined,
  };
  if (!rail) {
    return (
      <Link {...props}>
        <Icon>{item.icon}</Icon>
        <span className="app-nav-label">{item.label}</span>
      </Link>
    );
  }
  return (
    <Tooltip type="label">
      <TooltipTrigger render={<Link {...props} />}>
        <Icon>{item.icon}</Icon>
      </TooltipTrigger>
      <TooltipContent side="right" className="app-tooltip">
        {item.label}
      </TooltipContent>
    </Tooltip>
  );
}

function NavGroup({
  section,
  activeKey,
  open,
  onOpenChange,
}: {
  section: NavSection;
  activeKey?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const holdsCurrent = section.items.some((item) => item.key === activeKey);
  return (
    <Collapsible open={open} onOpenChange={onOpenChange}>
      <CollapsibleTrigger className="app-nav-link app-nav-group" data-current={holdsCurrent ? "" : undefined}>
        <Icon>{section.icon}</Icon>
        <span className="app-nav-label">{section.label}</span>
      </CollapsibleTrigger>
      <CollapsiblePanel className="app-nav-sub">
        <ul>
          {section.items.map((item) => (
            <li key={item.key}>
              <NavLink item={item} activeKey={activeKey} rail={false} />
            </li>
          ))}
        </ul>
      </CollapsiblePanel>
    </Collapsible>
  );
}

/** On the icon rail a group opens its links in a menu beside it. */
function RailGroup({ section, activeKey }: { section: NavSection; activeKey?: string }) {
  const holdsCurrent = section.items.some((item) => item.key === activeKey);
  return (
    <Menu>
      <MenuTrigger
        className="app-nav-link app-nav-group"
        aria-label={section.label}
        data-current={holdsCurrent ? "" : undefined}
      >
        <Icon>{section.icon}</Icon>
      </MenuTrigger>
      <MenuContent side="right" align="start" sideOffset={8} className="app-menu">
        <MenuGroup>
          <MenuGroupLabel className="app-menu-label">{section.label}</MenuGroupLabel>
          {section.items.map((item) => (
            <MenuItem
              key={item.key}
              className="app-menu-item"
              render={<Link href={item.key} aria-current={item.key === activeKey ? "page" : undefined} />}
            >
              <Icon>{item.icon}</Icon>
              {item.label}
            </MenuItem>
          ))}
        </MenuGroup>
      </MenuContent>
    </Menu>
  );
}

function AccountMenu({
  user,
  rail,
  activeKey,
  onSignOut,
}: {
  user: SessionUser | null;
  rail: boolean;
  activeKey?: string;
  onSignOut: () => void;
}) {
  const name = displayName(user);
  return (
    <Menu>
      <MenuTrigger className="app-account" aria-label={rail ? `Account: ${name}` : undefined}>
        <span className="app-avatar" aria-hidden="true">
          {initials(user)}
        </span>
        {!rail && (
          <span className="app-account-text">
            <span className="app-account-name">{name}</span>
            <span className="app-account-role">{roleLabel(user)}</span>
          </span>
        )}
      </MenuTrigger>
      <MenuContent side={rail ? "right" : "top"} align={rail ? "end" : "start"} sideOffset={8} className="app-menu">
        <MenuGroup>
          <MenuGroupLabel className="app-menu-who">
            <strong>{name}</strong>
            <span>{user?.email ?? roleLabel(user)}</span>
          </MenuGroupLabel>
          {ACCOUNT_ITEMS.map((item) => (
            <MenuItem
              key={item.key}
              className="app-menu-item"
              render={<Link href={item.key} aria-current={item.key === activeKey ? "page" : undefined} />}
            >
              <Icon>{ACCOUNT_ICONS[item.key]}</Icon>
              {item.label}
            </MenuItem>
          ))}
        </MenuGroup>
        <MenuSeparator />
        <MenuItem className="app-menu-item" destructive onSelect={onSignOut}>
          <Icon>
            <LogoutOutlined />
          </Icon>
          Sign out
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}

export type ShellSidebarProps = {
  user: SessionUser | null;
  sections: NavSection[];
  activeKey?: string;
  /** Icons only, for tablets or when the person collapses the menu. */
  rail: boolean;
  /** Shows the collapse/expand button (not on tablets, where the rail is fixed, nor in the phone drawer). */
  onToggleRail?: () => void;
  onSignOut: () => void;
};

export function ShellSidebar({ user, sections, activeKey, rail, onToggleRail, onSignOut }: ShellSidebarProps) {
  const home = user?.profileType === "STUDENT" ? "/dashboard/student" : "/dashboard";
  const headingId = useId();
  const navRef = useRef<HTMLElement>(null);

  // Groups the person opened stay open; the group holding the current page opens itself.
  const activeGroup = sections.find((s) => isGroup(s) && s.items.some((i) => i.key === activeKey))?.key;
  const [openGroups, setOpenGroups] = useState<string[]>(() => (activeGroup ? [activeGroup] : []));
  const [openedFor, setOpenedFor] = useState(activeGroup);
  if (activeGroup !== openedFor) {
    setOpenedFor(activeGroup);
    if (activeGroup && !openGroups.includes(activeGroup)) setOpenGroups([...openGroups, activeGroup]);
  }

  // Keep the current page's link in view when the menu is taller than the screen.
  useEffect(() => {
    navRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest" });
  }, [activeKey, rail]);

  return (
    <div className="app-sidebar" data-rail={rail ? "" : undefined}>
      <Link href={home} className="app-brand" aria-label={`${BRAND_NAME} home`}>
        <span className="app-brand-mark">
          <GraduationCapIcon />
        </span>
        {!rail && (
          <span className="app-brand-text">
            <span className="app-brand-name">{BRAND_NAME}</span>
            <span className="app-brand-school">
              {user?.schoolCode ? `School ${user.schoolCode}` : "School workspace"}
            </span>
          </span>
        )}
      </Link>

      <nav ref={navRef} className="app-nav" aria-label="Main">
        {toBlocks(sections).map((block, index) => {
          const id = `${headingId}-${index}`;
          return (
            <div key={block.heading ?? index} className="app-nav-block">
              {rail
                ? index > 0 && <Separator className="app-nav-separator" />
                : block.heading && (
                    <p id={id} className="app-nav-heading">
                      {block.heading}
                    </p>
                  )}
              <ul aria-labelledby={!rail && block.heading ? id : undefined}>
                {block.sections.flatMap((section) =>
                  isGroup(section)
                    ? [
                        <li key={section.key}>
                          {rail ? (
                            <RailGroup section={section} activeKey={activeKey} />
                          ) : (
                            <NavGroup
                              section={section}
                              activeKey={activeKey}
                              open={openGroups.includes(section.key)}
                              onOpenChange={(open) =>
                                setOpenGroups((keys) =>
                                  open ? [...keys, section.key] : keys.filter((k) => k !== section.key),
                                )
                              }
                            />
                          )}
                        </li>,
                      ]
                    : section.items.map((item) => (
                        <li key={item.key}>
                          <NavLink item={item} activeKey={activeKey} rail={rail} />
                        </li>
                      )),
                )}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="app-sidebar-foot">
        <AccountMenu user={user} rail={rail} activeKey={activeKey} onSignOut={onSignOut} />
        {onToggleRail &&
          (rail ? (
            <Tooltip type="label">
              <TooltipTrigger render={<Button variant="quiet" className="app-collapse" onClick={onToggleRail} />}>
                <Icon>
                  <MenuUnfoldOutlined />
                </Icon>
              </TooltipTrigger>
              <TooltipContent side="right" className="app-tooltip">
                Expand menu
              </TooltipContent>
            </Tooltip>
          ) : (
            <Button variant="quiet" className="app-collapse" onClick={onToggleRail}>
              <Icon>
                <MenuFoldOutlined />
              </Icon>
              Collapse menu
            </Button>
          ))}
      </div>
    </div>
  );
}
