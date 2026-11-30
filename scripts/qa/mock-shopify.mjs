// Test double for the Shopify Storefront API. Used ONLY by automated tests; never shipped.
import http from "node:http";
const PRICES = { "gid://shopify/ProductVariant/101": 41, "gid://shopify/ProductVariant/102": 72, "gid://shopify/ProductVariant/103": 93 };
const REPEAT = { "gid://shopify/ProductVariant/102": 65, "gid://shopify/ProductVariant/103": 83 };
const P2V = { "gid://shopify/Product/201": "gid://shopify/ProductVariant/101", "gid://shopify/Product/202": "gid://shopify/ProductVariant/102", "gid://shopify/Product/203": "gid://shopify/ProductVariant/103" };
globalThis.last = null;
// in-memory carts, priced like Shopify would (unit price × quantity)
const carts = new Map(); let seq = 0;
const view = (c) => { const lines = c.lines.map((l) => ({ id: l.id, quantity: l.quantity, merchandise: { id: l.merchandiseId }, cost: { amountPerQuantity: { amount: PRICES[l.merchandiseId].toFixed(2) }, totalAmount: { amount: (PRICES[l.merchandiseId] * l.quantity).toFixed(2) } } }));
  return { id: c.id, checkoutUrl: `http://localhost:3002/checkout-mock/${c.id.split("/").pop()}`, totalQuantity: c.lines.reduce((n, l) => n + l.quantity, 0), cost: { subtotalAmount: { amount: c.lines.reduce((n, l) => n + PRICES[l.merchandiseId] * l.quantity, 0).toFixed(2), currencyCode: "USD" } }, lines: { nodes: lines } }; };
const addLines = (c, lines) => { for (const l of lines) { const ex = c.lines.find((x) => x.merchandiseId === l.merchandiseId); if (ex) ex.quantity += l.quantity; else c.lines.push({ id: `gid://shopify/CartLine/${++seq}`, merchandiseId: l.merchandiseId, quantity: l.quantity }); } };
http.createServer((req, res) => {
  let body = ""; req.on("data", (c) => (body += c)); req.on("end", () => {
    const j = (o, c = 200) => { res.writeHead(c, { "Content-Type": "application/json" }); res.end(JSON.stringify(o)); };
    if (req.url === "/__last") return j(globalThis.last ?? {});
    if (req.url === "/__cart") return j(globalThis.lastCart ?? {});
    if (req.headers["x-shopify-storefront-access-token"] !== "test-token" && req.headers["shopify-storefront-private-token"] !== "test-private") return j({ errors: [{ message: "Invalid token" }] }, 401);
    const { query, variables } = JSON.parse(body || "{}");
    const node = (id) => ({ id, availableForSale: process.env.MOCK_UNAVAILABLE !== id, price: { amount: PRICES[id].toFixed(2), currencyCode: "USD" }, sellingPlanAllocations: { nodes: REPEAT[id] ? [{ sellingPlan: { id: "gid://shopify/SellingPlan/301" }, priceAdjustments: [{ price: { amount: REPEAT[id].toFixed(2) }, perDeliveryPrice: { amount: REPEAT[id].toFixed(2) } }] }] : [] } });
    if (query.includes("ProductVariant($id")) return j({ data: { node: P2V[variables.id] ? { variants: { nodes: [{ id: P2V[variables.id] }] } } : null } });
    if (query.includes("nodes(ids") && String(variables.ids[0]).includes("/Product/")) return j({ data: { nodes: variables.ids.map((id) => P2V[id] ? { variants: { nodes: [node(P2V[id])] } } : null) } });
    if (query.includes("nodes(ids")) return j({ data: { nodes: variables.ids.map((id) => PRICES[id] ? ({ id, availableForSale: process.env.MOCK_UNAVAILABLE !== id, price: { amount: PRICES[id].toFixed(2), currencyCode: "USD" }, sellingPlanAllocations: { nodes: REPEAT[id] ? [{ sellingPlan: { id: "gid://shopify/SellingPlan/301" }, priceAdjustments: [{ price: { amount: REPEAT[id].toFixed(2) }, perDeliveryPrice: { amount: REPEAT[id].toFixed(2) } }] }] : [] } }) : null) } });
    const mut = (name, c) => { globalThis.lastCart = c; return j({ data: { [name]: { cart: view(c), userErrors: [] } } }); };
    if (query.includes("cartCreate(input")) { const c = { id: `gid://shopify/Cart/c${++seq}`, lines: [], attributes: variables.input.attributes ?? [], buyerIdentity: variables.input.buyerIdentity }; addLines(c, variables.input.lines); carts.set(c.id, c); globalThis.last = variables.input; return mut("cartCreate", c); }
    if (query.includes("cart(id")) { const c = carts.get(variables.id); return j({ data: { cart: c ? view(c) : null } }); }
    if (query.includes("cartLinesAdd")) { const c = carts.get(variables.cartId); addLines(c, variables.lines); return mut("cartLinesAdd", c); }
    if (query.includes("cartLinesUpdate")) { const c = carts.get(variables.cartId); for (const u of variables.lines) { const l = c.lines.find((x) => x.id === u.id); l.quantity = u.quantity; if (u.merchandiseId) l.merchandiseId = u.merchandiseId; } return mut("cartLinesUpdate", c); }
    if (query.includes("cartLinesRemove")) { const c = carts.get(variables.cartId); c.lines = c.lines.filter((l) => !variables.lineIds.includes(l.id)); return mut("cartLinesRemove", c); }
    if (query.includes("cartAttributesUpdate")) { const c = carts.get(variables.cartId); for (const a of variables.attributes) { c.attributes = c.attributes.filter((x) => x.key !== a.key).concat(a); } return mut("cartAttributesUpdate", c); }
    if (query.includes("cartCreate")) { globalThis.last = variables.input; return j({ data: { cartCreate: { cart: { id: "gid://shopify/Cart/1", checkoutUrl: "http://localhost:3002/checkout-mock/cart1" }, userErrors: [] } } }); }
    j({ errors: [{ message: "unknown query" }] }, 400);
  });
}).listen(4020);
