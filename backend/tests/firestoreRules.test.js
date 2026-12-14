import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where } from 'firebase/firestore';

/**
 * Automated Cloud Firestore Security Rules Test Suite.
 * Run with Firebase Emulator Suite (requires Java JDK 17+):
 *   npm run test:rules
 */
const RULES_PATH = path.resolve(process.cwd(), '..', 'firestore.rules');
const PROJECT_ID = 'syntax-studio-rules-test';

const HAS_EMULATOR_ENV = Boolean(process.env.FIRESTORE_EMULATOR_HOST);

test('Firestore Security Rules matrix (requires Firestore Emulator Suite)', { skip: !HAS_EMULATOR_ENV ? 'FIRESTORE_EMULATOR_HOST not active (run via npm run test:rules with JDK installed)' : false }, async () => {
  const rules = fs.readFileSync(RULES_PATH, 'utf8');
  const testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules },
  });

  try {
    // Seed initial test documents via disabled-rules admin helper
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      await setDoc(doc(db, 'blogPosts', 'pub_post'), {
        title: 'Published Architecture Guide',
        slug: 'published-guide',
        published: true,
      });
      await setDoc(doc(db, 'blogPosts', 'draft_post'), {
        title: 'Secret Internal Draft',
        slug: 'secret-draft',
        published: false,
      });
      await setDoc(doc(db, 'projects', 'proj_1'), {
        title: 'Client Case Study',
      });
      await setDoc(doc(db, 'users', 'user_a'), {
        email: 'usera@example.com',
        name: 'User A',
        role: 'client',
      });
      await setDoc(doc(db, 'users', 'user_b'), {
        email: 'userb@example.com',
        name: 'User B',
        role: 'client',
      });
      await setDoc(doc(db, 'settings', 'general'), {
        promoCode: 'SECRET',
      });
      await setDoc(doc(db, 'contactMessages', 'msg_1'), {
        name: 'Lead',
        email: 'lead@example.com',
        message: 'Private client inquiry text',
        status: 'new',
      });
      await setDoc(doc(db, 'auditLogs', 'audit_1'), {
        eventType: 'AUTH_LOGIN_SUCCESS',
      });
      await setDoc(doc(db, 'emailVerifications', 'ver_1'), {
        otpHash: 'hashed',
      });
      await setDoc(doc(db, 'adminMfaConfig', 'primary'), {
        enabled: true,
        encryptedSecret: 'v1:cipher',
      });
    });

    const anonDb = testEnv.unauthenticatedContext().firestore();
    const userADb = testEnv.authenticatedContext('user_a', { email: 'usera@example.com' }).firestore();
    const adminDb = testEnv.authenticatedContext('admin_uid', { admin: true, email: 'admin@syntaxstudio.dev' }).firestore();

    // 1. Public content & published vs unpublished blogPosts
    await assertSucceeds(getDoc(doc(anonDb, 'projects', 'proj_1')));
    await assertSucceeds(getDoc(doc(anonDb, 'blogPosts', 'pub_post')));
    await assertFails(getDoc(doc(anonDb, 'blogPosts', 'draft_post')));
    await assertFails(getDoc(doc(userADb, 'blogPosts', 'draft_post')));
    await assertSucceeds(getDoc(doc(adminDb, 'blogPosts', 'draft_post')));

    // 2. PII & private collection protections for anonymous & non-admin users
    await assertFails(getDoc(doc(anonDb, 'settings', 'general')));
    await assertFails(getDoc(doc(anonDb, 'contactMessages', 'msg_1')));
    await assertFails(getDoc(doc(anonDb, 'auditLogs', 'audit_1')));
    await assertFails(getDoc(doc(anonDb, 'emailVerifications', 'ver_1')));
    await assertFails(getDoc(doc(anonDb, 'adminMfaConfig', 'primary')));
    await assertFails(getDocs(collection(anonDb, 'users')));

    // 3. Document ownership & cross-user isolation + privilege escalation block
    await assertSucceeds(getDoc(doc(userADb, 'users', 'user_a')));
    await assertFails(getDoc(doc(userADb, 'users', 'user_b')));
    await assertFails(updateDoc(doc(userADb, 'users', 'user_a'), { role: 'admin', name: 'Hacked' }));
    await assertSucceeds(updateDoc(doc(userADb, 'users', 'user_a'), { name: 'Updated User A' }));
    await assertFails(deleteDoc(doc(userADb, 'users', 'user_a')));

    // 4. Valid public contact submission works; mass-assigning status='paid' fails
    await assertSucceeds(
      setDoc(doc(anonDb, 'contactMessages', 'msg_new'), {
        name: 'Alice Client',
        email: 'alice@example.com',
        message: 'Looking for full-stack development support.',
        status: 'new',
      })
    );
    await assertFails(
      setDoc(doc(anonDb, 'contactMessages', 'msg_bad'), {
        name: 'Attacker',
        email: 'bad@example.com',
        message: 'Forcing status',
        status: 'approved',
      })
    );

    // 4b. Invalid contact document structures (empty message, invalid email, oversized name)
    await assertFails(
      setDoc(doc(anonDb, 'contactMessages', 'msg_empty'), {
        name: 'Valid Name',
        email: 'valid@example.com',
        message: '',
        status: 'new',
      })
    );
    await assertFails(
      setDoc(doc(anonDb, 'contactMessages', 'msg_long_name'), {
        name: 'A'.repeat(205),
        email: 'valid@example.com',
        message: 'Normal inquiry body text.',
        status: 'new',
      })
    );

    // 5. Admin privileges & strict backend-only protection on auditLogs, emailVerifications, and adminMfaConfig
    await assertSucceeds(getDocs(query(collection(adminDb, 'contactMessages'), where('status', '==', 'new'))));
    await assertSucceeds(updateDoc(doc(adminDb, 'settings', 'general'), { promoCode: 'NEW10' }));
    await assertFails(setDoc(doc(adminDb, 'adminMfaConfig', 'primary'), { enabled: false }));
    await assertFails(getDoc(doc(adminDb, 'adminMfaConfig', 'primary')));
    await assertFails(setDoc(doc(adminDb, 'auditLogs', 'tamper'), { eventType: 'FAKE' }));
    await assertFails(getDoc(doc(adminDb, 'emailVerifications', 'ver_1')));
  } finally {
    await testEnv.cleanup();
  }
});
