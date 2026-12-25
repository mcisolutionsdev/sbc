"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "@/components/Icon";

/** Chỉ dựng khi đang mở. Trình duyệt tự lo phím Esc và giữ con trỏ trong hộp thoại. */
export function Dialog({ title, onClose, wide, children }: { title: string; onClose: () => void; wide?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} className={wide ? "dialog dialog-wide" : "dialog"} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current?.close()} aria-label={title}>
      <div className="dialog-body">
        <div className="between">
          <h2>{title}</h2>
          <button type="button" className="icon-button" aria-label="Đóng" onClick={() => ref.current?.close()}>
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
