import { useEffect, useRef, type Dispatch, type SetStateAction } from 'react';

import { useAuth } from '@/lib/auth';

const text = (value: unknown) => String(value ?? '').trim();

/** Signed-in member: contact fields come from the profile. Only empty fields are filled, so typed text is never replaced. */
export function useMemberFill<T extends object>(
  setForm: Dispatch<SetStateAction<T>>,
  pick: (member: { name: string; email: string; phone: string; country: string }) => Partial<T>,
) {
  const { user } = useAuth();
  const pickRef = useRef(pick);
  pickRef.current = pick;
  const name = text(user?.name), email = text(user?.email), phone = text(user?.phone), country = text(user?.country).toUpperCase();
  useEffect(() => {
    const values = pickRef.current({ name, email, phone, country: /^[A-Z]{2}$/.test(country) ? country : '' });
    setForm((form) => {
      const next = { ...form };
      for (const key of Object.keys(values) as (keyof T)[]) if (!next[key] && values[key]) next[key] = values[key] as T[keyof T];
      return next;
    });
  }, [name, email, phone, country, setForm]);
}
