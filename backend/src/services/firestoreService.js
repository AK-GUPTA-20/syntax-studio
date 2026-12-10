import { getFirestore } from '../firebase/firebaseAdmin.js';

export class FirestoreService {
  constructor(collectionName) {
    this.collectionName = collectionName;
  }

  get db() {
    return getFirestore();
  }

  async getAll() {
    const snapshot = await this.db.collection(this.collectionName).get();
    const items = [];
    snapshot.forEach(doc => {
      items.push({ id: doc.id, ...doc.data() });
    });
    return items;
  }

  async getById(id) {
    const docRef = this.db.collection(this.collectionName).doc(id);
    const doc = await docRef.get();
    if (!doc.exists) return null;
    return { id: doc.id, ...doc.data() };
  }

  async getByField(field, value) {
    const snapshot = await this.db
      .collection(this.collectionName)
      .where(field, '==', value)
      .limit(1)
      .get();
    if (snapshot.empty) return null;
    const doc = snapshot.docs[0];
    return { id: doc.id, ...doc.data() };
  }

  /**
   * Bounded ordered query with optional field projection, equality filters,
   * and cursor pagination (startAfterCursor) to avoid full-collection scans.
   */
  async queryOrdered({
    orderByField = 'createdAt',
    direction = 'desc',
    limit = 50,
    startAfterCursor = null,
    selectFields = null,
    filters = [],
  } = {}) {
    let query = this.db.collection(this.collectionName);

    for (const f of filters) {
      if (f?.field && f?.op && f.value !== undefined) {
        query = query.where(f.field, f.op, f.value);
      }
    }

    if (Array.isArray(selectFields) && selectFields.length > 0 && typeof query.select === 'function') {
      query = query.select(...selectFields);
    }

    query = query.orderBy(orderByField, direction);

    if (startAfterCursor !== null && startAfterCursor !== undefined && startAfterCursor !== '') {
      query = query.startAfter(startAfterCursor);
    }

    const safeLimit = Math.max(1, Math.min(200, parseInt(limit, 10) || 50));
    query = query.limit(safeLimit);

    const snapshot = await query.get();
    const items = [];
    snapshot.forEach((doc) => {
      items.push({ id: doc.id, ...doc.data() });
    });
    return items;
  }

  async create(data) {
    const collectionRef = this.db.collection(this.collectionName);
    const id = data.id || `doc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const payload = { ...data, id, createdAt: data.createdAt || new Date().toISOString() };
    await collectionRef.doc(id).set(payload);
    return payload;
  }

  async update(id, data) {
    const docRef = this.db.collection(this.collectionName).doc(id);
    const existing = await docRef.get();
    if (!existing.exists) return null;
    const payload = { ...data, updatedAt: new Date().toISOString() };
    await docRef.update(payload);
    return { ...existing.data(), ...payload, id: existing.id };
  }

  async delete(id) {
    const docRef = this.db.collection(this.collectionName).doc(id);
    const existing = await docRef.get();
    if (!existing.exists) return false;
    await docRef.delete();
    return true;
  }
}
