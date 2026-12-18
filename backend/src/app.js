import express from 'express';
import cors from 'cors';
import compression from 'compression';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from './config/env.js';
import {
  healthLimiter,
  publicReadLimiter,
  publicOrAdminMutationLimiter
} from './middleware/rateLimiter.js';
import { csrfProtection } from './middleware/csrfProtection.js';
import { noSqlInjectionSanitizer } from './middleware/noSqlInjectionSanitizer.js';
import { hppProtection } from './middleware/hppProtection.js';
import { getRedisStatus } from './config/redisClient.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { redactUrlQuerySecrets } from './utils/logSanitizer.js';

// Route imports
import projectRoutes from './routes/projectRoutes.js';
import teamRoutes from './routes/teamRoutes.js';
import serviceRoutes from './routes/serviceRoutes.js';
import testimonialRoutes from './routes/testimonialRoutes.js';
import contactRoutes from './routes/contactRoutes.js';
import blogRoutes from './routes/blogRoutes.js';
import authRoutes from './routes/authRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import verificationRoutes from './routes/verificationRoutes.js';

const app = express();

// Enable gzip/deflate HTTP compression for JSON API responses
app.use(compression());

// Trust reverse proxy (enables correct client IP retrieval for rate limiters behind Cloudflare/Render/Vercel)
app.set('trust proxy', 1);

// Hide server fingerprint
app.disable('x-powered-by');

// Security HTTP headers with Helmet & HSTS & CSP
app.use(helmet({
  crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'"],
      fontSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https://ik.imagekit.io'],
      connectSrc: [
        "'self'",
        'https://*.firebaseio.com',
        'https://*.googleapis.com',
        'https://api.resend.com'
      ],
      frameAncestors: ["'none'"],
      objectSrc: ["'none'"],
      baseUri: ["'none'"],
      upgradeInsecureRequests: config.nodeEnv === 'production' ? [] : null,
    }
  },
  hsts: {
    maxAge: 31536000, // 1 year
    includeSubDomains: true,
    preload: true
  },
  frameguard: {
    action: 'deny' // Anti-Clickjacking
  },
  noSniff: true, // X-Content-Type-Options: nosniff
  xssFilter: true, // Legacy X-XSS-Protection compat
  referrerPolicy: {
    policy: 'strict-origin-when-cross-origin'
  }
}));

// Enforce strict Permissions-Policy across all backend endpoints
app.use((req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  next();
});

import { isOriginAllowed } from './config/corsOrigins.js';

// Strict origin-locked CORS configuration supporting Vercel domains, localhost, and preflights
const corsOptions = {
  origin: (origin, callback) => {
    if (isOriginAllowed(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'X-CSRF-Token',
    'X-MFA-Step-Up',
    'Accept',
    'Origin'
  ],
  exposedHeaders: ['Content-Range', 'X-Content-Range', 'X-Next-Cursor'],
  optionsSuccessStatus: 200,
  maxAge: 86400 // Cache preflight response for 24 hours
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

// Request logger (scrub PII & verification query parameters)
if (config.nodeEnv !== 'test') {
  morgan.token('url', (req) => redactUrlQuerySecrets(req.originalUrl || req.url || ''));
  app.use(morgan('dev'));
}

// Body parsers with bounded payload limits (10mb reserved strictly for image uploads, 1mb otherwise)
app.use('/api/upload', express.json({ limit: '10mb' }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// HTTP Parameter Pollution, NoSQL Injection & Prototype Pollution Sanitizers
app.use(hppProtection());
app.use(noSqlInjectionSanitizer);

// CSRF Defense middleware for state-changing endpoints
app.use('/api', csrfProtection);

// Health check endpoint (isolated lightweight rate limit)
app.get('/api/health', healthLimiter, (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const redis = getRedisStatus();
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'Syntax Studio Agency Backend',
    version: '1.0.0',
    distributedRateLimit: redis.configured ? (redis.ready ? 'redis-active' : 'redis-degraded') : 'single-instance-memory'
  });
});

const sameOriginResource = (req, res, next) => {
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  next();
};

// Mount modular REST API routes with route-specific rate limiters & CORP isolation
app.use('/api/projects', publicOrAdminMutationLimiter, projectRoutes);
app.use('/api/team', publicOrAdminMutationLimiter, teamRoutes);
app.use('/api/services', publicOrAdminMutationLimiter, serviceRoutes);
app.use('/api/testimonials', publicOrAdminMutationLimiter, testimonialRoutes);
app.use('/api/blog', publicOrAdminMutationLimiter, blogRoutes);
app.use('/api/settings', publicOrAdminMutationLimiter, settingsRoutes);
app.use('/api/contact', sameOriginResource, contactRoutes);
app.use('/api/auth', sameOriginResource, authRoutes);
app.use('/api/upload', sameOriginResource, uploadRoutes);
app.use('/api/verification', verificationRoutes);

// Error handling middleware (apply publicReadLimiter to guard 404 floods)
app.use('/api', publicReadLimiter, notFoundHandler);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
