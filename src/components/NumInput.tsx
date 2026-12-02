import { useEffect, useState } from "react";

/** Arabic-Indic (٠-٩) and Persian (۰-۹) digits → English digits; everything else unchanged. */
export function toEnglishDigits(s: string): string {
  return s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

/** Arabic-Indic (٠-٩) and Persian (۰-۹) digits → ASCII, Arabic decimal comma → dot. */
export function normalizeDigits(s: string): string {
  return s
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٫,]/g, ".");
}

/**
 * A numeric field that keeps what the user is typing (e.g. "12.") while reporting
 * parsed numbers upward. Accepts Arabic digits.
 */
export function NumInput({
  value,
  onChange,
  placeholder,
  decimal = true,
  label,
}: {
  value: number | undefined;
  onChange: (n: number | undefined) => void;
  placeholder?: string;
  decimal?: boolean;
  label: string;
}) {
  const [text, setText] = useState(value == null ? "" : String(value));
  useEffect(() => {
    const parsed = text.trim() === "" ? undefined : Number(normalizeDigits(text));
    if (parsed !== value) setText(value == null ? "" : String(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <input
      className="input"
      type="text"
      inputMode={decimal ? "decimal" : "numeric"}
      aria-label={label}
      placeholder={placeholder}
      value={text}
      onFocus={(e) => e.target.select()}
      onBlur={() => setText(value == null ? "" : String(value))}
      onChange={(e) => {
        // Show Arabic digits as English digits right away.
        const raw = normalizeDigits(e.target.value);
        setText(raw);
        const norm = normalizeDigits(raw).trim();
        if (norm === "") onChange(undefined);
        else if (!Number.isNaN(Number(norm))) onChange(Number(norm));
      }}
    />
  );
}
