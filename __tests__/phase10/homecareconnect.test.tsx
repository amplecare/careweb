import { render, screen } from '@testing-library/react';
import HomecareconnectPage from '@/app/(dashboard)/dashboard/homecareconnect/page';

describe('Phase 10 foundation', () => {
  test('shows the Homecareconnect directory foundation', () => {
    render(<HomecareconnectPage />);

    expect(screen.getAllByText(/Homecareconnect/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Lead capture and distribution/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Agency profile management/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Launch readiness/i).length).toBeGreaterThan(0);
  });

  test('shows the core launch capabilities', () => {
    render(<HomecareconnectPage />);

    expect(screen.getAllByText(/Consumer directory/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Referral partner portal/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/14-day free trial flow/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Stripe billing and subscription management/i).length).toBeGreaterThan(0);
  });
});
