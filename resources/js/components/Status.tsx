import { usePage } from '@inertiajs/react';

/** Pesan sekali tampil dari server (inertia.flash) */
export default function Status() {
  const { status } = usePage().flash;
  if (!status) return null;
  return (
    <p
      role="status"
      className="feather-sm mb-6 border border-success bg-card px-4 py-3 text-sm text-success"
    >
      {status}
    </p>
  );
}
