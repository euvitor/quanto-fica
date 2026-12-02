/**
 * Formata um número para exibição em input pt-BR (ex: 500000 -> "500.000", 10.5 -> "10,5").
 */
export function formatPtBrNumber(
  value: number | null,
  maxDecimals = 2,
): string {
  if (value === null || Number.isNaN(value)) {
    return "";
  }
  return value.toLocaleString("pt-BR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  });
}

/**
 * Converte uma string formatada em pt-BR (ex: "500.000,50") para number, ou null se vazia/inválida.
 */
export function parsePtBrNumber(raw: string): number | null {
  const cleaned = raw.replace(/\./g, "").replace(",", ".").trim();
  if (cleaned === "" || cleaned === ".") {
    return null;
  }
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Formata dinamicamente o texto digitado pelo usuário com separador de milhar (.)
 * e vírgula decimal opcional (,), sem forçar ",00" a cada tecla.
 */
export function formatPtBrTyping(
  raw: string,
  allowDecimal = true,
  maxDecimals = 2,
): { display: string; numeric: number | null } {
  // Remove tudo exceto dígitos e vírgula
  const onlyValid = raw.replace(/[^\d,]/g, "");
  if (onlyValid === "") {
    return { display: "", numeric: null };
  }

  const commaIndex = onlyValid.indexOf(",");
  let intPart =
    commaIndex === -1 ? onlyValid : onlyValid.slice(0, commaIndex);
  let decPart =
    commaIndex === -1
      ? ""
      : onlyValid.slice(commaIndex + 1).replace(/,/g, "");

  // Remove zeros à esquerda desnecessários no inteiro (mantendo "0" se só houver zero)
  intPart = intPart.replace(/^0+(?=\d)/, "");
  if (intPart === "" && commaIndex !== -1) {
    intPart = "0";
  }

  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

  if (!allowDecimal || commaIndex === -1) {
    return {
      display: formattedInt,
      numeric: parsePtBrNumber(formattedInt),
    };
  }

  decPart = decPart.slice(0, maxDecimals);
  const display = `${formattedInt},${decPart}`;
  return {
    display,
    numeric: parsePtBrNumber(display),
  };
}
