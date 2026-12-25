"use client";

import { useActionState, useEffect, useRef } from "react";
import { submitForm, type FormState } from "./actions";
import type { Kind } from "./schema";
import { Turnstile } from "./Turnstile";

type FieldProps = {
  name: string;
  label: string;
  state: FormState;
  type?: "text" | "email" | "tel" | "date" | "number";
  optional?: boolean;
  rows?: number;
  maxLength?: number;
  max?: string | number;
  autoComplete?: string;
  wide?: boolean;
};

function Field({ name, label, state, type = "text", rows, maxLength = 200, max, autoComplete, wide, optional }: FieldProps) {
  const id = `f-${name}`;
  const error = state.status === "error" ? state.errors[name] : undefined;
  const common = {
    id,
    name,
    required: !optional,
    defaultValue: state.status === "error" ? (state.values[name] ?? "") : "",
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-loi` : undefined,
  };
  return (
    <div className={wide || rows ? "field wide" : "field"}>
      <label htmlFor={id}>
        {label}
        {optional && <small> (không bắt buộc)</small>}
      </label>
      {rows ? (
        <textarea {...common} rows={rows} maxLength={maxLength} />
      ) : (
        <input
          {...common}
          type={type}
          autoComplete={autoComplete}
          {...(type === "date" || type === "number" ? { max } : { maxLength })}
          {...(type === "number" ? { min: 1, step: 1, inputMode: "numeric" as const } : {})}
          {...(type === "date" ? { min: "2020-01-01" } : {})}
        />
      )}
      {error && (
        <p className="field-error" id={`${id}-loi`}>
          {error}
        </p>
      )}
    </div>
  );
}

type Props = {
  kind: Kind;
  submitLabel: string;
  /** Ngày hôm nay theo giờ Việt Nam, để chặn chọn ngày giao dịch ở tương lai. */
  today?: string;
  noteLabel?: string;
  eventId?: number;
  /** Khoá công khai của Turnstile. Không có thì không hiện ô chống bot. */
  siteKey?: string;
};

export function SubmissionForm({ kind, submitLabel, today, noteLabel, eventId, siteKey }: Props) {
  // Không dùng submitForm.bind(null, kind) ở đây: khi form được gửi lúc chưa có JavaScript,
  // mỗi lần dựng lại tạo một hàm bind mới và máy chủ lặp vô hạn. Loại form đi qua ô ẩn "kind".
  const [state, action, pending] = useActionState(submitForm, { status: "idle" } as FormState);
  const form = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state.status === "done") done.current?.focus();
    if (state.status === "error")
      (form.current?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? form.current?.querySelector<HTMLElement>(".form-error"))?.focus();
  }, [state]);

  if (state.status === "done")
    return (
      <div className="done" ref={done} tabIndex={-1} role="status">
        <h3>{kind === "SIGNUP" ? "Đăng ký thành công" : "Đã nhận thông tin"}</h3>
        {state.emailTo && (
          <p>
            Email xác nhận đang được gửi tới <b>{state.emailTo}</b>. Sau vài phút chưa thấy, anh chị xem thêm mục thư rác.
          </p>
        )}
        <p>
          {kind === "SIGNUP"
            ? "Ban Điều hành sẽ liên hệ qua thông tin anh chị đã cung cấp nếu lịch thay đổi."
            : "Ban Điều hành sẽ kiểm tra và liên hệ qua thông tin anh chị đã cung cấp."}
        </p>
      </div>
    );

  const consentError = state.status === "error" ? state.errors.consent : undefined;
  return (
    <form ref={form} action={action} className="form">
      {state.status === "error" && (
        <p className="form-error" role="alert" tabIndex={-1}>
          {state.message}
        </p>
      )}
      <div className="fields">
        <Field state={state} name="name" label="Họ và tên" autoComplete="name" />
        <Field state={state} name="company" label="Doanh nghiệp hoặc cá nhân" autoComplete="organization" />
        <Field state={state} name="email" label="Email" type="email" autoComplete="email" />
        <Field state={state} name="phone" label="Số điện thoại" type="tel" autoComplete="tel" optional />
        {kind === "TRADE" && (
          <>
            <Field state={state} name="partner" label="Đối tác" />
            <Field state={state} name="dealRef" label="Mã giao dịch hai bên thống nhất" maxLength={100} />
            <Field state={state} name="dealDate" label="Ngày giao dịch" type="date" max={today} />
            <Field state={state} name="dealValue" label="Giá trị (triệu đồng, số nguyên)" type="number" max={1_000_000} />
          </>
        )}
        {noteLabel && <Field state={state} name="note" label={noteLabel} rows={4} maxLength={600} />}
      </div>
      <input type="hidden" name="kind" value={kind} />
      {eventId !== undefined && <input type="hidden" name="eventId" value={eventId} />}
      <div className="trap" aria-hidden="true">
        <label>
          Để trống ô này
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <label className="consent">
        <input
          type="checkbox"
          name="consent"
          required
          defaultChecked={state.status === "error" && state.values.consent === "on"}
          aria-invalid={consentError ? true : undefined}
        />
        <span>Tôi đồng ý để CLB sử dụng thông tin này để liên hệ và xử lý đăng ký.</span>
      </label>
      {consentError && <p className="field-error">{consentError}</p>}
      {siteKey && <Turnstile siteKey={siteKey} attempt={state} />}
      <button type="submit" className="btn btn-green btn-large" disabled={pending}>
        {pending ? "Đang gửi…" : submitLabel}
      </button>
    </form>
  );
}
