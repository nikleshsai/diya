import {
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  LayoutDashboard,
  Palette,
  ReceiptIndianRupee,
  Settings,
  ShoppingBag,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type { AdminSectionId } from '../types/admin';

export const ADMIN_NAV_ITEMS: Array<{
  id: AdminSectionId;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: string;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'inventory', label: 'Aari Design Inventory', icon: Sparkles },
  { id: 'colors', label: 'Colour Management', icon: Palette },
  { id: 'collections', label: 'Collections', icon: FolderKanban },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'production', label: 'Production Management', icon: CalendarClock },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'billing', label: 'Billing & TallyPrime', icon: ReceiptIndianRupee },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface SidebarProps {
  activeSection: AdminSectionId;
  onSelectSection: (section: AdminSectionId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeSection,
  onSelectSection,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (id: AdminSectionId) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const navContent = (isCollapsed: boolean) => (
    <div className="flex h-full flex-col bg-[#F8F5EF]">
      {/* Brand Header */}
      <div
        className={`flex h-16 items-center border-b border-[#D9C7AD]/70 px-4 ${
          isCollapsed ? 'justify-center' : 'justify-between'
        }`}
      >
        {!isCollapsed ? (
          <div className="min-w-0">
            <p className="font-editorial truncate text-[19px] font-normal tracking-[0.14em] uppercase text-[#28231F]">
              DIYA BOUTIQUE
            </p>
            <p className="text-[11px] font-medium tracking-[0.16em] uppercase text-[#B08D57]">
              Admin Atelier
            </p>
          </div>
        ) : (
          <span className="font-editorial text-2xl font-normal text-[#722F43]">D</span>
        )}

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation drawer"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#D9C7AD] text-[#28231F] lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Admin sidebar navigation">
        {ADMIN_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              title={isCollapsed ? item.label : undefined}
              aria-current={active ? 'page' : undefined}
              className={`group flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] font-medium transition-all ${
                active
                  ? 'bg-[#722F43] text-[#F8F5EF] shadow-xs'
                  : 'text-[#28231F]/80 hover:bg-[#E8DCC8]/65 hover:text-[#722F43]'
              } ${isCollapsed ? 'justify-center px-2' : ''}`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  active ? 'text-[#E8DCC8]' : 'text-[#B08D57] group-hover:text-[#722F43]'
                }`}
              />
              {!isCollapsed && (
                <>
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.badge && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold tracking-wider uppercase ${
                        active
                          ? 'bg-[#F8F5EF]/20 text-[#F8F5EF]'
                          : 'bg-[#E8DCC8] text-[#7c5f32]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </button>
          );
        })}
      </nav>

      {/* Collapse Toggle (Desktop Only) */}
      <div className="hidden border-t border-[#D9C7AD]/70 p-3 lg:block">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#D9C7AD] bg-[#E8DCC8]/35 py-2 text-[11px] font-medium text-[#28231F]/75 transition-colors hover:border-[#B08D57] hover:text-[#722F43]"
        >
          {isCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <>
              <ChevronLeft className="h-4 w-4" />
              <span>Collapse Menu</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-[#D9C7AD]/75 transition-all duration-300 lg:block ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-dvh">{navContent(collapsed)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-[#28231F]/40 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-[#D9C7AD] shadow-2xl">
            {navContent(false)}
          </aside>
        </div>
      )}
    </>
  );
}
