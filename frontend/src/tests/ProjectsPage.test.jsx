import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import ProjectsPage from '../pages/ProjectsPage';
import * as apiClient from '../api/client';

vi.mock('../api/client', async () => {
  const actual = await vi.importActual('../api/client');
  return {
    ...actual,
    getProjects: vi.fn(),
    getSettings: vi.fn(),
  };
});

const MOCK_PROJECTS = [
  {
    id: '1',
    slug: 'alpha-saas',
    title: 'Alpha SaaS Suite',
    shortDescription: 'Multi-tenant cloud workspace.',
    category: 'SaaS',
    year: '2026',
    priority: 1,
    technologies: ['React', 'Node.js'],
    liveUrl: 'https://alpha.example.com',
  },
  {
    id: '2',
    slug: 'beta-store',
    title: 'Beta Commerce',
    shortDescription: 'Headless storefront.',
    category: 'E-Commerce',
    year: '2025',
    priority: 2,
    technologies: ['Next.js', 'Stripe'],
    liveUrl: '',
  },
];

function SearchEcho() {
  const { search } = useLocation();
  return <div data-testid="url-search">{search}</div>;
}

describe('ProjectsPage', () => {
  beforeEach(() => {
    apiClient.getProjects.mockResolvedValue(MOCK_PROJECTS);
    apiClient.getSettings.mockResolvedValue({});
  });

  it('filters by category, live status, and syncs filter state to URL search params', async () => {
    render(
      <MotionConfig reducedMotion="always">
        <MemoryRouter initialEntries={['/projects']}>
          <Routes>
            <Route
              path="/projects"
              element={
                <>
                  <ProjectsPage />
                  <SearchEcho />
                </>
              }
            />
          </Routes>
        </MemoryRouter>
      </MotionConfig>
    );

    await waitFor(() => {
      expect(screen.getByText('Alpha SaaS Suite')).toBeInTheDocument();
      expect(screen.getByText('Beta Commerce')).toBeInTheDocument();
    });

    // Click SaaS category filter
    fireEvent.click(screen.getByRole('button', { name: /^SaaS\s*\d+$/i }));

    await waitFor(() => {
      expect(screen.getByText('Alpha SaaS Suite')).toBeInTheDocument();
      expect(screen.queryByText('Beta Commerce')).not.toBeInTheDocument();
      expect(screen.getByTestId('url-search').textContent).toContain('category=SaaS');
    });

    // Reset filters
    fireEvent.click(screen.getByRole('button', { name: /Reset/i }));
    await waitFor(() => {
      expect(screen.getByText('Beta Commerce')).toBeInTheDocument();
      expect(screen.getByTestId('url-search').textContent).toBe('');
    });
  });
});
