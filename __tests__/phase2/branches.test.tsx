/**
 * Branch management — validation + BranchManager behaviour.
 *
 * The invariants worth protecting here are the ones a schema can't hold:
 * exactly one main branch, an honest delete warning, and the Enterprise gate
 * on the second branch.
 */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { branchSchema } from '@/lib/validations/branches';
import { BranchManager } from '@/components/settings/BranchManager';
import { createBranch, deleteBranch, updateBranch } from '@/app/actions/branches';
import type { BranchDetail } from '@/types/branches';

jest.mock('@/app/actions/branches', () => ({
  createBranch: jest.fn(),
  updateBranch: jest.fn(),
  deleteBranch: jest.fn(),
}));

const mockRefresh = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: mockRefresh, push: jest.fn() }),
}));

const mockCreate = createBranch as jest.MockedFunction<typeof createBranch>;
const mockUpdate = updateBranch as jest.MockedFunction<typeof updateBranch>;
const mockDelete = deleteBranch as jest.MockedFunction<typeof deleteBranch>;

function branch(over: Partial<BranchDetail> = {}): BranchDetail {
  return {
    id: 'b1',
    name: 'Manchester North',
    address: '14 Oldham Road, Manchester',
    phone: '+441611234567',
    cqcLocationId: '1-123456789',
    isMain: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    clientCount: 12,
    staffCount: 4,
    ...over,
  };
}

beforeEach(() => {
  mockCreate.mockReset();
  mockUpdate.mockReset();
  mockDelete.mockReset();
  mockRefresh.mockReset();
});

// ---------------------------------------------------------------------------
// Schema
// ---------------------------------------------------------------------------

describe('branchSchema', () => {
  test('requires a name', () => {
    expect(branchSchema.safeParse({ name: '   ' }).success).toBe(false);
  });

  test('normalises a UK phone number to +44 form', () => {
    const parsed = branchSchema.safeParse({ name: 'Leeds', phone: '0161 123 4567' });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.phone).toBe('+441611234567');
  });

  test('rejects a phone number that is not a UK number', () => {
    expect(branchSchema.safeParse({ name: 'Leeds', phone: '12345' }).success).toBe(false);
  });

  test('empty optional fields become null rather than empty strings', () => {
    const parsed = branchSchema.safeParse({ name: 'Leeds', address: '', cqcLocationId: '' });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.address).toBeNull();
      expect(parsed.data.cqcLocationId).toBeNull();
    }
  });

  test('accepts a CQC location ID without policing its format', () => {
    const parsed = branchSchema.safeParse({ name: 'Leeds', cqcLocationId: '1-987654321' });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.cqcLocationId).toBe('1-987654321');
  });

  test('defaults isMain to false', () => {
    const parsed = branchSchema.safeParse({ name: 'Leeds' });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.isMain).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// BranchManager
// ---------------------------------------------------------------------------

describe('<BranchManager />', () => {
  test('renders a branch with its badge, CQC id and assignment counts', () => {
    render(<BranchManager branches={[branch()]} canAddMore canEdit />);

    expect(screen.getByText('Manchester North')).toBeInTheDocument();
    expect(screen.getByText('Main')).toBeInTheDocument();
    expect(screen.getByText('CQC location 1-123456789')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
  });

  test('offers an upgrade route instead of the add button when not entitled', () => {
    render(<BranchManager branches={[branch()]} canAddMore={false} canEdit />);

    const link = screen.getByRole('link', { name: /add branch/i });
    expect(link).toHaveAttribute(
      'href',
      '/dashboard/settings/billing?feature=multi_branch_management',
    );
    expect(screen.queryByRole('button', { name: /^add branch$/i })).not.toBeInTheDocument();
  });

  test('read-only users get no edit, delete or add controls', () => {
    render(<BranchManager branches={[branch()]} canAddMore={false} canEdit={false} />);

    expect(screen.queryByLabelText(/^edit /i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/^remove /i)).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /add branch/i })).not.toBeInTheDocument();
  });

  test('creates a branch through the form', async () => {
    mockCreate.mockResolvedValue({ ok: true, data: { id: 'new' } });

    render(<BranchManager branches={[branch()]} canAddMore canEdit />);
    await userEvent.click(screen.getByRole('button', { name: /^add branch$/i }));
    await userEvent.type(screen.getByLabelText(/branch name/i), 'Leeds South');
    await userEvent.click(screen.getByRole('button', { name: /^add branch$/i }));

    await waitFor(() =>
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Leeds South' }),
      ),
    );
    await waitFor(() => expect(mockRefresh).toHaveBeenCalled());
  });

  test('surfaces a server rejection without closing the form', async () => {
    mockCreate.mockResolvedValue({
      ok: false,
      error: 'Multiple branches are an Enterprise feature. Upgrade to add another location.',
    });

    render(<BranchManager branches={[branch()]} canAddMore canEdit />);
    await userEvent.click(screen.getByRole('button', { name: /^add branch$/i }));
    await userEvent.type(screen.getByLabelText(/branch name/i), 'Leeds South');
    await userEvent.click(screen.getByRole('button', { name: /^add branch$/i }));

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Enterprise feature'),
    );
    expect(screen.getByLabelText(/branch name/i)).toBeInTheDocument();
  });

  test('editing pre-fills the form and saves changes', async () => {
    mockUpdate.mockResolvedValue({ ok: true });

    render(<BranchManager branches={[branch()]} canAddMore canEdit />);
    await userEvent.click(screen.getByLabelText('Edit Manchester North'));

    const nameInput = screen.getByLabelText(/branch name/i);
    expect(nameInput).toHaveValue('Manchester North');

    await userEvent.clear(nameInput);
    await userEvent.type(nameInput, 'Manchester Central');
    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() =>
      expect(mockUpdate).toHaveBeenCalledWith(
        'b1',
        expect.objectContaining({ name: 'Manchester Central' }),
      ),
    );
  });

  test('the current main branch cannot untick itself', async () => {
    render(
      <BranchManager
        branches={[branch(), branch({ id: 'b2', name: 'Leeds', isMain: false })]}
        canAddMore
        canEdit
      />,
    );
    await userEvent.click(screen.getByLabelText('Edit Manchester North'));

    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).toBeChecked();
    expect(checkbox).toBeDisabled();
    expect(screen.getByText(/already your main branch/i)).toBeInTheDocument();
  });

  test('promoting a non-main branch warns that the incumbent is demoted', async () => {
    render(
      <BranchManager
        branches={[branch(), branch({ id: 'b2', name: 'Leeds', isMain: false })]}
        canAddMore
        canEdit
      />,
    );
    await userEvent.click(screen.getByLabelText('Edit Leeds'));

    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).not.toBeChecked();
    expect(checkbox).toBeEnabled();
    expect(screen.getByText(/will be demoted/i)).toBeInTheDocument();
  });

  test('the main-branch toggle is hidden when there is only one branch', async () => {
    render(<BranchManager branches={[branch()]} canAddMore canEdit />);
    await userEvent.click(screen.getByLabelText('Edit Manchester North'));

    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });

  test('delete confirmation states exactly who becomes unassigned', async () => {
    render(<BranchManager branches={[branch()]} canAddMore canEdit />);
    await userEvent.click(screen.getByLabelText('Remove Manchester North'));

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('12 clients');
    expect(dialog).toHaveTextContent('4 staff');
    expect(dialog).toHaveTextContent(/nothing is deleted/i);
  });

  test('delete confirmation is reassuring when nothing is assigned', async () => {
    render(
      <BranchManager
        branches={[branch({ clientCount: 0, staffCount: 0 })]}
        canAddMore
        canEdit
      />,
    );
    await userEvent.click(screen.getByLabelText('Remove Manchester North'));

    expect(screen.getByRole('dialog')).toHaveTextContent(/nothing is assigned/i);
  });

  test('confirming delete calls the action', async () => {
    mockDelete.mockResolvedValue({ ok: true });

    render(<BranchManager branches={[branch()]} canAddMore canEdit />);
    await userEvent.click(screen.getByLabelText('Remove Manchester North'));
    await userEvent.click(screen.getByRole('button', { name: /remove branch/i }));

    await waitFor(() => expect(mockDelete).toHaveBeenCalledWith('b1'));
  });

  test('a refused delete surfaces the reason', async () => {
    mockDelete.mockResolvedValue({
      ok: false,
      error: 'Make another branch the main one before removing this branch.',
    });

    render(<BranchManager branches={[branch()]} canAddMore canEdit />);
    await userEvent.click(screen.getByLabelText('Remove Manchester North'));
    await userEvent.click(screen.getByRole('button', { name: /remove branch/i }));

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('main one before removing'),
    );
  });

  test('an agency with no branches is prompted to add one', () => {
    render(<BranchManager branches={[]} canAddMore canEdit />);
    expect(screen.getByText('No branches yet')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /add your first branch/i }),
    ).toBeInTheDocument();
  });
});
