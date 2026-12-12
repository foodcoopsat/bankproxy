import { toDate } from "../../src/tasks/ErsteGeorge";
import * as nock from "nock";
import ErsteGeorge from "../../src/tasks/ErsteGeorge";

const FOODSOFT_REFERENCE = "FS123.456M10";
const ACCOUNT_ID = "test-account";
const TRANSACTIONS_PATH = "/proxy/g/api/my/transactions";

beforeAll(() => nock.disableNetConnect());
afterEach(() => nock.cleanAll());
afterAll(() => nock.enableNetConnect());

test("ERSTE George Unix timestamps are converted to Europe/Vienna time", () => {
  const bookingDateUnix = 1796338800000;
  expect(toDate(bookingDateUnix)).toBe("2026-12-04");
});

// All of these samples are anonymized versions of transactions
// from a real FoodCoop ERSTE account.
test.each([
  {
    description: "a standing order with Dauerauftrag as the booking text",
    references: {
      paymentReference: "Dauerauftrag",
      senderReference: null,
      receiverReference: FOODSOFT_REFERENCE,
      subtitle: "Dauerauftrag",
    },
  },
  {
    description:
      "a transfer with the receiver reference repeated in the subtitle",
    references: {
      paymentReference: "",
      senderReference: null,
      receiverReference: FOODSOFT_REFERENCE,
      subtitle: FOODSOFT_REFERENCE,
    },
  },
  {
    description:
      "a transfer with the sender's description repeated in the subtitle",
    references: {
      paymentReference: "",
      senderReference: "Mitgliedsbeitrag",
      receiverReference: FOODSOFT_REFERENCE,
      subtitle: "Mitgliedsbeitrag",
    },
  },
  {
    description: "a transfer with foodsoft code in paymentReference",
    references: {
      paymentReference: FOODSOFT_REFERENCE,
      senderReference: null,
      receiverReference: null,
      subtitle: FOODSOFT_REFERENCE,
    },
  },
])(
  "extracts the Foodsoft reference from $description",
  async ({ references }) => {
    const accountDetails = {
      iban: "GB33BUKB20201555555555",
      dateFrom: undefined,
      dateTo: undefined,
      entryReferenceFrom: undefined,
      info: { id: ACCOUNT_ID },
    };
    const transaction = {
      id: "1234567890",
      sender: {},
      receiver: {},
      amount: { value: 1000, precision: 2, currency: "EUR" },
      valuationDate: 1704110400000,
      bookingDate: 1704110400000,
      ...references,
    };
    const query = { pageSize: 25, suggest: true, id: ACCOUNT_ID };
    const george = nock("https://api.sparkasse.at")
      .get(TRANSACTIONS_PATH)
      .query({ ...query, page: 0 })
      .reply(200, { collection: [transaction] })
      .get(TRANSACTIONS_PATH)
      .query({ ...query, page: 1 })
      .reply(200, { collection: [] });

    const task = new ErsteGeorge(null);
    jest.spyOn(task, "spinner").mockImplementation(() => {});

    const booked = await task.bookedTransactionsForAccount(accountDetails);
    const mappedTransaction = booked[0];

    george.done();
    expect(mappedTransaction.remittanceInformationUnstructured).toContain(
      FOODSOFT_REFERENCE
    );
  }
);
