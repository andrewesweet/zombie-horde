export function isConsoleLogAllowed(
  log: string,
  type: "stdout" | "stderr",
): boolean {
  if (type === "stderr" || /warn/i.test(log)) {
    throw new Error(`Unexpected console output: ${log}`);
  }
  return true;
}
