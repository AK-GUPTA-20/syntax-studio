import test from 'node:test';
import assert from 'node:assert/strict';

import { validateProjectInput } from '../src/validators/projectValidator.js';
import {
  createProject,
  getProjectBySlug,
  updateProject,
  deleteProject
} from '../src/controllers/projectController.js';

import { validateServiceInput } from '../src/validators/serviceValidator.js';
import {
  createService,
  updateService,
  deleteService
} from '../src/controllers/serviceController.js';

import { validateTestimonialInput } from '../src/validators/testimonialValidator.js';
import {
  createTestimonial,
  updateTestimonial,
  deleteTestimonial
} from '../src/controllers/testimonialController.js';

import { validateTeamInput } from '../src/validators/teamValidator.js';
import {
  createTeamMember,
  updateTeamMember,
  deleteTeamMember
} from '../src/controllers/teamController.js';

import { validateSettingsInput } from '../src/validators/settingsValidator.js';
import { validateBlogPostInput } from '../src/validators/blogValidator.js';
import { sanitizeInput } from '../src/utils/sanitize.js';
import { getSettings } from '../src/controllers/settingsController.js';

import {
  validateContactInput,
  validateBlueprintUnlockInput,
  validateInquiryPatchInput
} from '../src/validators/contactValidator.js';
import { generateVerificationProof, verifyVerificationProof } from '../src/services/verificationService.js';

function makeRes() {
  return {
    statusCode: 200,
    payload: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.payload = body;
      return this;
    }
  };
}

async function runChain(middlewares, req) {
  const res = makeRes();
  for (const mw of middlewares) {
    let nextCalled = false;
    let nextErr = null;
    await mw(req, res, (err) => {
      nextCalled = true;
      nextErr = err || null;
    });
    if (nextErr) throw nextErr;
    if (res.payload && !nextCalled) return res;
  }
  return res;
}

test('Project CRUD preserves all admin fields', async () => {
  const slug = `schema-test-proj-${Date.now()}`;
  const body = {
    title: 'Schema Sync Project',
    slug,
    category: 'Web Application',
    priority: 2,
    shortDescription: 'Testing every project field across validator and controller.',
    overview: 'Detailed architectural overview.',
    keyFeatures: ['WebSockets', 'Edge Caching'],
    author: 'Akshat Gupta',
    authorSlug: 'akshat-gupta',
    year: '2026',
    accentColor: '#5FC8C8',
    coverImage: 'https://ik.imagekit.io/demo/cover.png',
    images: ['https://ik.imagekit.io/demo/shot1.png', 'https://ik.imagekit.io/demo/shot2.png'],
    technologies: ['React', 'Node.js'],
    liveUrl: 'https://example.com',
    githubUrl: 'https://github.com/example/repo',
    featured: true,
    customerName: 'Jane Doe',
    customerRating: 4.8,
    customerFeedback: 'Great execution.',
    customerDesignation: 'CTO',
    customerCompany: 'Acme Corp',
    problem: 'Slow queries',
    solution: 'Indexed caching',
    approach: 'Modular services',
    challenges: 'High concurrency',
    results: '3x throughput'
  };

  const createRes = await runChain([...validateProjectInput, createProject], {
    body,
    params: {},
    query: {},
    headers: {},
    ip: '127.0.0.1'
  });
  assert.equal(createRes.statusCode, 201);
  const created = createRes.payload.data;

  try {
    for (const [key, value] of Object.entries(body)) {
      assert.deepEqual(created[key], value, `Mismatch on field "${key}"`);
    }

    const getRes = await runChain([getProjectBySlug], {
      params: { slug },
      query: {},
      headers: {}
    });
    assert.equal(getRes.statusCode, 200);
    assert.deepEqual(getRes.payload.data.images, body.images);

    const updateRes = await runChain([...validateProjectInput, updateProject], {
      params: { id: created.id },
      body: { ...body, featured: false, customerRating: 4.9, priority: 1 },
      query: {},
      headers: {},
      ip: '127.0.0.1'
    });
    assert.equal(updateRes.statusCode, 200);
    assert.equal(updateRes.payload.data.featured, false);
    assert.equal(updateRes.payload.data.customerRating, 4.9);
    assert.equal(updateRes.payload.data.priority, 1);
  } finally {
    await runChain([deleteProject], {
      params: { id: created.id },
      query: {},
      headers: {},
      ip: '127.0.0.1'
    });
  }
});

test('Service CRUD preserves pricing, deliverables, and stack fields', async () => {
  const body = {
    code: '99',
    title: 'Schema Sync Service',
    shortDescription: 'Full-stack custom APIs and pricing test.',
    overview: 'Extended overview.',
    typicalTimeline: '2-3 Weeks',
    price: 25000,
    priceLabel: 'Starting from ₹25,000',
    order: 99,
    enabled: true,
    technologies: ['React', 'Express'],
    problemsSolved: ['Slow APIs'],
    deliverables: [{ id: 1, text: 'Production REST API', order: 1 }]
  };

  const createRes = await runChain([...validateServiceInput, createService], {
    body,
    params: {},
    query: {},
    headers: {},
    ip: '127.0.0.1'
  });
  assert.equal(createRes.statusCode, 201);
  const created = createRes.payload.data;

  try {
    assert.equal(created.price, 25000);
    assert.equal(created.priceLabel, 'Starting from ₹25,000');
    assert.equal(created.deliverables.length, 1);
    assert.deepEqual(created.problemsSolved, ['Slow APIs']);

    const updateRes = await runChain([...validateServiceInput, updateService], {
      params: { id: created.id },
      body: { ...body, price: 32000, enabled: false },
      query: {},
      headers: {},
      ip: '127.0.0.1'
    });
    assert.equal(updateRes.statusCode, 200);
    assert.equal(updateRes.payload.data.price, 32000);
    assert.equal(updateRes.payload.data.enabled, false);
  } finally {
    await runChain([deleteService], {
      params: { id: created.id },
      query: {},
      headers: {},
      ip: '127.0.0.1'
    });
  }
});

test('Testimonial CRUD preserves content, rating, projectRef, and verified', async () => {
  const body = {
    clientName: 'Test Client',
    role: 'Founder',
    company: 'TestCo',
    content: 'Delivered cleanly with strong documentation.',
    rating: 4,
    projectRef: 'schema-test-proj',
    verified: true,
    isSample: false
  };

  const createRes = await runChain([...validateTestimonialInput, createTestimonial], {
    body,
    params: {},
    query: {},
    headers: {},
    ip: '127.0.0.1'
  });
  assert.equal(createRes.statusCode, 201);
  const created = createRes.payload.data;

  try {
    assert.equal(created.content, body.content);
    assert.equal(created.rating, 4);
    assert.equal(created.projectRef, 'schema-test-proj');
    assert.equal(created.verified, true);

    const updateRes = await runChain([...validateTestimonialInput, updateTestimonial], {
      params: { id: created.id },
      body: { ...body, rating: 5, verified: false },
      query: {},
      headers: {},
      ip: '127.0.0.1'
    });
    assert.equal(updateRes.statusCode, 200);
    assert.equal(updateRes.payload.data.rating, 5);
    assert.equal(updateRes.payload.data.verified, false);
  } finally {
    await runChain([deleteTestimonial], {
      params: { id: created.id },
      query: {},
      headers: {},
      ip: '127.0.0.1'
    });
  }
});

test('Team CRUD preserves portfolio fields', async () => {
  const body = {
    name: 'Test Engineer',
    slug: `test-eng-${Date.now()}`,
    role: 'Full-Stack Developer',
    specialty: 'Distributed Systems',
    shortBio: 'Short summary',
    bio: 'Full bio',
    quote: 'Ship clean code',
    rolesTypewriter: ['Backend Architect'],
    education: { degree: 'B.Tech', institution: 'Test Univ', duration: '2022-2026', score: '9.0 CGPA' },
    stats: [{ label: 'APIs Shipped', value: 20, suffix: '+' }],
    skills: [{ category: 'Backend', items: ['Node.js', 'Redis'] }],
    contact: { email: 'test@example.com', github: 'https://github.com/test' }
  };

  const createRes = await runChain([...validateTeamInput, createTeamMember], {
    body,
    params: {},
    query: {},
    headers: {},
    ip: '127.0.0.1'
  });
  assert.equal(createRes.statusCode, 201);
  const created = createRes.payload.data;

  try {
    assert.equal(created.quote, body.quote);
    assert.deepEqual(created.stats, body.stats);
    assert.deepEqual(created.skills, body.skills);

    const updateRes = await runChain([...validateTeamInput, updateTeamMember], {
      params: { id: created.id },
      body: { ...body, role: 'Principal Architect' },
      query: {},
      headers: {},
      ip: '127.0.0.1'
    });
    assert.equal(updateRes.statusCode, 200);
    assert.equal(updateRes.payload.data.role, 'Principal Architect');
  } finally {
    await runChain([deleteTeamMember], {
      params: { id: created.id },
      query: {},
      headers: {},
      ip: '127.0.0.1'
    });
  }
});

test('Settings hydration and validators accept estimator, payment, and CRO fields', async () => {
  const settingsGet = await runChain([getSettings], { params: {}, query: {}, headers: {} });
  assert.equal(settingsGet.statusCode, 200);
  const s = settingsGet.payload.data;
  assert.ok(s.estimatorConfig?.projectTypes?.length > 0);
  assert.ok(s.paymentDetails?.milestoneBreakdown?.length > 0);
  assert.ok(s.unlockableCaseStudy);

  const valRes = await runChain(validateSettingsInput, {
    body: {
      estimatorConfig: s.estimatorConfig,
      paymentDetails: { ...s.paymentDetails, upiId: 'studio@okicici', gstEnabled: true, gstPercentage: 18 },
      unlockableCaseStudy: s.unlockableCaseStudy,
      contactStats: [{ value: '24h', label: 'Response SLA' }]
    },
    params: {},
    query: {},
    headers: {}
  });
  assert.equal(valRes.payload, null);
});

test('Blueprint unlock and inquiry billing patch validators work as expected', async () => {
  const unlockOk = await runChain(validateBlueprintUnlockInput, {
    body: { email: 'founder@startup.com' },
    params: {},
    query: {},
    headers: {}
  });
  assert.equal(unlockOk.payload, null);

  const patchOk = await runChain(validateInquiryPatchInput, {
    body: {
      status: 'contacted',
      quotedAmount: 35000,
      paymentStatus: 'advance_paid',
      paymentReference: 'UPI123456',
      invoiceNotes: '40% advance received'
    },
    params: {},
    query: {},
    headers: {}
  });
  assert.equal(patchOk.payload, null);
});

test('Contact validator accepts estimateDetails: null and preserves dotted/+ Gmail for verification proof', async () => {
  const email = 'First.Last+work@gmail.com';
  const proof = generateVerificationProof(email.toLowerCase());
  const req = {
    body: {
      name: 'Akshat Gupta',
      email,
      company: '',
      phone: '',
      projectType: 'Custom Engineering',
      budget: '₹15,000 – ₹30,000',
      timeline: '2 – 4 Weeks (Standard)',
      message: 'Need a production React and Node.js platform with admin workflows.',
      firebaseToken: '',
      emailVerificationProof: proof,
      estimateDetails: null,
      termsAccepted: true
    },
    params: {},
    query: {},
    headers: {}
  };

  const res = await runChain(validateContactInput, req);
  assert.equal(res.payload, null);
  assert.equal(req.body.email, 'first.last+work@gmail.com');
  assert.equal(verifyVerificationProof(proof, req.body.email), true);
});

test('sanitizeInput strips HTML tags while preserving mathematical < comparisons', () => {
  const cleaned = sanitizeInput('<b>Hello</b> query latency < 50ms <script>alert(1)</script>');
  assert.equal(cleaned, 'Hello query latency < 50ms alert(1)');
});

test('Publish content-quality validators reject placeholder features, stub articles, and blank stats', async () => {
  const badProj = await runChain(validateProjectInput, {
    body: {
      title: 'Test App',
      slug: 'test-app',
      category: 'Web Application',
      shortDescription: 'Valid summary here.',
      keyFeatures: ['Feature 1', 'Real feature']
    },
    params: {},
    query: {},
    headers: {}
  });
  assert.equal(badProj.statusCode, 400);

  const badBlog = await runChain(validateBlogPostInput, {
    body: {
      title: 'Stub Article Title',
      slug: 'stub-article-title',
      excerpt: 'Short stub excerpt for validator check.',
      content: 'Short stub ending with ellipsis...',
      published: true
    },
    params: {},
    query: {},
    headers: {}
  });
  assert.equal(badBlog.statusCode, 400);

  const badSettings = await runChain(validateSettingsInput, {
    body: {
      heroAnnouncement: 'Updated via test suite',
      stats: [{ value: '', label: 'Average API Latency' }]
    },
    params: {},
    query: {},
    headers: {}
  });
  assert.equal(badSettings.statusCode, 400);
});
