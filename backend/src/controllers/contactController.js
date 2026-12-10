import { FirestoreService } from '../services/firestoreService.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { getAdminAuth } from '../firebase/firebaseAdmin.js';
import { checkEmailVerification } from '../services/verificationService.js';
import { sendConfirmationEmail, sendInvoiceEmail } from '../services/emailService.js';
import { sanitizeInput, sanitizeObject } from '../utils/sanitize.js';
import { config } from '../config/env.js';
import { logAuditEvent, AuditEventType } from '../services/auditLogger.js';
import { getCachedSettingsEntry } from './settingsController.js';

const contactService = new FirestoreService('contactMessages');
const usersService = new FirestoreService('users');

export const submitContactForm = async (req, res, next) => {
  try {
    const {
      name,
      email,
      company,
      phone,
      projectType,
      budget,
      timeline,
      message,
      firebaseToken,
      emailVerificationProof,
      code,
      promoCode,
      termsAccepted,
      estimateDetails
    } = req.body;

    const cleanedEmail = sanitizeInput((email || '').toLowerCase(), 100);

    // Normalize Indian phone number to E.164 (+91XXXXXXXXXX)
    let normalizedPhone = '';
    if (phone && typeof phone === 'string' && phone.trim()) {
      const digits = phone.replace(/[\s\-\(\)]/g, '').replace(/^(\+91|91|0)/, '');
      if (/^[6-9]\d{9}$/.test(digits)) {
        normalizedPhone = `+91${digits}`;
      }
    }

    // 1. Verify Phone via Firebase Phone Auth if phone token is provided
    let decodedToken = null;
    let isPhoneVerified = false;
    if (firebaseToken) {
      try {
        const auth = getAdminAuth();
        if (auth) {
          decodedToken = await auth.verifyIdToken(firebaseToken);
          const tokenPhone = decodedToken?.phone_number || '';
          if (tokenPhone && normalizedPhone && (tokenPhone === normalizedPhone || tokenPhone.endsWith(normalizedPhone.slice(-10)))) {
            isPhoneVerified = true;
          }
        }
      } catch { /* non-fatal — phone verification optional */ }
    }

    // 2. Verify Email via Resend-based verification service
    const isEmailVerified = await checkEmailVerification(cleanedEmail, emailVerificationProof);

    // 3. Ensure at least one verification method succeeded
    if (!isEmailVerified && !isPhoneVerified) {
      return ApiResponse.error(
        res,
        'Verification requirement not met: At least one contact method (Work Email verified via Resend or Indian Mobile Number verified via Phone OTP) must be verified.',
        null,
        400
      );
    }

    const verifiedMethod = isEmailVerified && isPhoneVerified
      ? 'both'
      : (isPhoneVerified ? 'phone' : 'email');

    // Promo code validation & discount calculation
    const submittedCode = sanitizeInput(code || promoCode || '', 50);
    let validatedCode = null;
    let discountApplied = null;

    if (submittedCode) {
      let currentSettings = null;
      try {
        const entry = await getCachedSettingsEntry();
        currentSettings = entry?.data || null;
      } catch (err) {
        // non-fatal
      }
      const activeCode = (currentSettings?.promoCode || config.promoCode || 'syntaxStudio').trim();
      const discountPercent = currentSettings?.discountPercentage ?? config.discountPercentage ?? 10;
      const isPromoActive = currentSettings?.promoActive !== false;

      if (isPromoActive && submittedCode.toLowerCase() === activeCode.toLowerCase()) {
        validatedCode = activeCode;
        discountApplied = `${discountPercent}% OFF`;
      } else {
        validatedCode = submittedCode;
      }
    }

    // Whitelist and sanitize all message fields (Mass assignment defense)
    const messageDoc = {
      name: sanitizeInput(name || '', 100),
      email: cleanedEmail,
      phone: normalizedPhone || (phone ? sanitizeInput(phone, 30) : ''),
      company: sanitizeInput(company || '', 120),
      projectType: sanitizeInput(projectType || 'E-Commerce', 100),
      budget: sanitizeInput(budget || '₹5,000 – ₹15,000', 100),
      timeline: sanitizeInput(timeline || '1 – 2 Months', 100),
      code: validatedCode,
      promoCode: validatedCode,
      discountApplied,
      termsAccepted: Boolean(termsAccepted),
      estimateDetails: estimateDetails && typeof estimateDetails === 'object' ? sanitizeObject(estimateDetails) : null,
      quotedAmount: estimateDetails && Number.isFinite(Number(estimateDetails.finalEstimate))
        ? Math.max(0, Number(estimateDetails.finalEstimate))
        : null,
      paymentStatus: 'unpaid',
      message: sanitizeInput(message || '', 3000),
      verificationStatus: 'verified',
      verificationMethod: verifiedMethod,
      isEmailVerified,
      isPhoneVerified,
      verifiedUid: decodedToken ? decodedToken.uid : null,
      status: 'unread',
      ip: req.ip,
      userAgent: sanitizeInput(req.headers['user-agent'] || '', 150)
    };

    const created = await contactService.create(messageDoc);

    // Update user database record if email is verified
    if (isEmailVerified) {
      try {
        const existingUser = await usersService.getById(cleanedEmail);
        if (existingUser) {
          await usersService.update(cleanedEmail, {
            isEmailVerified: true,
            updatedAt: new Date().toISOString()
          });
        } else {
          await usersService.create({
            id: cleanedEmail,
            email: cleanedEmail,
            name: sanitizeInput(name || '', 100),
            company: sanitizeInput(company || '', 120),
            isEmailVerified: true,
            createdAt: new Date().toISOString()
          });
        }
      } catch { /* non-fatal */ }
    }

    // Send client confirmation email
    sendConfirmationEmail({
      to: cleanedEmail,
      name: messageDoc.name,
      projectType: messageDoc.projectType,
      budget: messageDoc.budget,
      timeline: messageDoc.timeline,
      inquiryId: created.id
    }).catch(() => {});

    await logAuditEvent({
      eventType: AuditEventType.INQUIRY_RECEIVED,
      actor: cleanedEmail,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'SUCCESS',
      details: { id: created.id, verificationMethod: verifiedMethod }
    });

    return ApiResponse.success(
      res,
      'Your inquiry has been received! We will get back to you within 24 hours. A confirmation email has been sent to your inbox.',
      { id: created.id, verificationMethod: verifiedMethod },
      201
    );
  } catch (error) {
    next(error);
  }
};

export const getAllInquiries = async (req, res, next) => {
  try {
    const parsedLimit = parseInt(req.query?.limit, 10);
    const limit = Math.max(1, Math.min(200, Number.isFinite(parsedLimit) ? parsedLimit : 200));
    const cursor = typeof req.query?.cursor === 'string' && req.query.cursor.trim()
      ? req.query.cursor.trim()
      : null;

    const inquiries = await contactService.queryOrdered({
      orderByField: 'createdAt',
      direction: 'desc',
      limit,
      startAfterCursor: cursor,
    });
    if (typeof res.setHeader === 'function') {
      res.setHeader('Cache-Control', 'private, no-store');
    }
    return ApiResponse.success(res, 'Inquiries retrieved successfully', inquiries);
  } catch (error) {
    next(error);
  }
};

export const updateInquiryStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, notes, quotedAmount, paymentStatus, paymentReference, invoiceNotes } = req.body;
    const updateData = {};

    if (status && ['unread', 'in_review', 'contacted', 'archived', 'closed'].includes(status)) {
      updateData.status = status;
    }
    if (notes !== undefined) {
      updateData.notes = sanitizeInput(String(notes), 2000);
    }
    if (quotedAmount !== undefined) {
      if (quotedAmount === null || quotedAmount === '') {
        updateData.quotedAmount = null;
      } else {
        const num = Number(quotedAmount);
        updateData.quotedAmount = Number.isFinite(num) && num >= 0 ? Math.round(num * 100) / 100 : null;
      }
    }
    if (paymentStatus && ['unpaid', 'advance_paid', 'partial', 'paid'].includes(paymentStatus)) {
      updateData.paymentStatus = paymentStatus;
    }
    if (paymentReference !== undefined) {
      updateData.paymentReference = sanitizeInput(String(paymentReference), 200);
    }
    if (invoiceNotes !== undefined) {
      updateData.invoiceNotes = sanitizeInput(String(invoiceNotes), 2000);
    }

    const updated = await contactService.update(id, updateData);
    if (!updated) {
      return ApiResponse.error(res, `Inquiry with id '${id}' not found`, null, 404);
    }
    return ApiResponse.success(res, 'Inquiry updated successfully', updated);
  } catch (error) {
    next(error);
  }
};

export const sendInquiryInvoice = async (req, res, next) => {
  try {
    const { id } = req.params;
    const inquiry = await contactService.getById(id);
    if (!inquiry) {
      return ApiResponse.error(res, `Inquiry with id '${id}' not found`, null, 404);
    }

    const quotedAmount = Number(req.body.quotedAmount ?? inquiry.quotedAmount ?? 0);
    if (!Number.isFinite(quotedAmount) || quotedAmount <= 0) {
      return ApiResponse.error(res, 'Please enter a valid positive Quoted Amount before sending an invoice.', null, 400);
    }

    const settingsEntry = await getCachedSettingsEntry().catch(() => null);
    const settings = settingsEntry?.data || {};
    const paymentDetails = settings.paymentDetails || {};
    const advancePercentage =
      paymentDetails.advancePercentage !== undefined ? Number(paymentDetails.advancePercentage) : 40;
    const advanceAmount = Math.round((quotedAmount * advancePercentage) / 100);
    const currencySymbol = paymentDetails.currencySymbol || '₹';

    const upiId = paymentDetails.showUpiDetails !== false ? paymentDetails.upiId || '' : '';
    const payeeName = paymentDetails.upiMerchantName || settings.companyName || 'Syntax Studio';
    const upiLink = upiId
      ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(payeeName)}&am=${advanceAmount}&cu=${encodeURIComponent(paymentDetails.currencyCode || 'INR')}&tn=${encodeURIComponent(`Kickoff Advance (${inquiry.id})`)}`
      : '';

    const invoiceNotes = sanitizeInput(
      String(req.body.invoiceNotes ?? inquiry.invoiceNotes ?? paymentDetails.paymentNotes ?? ''),
      2000
    );

    const emailResult = await sendInvoiceEmail({
      studioName: settings.companyName || settings.studioName || 'Syntax Studio',
      to: inquiry.email,
      name: inquiry.name || 'Client',
      projectType: inquiry.projectType,
      quotedAmount,
      advanceAmount,
      advancePercentage,
      currencySymbol,
      upiId,
      upiLink,
      paymentLink: paymentDetails.showPaymentLink !== false ? paymentDetails.paymentLink || '' : '',
      bankDetails: paymentDetails.showBankDetails !== false ? paymentDetails : {},
      gstEnabled: Boolean(paymentDetails.gstEnabled),
      gstPercentage: Number(paymentDetails.gstPercentage) || 18,
      gstNumber: paymentDetails.gstNumber || '',
      invoiceNotes,
      milestoneBreakdown: Array.isArray(paymentDetails.milestoneBreakdown) ? paymentDetails.milestoneBreakdown : [],
      inquiryId: inquiry.id
    });

    const updated = await contactService.update(id, {
      quotedAmount,
      invoiceNotes,
      lastInvoiceSentAt: new Date().toISOString(),
      status: inquiry.status === 'unread' ? 'contacted' : inquiry.status
    });

    await logAuditEvent({
      eventType: AuditEventType.INQUIRY_RECEIVED,
      actor: req.adminUser?.email || 'admin',
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'SUCCESS',
      details: { action: 'invoice_sent', id, to: inquiry.email, quotedAmount, advanceAmount }
    });

    return ApiResponse.success(
      res,
      emailResult?.devFallback
        ? `Invoice prepared in Dev Mode for ${inquiry.email}`
        : `Milestone invoice sent to ${inquiry.email}`,
      { inquiry: updated, devFallback: Boolean(emailResult?.devFallback) }
    );
  } catch (error) {
    next(error);
  }
};

export const captureBlueprintUnlock = async (req, res, next) => {
  try {
    const cleanedEmail = sanitizeInput((req.body.email || '').toLowerCase(), 100);
    const settingsEntry = await getCachedSettingsEntry().catch(() => null);
    const settings = settingsEntry?.data || {};
    const unlockConfig = settings.unlockableCaseStudy || {};

    const lead = await contactService.create({
      name: 'Blueprint Subscriber',
      email: cleanedEmail,
      phone: '',
      company: '',
      projectType: 'Architecture Blueprint Unlock',
      budget: 'Blueprint Lead',
      timeline: 'Immediate',
      message: `Unlocked architectural blueprint: ${unlockConfig.headline || 'SaaS Scaling Blueprint'}`,
      source: 'blueprint_unlock',
      verificationStatus: 'lead_capture',
      verificationMethod: 'email',
      isEmailVerified: false,
      isPhoneVerified: false,
      status: 'unread',
      paymentStatus: 'unpaid',
      ip: req.ip,
      userAgent: sanitizeInput(req.headers['user-agent'] || '', 150)
    });

    await logAuditEvent({
      eventType: AuditEventType.INQUIRY_RECEIVED,
      actor: cleanedEmail,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'SUCCESS',
      details: { action: 'blueprint_unlocked', id: lead.id }
    });

    return ApiResponse.success(
      res,
      'Blueprint unlocked successfully',
      {
        id: lead.id,
        blueprintUrl: unlockConfig.blueprintUrl || '',
        unlockedTitle: unlockConfig.unlockedTitle || 'Blueprint Unlocked',
        unlockedDescription: unlockConfig.unlockedDescription || ''
      },
      201
    );
  } catch (error) {
    next(error);
  }
};

export const deleteInquiry = async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await contactService.delete(id);
    if (!deleted) {
      return ApiResponse.error(res, `Inquiry with id '${id}' not found`, null, 404);
    }

    await logAuditEvent({
      eventType: AuditEventType.INQUIRY_DELETED,
      actor: req.adminUser?.email || 'admin',
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'SUCCESS',
      details: { id }
    });

    return ApiResponse.success(res, 'Inquiry deleted successfully', { id });
  } catch (error) {
    next(error);
  }
};
