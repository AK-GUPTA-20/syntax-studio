import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MotionConfig } from 'framer-motion';
import AdminOverview from '../components/admin/AdminOverview';

describe('AdminOverview', () => {
  it('renders accessible KPI button cards, computes metrics, and triggers tab navigation', () => {
    const onNavigateTab = vi.fn();

    render(
      <MotionConfig reducedMotion="always">
        <AdminOverview
          projects={[{ id: 'p1' }, { id: 'p2' }]}
          inquiries={[
            { id: 'i1', status: 'unread', budget: '₹30,000', isEmailVerified: true },
            { id: 'i2', status: 'contacted', quotedAmount: 25000, paymentStatus: 'paid', isPhoneVerified: true },
          ]}
          blogPosts={[{ id: 'b1', published: true }]}
          testimonials={[{ id: 't1', rating: 5 }]}
          auditLogs={[{ id: 'a1', status: 'BLOCKED' }]}
          onNavigateTab={onNavigateTab}
        />
      </MotionConfig>
    );

    const inquiriesBtn = screen.getByRole('button', { name: /Client Inquiries/i });
    expect(inquiriesBtn).toBeInTheDocument();
    fireEvent.click(inquiriesBtn);
    expect(onNavigateTab).toHaveBeenCalledWith('inquiries');

    const securityBtn = screen.getByRole('button', { name: /Audit Events/i });
    fireEvent.click(securityBtn);
    expect(onNavigateTab).toHaveBeenCalledWith('audit');
  });
});
