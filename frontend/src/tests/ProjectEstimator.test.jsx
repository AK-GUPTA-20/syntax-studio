import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import ProjectEstimator from '../components/ProjectEstimator';

vi.mock('../utils/analytics', () => ({
  trackEvent: vi.fn(),
}));

function ContactLocationEcho() {
  const location = useLocation();
  return (
    <div data-testid="contact-echo">
      <span data-testid="contact-search">{location.search}</span>
      <span data-testid="contact-state">
        {JSON.stringify(location.state?.estimateDetails || null)}
      </span>
    </div>
  );
}

describe('ProjectEstimator', () => {
  it('recalculates total estimate when toggling addons & speed and proceeds to /contact without throwing', async () => {
    render(
      <MotionConfig reducedMotion="always">
        <MemoryRouter initialEntries={['/services']}>
          <Routes>
            <Route path="/services" element={<ProjectEstimator />} />
            <Route path="/contact" element={<ContactLocationEcho />} />
          </Routes>
        </MemoryRouter>
      </MotionConfig>
    );

    // Default: ecommerce (12000) + auth (2000) + payment (3000) + admin (3500) = 20500; 10% promo -> 18450
    expect(screen.getByText('₹18,450')).toBeInTheDocument();

    // Select SaaS platform (18000) -> subtotal 26500 -> 10% off -> 23850
    fireEvent.click(screen.getByRole('button', { name: /Full-Stack SaaS Platform/i }));
    expect(await screen.findByText('₹23,850')).toBeInTheDocument();

    // Proceed to /contact (guards regression on selectedFeatures.length)
    fireEvent.click(screen.getByRole('button', { name: /Lock In This Scope/i }));

    expect(screen.getByTestId('contact-echo')).toBeInTheDocument();
    expect(screen.getByTestId('contact-search').textContent).toContain('projectType=Full-Stack+SaaS+Platform');
    const state = JSON.parse(screen.getByTestId('contact-state').textContent);
    expect(state.finalEstimate).toBe(23850);
    expect(state.addons).toHaveLength(3);
  });
});
