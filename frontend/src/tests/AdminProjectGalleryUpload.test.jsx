import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ThemeProvider } from '../context/ThemeContext';
import { ToastProvider } from '../components/ui';
import AdminDashboardPage from '../pages/AdminDashboardPage';
import * as apiClient from '../api/client';

vi.mock('../api/client', async () => {
  const actual = await vi.importActual('../api/client');
  return {
    ...actual,
    verifyAdminToken: vi.fn(),
    getInquiries: vi.fn(),
    getProjects: vi.fn(),
    getServices: vi.fn(),
    getTeam: vi.fn(),
    getTestimonials: vi.fn(),
    getAdminSettings: vi.fn(),
    getSettings: vi.fn(),
    getBlogPosts: vi.fn(),
    getAuditLogsApi: vi.fn(),
    getSystemHealthApi: vi.fn(),
    getMfaStatusApi: vi.fn(),
    uploadImageApi: vi.fn(),
  };
});

describe('AdminDashboardPage Project Gallery Upload', () => {
  beforeEach(() => {
    apiClient.verifyAdminToken.mockResolvedValue({ authenticated: true });
    apiClient.getInquiries.mockResolvedValue([]);
    apiClient.getProjects.mockResolvedValue([
      {
        id: 'proj-1',
        title: 'Demo Project',
        slug: 'demo-project',
        shortDescription: 'A test project description',
        images: ['https://ik.imagekit.io/demo/existing.png'],
      },
    ]);
    apiClient.getServices.mockResolvedValue([]);
    apiClient.getTeam.mockResolvedValue([]);
    apiClient.getTestimonials.mockResolvedValue([]);
    apiClient.getAdminSettings.mockResolvedValue({});
    apiClient.getSettings.mockResolvedValue({});
    apiClient.getBlogPosts.mockResolvedValue([]);
    apiClient.getAuditLogsApi.mockResolvedValue([]);
    apiClient.getSystemHealthApi.mockResolvedValue({ status: 'ok' });
    apiClient.getMfaStatusApi.mockResolvedValue({ enrolled: true });
    apiClient.uploadImageApi.mockResolvedValue({
      url: 'https://ik.imagekit.io/demo/uploaded-shot.png',
    });

    if (!HTMLDialogElement.prototype.showModal) {
      HTMLDialogElement.prototype.showModal = function () {
        this.setAttribute('open', '');
      };
    }
    if (!HTMLDialogElement.prototype.close) {
      HTMLDialogElement.prototype.close = function () {
        this.removeAttribute('open');
      };
    }
  });

  it('adds a gallery screenshot without crashing when uploading inside the project modal', async () => {
    render(
      <ThemeProvider>
        <MotionConfig reducedMotion="always">
          <ToastProvider>
            <MemoryRouter initialEntries={['/admin']}>
              <AdminDashboardPage />
            </MemoryRouter>
          </ToastProvider>
        </MotionConfig>
      </ThemeProvider>
    );

    const caseStudiesTabs = await screen.findAllByRole('button', { name: /Case Studies/i });
    fireEvent.click(caseStudiesTabs[0]);

    const editBtn = await screen.findByRole('button', { name: /Edit project Demo Project/i });
    fireEvent.click(editBtn);

    expect(await screen.findByText(/Project Gallery Screenshots \(Optional\)/i)).toBeInTheDocument();

    const fileInput = screen.getByLabelText(/Upload Gallery Screenshot to ImageKit/i);
    // Simulate a bubbling 'cancel' event from the file input (should NOT close parent <dialog>)
    fireEvent(fileInput, new Event('cancel', { bubbles: true }));
    expect(screen.getByText(/Project Gallery Screenshots \(Optional\)/i)).toBeInTheDocument();

    // PNG magic bytes: 89 50 4E 47
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0, 0, 0, 0]);
    const file = new File([pngBytes], 'shot.png', { type: 'image/png' });
    Object.defineProperty(file, 'slice', {
      value: () => ({ arrayBuffer: async () => pngBytes.buffer }),
    });

    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(apiClient.uploadImageApi).toHaveBeenCalled();
    });

    expect(await screen.findByText(/2 images/i)).toBeInTheDocument();

    const moveLeftBtn = screen.getByRole('button', { name: /Move gallery screenshot 2 left/i });
    fireEvent.click(moveLeftBtn);
    const thumbs = screen.getAllByAltText(/^Gallery \d+$/);
    expect(thumbs[0]).toHaveAttribute('src', 'https://ik.imagekit.io/demo/uploaded-shot.png');
  });
});
