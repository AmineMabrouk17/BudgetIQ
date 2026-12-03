/**
 * One-off dashboard actions that have to reach a control rendered elsewhere.
 *
 * The empty transaction state offers "add it by hand", but the dialog it
 * should open lives in the page header. An event keeps a single dialog instance
 * (one set of field ids) instead of mounting a second copy inside the table.
 */
export const ADD_TRANSACTION_EVENT = "budgetiq:add-transaction";

export function requestAddTransaction(): void {
  window.dispatchEvent(new Event(ADD_TRANSACTION_EVENT));
}
