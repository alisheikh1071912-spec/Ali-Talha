import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { Product, STORE_INFO, StoreSettings } from '../data/catalog';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const ADMIN_EMAIL = 'alitalhas2011@gmail.com';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export function isVerifiedAdminUser(user: User | null): boolean {
  if (!user) return false;
  return Boolean(user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL);
}

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user) return false;
  if (isVerifiedAdminUser(user)) return true;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export type OrderStatus =
  | 'pending_verification'
  | 'verified'
  | 'dispatched'
  | 'delivered'
  | 'cancelled';

export type VerificationStatus =
  | 'unverified'
  | 'ai_verified'
  | 'flagged_for_call'
  | 'call_confirmed';

export interface OrderRecord {
  id: string;
  orderCode: string;
  customerUid: string;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  itemSummaries: string[];
  itemCount: number;
  subtotalPkr: number;
  bundleDiscountPkr: number;
  deliveryFeePkr: number;
  totalPkr: number;
  status: OrderStatus;
  verificationStatus: VerificationStatus;
  aiConfidence: number;
  verificationNotes: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CallLogRecord {
  id: string;
  orderCode: string;
  callerName: string;
  agentChannel: 'voice_call' | 'chat_concierge' | 'cod_verifier';
  outcome: 'verified' | 'flagged' | 'answered' | 'callback_requested';
  summary: string;
  createdAt?: Timestamp | null;
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120) || `item-${Date.now()}`;
}

export async function fetchFirestoreProducts(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Product);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveProductToFirestore(product: Product): Promise<void> {
  const safeId = sanitizeId(product.id);
  const path = `products/${safeId}`;
  try {
    const payload: Record<string, unknown> = {
      id: safeId,
      name: product.name.trim().slice(0, 120),
      subtitle: product.subtitle.trim().slice(0, 140),
      category: product.category,
      categoryLabel: product.categoryLabel.trim().slice(0, 60),
      pricePkr: Math.min(50000, Math.max(500, Math.round(Number(product.pricePkr) || 2000))),
      sizes: product.sizes.slice(0, 8),
      colorName: product.colorName.trim().slice(0, 60),
      fitNote: product.fitNote.trim().slice(0, 240),
      fabricSpec: product.fabricSpec.trim().slice(0, 140),
      stitchDetail: product.stitchDetail.trim().slice(0, 160),
      modelSpec: product.modelSpec.trim().slice(0, 100),
      image: product.image.trim().slice(0, 1000),
      inStockCount: Math.min(10000, Math.max(0, Math.round(Number(product.inStockCount) || 0))),
      slotType: product.slotType,
      updatedAt: serverTimestamp(),
    };
    if (product.tag && product.tag.trim()) {
      payload.tag = product.tag.trim().slice(0, 32);
    }
    await setDoc(doc(db, 'products', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProductFromFirestore(productId: string): Promise<void> {
  const safeId = sanitizeId(productId);
  const path = `products/${safeId}`;
  try {
    await deleteDoc(doc(db, 'products', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedDefaultProductsToFirestore(products: Product[]): Promise<void> {
  const path = 'products';
  try {
    const batch = writeBatch(db);
    for (const p of products.slice(0, 20)) {
      const safeId = sanitizeId(p.id);
      const payload: Record<string, unknown> = {
        id: safeId,
        name: p.name.slice(0, 120),
        subtitle: p.subtitle.slice(0, 140),
        category: p.category,
        categoryLabel: p.categoryLabel.slice(0, 60),
        pricePkr: p.pricePkr,
        sizes: p.sizes.slice(0, 8),
        colorName: p.colorName.slice(0, 60),
        fitNote: p.fitNote.slice(0, 240),
        fabricSpec: p.fabricSpec.slice(0, 140),
        stitchDetail: p.stitchDetail.slice(0, 160),
        modelSpec: p.modelSpec.slice(0, 100),
        image: p.image.slice(0, 1000),
        inStockCount: p.inStockCount,
        slotType: p.slotType,
        updatedAt: serverTimestamp(),
      };
      if (p.tag) payload.tag = p.tag.slice(0, 32);
      batch.set(doc(db, 'products', safeId), payload);
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface CreateOrderInput {
  orderCode: string;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  itemSummaries: string[];
  itemCount: number;
  subtotalPkr: number;
  bundleDiscountPkr: number;
  deliveryFeePkr: number;
  totalPkr: number;
  verificationStatus: VerificationStatus;
  aiConfidence: number;
  verificationNotes: string;
}

export async function createOrderInFirestore(input: CreateOrderInput): Promise<string> {
  const docId = sanitizeId(`ord-${input.orderCode}-${Date.now()}`);
  const path = `orders/${docId}`;
  try {
    const uid = auth.currentUser?.uid || 'guest';
    await setDoc(doc(db, 'orders', docId), {
      orderCode: input.orderCode.replace(/[^A-Z0-9-]/g, '').slice(0, 24),
      customerUid: uid,
      customerName: input.customerName.trim().slice(0, 100),
      phone: input.phone.trim().slice(0, 24),
      city: input.city.trim().slice(0, 60),
      address: input.address.trim().slice(0, 300),
      itemSummaries: input.itemSummaries.slice(0, 20).map((s) => s.slice(0, 140)),
      itemCount: Math.min(50, Math.max(1, input.itemCount)),
      subtotalPkr: Math.min(500000, Math.max(500, input.subtotalPkr)),
      bundleDiscountPkr: Math.min(50000, Math.max(0, input.bundleDiscountPkr)),
      deliveryFeePkr: Math.min(5000, Math.max(0, input.deliveryFeePkr)),
      totalPkr: Math.min(500000, Math.max(500, input.totalPkr)),
      status: 'pending_verification',
      verificationStatus: input.verificationStatus,
      aiConfidence: Math.min(100, Math.max(0, Math.round(input.aiConfidence))),
      verificationNotes: input.verificationNotes.trim().slice(0, 400),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchOrdersForAdmin(): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderForAdmin(
  orderId: string,
  updates: {
    status: OrderStatus;
    verificationStatus: VerificationStatus;
    aiConfidence: number;
    verificationNotes: string;
  }
): Promise<void> {
  const safeId = sanitizeId(orderId);
  const path = `orders/${safeId}`;
  try {
    await updateDoc(doc(db, 'orders', safeId), {
      status: updates.status,
      verificationStatus: updates.verificationStatus,
      aiConfidence: Math.min(100, Math.max(0, Math.round(updates.aiConfidence))),
      verificationNotes: updates.verificationNotes.trim().slice(0, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createCallLogInFirestore(input: {
  orderCode: string;
  callerName: string;
  agentChannel: 'voice_call' | 'chat_concierge' | 'cod_verifier';
  outcome: 'verified' | 'flagged' | 'answered' | 'callback_requested';
  summary: string;
}): Promise<void> {
  const docId = sanitizeId(`log-${Date.now()}-${Math.floor(Math.random() * 1000)}`);
  const path = `callLogs/${docId}`;
  try {
    await setDoc(doc(db, 'callLogs', docId), {
      orderCode: (input.orderCode || '').trim().slice(0, 24),
      callerName: (input.callerName || 'Store Visitor').trim().slice(0, 80),
      agentChannel: input.agentChannel,
      outcome: input.outcome,
      summary: input.summary.trim().slice(0, 500),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchCallLogsForAdmin(): Promise<CallLogRecord[]> {
  const path = 'callLogs';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CallLogRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchStoreSettings(): Promise<StoreSettings> {
  const path = 'settings/store';
  try {
    const snap = await getDoc(doc(db, 'settings', 'store'));
    if (!snap.exists()) {
      return STORE_INFO;
    }
    const data = snap.data() as Partial<StoreSettings>;
    return {
      brand: data.brand || STORE_INFO.brand,
      area: data.area || STORE_INFO.area,
      address: data.address || STORE_INFO.address,
      hours: data.hours || STORE_INFO.hours,
      whatsappNumber: data.whatsappNumber || STORE_INFO.whatsappNumber,
      mapsUrl: data.mapsUrl || STORE_INFO.mapsUrl,
      counterCode: data.counterCode || STORE_INFO.counterCode,
      freeDeliveryThreshold:
        typeof data.freeDeliveryThreshold === 'number'
          ? data.freeDeliveryThreshold
          : STORE_INFO.freeDeliveryThreshold,
      standardDeliveryFee:
        typeof data.standardDeliveryFee === 'number'
          ? data.standardDeliveryFee
          : STORE_INFO.standardDeliveryFee,
      bundleDiscountPkr:
        typeof data.bundleDiscountPkr === 'number'
          ? data.bundleDiscountPkr
          : STORE_INFO.bundleDiscountPkr,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveStoreSettings(settings: StoreSettings): Promise<void> {
  const path = 'settings/store';
  try {
    const cleanWhatsapp = settings.whatsappNumber.replace(/[^0-9]/g, '').slice(0, 20);
    await setDoc(doc(db, 'settings', 'store'), {
      brand: settings.brand.trim().slice(0, 40) || STORE_INFO.brand,
      area: settings.area.trim().slice(0, 80) || STORE_INFO.area,
      address: settings.address.trim().slice(0, 240) || STORE_INFO.address,
      hours: settings.hours.trim().slice(0, 80) || STORE_INFO.hours,
      whatsappNumber: cleanWhatsapp.length >= 8 ? cleanWhatsapp : STORE_INFO.whatsappNumber,
      mapsUrl: settings.mapsUrl.trim().slice(0, 400) || STORE_INFO.mapsUrl,
      counterCode: settings.counterCode.trim().slice(0, 24) || STORE_INFO.counterCode,
      freeDeliveryThreshold: Math.min(100000, Math.max(0, Math.round(settings.freeDeliveryThreshold))),
      standardDeliveryFee: Math.min(5000, Math.max(0, Math.round(settings.standardDeliveryFee))),
      bundleDiscountPkr: Math.min(10000, Math.max(0, Math.round(settings.bundleDiscountPkr))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface AdminMemberRecord {
  uid: string;
  label: string;
  addedAt?: Timestamp | null;
}

export async function fetchAdminMembers(): Promise<AdminMemberRecord[]> {
  const path = 'admins';
  try {
    const q = query(collection(db, path), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AdminMemberRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAdminMember(uid: string, label: string): Promise<void> {
  const safeUid = sanitizeId(uid.trim());
  const path = `admins/${safeUid}`;
  try {
    await setDoc(doc(db, 'admins', safeUid), {
      uid: safeUid,
      label: label.trim().slice(0, 80) || 'Client Owner',
      addedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeAdminMember(uid: string): Promise<void> {
  const safeUid = sanitizeId(uid.trim());
  const path = `admins/${safeUid}`;
  try {
    await deleteDoc(doc(db, 'admins', safeUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
