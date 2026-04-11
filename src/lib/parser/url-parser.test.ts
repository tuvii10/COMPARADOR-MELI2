import { parseUrl, normalizeInput } from "./url-parser";

describe("parseUrl", () => {
  // ─── URLs de catálogo ───────────────────────────────────────────────────────

  test("parsea URL de catálogo con /p/", () => {
    const result = parseUrl(
      "https://www.mercadolibre.com.ar/samsung-galaxy-s24-ultra/p/MLA39582654"
    );
    expect(result).toEqual({ type: "catalog", id: "MLA39582654" });
  });

  test("parsea URL de catálogo corta con /p/", () => {
    const result = parseUrl("https://www.mercadolibre.com.ar/p/MLA12345678");
    expect(result).toEqual({ type: "catalog", id: "MLA12345678" });
  });

  test("parsea catalog_product_id en query param", () => {
    const result = parseUrl(
      "https://www.mercadolibre.com.ar/listado?catalog_product_id=MLA39582654"
    );
    expect(result).toEqual({ type: "catalog", id: "MLA39582654" });
  });

  // ─── URLs de item ───────────────────────────────────────────────────────────

  test("parsea URL de articulo.mercadolibre", () => {
    const result = parseUrl(
      "https://articulo.mercadolibre.com.ar/MLA-1234567890-mi-producto-_JM"
    );
    expect(result).toEqual({ type: "item", id: "MLA1234567890" });
  });

  test("parsea URL con ID en el path", () => {
    const result = parseUrl(
      "https://www.mercadolibre.com.ar/MLA-2345678901-_JM"
    );
    expect(result).toEqual({ type: "item", id: "MLA2345678901" });
  });

  test("parsea URL con fragment hash", () => {
    const result = parseUrl(
      "https://www.mercadolibre.com.ar/nombre-producto_JM#MLA9876543210"
    );
    expect(result).toEqual({ type: "item", id: "MLA9876543210" });
  });

  // ─── IDs directos (sin URL) ──────────────────────────────────────────────

  test("parsea ID directo de catálogo (8 dígitos)", () => {
    expect(parseUrl("MLA39582654")).toEqual({
      type: "catalog",
      id: "MLA39582654",
    });
  });

  test("parsea ID directo de item (10 dígitos)", () => {
    expect(parseUrl("MLA1234567890")).toEqual({
      type: "item",
      id: "MLA1234567890",
    });
  });

  test("normaliza ID a mayúsculas", () => {
    expect(parseUrl("mla39582654")).toEqual({
      type: "catalog",
      id: "MLA39582654",
    });
  });

  // ─── Casos inválidos ────────────────────────────────────────────────────────

  test("retorna unknown para URL de otro dominio", () => {
    const result = parseUrl("https://www.amazon.com/producto/B08N5WRWNW");
    expect(result.type).toBe("unknown");
  });

  test("retorna unknown para texto sin ID", () => {
    const result = parseUrl("esto no es una URL válida");
    expect(result.type).toBe("unknown");
  });

  test("retorna unknown para string vacío", () => {
    expect(parseUrl("").type).toBe("unknown");
  });

  // ─── Robustez ───────────────────────────────────────────────────────────────

  test("ignora espacios al inicio y al final", () => {
    const result = parseUrl("  MLA39582654  ");
    expect(result).toEqual({ type: "catalog", id: "MLA39582654" });
  });
});

describe("normalizeInput", () => {
  test("separa múltiples URLs por salto de línea", () => {
    const result = normalizeInput(
      "https://www.mercadolibre.com.ar/p/MLA111\nhttps://www.mercadolibre.com.ar/p/MLA222"
    );
    expect(result).toHaveLength(2);
  });

  test("separa por coma", () => {
    const result = normalizeInput("MLA111,MLA222,MLA333");
    expect(result).toHaveLength(3);
  });

  test("filtra entradas vacías", () => {
    const result = normalizeInput("\n\nMLA111\n\n");
    expect(result).toEqual(["MLA111"]);
  });
});
