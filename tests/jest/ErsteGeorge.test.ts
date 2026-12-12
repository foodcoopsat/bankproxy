import { toDate } from "../../src/tasks/ErsteGeorge";

test("ERSTE George Unix timestamps are converted to Europe/Vienna time", () => {
  const bookingDateUnix = 1796338800000;
  expect(toDate(bookingDateUnix)).toBe("2026-12-04");
});
