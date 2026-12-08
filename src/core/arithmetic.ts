const pi = Math.PI;

export function sine(value: number): number {
  const x = value - 2 * pi * Math.floor((value + pi) / (2 * pi));
  let term = x;
  let sum = x;
  for (let index = 1; index <= 9; index += 1) {
    term *= (-x * x) / (2 * index * (2 * index + 1));
    sum += term;
  }
  return sum;
}

export function cosine(value: number): number {
  return sine(value + pi / 2);
}

export function integerPower(base: number, exponent: number): number {
  let result = 1;
  for (let index = 0; index < exponent; index += 1) result *= base;
  return result;
}

export function positivePower(base: number, exponent: number): number {
  const z = (base - 1) / (base + 1);
  let term = z;
  let logarithm = 0;
  for (let index = 1; index <= 99; index += 2) {
    logarithm += term / index;
    term *= z * z;
  }
  const x = 2 * logarithm * exponent;
  let part = 1;
  let result = 1;
  for (let index = 1; index <= 30; index += 1) {
    part *= x / index;
    result += part;
  }
  return result;
}
