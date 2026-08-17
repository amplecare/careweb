/**
 * EditClientForm — the screen that closes Phase 2's biggest gap.
 *
 * Before this existed, `updateClient` was written and tested but unreachable
 * from the UI: a client was write-once, and "on hold" was an unreachable
 * status. These tests pin the behaviours that made it a gap in the first
 * place, so a future refactor can't quietly remove them again.
 */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { EditClientForm } from '@/components/clients/EditClientForm';
import { updateClient } from '@/app/actions/clients';
import type { ClientWithRelations } from '@/types/clients';

jest.mock('@/app/actions/clients', () => ({ updateClient: jest.fn() }));

const mockPush = jest.fn();
const mockRefresh = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
}));

jest.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    storage: {
      from: () => ({
        upload: jest.fn().mockResolvedValue({ error: null }),
        getPublicUrl: () => ({ data: { publicUrl: 'https://cdn.test/new.jpg' } }),
      }),
    },
  }),
}));

const mockUpdate = updateClient as jest.MockedFunction<typeof updateClient>;

const BRANCHES = [
  { id: 'br-main', name: 'Manchester North', isMain: true },
  { id: 'br-2', name: 'Salford', isMain: false },
];

function client(over: Partial<ClientWithRelations> = {}): ClientWithRelations {
  return {
    id: 'cl-1',
    organisation_id: 'org-1',
    branch_id: 'br-main',
    first_name: 'Doris',
    last_name: 'Fenwick',
    dob: '1938-04-12',
    address: '22 Bury New Road, Manchester',
    phone: '+447700900000',
    email: null,
    gp_name: 'Dr Ahmed',
    gp_phone: null,
    primary_diagnosis: 'Vascular dementia',
    secondary_conditions: ['Osteoarthritis'],
    cultural_religious_notes: null,
    status: 'active',
    preferred_carer_gender: 'female',
    funding_type: 'council',
    key_safe_code: '4821',
    photo_url: null,
    created_at: '2026-01-01T00:00:00.000Z',
    contacts: [],
    family_members: [],
    carePlanCount: 1,
    visitCount: 12,
    lastVisitAt: null,
    ...over,
  };
}

beforeEach(() => {
  mockUpdate.mockReset();
  mockPush.mockReset();
  mockRefresh.mockReset();
});

describe('<EditClientForm />', () => {
  test('pre-fills every field from the existing record', () => {
    render(<EditClientForm client={client()} branches={BRANCHES} />);

    expect(screen.getByLabelText(/first name/i)).toHaveValue('Doris');
    expect(screen.getByLabelText(/last name/i)).toHaveValue('Fenwick');
    expect(screen.getByLabelText(/date of birth/i)).toHaveValue('1938-04-12');
    expect(screen.getByLabelText(/address/i)).toHaveValue('22 Bury New Road, Manchester');
    expect(screen.getByLabelText(/primary diagnosis/i)).toHaveValue('Vascular dementia');
    expect(screen.getByLabelText(/gp name/i)).toHaveValue('Dr Ahmed');
    expect(screen.getByLabelText(/key safe code/i)).toHaveValue('4821');
    expect(screen.getByLabelText(/^status$/i)).toHaveValue('active');
    expect(screen.getByLabelText(/^branch$/i)).toHaveValue('br-main');
    expect(screen.getByLabelText(/funding type/i)).toHaveValue('council');
  });

  /**
   * THE regression test for the gap. Archive could only ever reach
   * `discharged`; on-hold was unreachable from any screen.
   */
  test('a client can be put on hold', async () => {
    mockUpdate.mockResolvedValue({ ok: true });

    render(<EditClientForm client={client()} branches={BRANCHES} />);
    await userEvent.selectOptions(screen.getByLabelText(/^status$/i), 'on_hold');
    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() =>
      expect(mockUpdate).toHaveBeenCalledWith(
        'cl-1',
        expect.objectContaining({ status: 'on_hold' }),
      ),
    );
  });

  test('offers all four statuses', () => {
    render(<EditClientForm client={client()} branches={BRANCHES} />);
    const options = Array.from(
      screen.getByLabelText(/^status$/i).querySelectorAll('option'),
    ).map((o) => (o as HTMLOptionElement).value);
    expect(options).toEqual(['active', 'on_hold', 'discharged', 'deceased']);
  });

  test('a client can be moved to another branch', async () => {
    mockUpdate.mockResolvedValue({ ok: true });

    render(<EditClientForm client={client()} branches={BRANCHES} />);
    await userEvent.selectOptions(screen.getByLabelText(/^branch$/i), 'br-2');
    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() =>
      expect(mockUpdate).toHaveBeenCalledWith(
        'cl-1',
        expect.objectContaining({ branchId: 'br-2' }),
      ),
    );
  });

  test('a client can be unassigned from every branch', async () => {
    mockUpdate.mockResolvedValue({ ok: true });

    render(<EditClientForm client={client()} branches={BRANCHES} />);
    await userEvent.selectOptions(screen.getByLabelText(/^branch$/i), '');
    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() =>
      expect(mockUpdate).toHaveBeenCalledWith(
        'cl-1',
        expect.objectContaining({ branchId: '' }),
      ),
    );
  });

  test('corrects a misspelled name', async () => {
    mockUpdate.mockResolvedValue({ ok: true });

    render(<EditClientForm client={client()} branches={BRANCHES} />);
    const field = screen.getByLabelText(/first name/i);
    await userEvent.clear(field);
    await userEvent.type(field, 'Dorothy');
    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() =>
      expect(mockUpdate).toHaveBeenCalledWith(
        'cl-1',
        expect.objectContaining({ firstName: 'Dorothy' }),
      ),
    );
  });

  test('secondary conditions can be added and removed', async () => {
    mockUpdate.mockResolvedValue({ ok: true });

    render(<EditClientForm client={client()} branches={BRANCHES} />);
    expect(screen.getByText('Osteoarthritis')).toBeInTheDocument();

    await userEvent.click(screen.getByLabelText('Remove Osteoarthritis'));
    await userEvent.type(
      screen.getByLabelText(/add a secondary condition/i),
      'Type 2 diabetes{Enter}',
    );
    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() =>
      expect(mockUpdate).toHaveBeenCalledWith(
        'cl-1',
        expect.objectContaining({ secondaryConditions: ['Type 2 diabetes'] }),
      ),
    );
  });

  test('duplicate conditions are ignored', async () => {
    render(<EditClientForm client={client()} branches={BRANCHES} />);
    await userEvent.type(
      screen.getByLabelText(/add a secondary condition/i),
      'osteoarthritis{Enter}',
    );
    expect(screen.getAllByText(/osteoarthritis/i)).toHaveLength(1);
  });

  test('navigates back to the profile after a successful save', async () => {
    mockUpdate.mockResolvedValue({ ok: true });

    render(<EditClientForm client={client()} branches={BRANCHES} />);
    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/dashboard/clients/cl-1'));
    expect(mockRefresh).toHaveBeenCalled();
  });

  test('server-side field errors are shown against the right field', async () => {
    mockUpdate.mockResolvedValue({
      ok: false,
      error: 'Check the highlighted fields',
      fieldErrors: { address: ['Enter the full address'] },
    });

    render(<EditClientForm client={client()} branches={BRANCHES} />);
    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() =>
      expect(screen.getByText('Enter the full address')).toBeInTheDocument(),
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Check the highlighted fields');
    // Still on the form — a rejected save must not navigate away.
    expect(mockPush).not.toHaveBeenCalled();
  });

  test('an empty date of birth is sent as undefined, not an empty string', async () => {
    mockUpdate.mockResolvedValue({ ok: true });

    render(<EditClientForm client={client({ dob: null })} branches={BRANCHES} />);
    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => expect(mockUpdate).toHaveBeenCalled());
    expect(mockUpdate.mock.calls[0]![1]).toMatchObject({ dob: undefined });
  });

  test('cancel links back to the profile without saving', () => {
    render(<EditClientForm client={client()} branches={BRANCHES} />);
    expect(screen.getByRole('link', { name: /^cancel$/i })).toHaveAttribute(
      'href',
      '/dashboard/clients/cl-1',
    );
    expect(mockUpdate).not.toHaveBeenCalled();
  });
});
