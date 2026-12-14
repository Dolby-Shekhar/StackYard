import { useState, type FormEvent, type ReactElement } from 'react';
import { useSearchParams } from 'react-router-dom';

import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api, { getErrorMessage } from '../../lib/api';

interface Draft {
  companyName: string;
  legalName: string;
  industry: string;
  website: string;
  contactEmail: string;
  contactPhone: string;
  taxId: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

interface FieldDef {
  key: keyof Draft;
  label: string;
  placeholder?: string;
  type?: string;
  required?: boolean;
  autoComplete?: string;
}

const STEPS: Array<{ title: string; description: string; fields: FieldDef[] }> = [
  {
    title: 'Company',
    description: 'Tell buyers who you are.',
    fields: [
      { key: 'companyName', label: 'Company name', placeholder: 'Northstar Supply Co.', required: true, autoComplete: 'organization' },
      { key: 'legalName', label: 'Legal name', placeholder: 'Northstar Supply LLC' },
      { key: 'industry', label: 'Industry', placeholder: 'Software', required: true },
      { key: 'website', label: 'Website', placeholder: 'https://example.com', type: 'url', autoComplete: 'url' },
    ],
  },
  {
    title: 'Contact',
    description: 'How the marketplace can reach you.',
    fields: [
      { key: 'contactEmail', label: 'Contact email', type: 'email', required: true, autoComplete: 'email' },
      { key: 'contactPhone', label: 'Contact phone', type: 'tel', autoComplete: 'tel' },
      { key: 'taxId', label: 'Tax ID', placeholder: 'Optional' },
      { key: 'country', label: 'Country', autoComplete: 'country-name' },
    ],
  },
  {
    title: 'Address',
    description: 'Your registered business address.',
    fields: [
      { key: 'street', label: 'Street address', required: true, autoComplete: 'street-address' },
      { key: 'city', label: 'City', required: true, autoComplete: 'address-level2' },
      { key: 'state', label: 'State or region', required: true, autoComplete: 'address-level1' },
      { key: 'postalCode', label: 'Postal code', required: true, autoComplete: 'postal-code' },
    ],
  },
];

export function OnboardingTab(): ReactElement {
  const { user, refreshUser } = useAuth();
  const { notify } = useToast();
  const [, setSearchParams] = useSearchParams();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>({
    companyName: '', legalName: '', industry: 'Software', website: '', contactEmail: user?.email ?? '', contactPhone: '', taxId: '',
    street: '', city: '', state: '', postalCode: '', country: 'United States',
  });

  const isLast = step === STEPS.length - 1;
  const current = STEPS[step];

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setError(null);

    if (!isLast) {
      setStep((value) => value + 1);
      return;
    }

    setSubmitting(true);
    try {
      const payload = Object.fromEntries(Object.entries(draft).map(([key, value]) => [key, value.trim()]));
      await api.post('/auth/vendor/onboard', payload);
      await refreshUser();
      notify('Your supplier profile is active. You can publish products now.');
      setSearchParams({ tab: 'catalog' }, { replace: true });
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'We couldn’t finish setting up your supplier profile.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h2 className="text-xl">Become a supplier</h2>
      <p className="mt-1 text-sm text-muted">Add your company details to start publishing products. Your buyer account and order history stay as they are.</p>

      <ol className="mt-6 flex items-center gap-2" aria-label="Setup progress">
        {STEPS.map((item, index) => (
          <li key={item.title} className="flex flex-1 items-center gap-2" aria-current={index === step ? 'step' : undefined}>
            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${index < step ? 'bg-ok text-on-accent' : index === step ? 'bg-accent text-on-accent' : 'bg-sunken text-muted'}`}>
              {index < step ? '✓' : index + 1}
            </span>
            <span className={`hidden text-sm sm:block ${index === step ? 'font-semibold' : 'text-muted'}`}>{item.title}</span>
            {index < STEPS.length - 1 && <span className="h-px flex-1 bg-line" aria-hidden="true" />}
          </li>
        ))}
      </ol>

      <form onSubmit={(event) => void handleSubmit(event)} className="card mt-6 space-y-4 p-5">
        <div>
          <h3 className="text-lg">{current.title}</h3>
          <p className="text-sm text-muted">{current.description}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {current.fields.map((field) => (
            <div key={field.key}>
              <label htmlFor={`ob-${field.key}`} className="field-label">
                {field.label}{!field.required && <span className="font-normal text-muted"> (optional)</span>}
              </label>
              <input
                id={`ob-${field.key}`}
                type={field.type ?? 'text'}
                value={draft[field.key]}
                onChange={(event) => setDraft((value) => ({ ...value, [field.key]: event.target.value }))}
                placeholder={field.placeholder}
                autoComplete={field.autoComplete}
                required={field.required}
                className="input"
              />
            </div>
          ))}
        </div>

        {error && <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}

        <div className="flex items-center justify-between pt-2">
          <button type="button" onClick={() => setStep((value) => Math.max(0, value - 1))} disabled={step === 0} className="btn-secondary">Back</button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Activating…' : isLast ? 'Activate supplier profile' : 'Continue'}
          </button>
        </div>
      </form>
    </div>
  );
}
