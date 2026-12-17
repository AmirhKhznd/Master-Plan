import type { AppDatabaseState } from '../types/manufacturing';
import { createSeedDatabaseState } from '../data/seedWorkbookData';

const DB_NAME = 'mp_control_system_db';
const DB_VERSION = 1;
const STORE_NAME = 'app_state';
const STATE_KEY = 'master_plan_v1';
const LOCAL_BACKUP_KEY = 'mp_control_system_backup_v1';
const PREF_THEME_KEY = 'mp_theme_preference';

export interface ImportValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  summary?: {
    products: number;
    components: number;
    scenarios: number;
    planItems: number;
    productionOrders: number;
    correctiveActions: number;
  };
  parsedState?: AppDatabaseState;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function loadAppState(): Promise<AppDatabaseState> {
  try {
    const db = await openDatabase();
    const loaded = await new Promise<AppDatabaseState | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => resolve(req.result as AppDatabaseState | undefined);
      req.onerror = () => reject(req.error);
    });
    if (loaded && loaded.schemaVersion === 1 && Array.isArray(loaded.products)) {
      return loaded;
    }
  } catch {
    // Fallback to localStorage if IndexedDB is blocked
    try {
      const raw = localStorage.getItem(LOCAL_BACKUP_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AppDatabaseState;
        if (parsed && parsed.schemaVersion === 1 && Array.isArray(parsed.products)) {
          return parsed;
        }
      }
    } catch {
      // ignore parse errors
    }
  }

  const seed = createSeedDatabaseState();
  await saveAppState(seed);
  return seed;
}

export async function saveAppState(state: AppDatabaseState): Promise<void> {
  const updated: AppDatabaseState = {
    ...state,
    lastSavedAt: new Date().toISOString(),
  };

  try {
    localStorage.setItem(PREF_THEME_KEY, updated.preferences.theme);
  } catch {
    // ignore
  }

  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(updated, STATE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Fallback mirror in localStorage
    try {
      localStorage.setItem(LOCAL_BACKUP_KEY, JSON.stringify(updated));
    } catch {
      // ignore quota errors
    }
  }
}

export async function saveLocalBackupSnapshot(state: AppDatabaseState): Promise<string> {
  const stamped = {
    ...state,
    lastSavedAt: new Date().toISOString(),
  };
  localStorage.setItem(LOCAL_BACKUP_KEY, JSON.stringify(stamped));
  return stamped.lastSavedAt;
}

export function loadLocalBackupSnapshot(): AppDatabaseState | null {
  const raw = localStorage.getItem(LOCAL_BACKUP_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AppDatabaseState;
  } catch {
    return null;
  }
}

export function validateImportedJson(rawJson: string): ImportValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      valid: false,
      errors: ['ساختار فایل JSON نامعتبر است و قابل تجزیه نیست.'],
      warnings: [],
    };
  }

  if (!parsed || typeof parsed !== 'object') {
    return {
      valid: false,
      errors: ['ساختار ریشه فایل باید یک آبجکت معتبر باشد.'],
      warnings: [],
    };
  }

  const data = parsed as Partial<AppDatabaseState>;
  if (typeof data.schemaVersion !== 'number') {
    errors.push('فیلد schemaVersion در فایل ورودی وجود ندارد.');
  }
  if (!Array.isArray(data.products) || data.products.length === 0) {
    errors.push('فهرست محصولات (products) خالی یا نامعتبر است.');
  }
  if (!Array.isArray(data.components)) {
    errors.push('فهرست اجزای محصول (components) وجود ندارد.');
  }
  if (!Array.isArray(data.scenarios) || data.scenarios.length === 0) {
    errors.push('فهرست سناریوها (scenarios) وجود ندارد.');
  }
  if (!Array.isArray(data.planItems)) {
    errors.push('فهرست ردیف‌های برنامه‌ریزی (planItems) وجود ندارد.');
  }

  if (errors.length > 0) {
    return { valid: false, errors, warnings };
  }

  // Referential integrity & duplicate checks
  const productIds = new Set<string>();
  for (const p of data.products!) {
    if (!p.id || !p.name) {
      errors.push('یک یا چند محصول فاقد شناسه یا نام معتبر هستند.');
      break;
    }
    if (productIds.has(p.id)) {
      warnings.push(`شناسه تکراری محصول یافت شد: ${p.id}`);
    }
    productIds.add(p.id);
  }

  const componentIds = new Set<string>();
  for (const c of data.components!) {
    if (!productIds.has(c.productId)) {
      warnings.push(`جزء «${c.name}» به محصول ناموجود (${c.productId}) ارجاع دارد.`);
    }
    componentIds.add(c.id);
  }

  for (const item of data.planItems!) {
    if (!productIds.has(item.productId) || !componentIds.has(item.componentId)) {
      warnings.push(`ردیف برنامه ${item.id} دارای ارجاع نامعتبر به محصول یا جزء است.`);
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors, warnings };
  }

  const seed = createSeedDatabaseState();
  const normalized: AppDatabaseState = {
    ...seed,
    ...data,
    schemaVersion: 1,
    lastSavedAt: new Date().toISOString(),
    preferences: {
      ...seed.preferences,
      ...(data.preferences || {}),
    },
  };

  return {
    valid: true,
    errors: [],
    warnings,
    summary: {
      products: normalized.products.length,
      components: normalized.components.length,
      scenarios: normalized.scenarios.length,
      planItems: normalized.planItems.length,
      productionOrders: normalized.productionOrders.length,
      correctiveActions: normalized.correctiveActions.length,
    },
    parsedState: normalized,
  };
}
