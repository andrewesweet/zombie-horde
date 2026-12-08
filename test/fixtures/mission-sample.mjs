export function gateValue(base, charge) {
  if (charge > 0) {
    const raised = base + charge;
    return raised;
  }
  return base;
}

export function gateValues(gates) {
  return gates.map((gate) => gate.value);
}

export function isSquadEmpty(squad) {
  return squad.length === 0;
}
