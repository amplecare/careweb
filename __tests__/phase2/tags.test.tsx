/**
 * Tags & categorisation — validation rules + TagManager behaviour.
 *
 * The server actions are mocked; what's under test here is the normalisation
 * contract (which decides what counts as a duplicate) and the optimistic
 * add/remove flow with its rollback.
 */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import {
  MAX_TAGS_PER_ENTITY,
  TAG_MAX_LENGTH,
  normaliseTag,
  tagKey,
  tagSchema,
} from '@/lib/validations/tags';
import { TagManager } from '@/components/clients/TagManager';
import { addClientTag, removeClientTag } from '@/app/actions/tags';
import type { EntityTag } from '@/types/clients';

jest.mock('@/app/actions/tags', () => ({
  addClientTag: jest.fn(),
  removeClientTag: jest.fn(),
}));

const mockAdd = addClientTag as jest.MockedFunction<typeof addClientTag>;
const mockRemove = removeClientTag as jest.MockedFunction<typeof removeClientTag>;

const CLIENT_ID = '00000000-0000-0000-0000-0000000000cc';

function tag(id: string, value: string): EntityTag {
  return { id, tag: value, created_at: new Date().toISOString(), created_by: null };
}

beforeEach(() => {
  mockAdd.mockReset();
  mockRemove.mockReset();
});

// ---------------------------------------------------------------------------
// Normalisation
// ---------------------------------------------------------------------------

describe('tag normalisation', () => {
  test('trims and collapses inner whitespace', () => {
    expect(normaliseTag('  Falls    Risk  ')).toBe('Falls Risk');
  });

  test('preserves display case', () => {
    expect(normaliseTag('DoLS')).toBe('DoLS');
    expect(normaliseTag('PEG feed')).toBe('PEG feed');
  });

  test('comparison key is case-insensitive', () => {
    expect(tagKey('Falls Risk')).toBe(tagKey('  falls   risk '));
  });

  test('differently-cased spellings collide, different words do not', () => {
    expect(tagKey('DOLS')).toBe(tagKey('dols'));
    expect(tagKey('dementia')).not.toBe(tagKey('diabetes'));
  });
});

describe('tagSchema', () => {
  test('accepts and normalises a sensible tag', () => {
    const parsed = tagSchema.safeParse('  Falls  risk ');
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data).toBe('Falls risk');
  });

  test('rejects a whitespace-only tag', () => {
    expect(tagSchema.safeParse('    ').success).toBe(false);
  });

  test(`rejects tags over ${TAG_MAX_LENGTH} characters`, () => {
    expect(tagSchema.safeParse('x'.repeat(TAG_MAX_LENGTH + 1)).success).toBe(false);
    expect(tagSchema.safeParse('x'.repeat(TAG_MAX_LENGTH)).success).toBe(true);
  });

  test('rejects commas and slashes', () => {
    expect(tagSchema.safeParse('falls, risk').success).toBe(false);
    expect(tagSchema.safeParse('risk/falls').success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// TagManager
// ---------------------------------------------------------------------------

describe('<TagManager />', () => {
  test('renders existing tags as pills', () => {
    render(
      <TagManager
        serviceUserId={CLIENT_ID}
        initialTags={[tag('t1', 'Dementia'), tag('t2', 'Falls risk')]}
        suggestions={[]}
      />,
    );
    expect(screen.getByText('Dementia')).toBeInTheDocument();
    expect(screen.getByText('Falls risk')).toBeInTheDocument();
    expect(screen.getByText(`2/${MAX_TAGS_PER_ENTITY}`)).toBeInTheDocument();
  });

  test('prompts when the client has no tags', () => {
    render(<TagManager serviceUserId={CLIENT_ID} initialTags={[]} suggestions={[]} />);
    expect(screen.getByText(/no tags yet/i)).toBeInTheDocument();
  });

  test('adds a tag optimistically and keeps it when the server agrees', async () => {
    mockAdd.mockResolvedValue({ ok: true, data: { id: 'new-1', tag: 'DoLS' } });

    render(<TagManager serviceUserId={CLIENT_ID} initialTags={[]} suggestions={[]} />);
    await userEvent.type(screen.getByLabelText('Add a tag'), 'DoLS');
    await userEvent.click(screen.getByRole('button', { name: /^add$/i }));

    expect(screen.getByText('DoLS')).toBeInTheDocument();
    await waitFor(() => expect(mockAdd).toHaveBeenCalledWith(CLIENT_ID, 'DoLS'));
  });

  test('Enter submits the tag', async () => {
    mockAdd.mockResolvedValue({ ok: true, data: { id: 'new-2', tag: 'Diabetes' } });

    render(<TagManager serviceUserId={CLIENT_ID} initialTags={[]} suggestions={[]} />);
    await userEvent.type(screen.getByLabelText('Add a tag'), 'Diabetes{Enter}');

    await waitFor(() => expect(mockAdd).toHaveBeenCalledWith(CLIENT_ID, 'Diabetes'));
  });

  test('rolls the pill back and shows the error when the server refuses', async () => {
    mockAdd.mockResolvedValue({ ok: false, error: 'Could not add tag. Please try again.' });

    render(<TagManager serviceUserId={CLIENT_ID} initialTags={[]} suggestions={[]} />);
    await userEvent.type(screen.getByLabelText('Add a tag'), 'Ghost{Enter}');

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Could not add tag'),
    );
    expect(screen.queryByText('Ghost')).not.toBeInTheDocument();
  });

  test('blocks a case-insensitive duplicate before hitting the server', async () => {
    render(
      <TagManager
        serviceUserId={CLIENT_ID}
        initialTags={[tag('t1', 'Falls risk')]}
        suggestions={[]}
      />,
    );
    await userEvent.type(screen.getByLabelText('Add a tag'), 'FALLS RISK{Enter}');

    expect(screen.getByRole('alert')).toHaveTextContent('already on this client');
    expect(mockAdd).not.toHaveBeenCalled();
  });

  test('stops at the per-client cap', async () => {
    const full = Array.from({ length: MAX_TAGS_PER_ENTITY }, (_, i) =>
      tag(`t${i}`, `Tag ${i}`),
    );
    render(<TagManager serviceUserId={CLIENT_ID} initialTags={full} suggestions={[]} />);

    const input = screen.getByLabelText('Add a tag');
    expect(input).toBeDisabled();
    expect(input).toHaveAttribute('placeholder', 'Tag limit reached');
  });

  test('removes a tag optimistically', async () => {
    mockRemove.mockResolvedValue({ ok: true });

    render(
      <TagManager
        serviceUserId={CLIENT_ID}
        initialTags={[tag('t1', 'Dementia')]}
        suggestions={[]}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Remove tag Dementia' }));

    expect(screen.queryByText('Dementia')).not.toBeInTheDocument();
    await waitFor(() => expect(mockRemove).toHaveBeenCalledWith('t1'));
  });

  test('restores the tag if removal fails', async () => {
    mockRemove.mockResolvedValue({ ok: false, error: 'That tag no longer exists' });

    render(
      <TagManager
        serviceUserId={CLIENT_ID}
        initialTags={[tag('t1', 'Dementia')]}
        suggestions={[]}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Remove tag Dementia' }));

    await waitFor(() => expect(screen.getByText('Dementia')).toBeInTheDocument());
    expect(screen.getByRole('alert')).toHaveTextContent('no longer exists');
  });

  test('suggests org tags the client does not already have', () => {
    render(
      <TagManager
        serviceUserId={CLIENT_ID}
        initialTags={[tag('t1', 'Dementia')]}
        suggestions={['Dementia', 'Falls risk', 'DoLS']}
      />,
    );
    expect(screen.getByRole('button', { name: '+ Falls risk' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '+ DoLS' })).toBeInTheDocument();
    // Already applied — must not be offered again.
    expect(screen.queryByRole('button', { name: '+ Dementia' })).not.toBeInTheDocument();
  });

  test('narrows suggestions as you type', async () => {
    render(
      <TagManager
        serviceUserId={CLIENT_ID}
        initialTags={[]}
        suggestions={['Dementia', 'Falls risk', 'Diabetes']}
      />,
    );
    await userEvent.type(screen.getByLabelText('Add a tag'), 'dia');

    expect(screen.getByRole('button', { name: '+ Diabetes' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '+ Falls risk' })).not.toBeInTheDocument();
  });

  test('read-only mode hides every control', () => {
    render(
      <TagManager
        serviceUserId={CLIENT_ID}
        initialTags={[tag('t1', 'Dementia')]}
        suggestions={['Falls risk']}
        canEdit={false}
      />,
    );
    expect(screen.getByText('Dementia')).toBeInTheDocument();
    expect(screen.queryByLabelText('Add a tag')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remove tag Dementia' })).not.toBeInTheDocument();
  });
});
