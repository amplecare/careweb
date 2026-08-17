import { render, screen } from '@testing-library/react';
import SchedulingPage from '@/app/(dashboard)/dashboard/scheduling/page';

describe('Scheduling roadmap', () => {
  test('shows the Phase 4 scheduling and visit logging scope', () => {
    render(<SchedulingPage />);

    expect(screen.getAllByText(/Scheduling & Rostering/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Today\'s roster/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Visit log/i).length).toBeGreaterThan(0);
  });
});
