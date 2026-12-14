import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  Bot,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Loader2,
  LogOut,
  MessageCircle,
  Package,
  PhoneCall,
  Plus,
  RefreshCw,
  Settings,
  ShieldAlert,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CategoryId, formatPkr, Product, PRODUCTS, StoreSettings } from '../data/catalog';
import {
  addAdminMember,
  ADMIN_EMAIL,
  AdminMemberRecord,
  auth,
  CallLogRecord,
  checkIsAdmin,
  deleteProductFromFirestore,
  fetchAdminMembers,
  fetchCallLogsForAdmin,
  fetchOrdersForAdmin,
  googleProvider,
  OrderRecord,
  OrderStatus,
  removeAdminMember,
  saveProductToFirestore,
  saveStoreSettings,
  seedDefaultProductsToFirestore,
  updateOrderForAdmin,
  VerificationStatus,
} from '../lib/firebase';

interface AdminDashboardModalProps {
  isOpen: boolean;
  products: Product[];
  storeSettings: StoreSettings;
  onClose: () => void;
  onProductsChanged: () => Promise<void>;
  onStoreSettingsChanged: () => Promise<void>;
}

const EMPTY_PRODUCT_FORM = {
  id: '',
  name: '',
  subtitle: '',
  category: 'cargos' as Exclude<CategoryId, 'all'>,
  pricePkr: 2000,
  tag: 'New Drop',
  sizesText: '28, 30, 32, 34',
  colorName: '',
  fitNote: 'Relaxed everyday streetwear fit.',
  fabricSpec: '300 GSM Combed Cotton Twill',
  stitchDetail: 'Reinforced double-stitched seams',
  modelSpec: 'Model 5\'10" wears 32',
  image: '/src/assets/images/prod_baggy_cargo_1797111538843.jpg',
  inStockCount: 20,
  slotType: 'bottom' as 'top' | 'bottom',
};

const CATEGORY_LABELS: Record<Exclude<CategoryId, 'all'>, string> = {
  cargos: 'Baggy & Cargo Pants',
  'jeans-kittos': 'Jeans & Kittos',
  'shirts-polos': 'Formal & Polo Shirts',
  jackets: 'Jackets & Outerwear',
};

export default function AdminDashboardModal({
  isOpen,
  products,
  storeSettings,
  onClose,
  onProductsChanged,
  onStoreSettingsChanged,
}: AdminDashboardModalProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState('');
  const [copiedUid, setCopiedUid] = useState(false);

  const [tab, setTab] = useState<'orders' | 'catalog' | 'calls' | 'handover'>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [callLogs, setCallLogs] = useState<CallLogRecord[]>([]);
  const [adminMembers, setAdminMembers] = useState<AdminMemberRecord[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [actionMsg, setActionMsg] = useState('');
  const [verifyingOrderId, setVerifyingOrderId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');

  // Store Handover Settings Form
  const [settingsForm, setSettingsForm] = useState<StoreSettings>(storeSettings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminLabel, setNewAdminLabel] = useState('');

  // Product Form State
  const [showProductForm, setShowProductForm] = useState(false);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT_FORM);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  useEffect(() => {
    setSettingsForm(storeSettings);
  }, [storeSettings]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        const adminOk = await checkIsAdmin(nextUser);
        setIsAdmin(adminOk);
      } else {
        setIsAdmin(false);
      }
    });
    return unsub;
  }, []);

  const loadAdminData = async () => {
    if (!isAdmin) return;
    setLoadingData(true);
    setActionMsg('');
    try {
      const [ordList, logList, members] = await Promise.all([
        fetchOrdersForAdmin(),
        fetchCallLogsForAdmin(),
        fetchAdminMembers().catch(() => [] as AdminMemberRecord[]),
      ]);
      setOrders(ordList);
      setCallLogs(logList);
      setAdminMembers(members);
    } catch (err: unknown) {
      setActionMsg(err instanceof Error ? err.message : 'Failed to load admin records.');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (isOpen && authReady && isAdmin) {
      loadAdminData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, authReady, isAdmin]);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    }
  };

  const handleRunAiVerifyOrder = async (order: OrderRecord) => {
    setVerifyingOrderId(order.id);
    setActionMsg('');
    try {
      const res = await fetch('/api/agent/verify-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderCode: order.orderCode,
          customerName: order.customerName,
          phone: order.phone,
          city: order.city,
          address: order.address,
          itemSummaries: order.itemSummaries,
          totalPkr: order.totalPkr,
        }),
      });
      const data = (await res.json()) as {
        verificationStatus?: VerificationStatus;
        confidence?: number;
        notes?: string;
        callScript?: string;
        error?: string;
      };
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Verification request failed');
      }

      const nextVerif = data.verificationStatus ?? 'flagged_for_call';
      const nextStatus: OrderStatus =
        nextVerif === 'ai_verified' && order.status === 'pending_verification'
          ? 'verified'
          : order.status;
      const combinedNotes = data.callScript
        ? `${data.notes ?? ''} | Call Script: ${data.callScript}`.slice(0, 390)
        : (data.notes ?? '').slice(0, 390);

      await updateOrderForAdmin(order.id, {
        status: nextStatus,
        verificationStatus: nextVerif,
        aiConfidence: data.confidence ?? 80,
        verificationNotes: combinedNotes,
      });
      await loadAdminData();
    } catch (err: unknown) {
      setActionMsg(err instanceof Error ? err.message : 'AI verification failed.');
    } finally {
      setVerifyingOrderId(null);
    }
  };

  const handleUpdateOrderStatus = async (order: OrderRecord, status: OrderStatus) => {
    setActionMsg('');
    try {
      const nextVerif: VerificationStatus =
        status === 'verified' ? 'call_confirmed' : order.verificationStatus;
      await updateOrderForAdmin(order.id, {
        status,
        verificationStatus: nextVerif,
        aiConfidence: order.aiConfidence,
        verificationNotes: order.verificationNotes,
      });
      await loadAdminData();
    } catch (err: unknown) {
      setActionMsg(err instanceof Error ? err.message : 'Status update failed.');
    }
  };

  const handleUploadImageFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setActionMsg('');
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read image file'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/upload-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl, fileName: file.name }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        throw new Error(data.error || 'Image upload failed');
      }
      setProductForm((prev) => ({ ...prev, image: data.url! }));
      setActionMsg('Photo uploaded successfully.');
    } catch (err: unknown) {
      setActionMsg(err instanceof Error ? err.message : 'Failed to upload image.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    setActionMsg('');
    try {
      const id =
        productForm.id.trim() ||
        `ali-${productForm.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .slice(0, 32)}-${Date.now().toString().slice(-4)}`;
      const sizes = productForm.sizesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      await saveProductToFirestore({
        id,
        name: productForm.name,
        subtitle: productForm.subtitle || `${productForm.colorName} · Everyday Fit`,
        category: productForm.category,
        categoryLabel: CATEGORY_LABELS[productForm.category],
        pricePkr: Number(productForm.pricePkr) || 2000,
        tag: productForm.tag ? (productForm.tag as Product['tag']) : undefined,
        sizes: sizes.length > 0 ? sizes : ['M', 'L'],
        colorName: productForm.colorName || 'Charcoal',
        fitNote: productForm.fitNote,
        fabricSpec: productForm.fabricSpec,
        stitchDetail: productForm.stitchDetail,
        modelSpec: productForm.modelSpec,
        image: productForm.image,
        inStockCount: Number(productForm.inStockCount) || 10,
        slotType: productForm.slotType,
      });

      await onProductsChanged();
      setShowProductForm(false);
      setProductForm(EMPTY_PRODUCT_FORM);
      setActionMsg('Product saved to live Firestore catalog.');
    } catch (err: unknown) {
      setActionMsg(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleSyncDefaultCatalog = async () => {
    setActionMsg('');
    try {
      await seedDefaultProductsToFirestore(PRODUCTS);
      await onProductsChanged();
      setActionMsg('Default 8 products synced to Firestore database.');
    } catch (err: unknown) {
      setActionMsg(err instanceof Error ? err.message : 'Failed to sync catalog.');
    }
  };

  if (!isOpen) return null;

  const filteredOrders =
    statusFilter === 'all' ? orders : orders.filter((o) => o.status === statusFilter);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="ALI Store Owner Admin Dashboard"
    >
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 bg-[#111111]/75 backdrop-blur-xs"
      />

      <div className="relative z-10 w-full max-w-5xl bg-[#FAF9F6] text-[#1A1A1A] rounded-lg border border-[#1A1A1A]/15 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Top Bar */}
        <div className="bg-[#111111] text-[#FAF9F6] px-5 py-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-medium text-[#FF5A1F]">
              North Nazimabad Store Backend · Firestore &amp; AI Agents
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              ALI Owner Command Center
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {user && (
              <button
                type="button"
                onClick={() => signOut(auth)}
                className="px-3 py-1.5 text-xs font-medium bg-white/10 hover:bg-white/15 rounded-md inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close admin dashboard"
              className="p-1.5 rounded-md text-white/75 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Auth Gate */}
        {!authReady ? (
          <div className="p-12 text-center text-xs text-[#1A1A1A]/60">
            Checking authentication...
          </div>
        ) : !user ? (
          <div className="p-8 sm:p-12 text-center space-y-4">
            <ShieldAlert className="w-10 h-10 text-[#FF5A1F] mx-auto" />
            <div>
              <h3 className="font-display text-2xl font-bold text-[#111111]">
                Store Owner Sign-In Required
              </h3>
              <p className="text-xs sm:text-sm text-[#1A1A1A]/75 max-w-md mx-auto mt-1">
                Sign in with your verified Google account ({ADMIN_EMAIL}) to manage live Cash on Delivery orders, verify customers, upload product photos, and review call logs.
              </p>
            </div>
            {authError && (
              <p className="text-xs text-[#FF5A1F] font-medium">{authError}</p>
            )}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="px-6 py-3 bg-[#FF5A1F] hover:bg-[#e44d17] text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
            >
              Sign in with Google
            </button>
          </div>
        ) : !isAdmin ? (
          <div className="p-8 sm:p-12 text-center space-y-4">
            <ShieldAlert className="w-10 h-10 text-[#FF5A1F] mx-auto" />
            <div>
              <h3 className="font-display text-2xl font-bold text-[#111111]">
                Owner Access Only
              </h3>
              <p className="text-xs sm:text-sm text-[#1A1A1A]/75 max-w-md mx-auto mt-1">
                Signed in as <span className="font-semibold">{user.email}</span>. Ask the primary owner ({ADMIN_EMAIL}) to grant access to your User ID below in <span className="font-semibold">Store &amp; Handover</span>:
              </p>
            </div>
            <div className="max-w-sm mx-auto p-3 bg-[#EFECE6] rounded-md border border-[#1A1A1A]/10 flex items-center justify-between gap-2 text-xs">
              <span className="font-mono truncate text-[#111111]">{user.uid}</span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(user.uid);
                  setCopiedUid(true);
                  window.setTimeout(() => setCopiedUid(false), 1500);
                }}
                className="px-2.5 py-1 bg-[#111111] text-[#FAF9F6] rounded inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                {copiedUid ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedUid ? 'Copied' : 'Copy UID'}</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="px-5 py-2.5 bg-[#111111] text-[#FAF9F6] text-xs font-semibold rounded-md cursor-pointer"
            >
              Switch Account
            </button>
          </div>
        ) : (
          <>
            {/* Navigation Tabs */}
            <div className="px-5 py-3 bg-[#EFECE6] border-b border-[#1A1A1A]/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#FAF9F6] rounded-md border border-[#1A1A1A]/10">
                <button
                  type="button"
                  onClick={() => setTab('orders')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded cursor-pointer ${
                    tab === 'orders'
                      ? 'bg-[#111111] text-[#FAF9F6]'
                      : 'text-[#1A1A1A]/75 hover:text-[#111111]'
                  }`}
                >
                  COD Orders ({orders.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab('catalog')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded cursor-pointer ${
                    tab === 'catalog'
                      ? 'bg-[#111111] text-[#FAF9F6]'
                      : 'text-[#1A1A1A]/75 hover:text-[#111111]'
                  }`}
                >
                  Catalog &amp; Photos ({products.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab('calls')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded cursor-pointer ${
                    tab === 'calls'
                      ? 'bg-[#111111] text-[#FAF9F6]'
                      : 'text-[#1A1A1A]/75 hover:text-[#111111]'
                  }`}
                >
                  Call Logs ({callLogs.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab('handover')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded inline-flex items-center gap-1 cursor-pointer ${
                    tab === 'handover'
                      ? 'bg-[#111111] text-[#FAF9F6]'
                      : 'text-[#1A1A1A]/75 hover:text-[#111111]'
                  }`}
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Store &amp; Handover</span>
                </button>
              </div>

              <button
                type="button"
                onClick={loadAdminData}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-[#1A1A1A]/15 rounded-md hover:border-[#111111] cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            {actionMsg && (
              <div className="mx-5 mt-3 p-3 rounded-md bg-[#EFECE6] border border-[#1A1A1A]/15 text-xs font-medium text-[#111111]">
                {actionMsg}
              </div>
            )}

            {/* Main Scroll Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {tab === 'orders' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          ['all', 'All'],
                          ['pending_verification', 'Pending'],
                          ['verified', 'Verified'],
                          ['dispatched', 'Dispatched'],
                          ['delivered', 'Delivered'],
                        ] as const
                      ).map(([val, label]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setStatusFilter(val)}
                          className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                            statusFilter === val
                              ? 'bg-[#111111] text-[#FAF9F6]'
                              : 'bg-[#EFECE6] text-[#1A1A1A]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredOrders.length === 0 ? (
                    <div className="p-10 text-center bg-white rounded-lg border border-[#1A1A1A]/10">
                      <Package className="w-8 h-8 text-[#1A1A1A]/30 mx-auto mb-2" />
                      <p className="text-sm font-semibold text-[#111111]">No COD orders here yet</p>
                      <p className="text-xs text-[#1A1A1A]/65 mt-1">
                        Orders placed from the shopping bag appear here automatically with AI verification status.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredOrders.map((order) => (
                        <div
                          key={order.id}
                          className="p-4 bg-white rounded-lg border border-[#1A1A1A]/10 space-y-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-display text-xl font-bold text-[#111111] tabular-nums">
                                  #{order.orderCode}
                                </span>
                                <span className="text-xs font-semibold text-[#111111]">
                                  · {order.customerName}
                                </span>
                                <span className="text-xs text-[#1A1A1A]/65 tabular-nums">
                                  · {order.phone} · {order.city}
                                </span>
                              </div>
                              <p className="text-xs text-[#1A1A1A]/75 mt-1">{order.address}</p>
                            </div>

                            <div className="text-right">
                              <p className="text-sm font-bold text-[#111111] tabular-nums">
                                {formatPkr(order.totalPkr)}
                              </p>
                              <p className="text-[11px] font-semibold text-[#FF5A1F] uppercase">
                                {order.status.replace('_', ' ')}
                              </p>
                            </div>
                          </div>

                          <div className="text-xs text-[#1A1A1A]/80 bg-[#FAF9F6] p-2.5 rounded border border-[#1A1A1A]/10">
                            <span className="font-semibold text-[#111111]">Items: </span>
                            {order.itemSummaries.join(' | ')}
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#EFECE6] p-2.5 rounded">
                            <div className="flex items-start gap-2">
                              <Bot className="w-4 h-4 text-[#FF5A1F] shrink-0 mt-0.5" />
                              <div>
                                <span className="font-semibold text-[#111111]">
                                  Verification: {order.verificationStatus.replace(/_/g, ' ')} ({order.aiConfidence}%)
                                </span>
                                {order.verificationNotes && (
                                  <p className="text-[11px] text-[#1A1A1A]/75 mt-0.5">
                                    {order.verificationNotes}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              disabled={verifyingOrderId === order.id}
                              onClick={() => handleRunAiVerifyOrder(order)}
                              className="px-3 py-1.5 bg-[#111111] text-[#FAF9F6] text-xs font-semibold rounded inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              {verifyingOrderId === order.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Bot className="w-3.5 h-3.5 text-[#FF5A1F]" />
                              )}
                              <span>Run AI Verify</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleUpdateOrderStatus(order, 'verified')}
                              className="px-3 py-1.5 bg-[#EFECE6] hover:bg-[#E5E2DC] text-[#111111] text-xs font-semibold rounded inline-flex items-center gap-1 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Verify</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleUpdateOrderStatus(order, 'dispatched')}
                              className="px-3 py-1.5 bg-[#EFECE6] hover:bg-[#E5E2DC] text-[#111111] text-xs font-semibold rounded cursor-pointer"
                            >
                              Dispatch
                            </button>

                            <button
                              type="button"
                              onClick={() => handleUpdateOrderStatus(order, 'delivered')}
                              className="px-3 py-1.5 bg-[#EFECE6] hover:bg-[#E5E2DC] text-[#111111] text-xs font-semibold rounded cursor-pointer"
                            >
                              Delivered
                            </button>

                            <a
                              href={`https://wa.me/${order.phone.replace(/[^0-9]/g, '').replace(/^0/, '92')}?text=${encodeURIComponent(
                                `Assalam-o-Alaikum ${order.customerName}! Calling/messaging from ALI North Nazimabad to confirm your COD Order #${order.orderCode} (${formatPkr(
                                  order.totalPkr
                                )}) for ${order.address}, ${order.city}. Please reply YES to dispatch.`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 bg-[#FF5A1F] text-white text-xs font-semibold rounded inline-flex items-center gap-1.5 ml-auto"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>Confirm on WhatsApp</span>
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'catalog' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setProductForm(EMPTY_PRODUCT_FORM);
                          setShowProductForm((v) => !v);
                        }}
                        className="px-4 py-2 bg-[#FF5A1F] hover:bg-[#e44d17] text-white text-xs font-semibold rounded-md inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add / Upload Product</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleSyncDefaultCatalog}
                        className="px-4 py-2 bg-[#111111] text-[#FAF9F6] text-xs font-semibold rounded-md cursor-pointer"
                      >
                        Sync Starter Catalog to Cloud
                      </button>
                    </div>
                  </div>

                  {showProductForm && (
                    <form
                      onSubmit={handleSaveProduct}
                      className="p-4 sm:p-5 bg-white rounded-lg border border-[#1A1A1A]/15 space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-display text-xl font-bold text-[#111111]">
                          {productForm.id ? 'Edit Product' : 'New Product'}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setShowProductForm(false)}
                          className="text-xs text-[#1A1A1A]/60 hover:text-[#111111] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold mb-1">Product Title</label>
                          <input
                            type="text"
                            required
                            value={productForm.name}
                            onChange={(e) =>
                              setProductForm((p) => ({ ...p, name: e.target.value }))
                            }
                            placeholder="e.g. Heavyweight Charcoal Cargo"
                            className="w-full px-3 py-2 text-xs border border-[#1A1A1A]/15 rounded-md"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold mb-1">Color Name</label>
                          <input
                            type="text"
                            required
                            value={productForm.colorName}
                            onChange={(e) =>
                              setProductForm((p) => ({ ...p, colorName: e.target.value }))
                            }
                            placeholder="e.g. Slate Grey"
                            className="w-full px-3 py-2 text-xs border border-[#1A1A1A]/15 rounded-md"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold mb-1">Category</label>
                          <select
                            value={productForm.category}
                            onChange={(e) =>
                              setProductForm((p) => ({
                                ...p,
                                category: e.target.value as Exclude<CategoryId, 'all'>,
                                slotType:
                                  e.target.value === 'shirts-polos' || e.target.value === 'jackets'
                                    ? 'top'
                                    : 'bottom',
                              }))
                            }
                            className="w-full px-3 py-2 text-xs border border-[#1A1A1A]/15 rounded-md"
                          >
                            <option value="cargos">Baggy &amp; Cargo Pants</option>
                            <option value="jeans-kittos">Jeans &amp; Kittos</option>
                            <option value="shirts-polos">Formal &amp; Polo Shirts</option>
                            <option value="jackets">Jackets &amp; Outerwear</option>
                          </select>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-xs font-semibold mb-1">Price (PKR)</label>
                            <input
                              type="number"
                              min={500}
                              max={50000}
                              value={productForm.pricePkr}
                              onChange={(e) =>
                                setProductForm((p) => ({ ...p, pricePkr: Number(e.target.value) }))
                              }
                              className="w-full px-3 py-2 text-xs border border-[#1A1A1A]/15 rounded-md tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold mb-1">Stock Qty</label>
                            <input
                              type="number"
                              min={0}
                              value={productForm.inStockCount}
                              onChange={(e) =>
                                setProductForm((p) => ({
                                  ...p,
                                  inStockCount: Number(e.target.value),
                                }))
                              }
                              className="w-full px-3 py-2 text-xs border border-[#1A1A1A]/15 rounded-md tabular-nums"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold mb-1">
                            Sizes (comma separated)
                          </label>
                          <input
                            type="text"
                            value={productForm.sizesText}
                            onChange={(e) =>
                              setProductForm((p) => ({ ...p, sizesText: e.target.value }))
                            }
                            placeholder="28, 30, 32, 34 or S, M, L, XL"
                            className="w-full px-3 py-2 text-xs border border-[#1A1A1A]/15 rounded-md"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold mb-1">
                            Upload Photo or Paste Image URL
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              required
                              value={productForm.image}
                              onChange={(e) =>
                                setProductForm((p) => ({ ...p, image: e.target.value }))
                              }
                              className="flex-1 px-3 py-2 text-xs border border-[#1A1A1A]/15 rounded-md"
                            />
                            <label className="px-3 py-2 bg-[#EFECE6] hover:bg-[#E5E2DC] text-xs font-semibold rounded-md inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                              {uploadingImage ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Upload className="w-3.5 h-3.5" />
                              )}
                              <span>Upload</span>
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                onChange={handleUploadImageFile}
                                className="hidden"
                              />
                            </label>
                          </div>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={savingProduct}
                        className="px-5 py-2.5 bg-[#FF5A1F] hover:bg-[#e44d17] text-white text-xs font-semibold rounded-md cursor-pointer"
                      >
                        {savingProduct ? 'Saving...' : 'Save Product to Database'}
                      </button>
                    </form>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {products.map((prod) => (
                      <div
                        key={prod.id}
                        className="p-3 bg-white rounded-lg border border-[#1A1A1A]/10 flex items-center gap-3"
                      >
                        <img
                          src={prod.image}
                          alt={prod.name}
                          referrerPolicy="no-referrer"
                          className="w-14 h-18 object-cover rounded bg-[#EFECE6] shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-bold text-[#111111] truncate">{prod.name}</h4>
                          <p className="text-[11px] text-[#1A1A1A]/65 tabular-nums">
                            {formatPkr(prod.pricePkr)} · Stock: {prod.inStockCount}
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            <button
                              type="button"
                              onClick={() => {
                                setProductForm({
                                  id: prod.id,
                                  name: prod.name,
                                  subtitle: prod.subtitle,
                                  category: prod.category,
                                  pricePkr: prod.pricePkr,
                                  tag: prod.tag || '',
                                  sizesText: prod.sizes.join(', '),
                                  colorName: prod.colorName,
                                  fitNote: prod.fitNote,
                                  fabricSpec: prod.fabricSpec,
                                  stitchDetail: prod.stitchDetail,
                                  modelSpec: prod.modelSpec,
                                  image: prod.image,
                                  inStockCount: prod.inStockCount,
                                  slotType: prod.slotType,
                                });
                                setShowProductForm(true);
                              }}
                              className="text-[11px] font-semibold text-[#111111] underline underline-offset-2 cursor-pointer"
                            >
                              Edit / Change Photo
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteProductFromFirestore(prod.id);
                                await onProductsChanged();
                              }}
                              aria-label={`Delete ${prod.name}`}
                              className="text-[#1A1A1A]/45 hover:text-[#FF5A1F] cursor-pointer ml-auto"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'calls' && (
                <div className="space-y-3">
                  {callLogs.length === 0 ? (
                    <div className="p-10 text-center bg-white rounded-lg border border-[#1A1A1A]/10">
                      <PhoneCall className="w-8 h-8 text-[#1A1A1A]/30 mx-auto mb-2" />
                      <p className="text-sm font-semibold text-[#111111]">No customer call logs yet</p>
                      <p className="text-xs text-[#1A1A1A]/65 mt-1">
                        Voice calls and support chat sessions are automatically summarized here.
                      </p>
                    </div>
                  ) : (
                    callLogs.map((log) => (
                      <div
                        key={log.id}
                        className="p-4 bg-white rounded-lg border border-[#1A1A1A]/10 space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#111111]">
                            {log.callerName} · Order: {log.orderCode || 'General'}
                          </span>
                          <span className="text-[11px] font-semibold text-[#FF5A1F] uppercase">
                            {log.agentChannel.replace('_', ' ')} · {log.outcome.replace('_', ' ')}
                          </span>
                        </div>
                        <p className="text-xs text-[#1A1A1A]/80 leading-relaxed">{log.summary}</p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === 'handover' && (
                <div className="space-y-6">
                  {/* Live Store Details Form */}
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setSavingSettings(true);
                      setActionMsg('');
                      try {
                        await saveStoreSettings(settingsForm);
                        await onStoreSettingsChanged();
                        setActionMsg('Store branding, WhatsApp, and pricing settings saved live.');
                      } catch (err: unknown) {
                        setActionMsg(
                          err instanceof Error ? err.message : 'Failed to save store settings.'
                        );
                      } finally {
                        setSavingSettings(false);
                      }
                    }}
                    className="p-5 bg-white rounded-lg border border-[#1A1A1A]/10 space-y-4"
                  >
                    <div>
                      <h3 className="font-display text-2xl font-bold text-[#111111]">
                        Store Contact, Address &amp; Delivery Rules
                      </h3>
                      <p className="text-xs text-[#1A1A1A]/65 mt-0.5">
                        Changes save to Firestore and update the live storefront, WhatsApp links, and checkout immediately—no code edits needed for your client.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold mb-1">Brand Name</label>
                        <input
                          type="text"
                          required
                          value={settingsForm.brand}
                          onChange={(e) =>
                            setSettingsForm((s) => ({ ...s, brand: e.target.value }))
                          }
                          className="w-full px-3 py-2 text-xs border border-[#1A1A1A]/15 rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">Area / City Label</label>
                        <input
                          type="text"
                          required
                          value={settingsForm.area}
                          onChange={(e) =>
                            setSettingsForm((s) => ({ ...s, area: e.target.value }))
                          }
                          className="w-full px-3 py-2 text-xs border border-[#1A1A1A]/15 rounded-md"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold mb-1">
                          Full Storefront Address
                        </label>
                        <input
                          type="text"
                          required
                          value={settingsForm.address}
                          onChange={(e) =>
                            setSettingsForm((s) => ({ ...s, address: e.target.value }))
                          }
                          className="w-full px-3 py-2 text-xs border border-[#1A1A1A]/15 rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">Opening Hours</label>
                        <input
                          type="text"
                          required
                          value={settingsForm.hours}
                          onChange={(e) =>
                            setSettingsForm((s) => ({ ...s, hours: e.target.value }))
                          }
                          className="w-full px-3 py-2 text-xs border border-[#1A1A1A]/15 rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          WhatsApp Order Number (digits only, e.g. 923001234567)
                        </label>
                        <input
                          type="text"
                          required
                          value={settingsForm.whatsappNumber}
                          onChange={(e) =>
                            setSettingsForm((s) => ({
                              ...s,
                              whatsappNumber: e.target.value.replace(/[^0-9]/g, ''),
                            }))
                          }
                          className="w-full px-3 py-2 text-xs border border-[#1A1A1A]/15 rounded-md tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">Google Maps URL</label>
                        <input
                          type="url"
                          required
                          value={settingsForm.mapsUrl}
                          onChange={(e) =>
                            setSettingsForm((s) => ({ ...s, mapsUrl: e.target.value }))
                          }
                          className="w-full px-3 py-2 text-xs border border-[#1A1A1A]/15 rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          In-Store 10% Counter Pass Code
                        </label>
                        <input
                          type="text"
                          required
                          value={settingsForm.counterCode}
                          onChange={(e) =>
                            setSettingsForm((s) => ({ ...s, counterCode: e.target.value }))
                          }
                          className="w-full px-3 py-2 text-xs border border-[#1A1A1A]/15 rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Free Delivery Threshold (PKR)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={settingsForm.freeDeliveryThreshold}
                          onChange={(e) =>
                            setSettingsForm((s) => ({
                              ...s,
                              freeDeliveryThreshold: Number(e.target.value),
                            }))
                          }
                          className="w-full px-3 py-2 text-xs border border-[#1A1A1A]/15 rounded-md tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Standard COD Delivery Fee (PKR)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={settingsForm.standardDeliveryFee}
                          onChange={(e) =>
                            setSettingsForm((s) => ({
                              ...s,
                              standardDeliveryFee: Number(e.target.value),
                            }))
                          }
                          className="w-full px-3 py-2 text-xs border border-[#1A1A1A]/15 rounded-md tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Mix &amp; Match Bundle Discount (PKR)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={settingsForm.bundleDiscountPkr}
                          onChange={(e) =>
                            setSettingsForm((s) => ({
                              ...s,
                              bundleDiscountPkr: Number(e.target.value),
                            }))
                          }
                          className="w-full px-3 py-2 text-xs border border-[#1A1A1A]/15 rounded-md tabular-nums"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={savingSettings}
                      className="px-5 py-2.5 bg-[#FF5A1F] hover:bg-[#e44d17] text-white text-xs font-semibold rounded-md cursor-pointer"
                    >
                      {savingSettings ? 'Saving Store Settings...' : 'Save Live Store Settings'}
                    </button>
                  </form>

                  {/* Grant Client Admin Access */}
                  <div className="p-5 bg-white rounded-lg border border-[#1A1A1A]/10 space-y-4">
                    <div className="flex items-start gap-2.5">
                      <KeyRound className="w-5 h-5 text-[#FF5A1F] shrink-0 mt-0.5" />
                      <div>
                        <h3 className="font-display text-2xl font-bold text-[#111111]">
                          Client Co-Owner Access Handover
                        </h3>
                        <p className="text-xs text-[#1A1A1A]/70 mt-0.5">
                          Have your client open Store Owner Admin, sign in with their Google account, and click Copy UID. Paste their UID below to grant full Admin Dashboard access.
                        </p>
                      </div>
                    </div>

                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!newAdminUid.trim()) return;
                        setActionMsg('');
                        try {
                          await addAdminMember(newAdminUid, newAdminLabel || 'Client Owner');
                          setNewAdminUid('');
                          setNewAdminLabel('');
                          await loadAdminData();
                          setActionMsg('Client UID granted Admin Dashboard access.');
                        } catch (err: unknown) {
                          setActionMsg(
                            err instanceof Error ? err.message : 'Failed to add client UID.'
                          );
                        }
                      }}
                      className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
                    >
                      <input
                        type="text"
                        required
                        value={newAdminUid}
                        onChange={(e) => setNewAdminUid(e.target.value)}
                        placeholder="Paste Client Google UID"
                        className="px-3 py-2 text-xs border border-[#1A1A1A]/15 rounded-md font-mono"
                      />
                      <input
                        type="text"
                        value={newAdminLabel}
                        onChange={(e) => setNewAdminLabel(e.target.value)}
                        placeholder="Owner Name (e.g. Ali Store Manager)"
                        className="px-3 py-2 text-xs border border-[#1A1A1A]/15 rounded-md"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 bg-[#111111] hover:bg-[#1A1A1A] text-[#FAF9F6] text-xs font-semibold rounded-md cursor-pointer"
                      >
                        Grant Admin Access
                      </button>
                    </form>

                    {adminMembers.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-[#1A1A1A]/10">
                        <p className="text-[11px] font-semibold text-[#1A1A1A]/60">
                          Authorized Client UIDs
                        </p>
                        {adminMembers.map((member) => (
                          <div
                            key={member.uid}
                            className="flex items-center justify-between gap-2 p-2.5 bg-[#FAF9F6] rounded border border-[#1A1A1A]/10 text-xs"
                          >
                            <div>
                              <span className="font-semibold text-[#111111]">{member.label}</span>
                              <span className="ml-2 font-mono text-[11px] text-[#1A1A1A]/60">
                                {member.uid}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                await removeAdminMember(member.uid);
                                await loadAdminData();
                              }}
                              aria-label={`Remove ${member.label}`}
                              className="text-[#1A1A1A]/50 hover:text-[#FF5A1F] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
