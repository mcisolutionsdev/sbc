"use client";

export default function AdminError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="message">
      <h1>Chưa thực hiện được</h1>
      <p>Có lỗi khi xử lý, dữ liệu có thể chưa được lưu. Vui lòng thử lại, nếu vẫn lỗi thì xem nhật ký máy chủ.</p>
      <button type="button" className="btn btn-green" onClick={reset}>
        Thử lại
      </button>
    </div>
  );
}
