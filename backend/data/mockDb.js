const bcrypt = require("bcryptjs");
const { sampleProducts, sampleUsers } = require("./sampleData");

let sequence = 100;

function nextId() {
  sequence += 1;
  return sequence.toString(16).padStart(24, "0");
}

function isoNow() {
  return new Date().toISOString();
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function createInitialState() {
  const now = isoNow();

  return {
    products: sampleProducts.map((product, index) => ({
      id: (index + 1).toString(16).padStart(24, "0"),
      ...clone(product),
      createdAt: now,
      updatedAt: now
    })),
    users: sampleUsers.map((user, index) => ({
      id: (index + 161).toString(16).padStart(24, "0"),
      name: user.name,
      email: user.email,
      password: bcrypt.hashSync(user.password, 10),
      role: user.role,
      createdAt: now,
      updatedAt: now
    })),
    orders: [],
    adminOtps: [],
    customerRegistrationOtps: [],
    orderOtps: [],
    paymentSettings: []
  };
}

let state = createInitialState();

function list(collectionName) {
  return clone(state[collectionName] || []);
}

function findById(collectionName, id) {
  const collection = state[collectionName] || [];
  const item = collection.find((entry) => entry.id === id);
  return item ? clone(item) : null;
}

function findOne(collectionName, predicate) {
  const collection = state[collectionName] || [];
  const item = collection.find(predicate);
  return item ? clone(item) : null;
}

function insert(collectionName, payload) {
  const record = {
    id: nextId(),
    ...clone(payload),
    createdAt: isoNow(),
    updatedAt: isoNow()
  };

  state[collectionName].push(record);
  return clone(record);
}

function update(collectionName, id, changes) {
  const collection = state[collectionName] || [];
  const index = collection.findIndex((entry) => entry.id === id);

  if (index === -1) {
    return null;
  }

  collection[index] = {
    ...collection[index],
    ...clone(changes),
    id,
    updatedAt: isoNow()
  };

  return clone(collection[index]);
}

function remove(collectionName, id) {
  const collection = state[collectionName] || [];
  const index = collection.findIndex((entry) => entry.id === id);

  if (index === -1) {
    return null;
  }

  const [deleted] = collection.splice(index, 1);
  return clone(deleted);
}

function reset() {
  state = createInitialState();
}

module.exports = {
  list,
  findById,
  findOne,
  insert,
  update,
  remove,
  reset
};
