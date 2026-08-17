import { render, screen } from '@testing-library/react';
import CompliancePage from '@/app/(dashboard)/dashboard/compliance/page';
import AlertsPage from '@/app/(dashboard)/dashboard/alerts/page';

describe('Phase 6 foundation', () => {
  test('shows the CQC compliance suite core modules', () => {
    render(<CompliancePage />);

    expect(screen.getAllByText(/CQC compliance suite/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Compliance score breakdown/i)).toBeInTheDocument();
    expect(screen.getByText(/Inspection evidence pack/i)).toBeInTheDocument();
    expect(screen.getByText(/Policy acknowledgement tracking/i)).toBeInTheDocument();
  });

  test('shows the alerts and notifications engine modules', () => {
    render(<AlertsPage />);

    expect(screen.getAllByText(/Alerts & notifications engine/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Late visit/i)).toBeInTheDocument();
    expect(screen.getByText(/Escalation chains/i)).toBeInTheDocument();
    expect(screen.getByText(/Compliance score drop/i)).toBeInTheDocument();
  });
});
