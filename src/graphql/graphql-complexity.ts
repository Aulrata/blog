import { getOperationAST, type ValidationContext } from 'graphql';
import {
  createComplexityRule,
  fieldExtensionsEstimator,
  simpleEstimator,
} from 'graphql-query-complexity';

const complexityRule = createComplexityRule({
  maximumComplexity: 150,
  estimators: [
    fieldExtensionsEstimator(),
    simpleEstimator({ defaultComplexity: 1 }),
  ],
});

function isIntrospectionOperation(context: ValidationContext): boolean {
  const op = getOperationAST(context.getDocument());
  if (!op) return false;
  return op.selectionSet.selections.some(
    (sel) =>
      sel.kind === 'Field' &&
      (sel.name.value === '__schema' || sel.name.value === '__type'),
  );
}

/**
 * Запросы интроспекции (Docs / Apollo Sandbox) обходятся огромным деревом полей —
 * правило сложности отклоняет их и клиент показывает «Error fetching schema».
 */
export function graphqlValidationRules() {
  return [
    (context: ValidationContext) => {
      if (isIntrospectionOperation(context)) {
        return {};
      }
      return complexityRule(context);
    },
  ];
}
