import { Linter } from "eslint";
import { builtinRules } from "eslint/use-at-your-own-risk";
import parser from "@typescript-eslint/parser";

const functionTypes = new Set([
  "FunctionDeclaration",
  "FunctionExpression",
  "ArrowFunctionExpression",
]);
const baseRule = builtinRules.get("complexity");

function recordFunction(context, descriptor) {
  if (!functionTypes.has(descriptor.node.type)) return;
  context.report({
    node: descriptor.node,
    message: JSON.stringify({
      range: descriptor.node.range,
      line: descriptor.node.loc.start.line,
      complexity: descriptor.data.complexity,
    }),
  });
}

const metricRule = {
  meta: baseRule.meta,
  create(context) {
    const wrapped = Object.create(context);
    Object.defineProperty(wrapped, "report", {
      value: (descriptor) => recordFunction(context, descriptor),
    });
    return baseRule.create(wrapped);
  },
};

export function functionComplexities(source, file) {
  const linter = new Linter();
  const messages = linter.verify(
    source,
    [
      {
        files: ["**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}"],
        languageOptions: { parser },
        plugins: { metric: { rules: { complexity: metricRule } } },
        rules: { "metric/complexity": ["error", 0] },
      },
    ],
    { filename: file },
  );
  return messages.map((message) => {
    if (message.ruleId !== "metric/complexity")
      throw new Error(`Cannot measure ${file}: ${message.message}`);
    return JSON.parse(message.message);
  });
}
