import Link from "next/link";

export default function NotFound() {
  return (
    <div className="message">
      <h1>Không tìm thấy trang</h1>
      <p>Liên kết có thể đã thay đổi hoặc nội dung không còn được công bố.</p>
      <Link href="/" className="btn btn-green">Về trang chủ</Link>
    </div>
  );
}
