const state = {
  users: new Map(),
  usersByEmail: new Map(),
  sessions: new Map(),
  carts: new Map(),
  orders: new Map(),
};

function resetStore() {
  state.users.clear();
  state.usersByEmail.clear();
  state.sessions.clear();
  state.carts.clear();
  state.orders.clear();
}

module.exports = { state, resetStore };
