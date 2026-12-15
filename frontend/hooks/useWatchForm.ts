import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { watchService } from '../services/watch.service';
import { Watch } from '../types';
import type { WatchEditorSection } from '../services/catalog/productHealth';
import {
  watchDraft,
  watchPayload,
  WatchDraft,
  VariantDraft,
  WatchFormValidationError,
} from '../components/admin/watchFormModel';

export function useWatchForm(lang: string, initialData?: Watch | null) {
  const router = useRouter();
  const isFa = lang === 'fa';
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [errorSection, setErrorSection] = useState<WatchEditorSection | null>(null);
  const initialSerialized = useMemo(() => JSON.stringify(watchDraft(initialData)), [initialData]);
  const [formData, setFormData] = useState<WatchDraft>(() => watchDraft(initialData));

  const isDirty = useMemo(
    () => JSON.stringify(formData) !== initialSerialized,
    [formData, initialSerialized],
  );

  const clearErrors = () => {
    setError('');
    setErrorSection(null);
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData((previous) => ({ ...previous, [event.target.name]: event.target.value }));
    clearErrors();
  };

  const setField = <K extends keyof WatchDraft>(key: K, value: WatchDraft[K]) => {
    setFormData((previous) => ({ ...previous, [key]: value }));
    clearErrors();
  };

  const patchForm = (patch: Partial<WatchDraft>) => {
    setFormData((previous) => ({ ...previous, ...patch }));
    clearErrors();
  };

  const setVariants = (variants: VariantDraft[]) => {
    setFormData((previous) => ({ ...previous, variants }));
    clearErrors();
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    clearErrors();
    try {
      const payload = watchPayload(formData, lang);
      setLoading(true);
      if (initialData?.id) await watchService.update(initialData.id, payload);
      else await watchService.create(payload);
      router.push(`/${lang}/admin`);
      router.refresh();
    } catch (cause) {
      if (cause instanceof WatchFormValidationError) {
        setError(cause.message);
        setErrorSection(cause.section);
      } else {
        setError(cause instanceof Error ? cause.message : isFa ? 'ذخیره محصول انجام نشد.' : 'Could not save the product.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!initialData?.id || !window.confirm(isFa ? 'این ساعت از فروشگاه حذف شود؟' : 'Delete this watch from the catalog?')) {
      return;
    }
    setLoading(true);
    clearErrors();
    try {
      await watchService.delete(initialData.id);
      router.push(`/${lang}/admin`);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : isFa ? 'حذف محصول انجام نشد.' : 'Could not delete the product.');
    } finally {
      setLoading(false);
    }
  };

  return {
    formData,
    loading,
    error,
    errorSection,
    isDirty,
    handleChange,
    setField,
    patchForm,
    handleSubmit,
    handleDelete,
    setVariants,
  };
}
