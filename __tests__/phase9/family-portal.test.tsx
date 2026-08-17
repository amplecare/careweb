import { render, screen } from '@testing-library/react';
import FamilyPortalPage from '@/app/(dashboard)/dashboard/family-portal/page';
import SupportedLivingPage from '@/app/(dashboard)/dashboard/supported-living/page';
import AdminPage from '@/app/(dashboard)/dashboard/admin/page';

describe('Phase 9 foundation', () => {
  test('shows the family portal core modules', () => {
    render(<FamilyPortalPage />);

    expect(screen.getAllByText(/Family portal/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Live visit updates/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Medication alerts/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Notification preferences/i).length).toBeGreaterThan(0);
  });

  test('shows the supported living features', () => {
    render(<SupportedLivingPage />);

    expect(screen.getAllByText(/Supported living/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Outcome tracking/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Tenancy and maintenance management/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/DoLS and MCA workflows/i).length).toBeGreaterThan(0);
  });

  test('shows the admin and settings capabilities', () => {
    render(<AdminPage />);

    expect(screen.getAllByText(/Admin & settings/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Organisation profile management/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Branch and user management/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/API and webhook access/i).length).toBeGreaterThan(0);
  });
});
