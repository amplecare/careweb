import { render, screen } from '@testing-library/react';
import CarePlansPage from '@/app/(dashboard)/dashboard/care-plans/page';

describe('Care plans foundation', () => {
  test('shows the Phase 5 core modules and workflow', () => {
    render(<CarePlansPage />);

    expect(screen.getAllByText(/Care Plans/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Risk assessments/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Incident management/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Care plan review workflow/i)).toBeInTheDocument();
  });
});
