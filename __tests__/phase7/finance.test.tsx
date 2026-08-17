import { render, screen } from '@testing-library/react';
import EMARPage from '@/app/(dashboard)/dashboard/emar/page';
import BillingPage from '@/app/(dashboard)/dashboard/billing/page';
import PayrollPage from '@/app/(dashboard)/dashboard/payroll/page';
import ReportsPage from '@/app/(dashboard)/dashboard/reports/page';

describe('Phase 7 foundation', () => {
  test('shows the eMAR medication modules', () => {
    render(<EMARPage />);

    expect(screen.getByText(/eMAR/i)).toBeInTheDocument();
    expect(screen.getByText(/Dose recording/i)).toBeInTheDocument();
    expect(screen.getByText(/Missed medication alerts/i)).toBeInTheDocument();
    expect(screen.getByText(/Controlled drug recording/i)).toBeInTheDocument();
  });

  test('shows the billing and payroll modules', () => {
    render(<BillingPage />);
    render(<PayrollPage />);

    expect(screen.getAllByText(/Billing & payroll/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Auto-generated invoices/i)).toBeInTheDocument();
    expect(screen.getByText(/Payroll calculation with shift rates/i)).toBeInTheDocument();
    expect(screen.getByText(/Mileage and expenses/i)).toBeInTheDocument();
  });

  test('shows the reporting and analytics modules', () => {
    render(<ReportsPage />);

    expect(screen.getByText(/Reporting & analytics/i)).toBeInTheDocument();
    expect(screen.getByText(/Visit completion rates/i)).toBeInTheDocument();
    expect(screen.getByText(/Outstanding invoice reports/i)).toBeInTheDocument();
    expect(screen.getByText(/Export to PDF/i)).toBeInTheDocument();
  });
});
