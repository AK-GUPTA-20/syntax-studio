import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import CommandPalette from '../components/CommandPalette';
import * as apiClient from '../api/client';

vi.mock('../api/client', async () => {
  const actual = await vi.importActual('../api/client');
  return {
    ...actual,
    getProjects: vi.fn(),
    getServices: vi.fn(),
    getBlogPosts: vi.fn(),
    getTeam: vi.fn(),
  };
});

function LocationProbe() {
  const loc = useLocation();
  return <div data-testid="current-path">{loc.pathname}</div>;
}

describe('CommandPalette', () => {
  beforeEach(() => {
    apiClient.getProjects.mockResolvedValue([
      { id: '1', slug: 'banking-ledger', title: 'Atomic Banking Ledger', category: 'FinTech' },
    ]);
    apiClient.getServices.mockResolvedValue([]);
    apiClient.getBlogPosts.mockResolvedValue([]);
    apiClient.getTeam.mockResolvedValue([]);
  });

  it('opens with Ctrl+K, filters dynamic projects, and navigates on Enter', async () => {
    render(
      <MotionConfig reducedMotion="always">
        <MemoryRouter initialEntries={['/']}>
          <LocationProbe />
          <CommandPalette />
          <Routes>
            <Route path="/" element={<div />} />
            <Route path="/projects/:slug" element={<div />} />
          </Routes>
        </MemoryRouter>
      </MotionConfig>
    );

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });

    const input = await screen.findByLabelText(/Search studio routes and case studies/i);
    expect(input).toBeInTheDocument();

    await waitFor(() => {
      expect(apiClient.getProjects).toHaveBeenCalled();
    });

    fireEvent.change(input, { target: { value: 'Atomic Banking' } });
    expect(await screen.findByText('Atomic Banking Ledger')).toBeInTheDocument();

    fireEvent.keyDown(input, { key: 'Enter' });

    await waitFor(() => {
      expect(screen.getByTestId('current-path').textContent).toBe('/projects/banking-ledger');
    });
  });
});
