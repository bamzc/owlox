// Amounts are integers in cents.
export const orders = [
  { id: "A-1", customer: "Lin", note: "", amount: 1250, status: "paid" },
  { id: "A-2", customer: "Smith, Jo", note: 'said "thanks"', amount: 990, status: "refunded" },
  { id: "A-3", customer: "Chen", note: "=1+1", amount: 40000, status: "paid" },
];

export function filterOrders(list, { status } = {}) {
  return status ? list.filter((order) => order.status === status) : list;
}
