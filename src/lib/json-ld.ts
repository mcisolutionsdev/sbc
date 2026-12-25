/** Mã hoá `<` để nội dung không thể đóng thẻ script. */
export const serializeJsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");
