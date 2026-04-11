import { scoreSellerGroup } from "./score";
import type { SellerEntry } from "../types";

type SellerInput = Omit<SellerEntry, "score" | "scoreBreakdown">;

function makeSeller(overrides: Partial<SellerInput> = {}): SellerInput {
  return {
    itemId: "MLA1111111111",
    sellerId: 100,
    sellerNickname: "VENDEDOR TEST",
    sellerPermalink: "http://perfil.mercadolibre.com.ar/TEST",
    price: 10000,
    originalPrice: null,
    currencyId: "ARS",
    hasDiscount: false,
    freeShipping: true,
    shippingLogisticType: "fulfillment",
    listingTypeId: "gold_pro",
    condition: "new",
    permalink: "https://articulo.mercadolibre.com.ar/MLA-1111111111",
    thumbnail: "",
    availableQuantity: 10,
    isOfficialStore: false,
    officialStoreId: null,
    officialStoreName: null,
    catalogProductId: "MLA12345678",
    reputationLevel: "5_green",
    powerSellerStatus: "platinum",
    positiveRatings: 0.97,
    totalTransactions: 10000,
    canceledTransactions: 200,
    cancellationRate: 0.02,
    catalogPosition: 0,
    ...overrides,
  };
}

describe("scoreSellerGroup", () => {
  test("retorna array vacío si no hay sellers", () => {
    expect(scoreSellerGroup([])).toEqual([]);
  });

  test("el vendedor más barato recibe price score 1.0", () => {
    const sellers = [
      makeSeller({ price: 10000, sellerId: 1 }),
      makeSeller({ price: 12000, sellerId: 2 }),
    ];
    const result = scoreSellerGroup(sellers);
    const cheap = result.find((s) => s.sellerId === 1)!;
    const expensive = result.find((s) => s.sellerId === 2)!;

    expect(cheap.scoreBreakdown.priceScore).toBeCloseTo(1.0, 5);
    expect(expensive.scoreBreakdown.priceScore).toBeCloseTo(10000 / 12000, 5);
  });

  test("vendedor con envío gratis tiene shipping score 1.0", () => {
    const sellers = [makeSeller({ freeShipping: true })];
    const result = scoreSellerGroup(sellers);
    expect(result[0]!.scoreBreakdown.shippingScore).toBe(1.0);
  });

  test("vendedor sin envío gratis tiene shipping score 0.0", () => {
    const sellers = [makeSeller({ freeShipping: false })];
    const result = scoreSellerGroup(sellers);
    expect(result[0]!.scoreBreakdown.shippingScore).toBe(0.0);
  });

  test("vendedor con reputación roja tiene menor reputation score que verde", () => {
    const sellers = [
      makeSeller({ sellerId: 1, reputationLevel: "5_green", positiveRatings: 0.97 }),
      makeSeller({ sellerId: 2, reputationLevel: "1_red", positiveRatings: 0.40 }),
    ];
    const result = scoreSellerGroup(sellers);
    const green = result.find((s) => s.sellerId === 1)!;
    const red = result.find((s) => s.sellerId === 2)!;
    expect(green.scoreBreakdown.reputationScore).toBeGreaterThan(
      red.scoreBreakdown.reputationScore
    );
  });

  test("vendedor en posición 0 tiene mayor quality score que el de posición 15", () => {
    const sellers = [
      makeSeller({ sellerId: 1, catalogPosition: 0 }),
      makeSeller({ sellerId: 2, catalogPosition: 15 }),
    ];
    const result = scoreSellerGroup(sellers);
    const first = result.find((s) => s.sellerId === 1)!;
    const later = result.find((s) => s.sellerId === 2)!;
    expect(first.scoreBreakdown.qualityScore).toBeGreaterThan(
      later.scoreBreakdown.qualityScore
    );
  });

  test("el resultado está ordenado por score descendente", () => {
    const sellers = [
      makeSeller({ sellerId: 1, price: 20000, freeShipping: false, reputationLevel: "1_red" }),
      makeSeller({ sellerId: 2, price: 10000, freeShipping: true, reputationLevel: "5_green" }),
      makeSeller({ sellerId: 3, price: 15000, freeShipping: true, reputationLevel: "3_yellow" }),
    ];
    const result = scoreSellerGroup(sellers);
    for (let i = 0; i < result.length - 1; i++) {
      expect(result[i]!.score).toBeGreaterThanOrEqual(result[i + 1]!.score);
    }
  });

  test("vendedor con alta tasa de cancelación recibe penalidad en reputación", () => {
    const normal = makeSeller({
      sellerId: 1,
      cancellationRate: 0.02, // 2%, bajo el umbral
    });
    const highCancel = makeSeller({
      sellerId: 2,
      cancellationRate: 0.25, // 25%, sobre el umbral
    });
    const result = scoreSellerGroup([normal, highCancel]);
    const n = result.find((s) => s.sellerId === 1)!;
    const h = result.find((s) => s.sellerId === 2)!;
    expect(n.scoreBreakdown.reputationScore).toBeGreaterThan(
      h.scoreBreakdown.reputationScore
    );
  });

  test("tienda oficial tiene mayor quality score que la misma publicación sin tienda oficial", () => {
    const sellers = [
      makeSeller({ sellerId: 1, isOfficialStore: false }),
      makeSeller({ sellerId: 2, isOfficialStore: true }),
    ];
    const result = scoreSellerGroup(sellers);
    const official = result.find((s) => s.sellerId === 2)!;
    const notOfficial = result.find((s) => s.sellerId === 1)!;
    expect(official.scoreBreakdown.qualityScore).toBeGreaterThan(
      notOfficial.scoreBreakdown.qualityScore
    );
  });

  test("el score final está entre 0 y 1", () => {
    const sellers = [
      makeSeller({ sellerId: 1, price: 10000, freeShipping: true }),
      makeSeller({ sellerId: 2, price: 99999, freeShipping: false, reputationLevel: "1_red" }),
    ];
    const result = scoreSellerGroup(sellers);
    result.forEach((s) => {
      expect(s.score).toBeGreaterThanOrEqual(0);
      expect(s.score).toBeLessThanOrEqual(1);
    });
  });

  test("la explicación menciona la posición del catálogo como inferida", () => {
    const result = scoreSellerGroup([makeSeller()]);
    expect(result[0]!.scoreBreakdown.explanation).toContain("[inferida]");
  });
});
