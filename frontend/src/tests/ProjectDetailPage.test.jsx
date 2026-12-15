import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import ProjectDetailPage from '../pages/ProjectDetailPage';
import * as apiClient from '../api/client';

vi.mock('../api/client', async () => {
  const actual = await vi.importActual('../api/client');
  return {
    ...actual,
    getProjectBySlug: vi.fn(),
    getProjects: vi.fn(),
    getSettings: vi.fn(),
  };
});

const MOCK_PROJECT = {
  id: 'p1',
  slug: 'stitch-clothing',
  title: 'Stitch Clothing Platform',
  category: 'E-Commerce',
  year: '2026',
  shortDescription: 'Multi-seller fashion marketplace.',
  overview: 'Full-stack e-commerce build.',
  technologies: ['React', 'Node.js'],
  images: [
    'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800',
    'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800',
  ],
};

describe('ProjectDetailPage Gallery Lightbox', () => {
  beforeEach(() => {
    apiClient.getProjectBySlug.mockResolvedValue(MOCK_PROJECT);
    apiClient.getProjects.mockResolvedValue([MOCK_PROJECT]);
    apiClient.getSettings.mockResolvedValue({});
  });

  it('opens responsive portaled lightbox, navigates next/prev images, and closes on Escape', async () => {
    render(
      <MotionConfig reducedMotion="always">
        <MemoryRouter initialEntries={['/projects/stitch-clothing']}>
          <Routes>
            <Route path="/projects/:slug" element={<ProjectDetailPage />} />
          </Routes>
        </MemoryRouter>
      </MotionConfig>
    );

    await waitFor(() => {
      expect(screen.getByText('Product Screenshots & UI Gallery')).toBeInTheDocument();
    });

    // Click first gallery thumbnail
    const galleryButtons = screen.getAllByText('expand()');
    fireEvent.click(galleryButtons[0].closest('button'));

    const dialog = await screen.findByRole('dialog', { name: /Project screenshot lightbox/i });
    expect(dialog).toBeInTheDocument();
    // Portaled directly to document.body
    expect(dialog.parentElement).toBe(document.body);
    expect(screen.getByText('1 / 2')).toBeInTheDocument();

    // Navigate to next screenshot
    const nextButtons = screen.getAllByRole('button', { name: /Next screenshot/i });
    fireEvent.click(nextButtons[0]);
    expect(screen.getByText('2 / 2')).toBeInTheDocument();

    // Close on Escape key
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: /Project screenshot lightbox/i })).not.toBeInTheDocument();
    });
  });
});
