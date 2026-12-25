import { describe, expect, it } from "vitest";
import { cleanContent, contentHasVideo, contentText, excerptOf, isBlank } from "./content";

describe("cleanContent", () => {
  it.each([
    ["<script>alert(1)</script><p>a</p>", "<p>a</p>"],
    ['<p onclick="x()">a</p>', "<p>a</p>"],
    ['<a href="javascript:alert(1)">a</a>', "<a>a</a>"],
    ['<a href="//evil.example">a</a>', "<a>a</a>"],
    ['<img src="x" onerror="alert(1)">', ""],
    ['<img src="https://evil.example/theo-doi.png">', ""],
    ['<img src="/tep/../../.env">', ""],
    ['<iframe src="https://evil.example/embed/dQw4w9WgXcQ"></iframe>', ""],
    ['<video src="/tep/anh.webp"></video>', ""],
    ['<p style="position:fixed;text-align:center;background:url(x)">a</p>', '<p style="text-align:center">a</p>'],
    ["<svg><style>*{}</style></svg><form><input></form><p>a</p>", "<p>a</p>"],
    ["<h1>a</h1><b>b</b>", "<h2>a</h2><strong>b</strong>"],
    ["<p>a</p><p></p><p><br></p>", "<p>a</p>"],
  ])("%s", (dirty, clean) => expect(cleanContent(dirty)).toBe(clean));

  it("giữ ảnh đã tải lên, thêm bản nhỏ cho điện thoại và bỏ chú thích trống", () => {
    const html = cleanContent('<figure><img src="/tep/hop-mat-1a2b.webp" alt=" Hội viên &quot;họp&quot; " width="1600" height="900"><figcaption></figcaption></figure>');
    expect(html).toContain('src="/tep/hop-mat-1a2b.webp" alt="Hội viên &quot;họp&quot;" width="1600" height="900"');
    expect(html).toContain("/tep/hop-mat-1a2b-800.webp 800w, /tep/hop-mat-1a2b.webp 1600w");
    expect(html).toContain('loading="lazy"');
    expect(html).not.toContain("figcaption");
    expect(cleanContent('<img src="/tep/nho-1.webp" width="600" height="400">')).not.toContain("srcset");
  });

  it("giữ YouTube, video tải lên, bảng, link và căn lề", () => {
    const youtube = cleanContent('<div class="video"><iframe src="https://www.youtube.com/watch?v=dQw4w9WgXcQ" onload="x"></iframe></div>');
    expect(youtube).toMatch(/^<div class="video"><iframe src="https:\/\/www\.youtube-nocookie\.com\/embed\/dQw4w9WgXcQ" title/);
    expect(cleanContent('<video src="/tep/phim-1.mp4#t=0.1"></video>')).toContain('src="/tep/phim-1.mp4#t=0.1" controls');
    const table = '<table><tbody><tr><th colspan="2">a</th></tr><tr><td>b</td><td>c</td></tr></tbody></table>';
    expect(cleanContent(table)).toBe(table);
    expect(cleanContent('<a href="https://a.example/x?a=1&amp;b=2">x</a>')).toBe('<a href="https://a.example/x?a=1&amp;b=2" target="_blank" rel="noopener noreferrer">x</a>');
    expect(cleanContent('<a href="/lich">x</a>')).toBe('<a href="/lich">x</a>');
  });

  it("làm sạch lần nữa không đổi kết quả", () => {
    const once = cleanContent('<h2 style="text-align: center">Tiêu đề & "ngoặc"</h2><figure><img src="/tep/a-1.webp" width="1600" height="900"><figcaption>Chú thích <em>nghiêng</em></figcaption></figure><video src="/tep/b.mp4"></video>');
    expect(cleanContent(once)).toBe(once);
  });
});

it("rút chữ, tóm tắt và nhận biết bài trống", () => {
  const html = "<h2>Mở đầu</h2><p>Doanh nghiệp &amp; đối tác</p>";
  expect(contentText(html)).toBe("Mở đầu Doanh nghiệp & đối tác");
  const long = excerptOf(`<p>${"giao thương ".repeat(40)}</p>`);
  expect(long.length).toBeLessThanOrEqual(160);
  expect(long).toMatch(/(giao|thương)…$/);
  expect(excerptOf("<h2>Mở đầu</h2><p>Đoạn một.</p><ul><li><p>a</p><ul><li><p>b</p></li></ul></li></ul><figure><img src=\"/tep/a.webp\" /><figcaption>c</figcaption></figure><p>Đoạn hai &amp; ba.</p>")).toBe("Đoạn một. Đoạn hai & ba.");
  expect(excerptOf("<ul><li><p>Chỉ có danh sách</p></li></ul>")).toBe("Chỉ có danh sách");
  expect(isBlank("<p> </p>")).toBe(true);
  expect(isBlank('<img src="/tep/a.webp" />')).toBe(false);
  expect(contentHasVideo("<p>video</p>")).toBe(false);
  expect(contentHasVideo('<video src="/tep/a.mp4"></video>')).toBe(true);
});
