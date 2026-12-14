import { Router } from 'express';
import {
  handleSendVerification,
  handleVerifyOtp,
  handleVerifyEmailLink,
  handleCheckVerificationStatus
} from '../controllers/verificationController.js';
import { verificationLimiter, publicReadLimiter } from '../middleware/rateLimiter.js';
import {
  validateZod,
  zodVerificationSendSchema,
  zodVerificationOtpSchema,
  zodVerificationLinkQuerySchema,
  zodVerificationStatusQuerySchema
} from '../validators/zodMiddleware.js';

const router = Router();

// Dispatch Resend verification email (OTP + Clickable link)
router.post('/send-code', verificationLimiter, validateZod({ body: zodVerificationSendSchema }), handleSendVerification);

// Resend alias
router.post('/resend', verificationLimiter, validateZod({ body: zodVerificationSendSchema }), handleSendVerification);

// Verify 6-digit OTP code entered from frontend
router.post('/verify-otp', verificationLimiter, validateZod({ body: zodVerificationOtpSchema }), handleVerifyOtp);

// Verify email when user clicks the link in their email
router.get('/verify-email', publicReadLimiter, validateZod({ query: zodVerificationLinkQuerySchema }), handleVerifyEmailLink);

// Check if an email is already verified
router.get('/status', publicReadLimiter, validateZod({ query: zodVerificationStatusQuerySchema }), handleCheckVerificationStatus);

export default router;
