import { useState } from 'react';
import { Bell, Calendar, Check, ChevronRight, LogIn, LogOut, Menu, User } from 'lucide-react';
import { ADMIN_NAV_ITEMS } from './Sidebar';
import type { AdminSessionUser } from '../services/adminApi';
import type { AdminSectionId, NotificationItem } from '../types/admin';

interface TopNavProps {
  activeSection: AdminSectionId;
  onOpenMobileMenu: () => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  adminUser: AdminSessionUser | null;
  onOpenLogin: () => void;
  onLogout: () => void;
}

export function TopNav({
  activeSection,
  onOpenMobileMenu,
  notifications,
  onMarkAllRead,
  adminUser,
  onOpenLogin,
  onLogout,
}: TopNavProps) {
  const [notifOpen, setNotifOpen] = useState(false);

  const currentItem = ADMIN_NAV_ITEMS.find((i) => i.id === activeSection) ?? ADMIN_NAV_ITEMS[0];
  const unreadCount = notifications.filter((n) => !n.read).length;

  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <header className="sticky top-0 z-30 border-b border-[#D9C7AD]/70 bg-[#F8F5EF]/90 backdrop-blur-md">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Mobile Menu + Breadcrumb & Page Title */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D9C7AD] bg-white text-[#28231F] lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.12em] uppercase text-[#B08D57]">
              <span className="hidden whitespace-nowrap sm:inline">Diya Boutique</span>
              <ChevronRight className="hidden h-3 w-3 shrink-0 sm:inline" />
              <span className="truncate whitespace-nowrap text-[#722F43]">{currentItem.label}</span>
            </div>
            <h1 className="font-editorial truncate text-[26px] font-normal leading-tight text-[#28231F] sm:text-[34px] lg:text-[38px]">
              {currentItem.label}
            </h1>
          </div>
        </div>

        {/* Right: Date + Notifications + Admin Profile */}
        <div className="flex shrink-0 items-center gap-2.5 sm:gap-4">
          <div className="hidden items-center gap-1.5 rounded-full border border-[#D9C7AD] bg-[#E8DCC8]/40 px-3 py-1.5 text-xs text-[#28231F]/80 md:inline-flex">
            <Calendar className="h-3.5 w-3.5 text-[#B08D57]" />
            <span>{todayFormatted}</span>
          </div>

          {/* Notifications Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label={`Notifications (${unreadCount} unread)`}
              className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#D9C7AD] bg-white text-[#28231F] transition-colors hover:border-[#B08D57] hover:text-[#722F43]"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#722F43] px-1 text-[10px] font-semibold text-[#F8F5EF]">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setNotifOpen(false)}
                  aria-hidden="true"
                />
                <div className="absolute right-0 top-12 z-20 w-80 overflow-hidden rounded-2xl border border-[#D9C7AD] bg-[#F8F5EF] shadow-xl">
                  <div className="flex items-center justify-between border-b border-[#D9C7AD]/70 bg-[#E8DCC8]/45 px-4 py-3">
                    <span className="text-xs font-semibold tracking-[0.14em] uppercase text-[#28231F]">
                      Notifications (Demo)
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={onMarkAllRead}
                        className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[#722F43] hover:underline"
                      >
                        <Check className="h-3 w-3" />
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 divide-y divide-[#D9C7AD]/50 overflow-y-auto">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`px-4 py-3 text-xs ${n.read ? 'bg-transparent' : 'bg-white/75'}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold text-[#28231F]">{n.title}</p>
                          <span className="shrink-0 text-[10px] text-[#28231F]/50">{n.timeAgo}</span>
                        </div>
                        <p className="mt-1 text-[#28231F]/70">{n.detail}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Admin Profile & Auth Pill */}
          {adminUser ? (
            <div className="flex items-center gap-2 rounded-full border border-[#B08D57]/60 bg-white py-1 pl-1.5 pr-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#087A55] text-[#F8F5EF]">
                <User className="h-4 w-4" />
              </div>
              <div className="hidden text-left sm:block">
                <p className="text-xs font-semibold leading-tight text-[#28231F]">
                  {adminUser.fullName}
                </p>
                <p className="text-[10px] leading-tight uppercase text-[#087A55]">
                  {adminUser.roleName} · Connected
                </p>
              </div>
              <button
                type="button"
                onClick={onLogout}
                title="Sign out"
                aria-label="Sign out"
                className="ml-1 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[#D9C7AD] bg-[#F8F5EF] text-[#28231F] hover:border-[#722F43] hover:text-[#722F43]"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="flex cursor-pointer items-center gap-2 rounded-full border border-[#B08D57]/60 bg-white py-1 pl-1.5 pr-3 transition-colors hover:border-[#722F43]"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#722F43] text-[#F8F5EF]">
                <LogIn className="h-4 w-4" />
              </div>
              <div className="hidden text-left sm:block">
                <p className="text-xs font-semibold leading-tight text-[#28231F]">Admin Sign In</p>
                <p className="text-[10px] leading-tight text-[#B08D57]">Demo View · Local</p>
              </div>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
