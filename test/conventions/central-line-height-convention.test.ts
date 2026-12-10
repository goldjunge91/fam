import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const root = path.resolve(__dirname, '../..', 'src');

function productionTsxFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) return productionTsxFiles(file);
    return entry.isFile() && file.endsWith('.tsx') && !file.endsWith('.test.tsx') ? [file] : [];
  });
}

function numericLineHeights(file: string): string[] {
  const source = ts.createSourceFile(
    file,
    fs.readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const violations: string[] = [];

  function visit(node: ts.Node): void {
    if (
      ts.isPropertyAssignment(node) &&
      node.name.getText(source) === 'lineHeight' &&
      ts.isNumericLiteral(node.initializer)
    ) {
      const line = source.getLineAndCharacterOfPosition(node.name.getStart(source)).line + 1;
      violations.push(`${path.relative(root, file)}:${line}`);
    }
    ts.forEachChild(node, visit);
  }

  visit(source);
  return violations;
}

describe('Central line-height tokens', () => {
  it('keeps numeric line heights out of rendered TSX styles', () => {
    const violations = productionTsxFiles(root).flatMap(numericLineHeights).sort();
    expect(violations).toEqual([]);
  });
});
