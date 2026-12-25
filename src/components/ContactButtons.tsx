import { PHONE, PHONE_LABEL, waLink } from "@/data/hire";

/* One-tap WhatsApp and call. Both render nothing until PHONE is set, so a
   missing number can never ship a dead button. */

export function WhatsAppIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden className="shrink-0">
      <path d="M12.04 2a9.9 9.9 0 0 0-8.5 15l-1.3 4.8 4.9-1.3A9.9 9.9 0 1 0 12.04 2Zm0 1.8a8.1 8.1 0 1 1-4.1 15.1l-.3-.2-2.9.8.8-2.8-.2-.3A8.1 8.1 0 0 1 12.04 3.8ZM8.6 7.3c-.2 0-.5.1-.7.3-.3.3-1 1-1 2.3 0 1.4 1 2.7 1.1 2.9.2.2 2 3 4.8 4.1 2.3.9 2.8.7 3.3.7.5-.1 1.6-.7 1.8-1.3.3-.6.3-1.2.2-1.3-.1-.1-.3-.2-.6-.3l-1.8-.9c-.3-.1-.5-.1-.7.1l-.8 1.1c-.2.2-.3.2-.6.1-.3-.2-1.2-.5-2.2-1.4-.8-.7-1.4-1.6-1.5-1.9-.2-.3 0-.4.1-.6l.4-.5.3-.5v-.5l-.9-2c-.2-.4-.4-.4-.6-.4Z" />
    </svg>
  );
}

function PhoneIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="shrink-0"
    >
      <path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z" />
    </svg>
  );
}

export function WhatsAppButton({
  message,
  place,
  children = "Chat on WhatsApp",
  className = "px-8 py-4 text-[16.5px]",
}: {
  message?: string;
  place: string;
  children?: React.ReactNode;
  className?: string;
}) {
  if (!PHONE) return null;
  return (
    <a
      href={waLink(message)}
      target="_blank"
      rel="noreferrer"
      data-contact="whatsapp"
      data-place={place}
      className={`inline-flex items-center justify-center gap-2.5 rounded-full bg-[#25d366] font-medium text-[#06240f] transition-all duration-200 hover:opacity-90 active:scale-[0.98] ${className}`}
    >
      <WhatsAppIcon />
      {children}
    </a>
  );
}

export function CallButton({
  place,
  children,
  className = "px-6 py-4 text-[16px]",
}: {
  place: string;
  children?: React.ReactNode;
  className?: string;
}) {
  if (!PHONE) return null;
  return (
    <a
      href={`tel:+${PHONE}`}
      data-contact="call"
      data-place={place}
      aria-label={`Call ${PHONE_LABEL}`}
      className={`inline-flex items-center justify-center gap-2 rounded-full border border-[var(--rule-strong)] font-medium text-[var(--ink)] transition-all duration-200 hover:border-[var(--ink)] active:scale-[0.98] ${className}`}
    >
      <PhoneIcon />
      {children ?? `Call ${PHONE_LABEL}`}
    </a>
  );
}
