// Star Harvest — the fuel and hull model. Flying burns fuel by distance, so
// every route is a decision: chase a chain, detour for a canister, or spend a
// link of the chain at a refinery world to fill the tank.
export const FUEL_START = 100;
export const FUEL_MAX = 100;
export const FUEL_PER_PX = 0.04;
export const LOW_FUEL_AT = 25;
export const CANISTER_FUEL = 12;
export const ASTEROID_FUEL_LOSS = 6;
export const ASTEROID_HULL_LOSS = 12;

export function createFuel() {
  return { amount: FUEL_START };
}

// Burn fuel for flying `px` pixels. Returns the fuel actually spent.
export function burnFuel(fuel, px) {
  const cost = px * FUEL_PER_PX;
  const spent = Math.min(fuel.amount, cost);
  fuel.amount = Math.max(0, fuel.amount - cost);
  return spent;
}

export function refuel(fuel, amount) {
  const before = fuel.amount;
  fuel.amount = Math.min(FUEL_MAX, fuel.amount + amount);
  return Math.round((fuel.amount - before) * 10) / 10;
}

export function loseFuel(fuel, amount) {
  const before = fuel.amount;
  fuel.amount = Math.max(0, fuel.amount - amount);
  return before - fuel.amount;
}

export function fuelOut(fuel) {
  return fuel.amount <= 0;
}

export function isLow(fuel) {
  return fuel.amount <= LOW_FUEL_AT;
}

// Finishing with fuel and hull to spare is worth credits: a clean, brave
// route should outscore a timid one that limps home on fumes.
export function routeBonus(fuelLeft, hull, bestChain) {
  return Math.round(fuelLeft) * 2 + Math.round(hull / 2) + bestChain * 10;
}
