import { expect, it } from "vitest";
import { serializeJsonLd } from "./json-ld";

it("tiêu đề chứa </script> không thoát được khỏi thẻ script", () => {
  const out = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
  expect(out).not.toContain("<");
  expect(JSON.parse(out)).toEqual({ name: "</script><script>alert(1)</script>" });
});
