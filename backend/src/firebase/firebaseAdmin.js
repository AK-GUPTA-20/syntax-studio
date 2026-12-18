import admin from 'firebase-admin';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from '../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../data');
const DATA_FILE = path.join(DATA_DIR, 'firestore_data.json');

let isRealFirebase = false;
let dbInstance = null;

// Initialize Firebase Admin if credentials are supplied
try {
  if (config.firebase.serviceAccountPath) {
    admin.initializeApp({
      credential: admin.credential.cert(config.firebase.serviceAccountPath),
    });
    dbInstance = admin.firestore();
    isRealFirebase = true;
    console.log('🔥 [Firebase] Initialized with Service Account file');
  } else if (config.firebase.projectId && config.firebase.clientEmail && config.firebase.privateKey) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: config.firebase.projectId,
        clientEmail: config.firebase.clientEmail,
        privateKey: config.firebase.privateKey,
      }),
    });
    dbInstance = admin.firestore();
    isRealFirebase = true;
    console.log('🔥 [Firebase] Initialized with Environment Variables');
  } else {
    console.log('ℹ️ [Firebase] No credentials in .env. Initializing Persistent Local Firestore Engine.');
  }
} catch (error) {
  console.warn('⚠️ [Firebase] Could not initialize Firebase Admin SDK:', error.message);
  console.log('ℹ️ [Firebase] Falling back to Persistent Local Firestore Engine.');
}

// In-Memory & File-Persistent Firestore simulation engine
class MockDocRef {
  constructor(collectionRef, id) {
    this.collectionRef = collectionRef;
    this.id = id;
  }

  async get() {
    const data = this.collectionRef.store.get(this.id);
    return {
      id: this.id,
      exists: !!data,
      data: () => (data ? { ...data } : undefined)
    };
  }

  async set(data, options = {}) {
    const existing = options.merge ? this.collectionRef.store.get(this.id) || {} : {};
    const updated = { ...existing, ...data, id: this.id, updatedAt: new Date().toISOString() };
    if (!existing.createdAt) updated.createdAt = new Date().toISOString();
    this.collectionRef.store.set(this.id, updated);
    this.collectionRef.firestore.persist();
    return { writeTime: new Date() };
  }

  async update(data) {
    const existing = this.collectionRef.store.get(this.id);
    if (!existing) {
      throw new Error(`Document with id ${this.id} does not exist`);
    }
    const updated = { ...existing, ...data, updatedAt: new Date().toISOString() };
    this.collectionRef.store.set(this.id, updated);
    this.collectionRef.firestore.persist();
    return { writeTime: new Date() };
  }

  async delete() {
    this.collectionRef.store.delete(this.id);
    this.collectionRef.firestore.persist();
    return { writeTime: new Date() };
  }
}

class MockQuery {
  constructor(collectionRef, filters = [], orderBys = [], limitCount = null, startAfterCursor = null, selectFields = null) {
    this.collectionRef = collectionRef;
    this.filters = filters;
    this.orderBys = orderBys;
    this.limitCount = limitCount;
    this.startAfterCursor = startAfterCursor;
    this.selectFields = selectFields;
  }

  where(field, op, value) {
    return new MockQuery(
      this.collectionRef,
      [...this.filters, { field, op, value }],
      this.orderBys,
      this.limitCount,
      this.startAfterCursor,
      this.selectFields
    );
  }

  orderBy(field, direction = 'asc') {
    return new MockQuery(
      this.collectionRef,
      this.filters,
      [...this.orderBys, { field, direction: String(direction).toLowerCase() }],
      this.limitCount,
      this.startAfterCursor,
      this.selectFields
    );
  }

  limit(n) {
    return new MockQuery(
      this.collectionRef,
      this.filters,
      this.orderBys,
      n,
      this.startAfterCursor,
      this.selectFields
    );
  }

  startAfter(cursor) {
    return new MockQuery(
      this.collectionRef,
      this.filters,
      this.orderBys,
      this.limitCount,
      cursor,
      this.selectFields
    );
  }

  select(...fields) {
    return new MockQuery(
      this.collectionRef,
      this.filters,
      this.orderBys,
      this.limitCount,
      this.startAfterCursor,
      fields.flat()
    );
  }

  async get() {
    let items = Array.from(this.collectionRef.store.values());

    for (const { field, op, value } of this.filters) {
      items = items.filter((item) => {
        if (op === '==') return item[field] === value;
        if (op === '!=') return item[field] !== value;
        if (op === 'in') return Array.isArray(value) && value.includes(item[field]);
        return true;
      });
    }

    if (this.orderBys.length > 0) {
      items.sort((a, b) => {
        for (const { field, direction } of this.orderBys) {
          const av = a[field] ?? '';
          const bv = b[field] ?? '';
          if (av < bv) return direction === 'desc' ? 1 : -1;
          if (av > bv) return direction === 'desc' ? -1 : 1;
        }
        return 0;
      });
    }

    if (this.startAfterCursor !== null && this.startAfterCursor !== undefined && this.orderBys.length > 0) {
      const cursorVal =
        typeof this.startAfterCursor === 'object' && this.startAfterCursor?.data
          ? this.startAfterCursor.data()?.[this.orderBys[0].field]
          : this.startAfterCursor;
      const { field, direction } = this.orderBys[0];
      items = items.filter((item) => {
        const val = item[field] ?? '';
        return direction === 'desc' ? val < cursorVal : val > cursorVal;
      });
    }

    if (typeof this.limitCount === 'number' && this.limitCount >= 0) {
      items = items.slice(0, this.limitCount);
    }

    const docs = items.map((doc) => {
      let dataObj = { ...doc };
      if (Array.isArray(this.selectFields) && this.selectFields.length > 0) {
        const projected = {};
        for (const f of this.selectFields) {
          if (f in dataObj) projected[f] = dataObj[f];
        }
        dataObj = projected;
      }
      return {
        id: doc.id,
        exists: true,
        data: () => ({ ...dataObj }),
      };
    });

    return {
      docs,
      empty: docs.length === 0,
      size: docs.length,
      forEach: (fn) => docs.forEach(fn),
    };
  }
}

class MockCollectionRef {
  constructor(firestore, name, initialItems = []) {
    this.firestore = firestore;
    this.name = name;
    this.store = new Map();
    initialItems.forEach(item => {
      const id = item.id || `doc_${Math.random().toString(36).slice(2, 9)}`;
      this.store.set(id, { ...item, id, createdAt: item.createdAt || new Date().toISOString() });
    });
  }

  doc(id) {
    const docId = id || `doc_${Math.random().toString(36).slice(2, 9)}`;
    return new MockDocRef(this, docId);
  }

  async add(data) {
    const id = data.id || `doc_${Math.random().toString(36).slice(2, 9)}`;
    const newItem = { ...data, id, createdAt: new Date().toISOString() };
    this.store.set(id, newItem);
    this.firestore.persist();
    return new MockDocRef(this, id);
  }

  async get() {
    return new MockQuery(this).get();
  }

  where(field, op, value) {
    return new MockQuery(this, [{ field, op, value }]);
  }

  orderBy(field, direction = 'asc') {
    return new MockQuery(this, [], [{ field, direction }]);
  }

  limit(n) {
    return new MockQuery(this, [], [], n);
  }

  select(...fields) {
    return new MockQuery(this, [], [], null, null, fields.flat());
  }
}

class MockFirestore {
  constructor() {
    this.collections = new Map();
    this.loadFromDisk();
  }

  loadFromDisk() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }

      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf8');
        const parsed = JSON.parse(raw);
        console.log('💾 [Persistence] Loaded persistent database from firestore_data.json');

        this.collections.set('projects', new MockCollectionRef(this, 'projects', parsed.projects || []));
        this.collections.set('teamMembers', new MockCollectionRef(this, 'teamMembers', parsed.teamMembers || []));
        this.collections.set('services', new MockCollectionRef(this, 'services', parsed.services || []));
        this.collections.set('testimonials', new MockCollectionRef(this, 'testimonials', parsed.testimonials || []));
        this.collections.set('blogPosts', new MockCollectionRef(this, 'blogPosts', parsed.blogPosts || []));
        this.collections.set('contactMessages', new MockCollectionRef(this, 'contactMessages', parsed.contactMessages || []));
        this.collections.set('settings', new MockCollectionRef(this, 'settings', parsed.settings || [{ id: 'general' }]));
        return;
      }
    } catch (err) {
      console.warn('⚠️ [Persistence] Failed to read firestore_data.json, initializing fresh defaults:', err.message);
    }

    // Default initialization
    this.collections.set('projects', new MockCollectionRef(this, 'projects', []));
    this.collections.set('teamMembers', new MockCollectionRef(this, 'teamMembers', []));
    this.collections.set('services', new MockCollectionRef(this, 'services', []));
    this.collections.set('testimonials', new MockCollectionRef(this, 'testimonials', []));
    this.collections.set('blogPosts', new MockCollectionRef(this, 'blogPosts', []));
    this.collections.set('contactMessages', new MockCollectionRef(this, 'contactMessages', []));
    this.collections.set('settings', new MockCollectionRef(this, 'settings', [{ id: 'general' }]));
    this.persist();
  }

  persist() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }

      const dump = {};
      for (const [colName, colRef] of this.collections.entries()) {
        dump[colName] = Array.from(colRef.store.values());
      }

      fs.writeFileSync(DATA_FILE, JSON.stringify(dump, null, 2), 'utf8');
    } catch (err) {
      console.error('💥 [Persistence Error]:', err.message);
    }
  }

  collection(name) {
    if (!this.collections.has(name)) {
      this.collections.set(name, new MockCollectionRef(this, name));
    }
    return this.collections.get(name);
  }
}

export const getFirestore = () => {
  if (isRealFirebase && dbInstance) {
    return dbInstance;
  }
  if (config.nodeEnv === 'production') {
    throw new Error('CRITICAL: Firebase Admin Firestore is required in production mode.');
  }
  if (!global._mockFirestoreInstance) {
    global._mockFirestoreInstance = new MockFirestore();
  }
  return global._mockFirestoreInstance;
};

export const getAdminAuth = () => {
  if (isRealFirebase) {
    return admin.auth();
  }
  if (config.nodeEnv === 'production') {
    throw new Error('CRITICAL: Firebase Admin Auth is required in production mode.');
  }
  return {
    verifyIdToken: async (token) => {
      if (config.adminAccessToken && token === config.adminAccessToken) {
        return { uid: 'admin_1', email: 'admin@syntaxstudio.dev', role: 'admin' };
      }
      if (config.nodeEnv !== 'production' && token === 'admin_token_valid') {
        return { uid: 'admin_1', email: 'admin@syntaxstudio.dev', role: 'admin' };
      }
      throw new Error('Invalid token');
    }
  };
};

export { isRealFirebase };
