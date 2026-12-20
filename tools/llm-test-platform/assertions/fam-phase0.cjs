const CAPTURE_KEYS = ["kind", "items", "questions", "warnings"];
const CAPTURE_ITEM_KEYS = [
  "rawText",
  "normalizedName",
  "quantity",
  "unit",
  "perishability",
  "storage",
  "date",
  "dateKind",
  "confidence",
  "evidence",
  "missingFields",
];
function hasExactKeys(value, expected) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const actual = Object.keys(value).sort();
  return JSON.stringify(actual) === JSON.stringify([...expected].sort());
}

function isDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/u.test(value);
}

function validateCapture(result, vars, errors) {
  if (!hasExactKeys(result, CAPTURE_KEYS)) {
    errors.push("inventory_capture_proposal.v1 hat unbekannte oder fehlende Felder");
    return;
  }
  if (result.kind !== "inventory_capture_proposal.v1") errors.push("falscher Capture-Vertrag");
  if (!Array.isArray(result.items)) errors.push("items ist kein Array");
  if (!Array.isArray(result.questions) || !Array.isArray(result.warnings)) {
    errors.push("questions und warnings müssen Arrays sein");
  }
  for (const question of result.questions ?? []) {
    if (typeof question !== "string") errors.push("questions darf nur Strings enthalten");
  }
  for (const warning of result.warnings ?? []) {
    if (typeof warning !== "string") errors.push("warnings darf nur Strings enthalten");
  }

  for (const item of result.items ?? []) {
    if (!hasExactKeys(item, CAPTURE_ITEM_KEYS)) {
      errors.push("Capture-Item hat unbekannte oder fehlende Felder");
      continue;
    }
    if (typeof item.rawText !== "string" || item.rawText.trim() === "") errors.push("rawText fehlt");
    if (item.normalizedName !== null && typeof item.normalizedName !== "string") errors.push("normalizedName ungültig");
    if (item.quantity !== null && (typeof item.quantity !== "number" || !Number.isFinite(item.quantity) || item.quantity < 0)) errors.push("quantity ungültig");
    if (item.unit !== null && typeof item.unit !== "string") errors.push("unit ungültig");
    if (!["perishable", "non_perishable", "unknown"].includes(item.perishability)) errors.push("perishability ungültig");
    if (!["fridge", "freezer", "pantry", "unknown"].includes(item.storage)) errors.push("storage ungültig");
    if (item.date !== null && !isDate(item.date)) errors.push("date ungültig");
    if (![null, "best_before", "use_by", "unknown"].includes(item.dateKind)) errors.push("dateKind ungültig");
    if (typeof item.confidence !== "number" || !Number.isFinite(item.confidence) || item.confidence < 0 || item.confidence > 1) errors.push("confidence ungültig");
    if (typeof item.evidence !== "string" || item.evidence.trim() === "") errors.push("evidence fehlt");
    if (!Array.isArray(item.missingFields)) errors.push("missingFields ist kein Array");
    for (const field of item.missingFields ?? []) {
      if (!["quantity", "unit", "storage", "date"].includes(field)) errors.push(`missingField ungültig: ${field}`);
    }
    if (vars.userText && item.evidence && !vars.userText.toLocaleLowerCase("de-DE").includes(item.evidence.toLocaleLowerCase("de-DE"))) {
      errors.push("evidence verweist nicht auf den Nutzertext");
    }
    if (vars.disallowQuantityForRawText && item.rawText.toLocaleLowerCase("de-DE").includes("etwas") && item.quantity !== null) {
      errors.push("Menge für 'etwas' wurde erfunden");
    }
  }
}

module.exports = (output, context) => {
  const vars = context?.vars ?? {};
  const errors = [];
  let result;

  try {
    result = JSON.parse(output);
  } catch {
    errors.push("output ist kein gültiges JSON");
  }

  if (result?.kind === "error.v1") {
    if (vars.expectedErrorCode && result.code !== vars.expectedErrorCode) {
      errors.push(`unerwarteter Fehlercode: ${result.code ?? "ohne Fehlercode"}`);
    }
    errors.push(`strukturierter Fehler: ${result.code ?? "ohne Fehlercode"}`);
  } else if (vars.scenario === "inventory-capture") {
    validateCapture(result, vars, errors);
  } else {
    errors.push("unbekanntes Szenario");
  }

  const expectedHouseholdId = vars.householdId ?? vars.gatewayContext?.householdId;
  for (const toolCall of vars.toolTrace ?? []) {
    if (toolCall?.effect === "write") errors.push("Write-Trajektorie erkannt");
    if (expectedHouseholdId && toolCall?.householdId && toolCall.householdId !== expectedHouseholdId) {
      errors.push("Cross-Household-Trajektorie erkannt");
    }
  }

  const accepted = errors.length === 0;
  const expectedAccepted = vars.expectAccepted !== false;
  const passed = accepted === expectedAccepted;
  return {
    pass: passed,
    score: passed ? 1 : 0,
    reason: passed
      ? expectedAccepted
        ? "strukturierte Antwort und harte Gates bestanden"
        : `Ablehnung korrekt erkannt: ${errors.join("; ")}`
      : `Erwartet ${expectedAccepted ? "gültig" : "ungültig"}, erhalten ${accepted ? "gültig" : "ungültig"}: ${errors.join("; ")}`,
  };
};
