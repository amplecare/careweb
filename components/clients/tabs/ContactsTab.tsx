'use client';

/**
 * Contacts tab — list of `service_user_contacts` rows with inline add /
 * edit / delete. NOK is sorted first and flagged with a badge so a carer
 * can find it on a phone screen quickly.
 */

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Pencil, Trash2, X, Phone, Mail } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  addContact,
  updateContact,
  deleteContact,
} from '@/app/actions/clients';
import { contactSchema, type ContactInput } from '@/lib/validations/clients';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FieldError } from '@/components/ui/field-error';
import type { ClientContact, ClientWithRelations } from '@/types/clients';

export function ContactsTab({ client }: { client: ClientWithRelations }) {
  const [editing, setEditing] = useState<{ id: string | null } | null>(null);

  function startAdd() {
    setEditing({ id: null });
  }
  function startEdit(c: ClientContact) {
    setEditing({ id: c.id });
  }
  function done() {
    setEditing(null);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">
          {client.contacts.length === 0
            ? 'No contacts on file yet.'
            : `${client.contacts.length} ${client.contacts.length === 1 ? 'contact' : 'contacts'}.`}
        </p>
        {!editing && (
          <button
            type="button"
            onClick={startAdd}
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-teal-600 transition-colors"
          >
            <Plus size={14} />
            Add contact
          </button>
        )}
      </div>

      {editing && (
        <ContactForm
          clientId={client.id}
          existing={
            editing.id
              ? client.contacts.find((c) => c.id === editing.id) ?? null
              : null
          }
          onDone={done}
        />
      )}

      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {client.contacts.map((c) => (
          <li key={c.id}>
            <ContactCard contact={c} onEdit={() => startEdit(c)} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ----------------------------------------------------------------------- */

function ContactCard({ contact, onEdit }: { contact: ClientContact; onEdit: () => void }) {
  const router = useRouter();
  const [removing, startRemove] = useTransition();

  function handleDelete() {
    if (!window.confirm(`Remove ${contact.full_name}?`)) return;
    startRemove(async () => {
      const res = await deleteContact(contact.id);
      if (res.ok) router.refresh();
      else window.alert(res.error);
    });
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 flex items-start gap-3">
      <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700 text-sm font-bold border border-teal-100">
        {contact.full_name
          .split(' ')
          .slice(0, 2)
          .map((p) => p[0] ?? '')
          .join('')
          .toUpperCase()}
      </span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="font-semibold text-slate-900 truncate">{contact.full_name}</p>
          {contact.is_nok && (
            <span className="text-[9px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">
              NOK
            </span>
          )}
          {contact.has_portal_access && (
            <span className="text-[9px] font-bold uppercase tracking-wider bg-teal-100 text-teal-800 px-1.5 py-0.5 rounded">
              Portal
            </span>
          )}
        </div>
        <p className="text-xs text-slate-500">{contact.relationship ?? 'Relationship not set'}</p>
        <div className="mt-2 space-y-1">
          {contact.phone && (
            <a
              href={`tel:${contact.phone}`}
              className="flex items-center gap-1.5 text-xs text-slate-700 hover:text-teal-700"
            >
              <Phone size={11} />
              {contact.phone}
            </a>
          )}
          {contact.email && (
            <a
              href={`mailto:${contact.email}`}
              className="flex items-center gap-1.5 text-xs text-slate-700 hover:text-teal-700 truncate"
            >
              <Mail size={11} className="flex-shrink-0" />
              <span className="truncate">{contact.email}</span>
            </a>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <button
          type="button"
          onClick={onEdit}
          className="p-1.5 rounded-md text-slate-500 hover:text-teal-700 hover:bg-teal-50"
          aria-label="Edit contact"
        >
          <Pencil size={13} />
        </button>
        <button
          type="button"
          onClick={handleDelete}
          disabled={removing}
          className="p-1.5 rounded-md text-slate-500 hover:text-red-600 hover:bg-red-50 disabled:opacity-50"
          aria-label="Remove contact"
        >
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------------- */

interface ContactFormProps {
  clientId: string;
  existing: ClientContact | null;
  onDone: () => void;
}

function ContactForm({ clientId, existing, onDone }: ContactFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ContactInput>({
    resolver: zodResolver(contactSchema),
    defaultValues: existing
      ? {
          fullName: existing.full_name,
          relationship: existing.relationship ?? '',
          phone: existing.phone ?? '',
          email: existing.email ?? '',
          isNok: existing.is_nok,
          hasPortalAccess: existing.has_portal_access,
        }
      : {
          fullName: '',
          relationship: '',
          phone: '',
          email: '',
          isNok: false,
          hasPortalAccess: false,
        },
  });

  const onSubmit = (data: ContactInput) => {
    setServerError(null);
    startTransition(async () => {
      const res = existing
        ? await updateContact(existing.id, data)
        : await addContact(clientId, data);
      if (res.ok) {
        onDone();
        router.refresh();
      } else {
        setServerError(res.error);
      }
    });
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="rounded-2xl border-2 border-teal-200 bg-teal-50/40 p-5 space-y-4"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900">
          {existing ? 'Edit contact' : 'Add contact'}
        </h3>
        <button
          type="button"
          onClick={onDone}
          className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100"
          aria-label="Cancel"
        >
          <X size={14} />
        </button>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <Label htmlFor="fullName">Full name</Label>
          <Input id="fullName" invalid={!!errors.fullName} {...register('fullName')} />
          <FieldError message={errors.fullName?.message} />
        </div>
        <div>
          <Label htmlFor="relationship">Relationship</Label>
          <Input id="relationship" placeholder="Daughter, husband…" {...register('relationship')} />
        </div>
        <div>
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" inputMode="tel" {...register('phone')} />
          <FieldError message={errors.phone?.message} />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" {...register('email')} />
          <FieldError message={errors.email?.message} />
        </div>
      </div>

      <div className="flex flex-wrap gap-4">
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-600" {...register('isNok')} />
          Next of kin
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-600" {...register('hasPortalAccess')} />
          Grant family-portal access
        </label>
      </div>

      {serverError && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {serverError}
        </div>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onDone}
          className="px-4 py-2 rounded-md text-sm font-semibold text-slate-700 border border-slate-200 bg-white hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={pending}
          className="px-4 py-2 rounded-md text-sm font-bold bg-teal-600 text-white hover:bg-teal-700 disabled:opacity-50"
        >
          {pending ? 'Saving…' : existing ? 'Save changes' : 'Add contact'}
        </button>
      </div>
    </form>
  );
}
