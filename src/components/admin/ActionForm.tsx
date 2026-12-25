"use client";

import { createContext, startTransition, useActionState, useContext, useEffect, useRef, type FormEvent, type ReactNode } from "react";
import type { ActionState, FieldErrors } from "@/lib/form";

const Context = createContext<{ errors: FieldErrors; pending: boolean }>({ errors: {}, pending: false });

type Props = {
  /** Truyền thẳng server action, không dùng .bind khi dựng trang. Dữ liệu thêm đi qua ô ẩn. */
  action: (prev: ActionState, form: FormData) => Promise<ActionState>;
  hidden?: Record<string, string | number>;
  /** Xoá trống form sau khi lưu xong, dùng cho form thêm mới. */
  resetOnDone?: boolean;
  className?: string;
  children: ReactNode;
};

export function ActionForm({ action, hidden = {}, resetOnDone, className = "admin-form", children }: Props) {
  const [state, submit, pending] = useActionState(action, null);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      if (resetOnDone) form.current?.reset();
    } else form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state, resetOnDone]);

  // Tự gửi để React không xoá nội dung đang nhập khi có lỗi. Chưa có JavaScript thì `action` vẫn chạy.
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
    startTransition(() => submit(data));
  }

  return (
    <form ref={form} action={submit} onSubmit={onSubmit} className={className} aria-busy={pending}>
      <Context value={{ errors: (!state?.ok && state?.errors) || {}, pending }}>
        {Object.entries(hidden).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        {children}
        {state && (
          <p className={state.ok ? "form-done" : "form-error"} role={state.ok ? "status" : "alert"}>
            {state.message}
          </p>
        )}
      </Context>
    </form>
  );
}

type Common = { name: string; label: string; hint?: string; wide?: boolean; optional?: boolean };

function Wrapper({ id, name, label, hint, wide, optional, children }: Common & { id: string; children: ReactNode }) {
  const error = useContext(Context).errors[name];
  return (
    <div className={wide ? "field wide" : "field"}>
      <label htmlFor={id}>
        {label}
        {optional && <small> (không bắt buộc)</small>}
      </label>
      {children}
      {hint && <small id={`${id}-goi-y`}>{hint}</small>}
      {error && (
        <p className="field-error" id={`${id}-loi`}>
          {error}
        </p>
      )}
    </div>
  );
}

function useField(id: string, name: string, hint?: string) {
  const error = useContext(Context).errors[name];
  const describedBy = [hint && `${id}-goi-y`, error && `${id}-loi`].filter(Boolean).join(" ");
  return { id, name, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy || undefined };
}

type InputProps = Common & {
  type?: "text" | "email" | "tel" | "date" | "time" | "number" | "datetime-local" | "url" | "password";
  defaultValue?: string | number | null;
  maxLength?: number;
  min?: number | string;
  max?: number | string;
  autoComplete?: string;
  placeholder?: string;
  idPrefix?: string;
};

export function Input({ type = "text", defaultValue, maxLength = 200, min, max, autoComplete = "off", placeholder, idPrefix = "a", ...common }: InputProps) {
  const id = `${idPrefix}-${common.name}`;
  const textual = ["text", "email", "tel", "url", "password"].includes(type);
  return (
    <Wrapper id={id} {...common}>
      <input
        {...useField(id, common.name, common.hint)}
        type={type}
        defaultValue={defaultValue ?? ""}
        required={!common.optional}
        autoComplete={autoComplete}
        placeholder={placeholder}
        {...(textual ? { maxLength } : { min, max })}
      />
    </Wrapper>
  );
}

export function Textarea({ defaultValue, rows = 4, maxLength, placeholder, idPrefix = "a", ...common }: Common & { defaultValue?: string | null; rows?: number; maxLength: number; placeholder?: string; idPrefix?: string }) {
  const id = `${idPrefix}-${common.name}`;
  return (
    <Wrapper id={id} {...common}>
      <textarea {...useField(id, common.name, common.hint)} defaultValue={defaultValue ?? ""} rows={rows} maxLength={maxLength} required={!common.optional} placeholder={placeholder} />
    </Wrapper>
  );
}

export function Select({ options, defaultValue, idPrefix = "a", ...common }: Common & { options: { value: string; label: string }[]; defaultValue?: string; idPrefix?: string }) {
  const id = `${idPrefix}-${common.name}`;
  return (
    <Wrapper id={id} {...common}>
      <select {...useField(id, common.name, common.hint)} defaultValue={defaultValue}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Wrapper>
  );
}

export function Check({ name, label, defaultChecked, type = "checkbox", value }: { name: string; label: ReactNode; defaultChecked?: boolean; type?: "checkbox" | "radio"; value?: string }) {
  return (
    <label className="check">
      <input type={type} name={name} value={value} defaultChecked={defaultChecked} />
      <span>{label}</span>
    </label>
  );
}

export function Submit({ children, tone = "green", name, value }: { children: ReactNode; tone?: "green" | "line" | "red"; name?: string; value?: string }) {
  const { pending } = useContext(Context);
  return (
    <button type="submit" className={`btn btn-${tone}`} name={name} value={value} aria-disabled={pending}>
      {children}
    </button>
  );
}
