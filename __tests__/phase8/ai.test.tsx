import { render, screen } from '@testing-library/react';
import AILayerPage from '@/app/(dashboard)/dashboard/ai/page';

describe('Phase 8 foundation', () => {
  test('shows the AI infrastructure and major features', () => {
    render(<AILayerPage />);

    expect(screen.getByText(/AI layer/i)).toBeInTheDocument();
    expect(screen.getByText(/AI infrastructure/i)).toBeInTheDocument();
    expect(screen.getByText(/Care plan generator/i)).toBeInTheDocument();
    expect(screen.getByText(/Voice-to-care note AI/i)).toBeInTheDocument();
    expect(screen.getByText(/Smart scheduling AI/i)).toBeInTheDocument();
    expect(screen.getByText(/AI compliance monitor/i)).toBeInTheDocument();
  });
});
