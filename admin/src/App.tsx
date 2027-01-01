import { useEffect, useMemo, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopNav } from './components/TopNav';
import { DashboardOverview } from './components/DashboardOverview';
import { InventoryPreviewPage } from './components/InventoryPreviewPage';
import { ColorManagementPage } from './components/ColorManagementPage';
import { CollectionsPage } from './components/CollectionsPage';
import { OrdersPage } from './components/OrdersPage';
import { ProductionPage } from './components/ProductionPage';
import { CustomersPage } from './components/CustomersPage';
import { BillingTallyPage } from './components/BillingTallyPage';
import { AdminLoginModal } from './components/AdminLoginModal';
import { PlaceholderPage } from './components/PlaceholderPage';
import {
  INITIAL_COLLECTIONS,
  INITIAL_CUSTOMERS,
  INITIAL_DESIGNS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTION_SCHEDULE,
} from './data/mockAdminData';
import { INITIAL_MASTER_COLORS } from './data/masterColorLibrary';
import {
  buildLiveProductionSchedule,
  deleteCollectionFromBackend,
  deleteDesignFromBackend,
  fetchAdminCollections,
  fetchAdminCustomers,
  fetchAdminDesigns,
  fetchAdminOrders,
  fetchAdminProductionQueue,
  fetchCurrentAdminSession,
  fetchLiveMasterColors,
  logoutAdminBackend,
  saveCollectionToBackend,
  syncDesignToBackend,
  syncOrderUpdateToBackend,
  syncShadeToBackend,
  type AdminSessionUser,
} from './services/adminApi';
import type {
  AariDesignRecord,
  AdminSectionId,
  CollectionRecord,
  CustomerRecord,
  DesignAvailability,
  MasterColorShade,
  OrderChangeEntry,
  OrderProductionStatus,
  OrderRecord,
} from './types/admin';

const AVAILABILITY_CYCLE: DesignAvailability[] = ['Available', 'Paused', 'Draft'];
const DESIGNS_STORAGE_KEY = 'diya_admin_designs_v1';
const ORDERS_STORAGE_KEY = 'diya_admin_orders_v1';
const COLORS_STORAGE_KEY = 'diya_admin_colors_v1';
const AUTH_TOKEN_STORAGE_KEY = 'diya_admin_token_v1';

function loadStored<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function nowStamp(): string {
  const d = new Date();
  const date = d.toISOString().slice(0, 10);
  const time = d.toTimeString().slice(0, 5);
  return `${date} ${time}`;
}

export function App() {
  const [activeSection, setActiveSection] = useState<AdminSectionId>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [designs, setDesigns] = useState<AariDesignRecord[]>(() => {
    const stored = loadStored(DESIGNS_STORAGE_KEY, INITIAL_DESIGNS);
    const defaultImgById = new Map(INITIAL_DESIGNS.map((d) => [d.id, d.imageDataUrl]));
    return stored.map((d) => ({
      ...d,
      imageDataUrl: d.imageDataUrl || defaultImgById.get(d.id),
    }));
  });
  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    loadStored(ORDERS_STORAGE_KEY, INITIAL_ORDERS)
  );
  const [shades, setShades] = useState<MasterColorShade[]>(() =>
    loadStored(COLORS_STORAGE_KEY, INITIAL_MASTER_COLORS)
  );
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [authToken, setAuthToken] = useState<string | null>(() =>
    loadStored<string | null>(AUTH_TOKEN_STORAGE_KEY, null)
  );
  const [adminUser, setAdminUser] = useState<AdminSessionUser | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(() => Boolean(authToken));
  const [loginOpen, setLoginOpen] = useState(false);
  const [baseCollections, setBaseCollections] = useState<CollectionRecord[]>(INITIAL_COLLECTIONS);
  const [customers, setCustomers] = useState<CustomerRecord[]>(INITIAL_CUSTOMERS);
  const [bookedSlotsByDate, setBookedSlotsByDate] = useState<Record<string, number> | null>(null);
  const [dailyCapacity, setDailyCapacity] = useState<number>(3);

  useEffect(() => {
    if (!authToken) {
      setAdminUser(null);
      setAuthChecking(false);
      return;
    }
    let cancelled = false;
    setAuthChecking(true);
    fetchCurrentAdminSession(authToken).then((user) => {
      if (cancelled) return;
      if (user) {
        setAdminUser(user);
      } else {
        setAuthToken(null);
        window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
      }
      setAuthChecking(false);
    });
    return () => {
      cancelled = true;
    };
  }, [authToken]);

  useEffect(() => {
    if (!adminUser || !authToken) return;
    let cancelled = false;
    const fallbackImgMap = new Map(INITIAL_DESIGNS.map((d) => [d.designNumber, d.imageDataUrl]));
    Promise.all([
      fetchAdminCollections(),
      fetchAdminOrders(authToken),
      fetchAdminProductionQueue(),
    ]).then(async ([cols, liveOrders, queue]) => {
      if (cancelled) return;
      if (cols && cols.length > 0) setBaseCollections(cols);
      const colNameMap = new Map((cols ?? INITIAL_COLLECTIONS).map((c) => [c.id, c.name]));
      const liveDesigns = await fetchAdminDesigns(fallbackImgMap, colNameMap);
      if (cancelled) return;
      if (liveDesigns && liveDesigns.length > 0) setDesigns(liveDesigns);
      const resolvedOrders = liveOrders ?? orders;
      if (liveOrders) setOrders(liveOrders);
      if (queue) {
        setDailyCapacity(queue.dailyCapacity);
        setBookedSlotsByDate(queue.bookedSlotsByDate);
      }
      const liveCustomers = await fetchAdminCustomers(authToken, resolvedOrders);
      if (!cancelled && liveCustomers) setCustomers(liveCustomers);
    });
    return () => {
      cancelled = true;
    };
  }, [adminUser, authToken]);

  const liveSchedule = useMemo(() => {
    if (!bookedSlotsByDate) return INITIAL_PRODUCTION_SCHEDULE;
    return buildLiveProductionSchedule(orders, bookedSlotsByDate, dailyCapacity);
  }, [orders, bookedSlotsByDate, dailyCapacity]);

  useEffect(() => {
    try {
      window.localStorage.setItem(DESIGNS_STORAGE_KEY, JSON.stringify(designs));
    } catch {
      /* ignore quota errors if large images uploaded */
    }
  }, [designs]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      /* ignore storage errors */
    }
  }, [orders]);

  useEffect(() => {
    let cancelled = false;
    fetchLiveMasterColors().then((liveShades) => {
      if (!cancelled && liveShades && liveShades.length > 0) {
        setShades(liveShades);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(COLORS_STORAGE_KEY, JSON.stringify(shades));
    } catch {
      /* ignore storage errors */
    }
  }, [shades]);

  const activeColorCount = useMemo(
    () => shades.filter((s) => s.is_active).length,
    [shades]
  );

  // Dynamically compute per-collection active counts from current designs
  const collections = useMemo(() => {
    return baseCollections.map((col) => {
      const activeInCol = designs.filter((d) => d.collectionId === col.id).length;
      return {
        ...col,
        activeDesigns: activeInCol,
      };
    });
  }, [baseCollections, designs]);

  const handleToggleAvailability = (id: string) => {
    setDesigns((prev) =>
      prev.map((design) => {
        if (design.id !== id) return design;
        const idx = AVAILABILITY_CYCLE.indexOf(design.availability);
        const next = AVAILABILITY_CYCLE[(idx + 1) % AVAILABILITY_CYCLE.length];
        const updated = { ...design, availability: next };
        void syncDesignToBackend(updated, false, authToken);
        return updated;
      })
    );
  };

  const handleSaveDesign = (record: AariDesignRecord, isNew: boolean, previousId?: string) => {
    setDesigns((prev) => {
      if (isNew) return [record, ...prev];
      const matchId = previousId ?? record.id;
      return prev.map((d) => (d.id === matchId ? record : d));
    });
    void syncDesignToBackend(record, isNew, authToken);
  };

  const handleDeleteDesign = (id: string) => {
    setDesigns((prev) => prev.filter((d) => d.id !== id));
    void deleteDesignFromBackend(id, authToken);
  };

  const handleSaveShade = (shade: MasterColorShade, isNew: boolean) => {
    setShades((prev) => {
      if (isNew) return [shade, ...prev];
      return prev.map((s) => (s.id === shade.id ? shade : s));
    });
    void syncShadeToBackend(isNew ? 'create' : 'update', shade, authToken);
  };

  const handleToggleShadeActive = (id: string) => {
    const stamp = new Date().toISOString();
    setShades((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const next = { ...s, is_active: !s.is_active, updated_at: stamp };
        void syncShadeToBackend(next.is_active ? 'activate' : 'deactivate', next, authToken);
        return next;
      })
    );
  };

  const handleDeleteShade = (id: string) => {
    const target = shades.find((s) => s.id === id);
    setShades((prev) => prev.filter((s) => s.id !== id));
    if (target) void syncShadeToBackend('delete', target, authToken);
  };

  const handleLoginSuccess = (token: string, user: AdminSessionUser) => {
    setAuthToken(token);
    setAdminUser(user);
    try {
      window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, JSON.stringify(token));
    } catch {
      /* ignore storage errors */
    }
  };

  const handleLogout = () => {
    if (authToken) void logoutAdminBackend(authToken);
    setAuthToken(null);
    setAdminUser(null);
    try {
      window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    } catch {
      /* ignore */
    }
  };

  const handleUpdateOrderStatus = (orderRef: string, nextStatus: OrderProductionStatus) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.orderRef !== orderRef || order.status === nextStatus) return order;
        const entry: OrderChangeEntry = {
          id: `chg-${Date.now()}`,
          field: 'Status',
          previousValue: order.status,
          updatedValue: nextStatus,
          changedAt: nowStamp(),
          reason: 'Status updated in Admin Orders module.',
          actionDescription: 'Admin updated production status',
        };
        const backendId = (order as OrderRecord & { backendId?: string }).backendId;
        void syncOrderUpdateToBackend(
          backendId,
          'status',
          { status: nextStatus, change_reason: 'Status updated in Admin Orders module.' },
          authToken
        );
        return {
          ...order,
          status: nextStatus,
          changeHistory: [entry, ...order.changeHistory],
        };
      })
    );
  };

  const handleUpdateOrderDueDate = (orderRef: string, newDate: string, reason: string) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.orderRef !== orderRef) return order;
        const entry: OrderChangeEntry = {
          id: `chg-${Date.now()}`,
          field: 'Due Date',
          previousValue: order.expectedCompletionDate,
          updatedValue: newDate,
          changedAt: nowStamp(),
          reason: reason || 'Due date adjusted by Admin.',
          actionDescription: 'Admin updated order due date',
        };
        const backendId = (order as OrderRecord & { backendId?: string }).backendId;
        void syncOrderUpdateToBackend(
          backendId,
          'due-date',
          {
            current_expected_completion_date: newDate,
            change_reason: reason || 'Due date adjusted by Admin.',
          },
          authToken
        );
        return {
          ...order,
          expectedCompletionDate: newDate,
          changeHistory: [entry, ...order.changeHistory],
        };
      })
    );
  };

  const handleUpdateOrderAmount = (
    orderRef: string,
    additionalChargesInr: number,
    reason: string
  ) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.orderRef !== orderRef) return order;
        const newTotal = order.originalDesignPriceInr + additionalChargesInr;
        const entry: OrderChangeEntry = {
          id: `chg-${Date.now()}`,
          field: 'Order Amount',
          previousValue: `₹${order.amountInr.toLocaleString('en-IN')}`,
          updatedValue: `₹${newTotal.toLocaleString('en-IN')}`,
          changedAt: nowStamp(),
          reason:
            reason ||
            `Adjusted additional charges to ${additionalChargesInr >= 0 ? '+' : ''}₹${additionalChargesInr.toLocaleString('en-IN')}.`,
          actionDescription: 'Admin updated order amount',
        };
        const backendId = (order as OrderRecord & { backendId?: string }).backendId;
        void syncOrderUpdateToBackend(
          backendId,
          'adjustment',
          {
            adjustment_inr: additionalChargesInr,
            change_reason:
              reason ||
              `Adjusted additional charges to ${additionalChargesInr >= 0 ? '+' : ''}₹${additionalChargesInr.toLocaleString('en-IN')}.`,
          },
          authToken
        );
        return {
          ...order,
          additionalChargesInr,
          amountInr: newTotal,
          changeHistory: [entry, ...order.changeHistory],
        };
      })
    );
  };

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  if (authChecking) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F8F5EF] text-[#28231F]">
        <div className="rounded-2xl border border-[#D9C7AD] bg-white px-8 py-6 text-center shadow-sm">
          <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#B08D57]">
            Diya Boutique Atelier
          </p>
          <p className="font-editorial mt-2 text-2xl text-[#28231F]">Verifying Admin Session…</p>
        </div>
      </div>
    );
  }

  if (!adminUser) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#F8F5EF] p-6 text-[#28231F]">
        <div className="mb-6 text-center">
          <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[#B08D57]">
            Diya Boutique · Vellore
          </p>
          <h1 className="font-editorial mt-2 text-4xl font-normal text-[#28231F]">
            Admin Atelier Access
          </h1>
          <p className="mt-2 max-w-md text-sm text-[#28231F]/70">
            Protected boutique management portal. Please sign in with your authorised Supabase
            Admin account to continue.
          </p>
        </div>
        <AdminLoginModal
          open={true}
          allowDismiss={false}
          onClose={() => {}}
          onSuccess={handleLoginSuccess}
        />
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh bg-[#F8F5EF] text-[#28231F]">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopNav
          activeSection={activeSection}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          notifications={notifications}
          onMarkAllRead={handleMarkAllRead}
          adminUser={adminUser}
          onOpenLogin={() => setLoginOpen(true)}
          onLogout={handleLogout}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            {activeSection === 'dashboard' && (
              <DashboardOverview
                designs={designs}
                collections={collections}
                orders={orders}
                schedule={liveSchedule}
                isLiveConnected={Boolean(bookedSlotsByDate)}
                onNavigate={setActiveSection}
              />
            )}

            {activeSection === 'inventory' && (
              <InventoryPreviewPage
                designs={designs}
                collections={collections}
                activeColorCount={activeColorCount}
                onToggleAvailability={handleToggleAvailability}
                onSaveDesign={handleSaveDesign}
                onDeleteDesign={handleDeleteDesign}
              />
            )}

            {activeSection === 'colors' && (
              <ColorManagementPage
                shades={shades}
                onSaveShade={handleSaveShade}
                onToggleShadeActive={handleToggleShadeActive}
                onDeleteShade={handleDeleteShade}
              />
            )}

            {activeSection === 'collections' && (
              <CollectionsPage
                collections={collections}
                onSaveCollection={async (col, isNew) => {
                  const saved = await saveCollectionToBackend(col, isNew, authToken);
                  const nextCol = saved ?? col;
                  setBaseCollections((prev) =>
                    isNew ? [...prev, nextCol] : prev.map((c) => (c.id === col.id ? nextCol : c))
                  );
                }}
                onToggleStatus={async (col) => {
                  const nextStatus: 'active' | 'inactive' =
                    (col.status ?? 'active') === 'active' ? 'inactive' : 'active';
                  const updatedCol = { ...col, status: nextStatus };
                  const saved = await saveCollectionToBackend(updatedCol, false, authToken);
                  const finalCol = saved ?? updatedCol;
                  setBaseCollections((prev) =>
                    prev.map((c) => (c.id === col.id ? finalCol : c))
                  );
                }}
                onDeleteCollection={async (col, archiveOnly) => {
                  await deleteCollectionFromBackend(col.id, archiveOnly, authToken);
                  if (archiveOnly) {
                    setBaseCollections((prev) =>
                      prev.map((c) => (c.id === col.id ? { ...c, status: 'archived' } : c))
                    );
                  } else {
                    setBaseCollections((prev) => prev.filter((c) => c.id !== col.id));
                  }
                }}
              />
            )}

            {activeSection === 'orders' && (
              <OrdersPage
                orders={orders}
                onUpdateOrderStatus={handleUpdateOrderStatus}
                onUpdateOrderDueDate={handleUpdateOrderDueDate}
                onUpdateOrderAmount={handleUpdateOrderAmount}
              />
            )}

            {activeSection === 'production' && (
              <ProductionPage schedule={liveSchedule} />
            )}

            {activeSection === 'customers' && <CustomersPage customers={customers} />}

            {activeSection === 'billing' && <BillingTallyPage orders={orders} />}

            {activeSection === 'settings' && <PlaceholderPage variant="settings" />}
            <AdminLoginModal
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onSuccess={handleLoginSuccess}
      />
    </div>
        </main>
        <AdminLoginModal
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onSuccess={handleLoginSuccess}
      />
    </div>
      <AdminLoginModal
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onSuccess={handleLoginSuccess}
      />
    </div>
  );
}

export default App;
