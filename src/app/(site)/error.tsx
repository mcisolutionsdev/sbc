"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="message">
      <h1>Trang tạm thời chưa mở được</h1>
      <p>Có lỗi khi tải thông tin. Vui lòng thử lại sau ít phút.</p>
      <button type="button" className="btn btn-green" onClick={reset}>Thử lại</button>
    </div>
  );
}
